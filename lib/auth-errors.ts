// Centralized translator for Supabase / network auth errors so users only
// ever see clean, friendly messages instead of raw internals.
//
// Used by both the auth context and the auth pages. Also exposes a small
// helper to extract a sensible retry-after window when Supabase reports a
// rate-limit error.

export type FriendlyAuthError = {
  /** Short heading shown in toasts and inline form errors. */
  message: string
  /** Detected category, used to decide whether to start a cooldown. */
  kind:
    | "rate_limit"
    | "invalid_credentials"
    | "email_taken"
    | "email_not_confirmed"
    | "network"
    | "weak_password"
    | "user_not_found"
    | "unknown"
  /** Suggested cooldown in seconds (0 when not applicable). */
  retryAfterSeconds: number
}

const DEFAULT_RATE_LIMIT_COOLDOWN = 60 // seconds

function pick<T>(...vals: Array<T | undefined | null>): T | undefined {
  for (const v of vals) {
    if (v !== undefined && v !== null) return v
  }
  return undefined
}

function parseRetryAfter(raw: any): number {
  if (!raw) return 0
  if (typeof raw === "number" && Number.isFinite(raw)) return Math.max(0, Math.round(raw))
  const str = String(raw).trim()
  if (!str) return 0
  // "X seconds" / "X minutes" embedded in the error message.
  const minMatch = str.match(/(\d+)\s*minute/i)
  if (minMatch) return Math.min(15 * 60, parseInt(minMatch[1], 10) * 60)
  const secMatch = str.match(/(\d+)\s*second/i)
  if (secMatch) return Math.min(15 * 60, parseInt(secMatch[1], 10))
  // Plain integer (e.g. Retry-After header).
  if (/^\d+$/.test(str)) return Math.min(15 * 60, parseInt(str, 10))
  return 0
}

/**
 * Maps a thrown auth error (from supabase-js or our own wrappers) onto a
 * user-friendly representation.
 */
export function humanizeAuthError(err: any): FriendlyAuthError {
  if (!err) return { message: "Something went wrong. Please try again.", kind: "unknown", retryAfterSeconds: 0 }

  const message = String(pick(err.message, err.error_description, err) || "").trim()
  const lower = message.toLowerCase()
  const status = pick(err.status, err.statusCode, err.code) as any

  // --- Rate limit ---------------------------------------------------------
  if (
    status === 429 ||
    lower.includes("rate limit") ||
    lower.includes("too many requests") ||
    lower.includes("too many attempts") ||
    lower.includes("over_email_send_rate") ||
    lower.includes("email rate")
  ) {
    const retry = parseRetryAfter(pick(err.retryAfter, err.retry_after, err.headers?.["retry-after"], message)) ||
      DEFAULT_RATE_LIMIT_COOLDOWN
    const isEmail = lower.includes("email")
    return {
      message: isEmail
        ? "Verification emails are temporarily limited. Please wait a few minutes and try again."
        : "Too many attempts. Please wait a few minutes and try again.",
      kind: "rate_limit",
      retryAfterSeconds: retry,
    }
  }

  // --- Network ------------------------------------------------------------
  if (
    lower.includes("failed to fetch") ||
    lower.includes("network") ||
    lower.includes("fetch failed") ||
    lower.includes("timeout") ||
    err?.name === "AbortError"
  ) {
    return {
      message: "Couldn't reach the server. Check your connection and try again.",
      kind: "network",
      retryAfterSeconds: 0,
    }
  }

  // --- Auth specifics -----------------------------------------------------
  if (lower.includes("invalid login") || lower.includes("invalid credentials")) {
    return { message: "Incorrect email or password.", kind: "invalid_credentials", retryAfterSeconds: 0 }
  }

  if (lower.includes("email not confirmed") || lower.includes("not confirmed")) {
    return {
      message: "Please verify your email before signing in.",
      kind: "email_not_confirmed",
      retryAfterSeconds: 0,
    }
  }

  if (
    lower.includes("already registered") ||
    lower.includes("already been registered") ||
    lower.includes("user already") ||
    lower.includes("email_exists")
  ) {
    return {
      message: "This email is already registered.",
      kind: "email_taken",
      retryAfterSeconds: 0,
    }
  }

  if (lower.includes("user not found") || lower.includes("no user found")) {
    return { message: "We couldn't find an account with that email.", kind: "user_not_found", retryAfterSeconds: 0 }
  }

  if (lower.includes("password") && (lower.includes("weak") || lower.includes("short"))) {
    return { message: "Please choose a stronger password.", kind: "weak_password", retryAfterSeconds: 0 }
  }

  // Supabase wraps any failure in the post-signUp database hook (triggers,
  // RLS, downstream tables) into this generic message. Show a friendly
  // fallback rather than the raw database error.
  if (
    lower.includes("error saving new user") ||
    lower.includes("database error saving") ||
    lower.includes("unexpected_failure")
  ) {
    return {
      message: "We couldn't finish setting up your account. Please try logging in — if it doesn't work, try again in a moment.",
      kind: "unknown",
      retryAfterSeconds: 0,
    }
  }

  // Fall-through — keep the original text if it already looks friendly.
  if (message && message.length < 160) {
    return { message, kind: "unknown", retryAfterSeconds: 0 }
  }

  return { message: "Something went wrong. Please try again.", kind: "unknown", retryAfterSeconds: 0 }
}

/**
 * React-friendly cooldown timer hook. Returns the number of seconds left
 * (0 when idle) and a function to start a new cooldown. Safe in SSR.
 */
import { useCallback, useEffect, useRef, useState } from "react"

export function useCooldown(): [number, (seconds: number) => void] {
  const [remaining, setRemaining] = useState(0)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const clear = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  useEffect(() => () => clear(), [clear])

  const start = useCallback((seconds: number) => {
    clear()
    if (!seconds || seconds <= 0) {
      setRemaining(0)
      return
    }
    setRemaining(Math.round(seconds))
    intervalRef.current = setInterval(() => {
      setRemaining((s) => {
        if (s <= 1) {
          clear()
          return 0
        }
        return s - 1
      })
    }, 1000)
  }, [clear])

  return [remaining, start]
}

/** Format a remaining-seconds count as a friendly "in 1m 23s" / "in 12s". */
export function formatCooldown(seconds: number): string {
  if (!seconds || seconds <= 0) return ""
  if (seconds < 60) return `${seconds}s`
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return s === 0 ? `${m}m` : `${m}m ${s}s`
}
