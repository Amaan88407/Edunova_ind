"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/utils/supabase/client"
import { Loader2, KeyRound, Eye, EyeOff } from "lucide-react"
import { toast } from "sonner"
import { validatePassword } from "@/lib/validation"
import { PasswordHints } from "@/components/password-hints"

const supabase = createClient()

export default function ResetPasswordPage() {
  const router = useRouter()
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    const pwErr = validatePassword(password)
    if (pwErr) {
      toast.error("Weak password", { description: pwErr })
      return
    }

    try {
      setLoading(true)
      const { error } = await supabase.auth.updateUser({
        password: password
      })
      
      if (error) {
        toast.error("Failed to reset password", { description: error.message })
        return
      }

      setSuccess(true)
      toast.success("Password updated!", {
        description: "Your password has been changed successfully."
      })
      
      setTimeout(() => {
        router.push("/login-parent")
      }, 3000)
      
    } catch (err: any) {
      console.error("Password update error:", err)
      toast.error("An error occurred", { description: err.message || "Something went wrong" })
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="flex min-h-[calc(100vh-60px)] items-center justify-center bg-background px-4 py-12">
        <div className="w-full max-w-md animate-fade-in-up">
          <div className="rounded-2xl border border-border bg-card p-8 text-center shadow-md">
            <h1 className="text-xl font-bold text-foreground md:text-2xl">Success!</h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Your password has been successfully updated. You will be redirected to the login page momentarily.
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-[calc(100vh-60px)] items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md animate-fade-in-up">
        <div className="rounded-2xl border border-border bg-card p-6 shadow-md sm:p-8">
          <div className="mb-6 flex flex-col items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
              <KeyRound className="h-6 w-6 text-primary" />
            </div>
            <h1 className="text-xl font-bold text-foreground md:text-2xl">Create New Password</h1>
            <p className="text-sm text-center text-muted-foreground">
              Enter your new password below.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="password" className="text-sm font-medium text-foreground">New Password<span aria-hidden className="ml-0.5 text-destructive">*</span></label>
              <div className="relative">
                <input
                  id="password" type={showPassword ? "text" : "password"} required value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  maxLength={128}
                  placeholder="Create a strong password"
                  className="w-full rounded-xl border border-input bg-background px-4 py-2.5 pr-10 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/20"
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                  aria-label={showPassword ? "Hide password" : "Show password"}>
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {password && <PasswordHints password={password} />}
            </div>

            <button type="submit" disabled={!password || !!validatePassword(password) || loading}
              className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-md active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Updating..." : "Reset Password"}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
