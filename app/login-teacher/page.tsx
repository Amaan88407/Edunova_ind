"use client"

import { useState, Suspense, useEffect, useRef } from "react"
import Link from "next/link"
import { useSearchParams, useRouter } from "next/navigation"
import { useAuth } from "@/context/auth-context"
import { Eye, EyeOff, BookOpen, Loader2, ShieldCheck } from "lucide-react"
import { toast } from "sonner"
import { validateEmail, sanitizeEmail, focusFirst } from "@/lib/validation"
import { useCooldown, formatCooldown } from "@/lib/auth-errors"

function LoginTeacherContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const redirectTo = searchParams.get("redirect") || undefined
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(false)
  const [loading, setLoading] = useState(false)
  const [serverError, setServerError] = useState("")
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const [touched, setTouched] = useState<{ email?: boolean; password?: boolean }>({})
  const { login, isLoggedIn, isLoading: isAuthLoading, user, getRememberedEmail } = useAuth()
  const hasRedirectedRef = useRef(false)
  const [cooldown, startCooldown] = useCooldown()

  // Load remembered email on mount
  useEffect(() => {
    const rememberedEmail = getRememberedEmail()
    if (rememberedEmail) {
      setEmail(rememberedEmail)
      setRemember(true)
    }
  }, [])

  useEffect(() => {
    if (hasRedirectedRef.current) return
    if (!loading && !isAuthLoading && isLoggedIn && user?.role) {
      hasRedirectedRef.current = true
      if (user.isTutor) {
        router.replace(redirectTo || "/tutor-dashboard")
      } else if (user.role === "teacher" || user.role === "tutor" || user.role === "provider") {
        router.replace(redirectTo || "/become-tutor")
      } else {
          router.replace(redirectTo || "/dashboard-parent")
      }
    }
  }, [loading, isAuthLoading, isLoggedIn, user, redirectTo, router])

  function validate() {
    const errs: { email?: string; password?: string } = {}
    const emailErr = validateEmail(email)
    if (emailErr) errs.email = emailErr
    if (!password) {
      errs.password = "Password is required"
    }
    return errs
  }

  const isFormValid = !validate().email && !validate().password

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (loading || cooldown > 0) return
    const errs = validate()
    setErrors(errs)
    setTouched({ email: true, password: true })
    if (errs.email || errs.password) {
      focusFirst([errs.email ? "#email" : "", errs.password ? "#password" : ""].filter(Boolean))
      return
    }

    setLoading(true)
    setServerError("")
    let nextPath: string | null = null

    try {
      const { error, errorKind, retryAfterSeconds, isTutor, redirectPath } = await login(sanitizeEmail(email), password, ["teacher"], remember)

      if (error) {
        setServerError(error)
        toast.error("Login failed", { description: error })
        if (errorKind === "rate_limit" && retryAfterSeconds) {
          startCooldown(retryAfterSeconds)
        }
        setLoading(false)
        return
      }

      toast.success("Login successful!")
      hasRedirectedRef.current = true
      nextPath = redirectTo || redirectPath || (isTutor ? "/tutor-dashboard" : "/dashboard-parent")
    } catch (err: any) {
      const errMessage = err.message || "Something went wrong"
      setServerError(errMessage)
      toast.error("Login failed", { description: errMessage })
    } finally {
      setLoading(false)
      if (nextPath) {
        router.replace(nextPath)
      }
    }
  }

  const inputClass = (field: "email" | "password") =>
    `w-full rounded-xl border px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-all focus:ring-2 ${
      touched[field] && errors[field]
        ? "border-destructive bg-destructive/5 focus:ring-destructive/30"
        : "border-input bg-background focus:border-primary focus:ring-primary/20"
    }`

  return (
    <div className="flex min-h-[calc(100vh-60px)] items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md">
        <div className="rounded-2xl border border-border bg-card p-8 shadow-md">
          <div className="mb-6 flex flex-col items-center gap-2 text-center">
            <div className="flex items-center justify-center rounded-xl bg-primary p-3">
              <BookOpen className="h-7 w-7 text-primary-foreground" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">Provider Login</h1>
            <p className="text-sm text-muted-foreground">Sign in to your tutor / provider account</p>
          </div>

          {serverError && (
            <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="email" className="text-sm font-medium text-foreground">Email Address<span aria-hidden className="ml-0.5 text-destructive">*</span></label>
              <input
                id="email" type="email" required value={email}
                onChange={(e) => { setEmail(e.target.value); if (touched.email) setErrors(p => ({ ...p, email: undefined })) }}
                onBlur={() => { setTouched(p => ({ ...p, email: true })); setErrors(p => ({ ...p, email: validate().email })) }}
                placeholder="you@example.com"
                className={inputClass("email")}
              />
              {touched.email && errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="password" className="text-sm font-medium text-foreground">Password<span aria-hidden className="ml-0.5 text-destructive">*</span></label>
              <div className="relative">
                <input
                  id="password" type={showPassword ? "text" : "password"} required value={password}
                  onChange={(e) => { setPassword(e.target.value); if (touched.password) setErrors(p => ({ ...p, password: undefined })) }}
                  onBlur={() => { setTouched(p => ({ ...p, password: true })); setErrors(p => ({ ...p, password: validate().password })) }}
                  placeholder="Enter your password"
                  className={`${inputClass("password")} pr-10`}
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                  aria-label={showPassword ? "Hide password" : "Show password"}>
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {touched.password && errors.password && <p className="text-xs text-destructive">{errors.password}</p>}
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm text-muted-foreground">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 rounded border-input accent-primary" />
                Remember me
              </label>
              <Link href="/forgot-password" className="text-sm font-medium text-primary transition-colors hover:text-primary/80 hover:underline">
                Forgot password?
              </Link>
            </div>

            <button type="submit" disabled={!isFormValid || loading || cooldown > 0}
              className="flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-md active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Logging in..." : cooldown > 0 ? `Try again in ${formatCooldown(cooldown)}` : "Log In as Provider"}
            </button>
          </form>

          <div className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Your data is encrypted and secure</span>
          </div>

          <div className="mt-4 flex flex-col items-center gap-2 text-sm">
            <p className="text-muted-foreground">
              Don’t have an account?{" "}
              <Link href="/signup-teacher" className="font-medium text-primary transition-colors hover:text-primary/80 hover:underline">Sign up</Link>
            </p>
            <p className="text-muted-foreground">
              {"Are you a student / parent? "}
              <Link href="/login-parent" className="font-medium text-primary transition-colors hover:text-primary/80 hover:underline">Login here</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function LoginTeacherPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[calc(100vh-60px)] items-center justify-center bg-background">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <LoginTeacherContent />
    </Suspense>
  )
}
