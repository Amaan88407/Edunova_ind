"use client"

import { Suspense, useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { createClient } from "@/utils/supabase/client"
import { Loader2, KeyRound, Eye, EyeOff, CheckCircle2, AlertCircle, ShieldCheck } from "lucide-react"
import { toast } from "sonner"
import { validatePassword } from "@/lib/validation"
import { PasswordHints } from "@/components/password-hints"
import { humanizeAuthError } from "@/lib/auth-errors"

const supabase = createClient()

type Phase = "verifying" | "ready" | "invalid" | "success"

function ResetPasswordInner() {
  const router = useRouter()
  const params = useSearchParams()

  const [phase, setPhase] = useState<Phase>("verifying")
  const [linkError, setLinkError] = useState<string>("")

  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [confirmTouched, setConfirmTouched] = useState(false)
  const [loading, setLoading] = useState(false)

  // ------------------------------------------------------------------
  // 1. Validate the recovery link before showing the form.
  // ------------------------------------------------------------------
  // Supabase delivers the recovery token in one of two shapes depending on
  // the project's auth flow:
  //   * PKCE / new flow:   /reset-password?code=<recovery_code>
  //   * Implicit / legacy: /reset-password#access_token=...&type=recovery
  //
  // We exchange whichever we receive into a short-lived session that is ONLY
  // valid for a single password update. If neither is present (or the token
  // is expired), we render an "invalid link" state instead of the form so a
  // logged-in user can never silently overwrite their own password by
  // navigating to /reset-password directly.
  useEffect(() => {
    let cancelled = false

    async function bootstrap() {
      try {
        const code = params.get("code")
        const errParam = params.get("error_description") || params.get("error")

        // Dev-only visual preview: lets QA see the new-password form without
        // a real recovery email. NEVER active in production builds.
        if (
          process.env.NODE_ENV !== "production" &&
          params.get("preview") === "1"
        ) {
          if (!cancelled) setPhase("ready")
          return
        }

        if (errParam) {
          if (!cancelled) {
            setLinkError(errParam)
            setPhase("invalid")
          }
          return
        }

        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code)
          if (error) {
            if (!cancelled) {
              setLinkError(error.message)
              setPhase("invalid")
            }
            return
          }
          if (!cancelled) setPhase("ready")
          return
        }

        // Implicit flow (hash fragment) — supabase-js auto-applies the
        // session on load, so we just check whether one exists.
        const hash = typeof window !== "undefined" ? window.location.hash : ""
        if (hash && hash.includes("type=recovery")) {
          await new Promise((r) => setTimeout(r, 150))
        }

        const { data } = await supabase.auth.getSession()
        if (data?.session) {
          if (!cancelled) setPhase("ready")
          return
        }

        if (!cancelled) {
          setLinkError("This password reset link is invalid or has expired.")
          setPhase("invalid")
        }
      } catch (err: any) {
        if (!cancelled) {
          setLinkError(err?.message || "Unable to verify reset link.")
          setPhase("invalid")
        }
      }
    }

    bootstrap()
    return () => {
      cancelled = true
    }
  }, [params])

  // ------------------------------------------------------------------
  // 2. Submit handler.
  // ------------------------------------------------------------------
  const passwordError = password ? validatePassword(password) : null
  const confirmError = confirm && password !== confirm ? "Passwords don't match." : null
  const canSubmit =
    phase === "ready" &&
    !!password &&
    !!confirm &&
    !passwordError &&
    !confirmError &&
    !loading

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!canSubmit) return

    try {
      setLoading(true)

      const { error } = await supabase.auth.updateUser({ password })
      if (error) {
        const friendly = humanizeAuthError(error)
        toast.error("Failed to reset password", { description: friendly.message })
        return
      }

      // Invalidate the recovery session immediately so the link can't be
      // re-used and any older sessions on this device are cleared. The user
      // must log in fresh with the new password.
      await supabase.auth.signOut().catch(() => {})

      setPhase("success")
      toast.success("Password updated", {
        description: "You can now log in with your new password.",
      })

      setTimeout(() => router.replace("/login"), 2500)
    } catch (err: any) {
      console.error("Password update error:", err)
      const friendly = humanizeAuthError(err)
      toast.error("An error occurred", { description: friendly.message })
    } finally {
      setLoading(false)
    }
  }

  // ------------------------------------------------------------------
  // 3. Render — one card, four phases.
  // ------------------------------------------------------------------
  if (phase === "verifying") {
    return (
      <Card>
        <div className="flex flex-col items-center gap-3 py-6">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Verifying your reset link…</p>
        </div>
      </Card>
    )
  }

  if (phase === "invalid") {
    return (
      <Card>
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-destructive/10">
            <AlertCircle className="h-6 w-6 text-destructive" />
          </div>
          <h1 className="text-xl font-bold text-foreground md:text-2xl">Link expired or invalid</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {linkError || "This password reset link is no longer valid. Please request a new one."}
          </p>
          <Link
            href="/forgot-password"
            className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-md active:scale-[0.98]"
          >
            Request a new link
          </Link>
          <Link href="/login" className="text-xs text-muted-foreground hover:underline">
            Back to login
          </Link>
        </div>
      </Card>
    )
  }

  if (phase === "success") {
    return (
      <Card>
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10">
            <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
          </div>
          <h1 className="text-xl font-bold text-foreground md:text-2xl">Password updated</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Your password has been changed. Redirecting you to the login page…
          </p>
          <Link
            href="/login"
            className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-md active:scale-[0.98]"
          >
            Log in now
          </Link>
        </div>
      </Card>
    )
  }

  return (
    <Card>
      <div className="mb-6 flex flex-col items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
          <KeyRound className="h-6 w-6 text-primary" />
        </div>
        <h1 className="text-xl font-bold text-foreground md:text-2xl">Create New Password</h1>
        <p className="text-center text-sm text-muted-foreground">
          Choose a strong password you don&apos;t use anywhere else.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="password" className="text-sm font-medium text-foreground">
            New password<span aria-hidden className="ml-0.5 text-destructive">*</span>
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              maxLength={128}
              placeholder="Create a strong password"
              className="w-full rounded-xl border border-input bg-background px-4 py-2.5 pr-10 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/20"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {password && <PasswordHints password={password} />}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="confirm" className="text-sm font-medium text-foreground">
            Confirm new password<span aria-hidden className="ml-0.5 text-destructive">*</span>
          </label>
          <input
            id="confirm"
            type={showPassword ? "text" : "password"}
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            onBlur={() => setConfirmTouched(true)}
            autoComplete="new-password"
            maxLength={128}
            placeholder="Re-enter your new password"
            className={`w-full rounded-xl border bg-background px-4 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:ring-2 ${
              confirmTouched && confirmError
                ? "border-destructive focus:border-destructive focus:ring-destructive/20"
                : "border-input focus:border-primary focus:ring-ring/20"
            }`}
          />
          {confirmTouched && confirmError && (
            <p className="text-xs text-destructive">{confirmError}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={!canSubmit}
          className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-md active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {loading ? "Updating…" : "Reset Password"}
        </button>
      </form>

      <div className="mt-5 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
        <ShieldCheck className="h-3.5 w-3.5" />
        <span>Your password is encrypted in transit and at rest.</span>
      </div>
    </Card>
  )
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-md sm:p-8">{children}</div>
  )
}

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-[calc(100vh-60px)] items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md animate-fade-in-up">
        <Suspense
          fallback={
            <Card>
              <div className="flex items-center justify-center py-6">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            </Card>
          }
        >
          <ResetPasswordInner />
        </Suspense>
      </div>
    </div>
  )
}
