"use client"

import { Check, X } from "lucide-react"
import { checkPasswordRules } from "@/lib/validation"

/**
 * Live password strength indicator.
 * Lightweight — does not change page styling, just renders 5 rules inline.
 */
export function PasswordHints({ password }: { password: string }) {
  const r = checkPasswordRules(password)
  const items: { ok: boolean; label: string }[] = [
    { ok: r.length, label: "At least 8 characters" },
    { ok: r.upper, label: "One uppercase letter" },
    { ok: r.lower, label: "One lowercase letter" },
    { ok: r.number, label: "One number" },
    { ok: r.special, label: "One special character" },
  ]
  return (
    <ul className="mt-1 grid grid-cols-1 gap-1 sm:grid-cols-2">
      {items.map((it) => (
        <li
          key={it.label}
          className={`flex items-center gap-1.5 text-[11px] transition-colors ${
            it.ok ? "text-green-600 dark:text-green-400" : "text-muted-foreground"
          }`}
        >
          {it.ok ? (
            <Check className="h-3 w-3 shrink-0" />
          ) : (
            <X className="h-3 w-3 shrink-0" />
          )}
          <span>{it.label}</span>
        </li>
      ))}
    </ul>
  )
}
