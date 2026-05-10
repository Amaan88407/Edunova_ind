/**
 * Centralized form validation + sanitization utilities.
 * Used across signup/login/onboarding/profile/booking forms.
 *
 * Conventions:
 *  - Every validator returns `null` when the value is valid,
 *    otherwise returns a short user-facing error string.
 *  - Sanitizers return a cleaned-up value (trimmed, lowercased, etc.).
 */

// ---------- sanitizers ----------

export const sanitizeText = (v: string): string =>
  (v ?? "").replace(/\s+/g, " ").trim()

export const sanitizeMultiline = (v: string): string =>
  (v ?? "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim()

export const sanitizeEmail = (v: string): string =>
  (v ?? "").trim().toLowerCase()

export const sanitizeDigits = (v: string): string =>
  (v ?? "").replace(/\D+/g, "")

/** Strips obvious script/HTML injection while preserving normal punctuation. */
export const stripUnsafe = (v: string): string =>
  (v ?? "")
    .replace(/<\s*\/?\s*script[^>]*>/gi, "")
    .replace(/<\s*\/?\s*iframe[^>]*>/gi, "")
    .replace(/\bjavascript\s*:/gi, "")
    .replace(/\bon[a-z]+\s*=\s*"[^"]*"/gi, "")
    .replace(/\bon[a-z]+\s*=\s*'[^']*'/gi, "")

// ---------- validators ----------

const EMAIL_RE =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/

export function validateEmail(raw: string): string | null {
  const v = sanitizeEmail(raw)
  if (!v) return "Email is required."
  if (v.length > 254) return "Email is too long."
  if (!EMAIL_RE.test(v)) return "Please enter a valid email (e.g. you@example.com)."
  // require a TLD of at least 2 letters
  const tld = v.split(".").pop() || ""
  if (tld.length < 2 || !/^[a-z]{2,}$/i.test(tld)) return "Email domain looks incomplete."
  return null
}

export interface PasswordCheck {
  length: boolean
  upper: boolean
  lower: boolean
  number: boolean
  special: boolean
}

export function checkPasswordRules(pw: string): PasswordCheck {
  const v = pw ?? ""
  return {
    length: v.length >= 8,
    upper: /[A-Z]/.test(v),
    lower: /[a-z]/.test(v),
    number: /[0-9]/.test(v),
    special: /[^A-Za-z0-9]/.test(v),
  }
}

export function validatePassword(pw: string): string | null {
  const r = checkPasswordRules(pw)
  if (!r.length) return "Password must be at least 8 characters."
  if (!r.upper) return "Password must include an uppercase letter."
  if (!r.lower) return "Password must include a lowercase letter."
  if (!r.number) return "Password must include a number."
  if (!r.special) return "Password must include a special character."
  return null
}

export function validateName(raw: string): string | null {
  const v = sanitizeText(raw)
  if (!v) return "Name is required."
  if (v.length < 2) return "Name must be at least 2 characters."
  if (v.length > 50) return "Name must be 50 characters or fewer."
  if (!/^[A-Za-z][A-Za-z .'-]*$/.test(v))
    return "Use letters, spaces, hyphens or apostrophes only."
  // reject the same character repeated (e.g. xxxxxxxx)
  if (/^(.)\1{4,}$/.test(v.replace(/\s/g, ""))) return "Please enter a real name."
  return null
}

/** Country dial code -> expected national digit count. */
const PHONE_LENGTHS: Record<string, number | number[]> = {
  "+91": 10, // India
  "+1": 10, // US/Canada
  "+44": 10, // UK (national, no leading 0)
  "+61": 9, // Australia
  "+971": 9, // UAE
  "+65": 8, // Singapore
  "+81": [10, 11], // Japan
  "+49": [10, 11], // Germany
  "+33": 9, // France
  "+86": 11, // China
}

export function validatePhone(raw: string, dialCode = "+91"): string | null {
  const digits = sanitizeDigits(raw)
  if (!digits) return "Phone number is required."
  if (!/^\d+$/.test(digits)) return "Phone number must contain only digits."
  const expected = PHONE_LENGTHS[dialCode] ?? 10
  const lens = Array.isArray(expected) ? expected : [expected]
  if (!lens.includes(digits.length))
    return `Phone number must be ${lens.join(" or ")} digits for ${dialCode}.`
  if (/^(\d)\1+$/.test(digits)) return "Please enter a real phone number."
  if (digits.startsWith("0")) return "Do not include the leading 0."
  return null
}

export function validateSubject(raw: string): string | null {
  const v = sanitizeText(raw)
  if (!v) return "This field is required."
  if (v.length < 2) return "Must be at least 2 characters."
  if (v.length > 80) return "Must be 80 characters or fewer."
  if (!/[A-Za-z0-9]/.test(v)) return "Must contain letters or numbers."
  return null
}

export function validateSubjectList(raw: string): string | null {
  const v = sanitizeText(raw)
  if (!v) return "Please add at least one subject or skill."
  const items = v
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
  if (items.length === 0) return "Please add at least one subject or skill."
  for (const item of items) {
    const err = validateSubject(item)
    if (err) return `"${item}": ${err}`
  }
  return null
}

export function validatePrice(
  raw: string | number,
  opts: { min?: number; max?: number } = {}
): string | null {
  const min = opts.min ?? 1
  const max = opts.max ?? 100000
  if (raw === "" || raw === null || raw === undefined) return "Price is required."
  const s = String(raw).trim()
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return "Enter a valid number (max 2 decimals)."
  const n = Number(s)
  if (!Number.isFinite(n)) return "Enter a valid number."
  if (n < min) return `Must be at least ₹${min}.`
  if (n > max) return `Must be at most ₹${max}.`
  return null
}

export function validateBio(
  raw: string,
  opts: { min?: number; max?: number } = {}
): string | null {
  const min = opts.min ?? 30
  const max = opts.max ?? 1000
  const v = sanitizeMultiline(raw)
  if (!v) return "Please write a short bio."
  if (v.length < min) return `Bio must be at least ${min} characters.`
  if (v.length > max) return `Bio must be ${max} characters or fewer.`
  return null
}

export function validateAddress(raw: string): string | null {
  const v = sanitizeText(raw)
  if (!v) return "Address is required."
  if (v.length < 10) return "Please enter a complete address."
  if (v.length > 250) return "Address is too long."
  if (!/[A-Za-z0-9]/.test(v)) return "Address must include letters or numbers."
  return null
}

export function validateUrl(raw: string): string | null {
  const v = (raw ?? "").trim()
  if (!v) return "Link is required."
  try {
    const u = new URL(v)
    if (u.protocol !== "http:" && u.protocol !== "https:")
      return "Link must start with http:// or https://."
    return null
  } catch {
    return "Please enter a valid URL."
  }
}

export function validateCity(raw: string): string | null {
  const v = sanitizeText(raw)
  if (!v) return "City is required."
  if (v.length < 2) return "City must be at least 2 characters."
  if (v.length > 80) return "City is too long."
  return null
}

export function validateExperience(raw: string): string | null {
  const v = sanitizeText(raw)
  if (!v) return "Experience is required."
  const num = parseFloat(v)
  if (!Number.isFinite(num) || num < 0 || num > 80) return "Enter a valid number of years."
  return null
}

export function validateEducation(raw: string): string | null {
  const v = sanitizeText(raw)
  if (!v) return "Education is required."
  if (v.length < 2) return "Please enter your education."
  if (v.length > 200) return "Education is too long."
  return null
}

// ---------- file validation ----------

export const ALLOWED_DOC_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]

export const MAX_DOC_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB

export function validateDocFile(file: File | null | undefined): string | null {
  if (!file) return "Please select a file."
  if (!ALLOWED_DOC_TYPES.includes(file.type))
    return "Only JPG, PNG, WEBP or PDF files are allowed."
  if (file.size > MAX_DOC_SIZE_BYTES)
    return `File must be ${MAX_DOC_SIZE_BYTES / 1024 / 1024} MB or smaller.`
  if (file.size === 0) return "File is empty."
  return null
}

// ---------- helpers ----------

/** Focus the first element matching one of the given selectors. */
export function focusFirst(selectors: string[]) {
  if (typeof document === "undefined") return
  for (const sel of selectors) {
    const el = document.querySelector(sel) as HTMLElement | null
    if (el) {
      el.focus()
      el.scrollIntoView?.({ behavior: "smooth", block: "center" })
      return
    }
  }
}

/**
 * Ask the server whether an email and/or phone number is still available
 * for signup. Returns `{ emailAvailable?, phoneAvailable? }` — undefined
 * when not asked. Fails open (returns true) on network/server errors so
 * we never block legitimate signups; the canonical guard is the unique
 * constraint at the DB layer.
 */
export async function checkAvailability(input: { email?: string; phone?: string }): Promise<{
  emailAvailable?: boolean
  phoneAvailable?: boolean
  emailOrphan?: boolean
}> {
  try {
    const res = await fetch("/api/check-availability", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    })
    if (!res.ok) return {}
    const json = await res.json()
    return {
      emailAvailable: json.emailAvailable,
      phoneAvailable: json.phoneAvailable,
      emailOrphan: json.emailOrphan,
    }
  } catch {
    return {}
  }
}

/**
 * Ask the server to remove an orphaned auth.users row whose profile row
 * no longer exists. Used to recover emails that were manually deleted
 * from the `profiles` table but still appear "already registered".
 * Resolves to true only if the orphan was successfully cleared.
 */
export async function reclaimOrphanEmail(email: string): Promise<boolean> {
  try {
    const res = await fetch("/api/auth/reclaim-orphan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    })
    if (!res.ok) return false
    const json = await res.json()
    return Boolean(json.reclaimed)
  } catch {
    return false
  }
}
