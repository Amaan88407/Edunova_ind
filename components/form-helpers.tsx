"use client"

import { Check, X, AlertCircle } from "lucide-react"

/**
 * Tiny shared building blocks for transparent, consistent form-validation UX.
 *
 * Design goals:
 *   - Drop-in use under any existing input/textarea — no layout changes.
 *   - Match the existing "text-xs text-muted-foreground" hint aesthetic.
 *   - Every required-field rule the validators enforce should have a
 *     corresponding visible hint here, so users are never surprised by a
 *     hidden minimum-length, character, or format rule.
 */

/** Red asterisk for required fields. */
export function RequiredMark({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden className={`ml-0.5 text-destructive ${className}`}>
      *
    </span>
  )
}

/**
 * Always-visible helper text. Renders nothing if no children.
 * Use to declare rules BEFORE the user submits (e.g. "10 digits", "letters only").
 */
export function FieldHint({
  children,
  className = "",
}: {
  children?: React.ReactNode
  className?: string
}) {
  if (!children) return null
  return (
    <p className={`text-xs text-muted-foreground ${className}`}>{children}</p>
  )
}

/**
 * Live character counter with min/max awareness.
 * - Below `min`: shows "X / min minimum" in muted/destructive tone.
 * - Above `max`: shows "X / max" in destructive tone.
 * - Otherwise: shows "X / max characters" in muted tone.
 */
export function CharCounter({
  value,
  min,
  max,
  className = "",
}: {
  value: string
  min?: number
  max?: number
  className?: string
}) {
  const len = (value ?? "").length
  const tooShort = typeof min === "number" && len < min
  const tooLong = typeof max === "number" && len > max
  const tone = tooShort || tooLong ? "text-destructive" : "text-muted-foreground"
  const target = typeof max === "number" ? max : min
  const label =
    tooShort && typeof min === "number"
      ? `${len} / ${min} minimum characters`
      : `${len}${typeof target === "number" ? ` / ${target}` : ""} characters`
  return (
    <p className={`text-xs ${tone} ${className}`} aria-live="polite">
      {label}
    </p>
  )
}

/** ✓ / ✗ icon inline. Pass `ok=true` once a rule is met. */
export function ValidIndicator({
  ok,
  label,
  className = "",
}: {
  ok: boolean
  label: string
  className?: string
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 text-[11px] ${
        ok ? "text-green-600 dark:text-green-400" : "text-muted-foreground"
      } ${className}`}
    >
      {ok ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
      {label}
    </span>
  )
}

/**
 * Render a small "Why is this disabled?" hint near a submit/continue button.
 * Pass the first unmet-requirement message; renders nothing if `reason` is empty.
 */
export function DisabledReason({
  reason,
  className = "",
}: {
  reason?: string | null
  className?: string
}) {
  if (!reason) return null
  return (
    <p
      className={`flex items-center gap-1.5 text-xs text-muted-foreground ${className}`}
      role="status"
      aria-live="polite"
    >
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      <span>{reason}</span>
    </p>
  )
}
