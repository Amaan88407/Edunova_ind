"use client"

import Link from "next/link"
import { ShieldCheck, Clock, AlertTriangle, CheckCircle2 } from "lucide-react"

export type VerificationStatus = "none" | "pending" | "approved" | "rejected"

interface BadgeProps {
  status: VerificationStatus
  /** Compact (pill, used in navbar / quick actions) vs default (button-sized). */
  size?: "sm" | "md"
  className?: string
}

/**
 * A status-aware verification control. Replaces the old "Get Verified" CTA.
 *
 * - approved → green "Verified" badge (non-interactive)
 * - pending  → amber "Verification Pending" badge (non-interactive)
 * - rejected → red "Re-submit Documents" link (→ /verify-account)
 * - none     → primary "Get Verified" link (→ /verify-account)
 */
export function VerificationBadge({ status, size = "md", className = "" }: BadgeProps) {
  const base =
    size === "sm"
      ? "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
      : "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold"

  if (status === "approved") {
    return (
      <span
        className={`${base} border border-green-300 bg-green-50 text-green-700 dark:border-green-700/50 dark:bg-green-950/30 dark:text-green-300 ${className}`}
        aria-label="Profile verified"
      >
        <CheckCircle2 className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} />
        Verified
      </span>
    )
  }

  if (status === "pending") {
    return (
      <span
        className={`${base} border border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700/50 dark:bg-amber-950/30 dark:text-amber-300 ${className}`}
        aria-label="Verification pending"
        aria-live="polite"
      >
        <Clock className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} />
        Verification Pending
      </span>
    )
  }

  if (status === "rejected") {
    return (
      <Link
        href="/verify-account"
        className={`${base} border border-destructive/40 bg-destructive/10 text-destructive transition-colors hover:bg-destructive/20 ${className}`}
      >
        <AlertTriangle className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} />
        Re-submit Documents
      </Link>
    )
  }

  // none
  return (
    <Link
      href="/verify-account"
      className={`${base} bg-primary text-primary-foreground shadow-sm transition-all hover:bg-primary/90 active:scale-[0.98] ${className}`}
    >
      <ShieldCheck className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} />
      Get Verified
    </Link>
  )
}

interface BannerProps {
  status: VerificationStatus
  className?: string
}

/**
 * Full-width status banner for dashboards/profile pages. Renders nothing when
 * the tutor is already approved (the verified badge elsewhere is sufficient).
 */
export function VerificationBanner({ status, className = "" }: BannerProps) {
  if (status === "approved") return null

  if (status === "pending") {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between dark:border-amber-500/30 dark:bg-amber-950/20 ${className}`}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-900/40">
            <Clock className="h-5 w-5 text-amber-600 dark:text-amber-400" />
          </div>
          <div>
            <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
              Your verification request is under review.
            </p>
            <p className="text-xs text-amber-700/80 dark:text-amber-400/70">
              Our team typically reviews submissions within 24-48 hours. You will be
              notified as soon as your profile is verified.
            </p>
          </div>
        </div>
        <VerificationBadge status="pending" size="sm" className="self-start sm:self-auto" />
      </div>
    )
  }

  if (status === "rejected") {
    return (
      <div
        role="alert"
        className={`flex flex-col gap-3 rounded-2xl border border-destructive/40 bg-destructive/5 p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between ${className}`}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10">
            <AlertTriangle className="h-5 w-5 text-destructive" />
          </div>
          <div>
            <p className="text-sm font-semibold text-destructive">
              Your verification was not approved.
            </p>
            <p className="text-xs text-destructive/80">
              Please re-upload valid documents to continue the verification process.
            </p>
          </div>
        </div>
        <VerificationBadge status="rejected" size="sm" />
      </div>
    )
  }

  // none
  return (
    <div
      className={`flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between dark:border-amber-500/30 dark:bg-amber-950/20 ${className}`}
    >
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-900/40">
          <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
        </div>
        <div>
          <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
            Your profile is not verified yet
          </p>
          <p className="text-xs text-amber-700/80 dark:text-amber-400/70">
            Verified teachers get 3x more student inquiries and higher visibility.
          </p>
        </div>
      </div>
      <VerificationBadge status="none" size="sm" />
    </div>
  )
}
