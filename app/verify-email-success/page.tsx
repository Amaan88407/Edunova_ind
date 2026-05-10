"use client"

import Link from "next/link"
import { Suspense, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { CheckCircle2, LogIn, ShieldCheck, AlertCircle, Loader2 } from "lucide-react"

function Content() {
  const router = useRouter()
  const params = useSearchParams()
  const error = params.get("error")

  // Auto-redirect happy path after a short pause so the user can read the
  // success message but isn't stuck on a dead-end page.
  useEffect(() => {
    if (error) return
    const t = setTimeout(() => router.replace("/login"), 4000)
    return () => clearTimeout(t)
  }, [error, router])

  if (error) {
    return (
      <div className="rounded-2xl border border-border bg-card p-8 text-center shadow-md">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-destructive/10">
          <AlertCircle className="h-6 w-6 text-destructive" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-foreground md:text-2xl">Verification failed</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          This verification link is invalid or has expired. Please log in to request a new one.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-md active:scale-[0.98]"
        >
          <LogIn className="h-4 w-4" />
          Go to login
        </Link>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-8 text-center shadow-md">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10">
        <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
      </div>
      <h1 className="mt-4 text-xl font-bold text-foreground md:text-2xl">Email verified successfully</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        Your account is now active. Please log in to continue.
      </p>

      <Link
        href="/login"
        className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-md active:scale-[0.98]"
      >
        <LogIn className="h-4 w-4" />
        Continue to login
      </Link>

      <div className="mt-6 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
        <ShieldCheck className="h-3.5 w-3.5" />
        <span>You will be redirected automatically.</span>
      </div>
    </div>
  )
}

export default function VerifyEmailSuccessPage() {
  return (
    <div className="flex min-h-[calc(100vh-60px)] items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md animate-fade-in-up">
        <Suspense fallback={
          <div className="flex items-center justify-center rounded-2xl border border-border bg-card p-8 shadow-md">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        }>
          <Content />
        </Suspense>
      </div>
    </div>
  )
}
