"use client"

import { useState, Suspense, useEffect } from "react"
import Link from "next/link"
import { useSearchParams, useRouter } from "next/navigation"
import { useAuth } from "@/context/auth-context"
import { Eye, EyeOff, GraduationCap, Loader2, ShieldCheck } from "lucide-react"
import { CityDropdown } from "@/components/city-dropdown"
import { toast } from "sonner"
import {
  validateEmail,
  validateName,
  validatePassword,
  validatePhone,
  validateCity,
  sanitizeEmail,
  sanitizeText,
  sanitizeDigits,
  focusFirst,
  checkAvailability,
  reclaimOrphanEmail,
} from "@/lib/validation"
import { useCooldown, formatCooldown } from "@/lib/auth-errors"
import { PasswordHints } from "@/components/password-hints"
import { RequiredMark, FieldHint, DisabledReason } from "@/components/form-helpers"

interface FormErrors {
  name?: string
  phone?: string
  city?: string
  email?: string
  password?: string
}

function SignupParentContent() {
  const { signup } = useAuth()
  const searchParams = useSearchParams()
  const router = useRouter()
  const redirectTo = searchParams.get("redirect") || undefined
  const accountRole = searchParams.get("role") === "teacher" ? "teacher" : "parent"
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [city, setCity] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [serverError, setServerError] = useState("")
  const [errors, setErrors] = useState<FormErrors>({})
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const { user, isLoggedIn, isLoading: isAuthLoading } = useAuth()
  const [cooldown, startCooldown] = useCooldown()

  useEffect(() => {
    if (!loading && !isAuthLoading && isLoggedIn && user?.role) {
      if (user.isTutor) {
        router.replace(redirectTo || "/tutor-dashboard")
      } else if (user.role === "teacher" || (user.role as string) === "tutor" || (user.role as string) === "provider") {
        router.replace(redirectTo || "/become-tutor")
      } else {
        router.replace(redirectTo || "/dashboard-parent")
      }
    }
  }, [loading, user, isLoggedIn, isAuthLoading, router, redirectTo])

  function validate(): FormErrors {
    const errs: FormErrors = {}
    const nameErr = validateName(name)
    if (nameErr) errs.name = nameErr
    const phoneErr = validatePhone(phone, "+91")
    if (phoneErr) errs.phone = phoneErr
    const cityErr = validateCity(city)
    if (cityErr) errs.city = cityErr
    const emailErr = validateEmail(email)
    if (emailErr) errs.email = emailErr
    const pwErr = validatePassword(password)
    if (pwErr) errs.password = pwErr
    return errs
  }

  const errsNow = validate()
  const isValid = Object.keys(errsNow).length === 0

  function handleBlur(field: string) {
    setTouched((prev) => ({ ...prev, [field]: true }))
    setErrors((prev) => ({ ...prev, [field]: validate()[field as keyof FormErrors] }))

    if (field === "email") {
      const emailErr = validateEmail(email)
      if (!emailErr) {
        const cleanEmail = sanitizeEmail(email)
        checkAvailability({ email: cleanEmail }).then((res) => {
          if (res.emailAvailable === false && sanitizeEmail(email) === cleanEmail) {
            setErrors((prev) => ({ ...prev, email: "This email is already registered. Please log in instead." }))
          }
        })
      }
    } else if (field === "phone") {
      const phoneErr = validatePhone(phone, "+91")
      if (!phoneErr) {
        const cleanPhone = sanitizeDigits(phone)
        checkAvailability({ phone: cleanPhone }).then((res) => {
          if (res.phoneAvailable === false && sanitizeDigits(phone) === cleanPhone) {
            setErrors((prev) => ({ ...prev, phone: "Phone number already linked to another account." }))
          }
        })
      }
    }
  }

  function clearError(field: string) {
    if (touched[field]) setErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (loading || cooldown > 0) return
    const errs = validate()
    setErrors(errs)
    setTouched({ name: true, phone: true, city: true, email: true, password: true })
    if (Object.keys(errs).length > 0) {
      focusFirst(["#name", "#phone", "#city", "#email", "#password"].filter((s) => errs[s.slice(1) as keyof FormErrors]))
      return
    }

    const cleanEmail = sanitizeEmail(email)
    const cleanPhone = sanitizeDigits(phone)

    // Pre-flight duplicate check.
    const avail = await checkAvailability({ email: cleanEmail, phone: cleanPhone })
    const dupErrs: FormErrors = {}
    if (avail.emailAvailable === false) {
      if (avail.emailOrphan) {
        const reclaimed = await reclaimOrphanEmail(cleanEmail)
        if (!reclaimed) {
          dupErrs.email = "This email is already registered."
        }
      } else {
        dupErrs.email = "This email is already registered."
      }
    }
    if (avail.phoneAvailable === false) dupErrs.phone = "This phone number is already registered."
    if (Object.keys(dupErrs).length > 0) {
      setErrors((prev) => ({ ...prev, ...dupErrs }))
      focusFirst([dupErrs.email ? "#email" : "", dupErrs.phone ? "#phone" : ""].filter(Boolean))
      return
    }

    try {
      setLoading(true)
      setServerError("")

      const { error, errorKind, retryAfterSeconds, needsEmailVerification, redirectPath } = await signup(cleanEmail, password, accountRole, {
        name: sanitizeText(name),
        phone: cleanPhone,
        city: sanitizeText(city)
      })

      if (error) {
        const lower = error.toLowerCase()
        if (lower.includes("email") && lower.includes("register")) {
          setErrors((prev) => ({ ...prev, email: error }))
          focusFirst(["#email"])
        } else if (lower.includes("phone")) {
          setErrors((prev) => ({ ...prev, phone: error }))
          focusFirst(["#phone"])
        }
        if (errorKind === "rate_limit" && retryAfterSeconds) {
          startCooldown(retryAfterSeconds)
        }
        setServerError(error)
        toast.error("Signup failed", { description: error })
        setLoading(false)
        return
      }

      if (needsEmailVerification) {
        toast.success("Signup successful", {
          description: "Please check your email to verify your account.",
        })
      } else {
        toast.success("Signup successful")
      }

      if (accountRole === "parent") {
        fetch("/api/events/parent-signed-up", { method: "POST" }).catch(() => {})
      }
      
      // Delay to ensure @supabase/ssr writes the cookie before routing
      await new Promise((resolve) => setTimeout(resolve, 300))
      
      setLoading(false)
      router.refresh()

      if (needsEmailVerification) {
        router.replace(redirectTo ? `/login-parent?redirect=${encodeURIComponent(redirectTo)}` : "/login-parent")
      } else {
        router.replace(redirectTo || redirectPath || "/dashboard-parent")
      }
    } catch (err: any) {
      console.error("Signup error in UI:", err)
      const errMessage = err.message || "An unexpected error occurred"
      setServerError(errMessage)
      toast.error("Signup failed", { description: errMessage })
      setLoading(false)
    }
  }

  const inputClass = (field: string) =>
    `rounded-xl border bg-background px-4 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:ring-2 ${
      touched[field] && errors[field as keyof FormErrors]
        ? "border-destructive focus:border-destructive focus:ring-destructive/20"
        : "border-input focus:border-primary focus:ring-ring/20"
    }`

  return (
    <div className="flex min-h-[calc(100vh-60px)] items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md animate-fade-in-up">
        <div className="rounded-2xl border border-border bg-card p-6 shadow-md sm:p-8">
          <div className="mb-6 flex flex-col items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary">
              <GraduationCap className="h-6 w-6 text-primary-foreground" />
            </div>
            <h1 className="text-xl font-bold text-foreground md:text-2xl">
              Create an Account
            </h1>
            <p className="text-sm text-muted-foreground">
              Find and book skilled people for lessons or services near you
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {serverError && (
              <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive animate-in fade-in zoom-in-95">
                {serverError}
              </div>
            )}
            
            <div className="flex flex-col gap-1.5">
              <label htmlFor="name" className="text-sm font-medium text-foreground">Full Name<RequiredMark /></label>
              <input
                id="name" type="text" required value={name}
                onChange={(e) => { setName(e.target.value); clearError("name") }}
                onBlur={() => handleBlur("name")}
                maxLength={50}
                autoComplete="name"
                placeholder="Enter your full name"
                className={inputClass("name")}
              />
              {touched.name && errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="phone" className="text-sm font-medium text-foreground">Phone Number<RequiredMark /></label>
              <div className="flex items-center gap-2">
                <span className="flex items-center rounded-xl border border-input bg-muted px-3 py-2.5 text-sm text-muted-foreground">+91</span>
                <input
                  id="phone" type="tel" required value={phone}
                  onChange={(e) => { setPhone(e.target.value.replace(/\D/g, "").slice(0, 10)); clearError("phone") }}
                  onBlur={() => handleBlur("phone")}
                  inputMode="numeric"
                  maxLength={10}
                  autoComplete="tel"
                  placeholder="Enter phone number"
                  className={`flex-1 ${inputClass("phone")}`}
                />
              </div>
              {touched.phone && errors.phone && <p className="text-xs text-destructive">{errors.phone}</p>}
              {!errors.phone && <FieldHint>Required — 10 digits, no spaces or country code.</FieldHint>}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="city" className="text-sm font-medium text-foreground">City<RequiredMark /></label>
              <CityDropdown
                id="city" value={city}
                onChange={(v) => { setCity(v); clearError("city") }}
                placeholder="Select your city"
                hasError={!!touched.city && !!errors.city}
              />
              {touched.city && errors.city && <p className="text-xs text-destructive">{errors.city}</p>}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="email" className="text-sm font-medium text-foreground">Email<RequiredMark /></label>
              <input
                id="email" type="email" required value={email}
                onChange={(e) => { setEmail(e.target.value); clearError("email") }}
                onBlur={() => handleBlur("email")}
                maxLength={254}
                autoComplete="email"
                placeholder="Enter your email"
                className={inputClass("email")}
              />
              {touched.email && errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
              {!errors.email && <FieldHint>Required. We&apos;ll send a verification link here.</FieldHint>}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="password" className="text-sm font-medium text-foreground">Password<RequiredMark /></label>
              <div className="relative">
                <input
                  id="password" type={showPassword ? "text" : "password"} required value={password}
                  onChange={(e) => { setPassword(e.target.value); clearError("password") }}
                  onBlur={() => handleBlur("password")}
                  autoComplete="new-password"
                  maxLength={128}
                  placeholder="Create a strong password"
                  className={`w-full pr-10 ${inputClass("password")}`}
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                  aria-label={showPassword ? "Hide password" : "Show password"}>
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {touched.password && errors.password && <p className="text-xs text-destructive">{errors.password}</p>}
              <FieldHint>At least 8 characters with uppercase, lowercase, number and special character.</FieldHint>
              {password && <PasswordHints password={password} />}
            </div>

            <DisabledReason
              reason={
                !isValid
                  ? errsNow.name ||
                    errsNow.phone ||
                    errsNow.city ||
                    errsNow.email ||
                    errsNow.password ||
                    null
                  : null
              }
            />

            <button type="submit" disabled={!isValid || loading || cooldown > 0}
              className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-md active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50">
              {(loading || isAuthLoading) && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Creating account..." : cooldown > 0 ? `Try again in ${formatCooldown(cooldown)}` : "Create Account"}
            </button>
          </form>

          <div className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Your data is encrypted and secure</span>
          </div>

          <div className="mt-4 flex flex-col items-center gap-2 text-sm">
            <p className="text-muted-foreground">
              Already have an account?{" "}
              <Link href={redirectTo ? `/login-parent?redirect=${encodeURIComponent(redirectTo)}` : "/login-parent"}
                className="font-medium text-primary transition-colors hover:text-primary/80 hover:underline">Log in</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function SignupParentPage() {
  return (
    <Suspense fallback={<div className="flex min-h-[calc(100vh-60px)] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}>
      <SignupParentContent />
    </Suspense>
  )
}
