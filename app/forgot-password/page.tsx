"use client"

import { useState } from "react"
import Link from "next/link"
import { GraduationCap, Loader2, Mail, ArrowLeft, CheckCircle2, ShieldCheck } from "lucide-react"
import { useAuth } from "@/context/auth-context"
import { toast } from "sonner"
import { validateEmail, sanitizeEmail } from "@/lib/validation"
import { useCooldown, formatCooldown } from "@/lib/auth-errors"

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState("")
  const [touched, setTouched] = useState(false)
  const { resetPassword } = useAuth()
  const [cooldown, startCooldown] = useCooldown()

  function validate() {
    return validateEmail(email) ?? ""
  }

  const isValid = !validate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (loading || cooldown > 0) return
    setTouched(true)
    const err = validate()
    setError(err)
    if (err) return

    setLoading(true)
    
    try {
      const { error: resetError, errorKind, retryAfterSeconds } = await resetPassword(sanitizeEmail(email))
      
      if (resetError) {
        setError(resetError)
        toast.error("Failed to send reset link", { description: resetError })
        if (errorKind === "rate_limit" && retryAfterSeconds) {
          startCooldown(retryAfterSeconds)
        }
        return
      }
      
      setSent(true)
      // Prevent immediate re-sends to avoid hitting Supabase email rate limits.
      startCooldown(60)
    } catch (err: any) {
      console.error("Forgot password error:", err)
      toast.error("An error occurred", { description: err.message })
    } finally {
      setLoading(false)
    }
  }

  if (sent) {
    return (
      <div className="flex min-h-[calc(100vh-60px)] items-center justify-center bg-background px-4 py-12">
        <div className="w-full max-w-md animate-scale-in">
          <div className="rounded-2xl border border-border bg-card p-8 text-center shadow-md">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-100">
              <CheckCircle2 className="h-7 w-7 text-green-600" />
            </div>
            <h1 className="text-xl font-bold text-foreground md:text-2xl">Check Your Email</h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {"We've sent a password reset link to "}
              <span className="font-medium text-foreground">{email}</span>
              {". Please check your inbox and follow the instructions."}
            </p>
            <Link
              href="/login-parent"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-md active:scale-[0.98]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Login
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-[calc(100vh-60px)] items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md animate-fade-in-up">
        <div className="rounded-2xl border border-border bg-card p-8 shadow-md">
          <div className="mb-6 flex flex-col items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary">
              <GraduationCap className="h-6 w-6 text-primary-foreground" />
            </div>
            <h1 className="text-xl font-bold text-foreground md:text-2xl">
              Forgot Password
            </h1>
            <p className="text-center text-sm text-muted-foreground">
              Enter your email and we will send you a reset link
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="email" className="text-sm font-medium text-foreground">
                Email Address<span aria-hidden className="ml-0.5 text-destructive">*</span>
              </label>
              <div className="relative">
                <Mail aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (touched) setError("")
                  }}
                  onBlur={() => {
                    setTouched(true)
                    setError(validate())
                  }}
                  placeholder="Enter your email"
                  className={`w-full rounded-xl border bg-background py-3 pl-10 pr-4 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:ring-2 ${
                    touched && error
                      ? "border-destructive focus:border-destructive focus:ring-destructive/20"
                      : "border-input focus:border-primary focus:ring-ring/20"
                  }`}
                />
              </div>
              {touched && error && (
                <p className="text-xs text-destructive">{error}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={!isValid || loading || cooldown > 0}
              className="flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-md active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Sending..." : cooldown > 0 ? `Try again in ${formatCooldown(cooldown)}` : "Send Reset Link"}
            </button>
          </form>

          <div className="mt-5 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Your data is encrypted and secure</span>
          </div>

          <div className="mt-4 text-center">
            <Link
              href="/login-parent"
              className="inline-flex items-center gap-1 text-sm font-medium text-primary transition-colors hover:text-primary/80 hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
