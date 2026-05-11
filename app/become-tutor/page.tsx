"use client"

import { useAuth } from "@/context/auth-context"
import { useRouter } from "next/navigation"
import { useEffect, useState, useRef } from "react"
import { createClient } from "@/utils/supabase/client"
import { BookOpen, MapPin, IndianRupee, Loader2, ArrowRight, ArrowLeft, CheckCircle2 } from "lucide-react"
import { CityDropdown } from "@/components/city-dropdown"
import { toast } from "sonner"
import {
  validateCity,
  validateEducation,
  validateBio,
  validateSubjectList,
  validateExperience,
  validatePrice,
  sanitizeText,
  sanitizeMultiline,
  stripUnsafe,
} from "@/lib/validation"
import {
  RequiredMark,
  FieldHint,
  CharCounter,
  DisabledReason,
} from "@/components/form-helpers"

const supabase = createClient()

export default function BecomeTutorPage() {
  const { user, isLoggedIn, isLoading: isAuthLoading, updateUser } = useAuth()
  const router = useRouter()
  
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const isSubmittingRef = useRef(false)

  // Step 1: Basic Info
  const [city, setCity] = useState("")
  const [languages, setLanguages] = useState("")
  const [bio, setBio] = useState("")
  const [education, setEducation] = useState("")

  // Step 2: Skills & Experience
  const [subjects, setSubjects] = useState("")
  const [experience, setExperience] = useState("")
  const [certifications, setCertifications] = useState("")

  // Step 3: Teaching Details
  const [fee, setFee] = useState("")
  const [feeTouched, setFeeTouched] = useState(false)
  const [teachingMode, setTeachingMode] = useState("Online")

  useEffect(() => {
    if (!isAuthLoading && !isLoggedIn) {
      router.replace("/login-teacher?redirect=/become-tutor")
    } else if (user?.isTutor) {
      router.replace("/tutor-dashboard")
    }
    
    if (user?.city && !city) {
      setCity(user.city)
    }
  }, [isAuthLoading, isLoggedIn, user, router, city])

  const validateStep1 = () =>
    !validateCity(city) &&
    !validateSubjectList(languages) &&
    !validateBio(bio, { min: 30, max: 1000 }) &&
    !validateEducation(education)
  const validateStep2 = () => !validateSubjectList(subjects) && !validateExperience(experience)
  const validateStep3 = () => !validatePrice(fee, { min: 50, max: 50000 }) && !!teachingMode

  // First unmet requirement per step — used to explain why Continue/Submit is disabled.
  const step1Reason =
    validateCity(city) ||
    validateSubjectList(languages) ||
    validateBio(bio, { min: 30, max: 1000 }) ||
    validateEducation(education) ||
    null
  const step2Reason =
    validateSubjectList(subjects) || validateExperience(experience) || null
  const step3Reason =
    validatePrice(fee, { min: 50, max: 50000 }) ||
    (!teachingMode ? "Please choose a teaching mode." : null) ||
    null

  const goToNextStep = () => {
    if (step === 1) {
      const errs = [validateCity(city), validateSubjectList(languages), validateBio(bio, { min: 30, max: 1000 }), validateEducation(education)].filter(Boolean) as string[]
      if (errs.length) { toast.error(errs[0]); return }
    } else if (step === 2) {
      const errs = [validateSubjectList(subjects), validateExperience(experience)].filter(Boolean) as string[]
      if (errs.length) { toast.error(errs[0]); return }
    }
    setStep((s) => Math.min(s + 1, 3))
  }
  const goToPrevStep = () => setStep((s) => Math.max(s - 1, 1))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // CRITICAL GUARD: Even if state is out of sync, prevent concurrent submissions with ref
    if (isSubmittingRef.current || loading) {
      console.warn("⚠️ Submit already in progress - blocking duplicate submission request")
      return
    }

    // Explicit pricing-step validation — block submit if rate is empty / invalid
    const priceErr = validatePrice(fee, { min: 50, max: 50000 })
    if (priceErr) {
      setFeeTouched(true)
      toast.error(priceErr)
      return
    }
    
    // Set both ref and state for maximum protection
    isSubmittingRef.current = true
    setLoading(true)
    
    try {
      // Validate user exists (use already loaded user, do NOT call getUser)
      if (!user?.id) {
        throw new Error("User session not found. Please log in again.")
      }

      // Build form data (sanitized)
      const subjectsArray = subjects
        .split(",")
        .map(s => sanitizeText(stripUnsafe(s)))
        .filter(Boolean)
      
      const languagesArray = languages
        .split(",")
        .map(l => sanitizeText(stripUnsafe(l)))
        .filter(Boolean)
      
      const safeBio = sanitizeMultiline(stripUnsafe(bio))
      const safeEducation = sanitizeText(stripUnsafe(education))
      const safeCerts = sanitizeText(stripUnsafe(certifications))
      const safeCity = sanitizeText(city)
      const safeExperience = sanitizeText(experience)

      const enhancedDescription = `${safeBio}\n\nTeaching Mode: ${teachingMode}\nLanguages: ${languagesArray.join(", ")}\nEducation: ${safeEducation}\nCertifications: ${safeCerts || "None"}`

      // SINGLE database operation
      const tutorPayload = {
        user_id: user.id,
        name: user.name || "Provider",
        subjects_or_skills: subjectsArray.length > 0 ? subjectsArray : ["Mathematics"],
        city: safeCity || user.city || "Mumbai",
        hourly_rate: Number(fee) || 800,
        description: enhancedDescription,
        experience: safeExperience,
        rating: 0,
        review_count: 0,
        verified: false,
        teaching_mode: teachingMode.toLowerCase(),
        languages: languagesArray,
        education: safeEducation,
        certifications: safeCerts,
      }

      console.log("📤 Submitting tutor profile with user_id:", user.id)

      // ONLY ONE SUPABASE CALL - no parallel operations
      const { data, error } = await supabase
        .from("tutors")
        .upsert(tutorPayload, { onConflict: "user_id" })
        .select()
        .single()

      // Check for Supabase errors
      if (error) {
        console.error("❌ Supabase error:", error)
        throw new Error(error.message || "Failed to create provider profile")
      }

      if (!data) {
        throw new Error("No data returned from server. Please try again.")
      }

      // Success state update
      console.log("✅ Provider profile created/updated:", data)
      updateUser({ isTutor: true, tutorData: data })
      
      toast.success("Welcome! Your provider profile has been created.")
      
      // Wait for UI update before redirect
      await new Promise(resolve => setTimeout(resolve, 800))
      router.replace("/tutor-profile")
      
    } catch (err: any) {
      console.error("❌ Form submission error:", err)
      const errorMsg = err?.message || "Failed to submit your application. Please try again."
      toast.error(errorMsg)
      
    } finally {
      // Reset submission flags
      isSubmittingRef.current = false
      setLoading(false)
    }
  }

  if (isAuthLoading || !isLoggedIn) {
    return (
      <div className="flex min-h-[calc(100vh-60px)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="flex min-h-[calc(100vh-60px)] items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-2xl animate-fade-in-up">
        <div className="rounded-2xl border border-border bg-card p-6 shadow-md sm:p-10">
          
          <div className="mb-8 flex flex-col items-center gap-3 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary">
              <BookOpen className="h-6 w-6 text-primary-foreground" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">Become a Provider</h1>
            <p className="text-sm text-muted-foreground">
              Complete your profile in 3 simple steps to start sharing your skills.
            </p>
          </div>

          {/* Progress Indicator */}
          <div className="mb-8 flex items-center justify-between relative">
            <div className="absolute left-0 top-1/2 -z-10 h-1 w-full -translate-y-1/2 bg-muted rounded-full"></div>
            <div className="absolute left-0 top-1/2 -z-10 h-1 -translate-y-1/2 bg-primary rounded-full transition-all duration-300" style={{ width: `${((step - 1) / 2) * 100}%` }}></div>
            
            {[1, 2, 3].map((s) => (
              <div key={s} className={`flex h-8 w-8 items-center justify-center rounded-full border-2 transition-colors duration-300 ${step >= s ? 'border-primary bg-primary text-primary-foreground' : 'border-muted bg-background text-muted-foreground'}`}>
                {step > s ? <CheckCircle2 className="h-5 w-5" /> : s}
              </div>
            ))}
          </div>

          <form onSubmit={(e) => { if (step === 3) { handleSubmit(e) } else { e.preventDefault() } }} className="flex flex-col gap-6">
            
            {/* STEP 1: Basic Info */}
            {step === 1 && (
              <div className="flex flex-col gap-5 animate-in slide-in-from-right-4 fade-in duration-300">
                <h2 className="text-lg font-semibold text-foreground border-b pb-2">Step 1 — Basic Info</h2>
                
                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-foreground">City<RequiredMark /></label>
                    <CityDropdown
                      id="city"
                      value={city}
                      onChange={setCity}
                      placeholder="Where do you live?"
                    />
                    <FieldHint>Required — pick the city closest to where you teach.</FieldHint>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-foreground">Languages Spoken<RequiredMark /></label>
                    <input
                      type="text"
                      required
                      value={languages}
                      onChange={(e) => setLanguages(e.target.value)}
                      maxLength={120}
                      placeholder="English, Hindi (comma separated)"
                      className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-ring/20"
                    />
                    <FieldHint>Comma-separated. At least one language required (max 120 chars).</FieldHint>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-foreground">Highest Education<RequiredMark /></label>
                  <input
                    type="text"
                    required
                    value={education}
                    onChange={(e) => setEducation(e.target.value)}
                    maxLength={200}
                    placeholder="e.g. B.Tech in Computer Science, Delhi University"
                    className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-ring/20"
                  />
                  <FieldHint>Required. Up to 200 characters.</FieldHint>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-foreground">Short Bio / Introduction<RequiredMark /></label>
                  <textarea
                    required
                    rows={4}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    minLength={30}
                    maxLength={1000}
                    placeholder="Tell students about yourself, your teaching philosophy, and what makes your classes unique..."
                    className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-ring/20"
                  />
                  <div className="flex items-center justify-between gap-3">
                    <FieldHint>Minimum 30 characters required so students learn about you.</FieldHint>
                    <CharCounter value={bio} min={30} max={1000} />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: Skills & Experience */}
            {step === 2 && (
              <div className="flex flex-col gap-5 animate-in slide-in-from-right-4 fade-in duration-300">
                <h2 className="text-lg font-semibold text-foreground border-b pb-2">Step 2 — Skills & Experience</h2>
                
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-foreground">Skills / Subjects<RequiredMark /></label>
                  <input
                    type="text"
                    required
                    value={subjects}
                    onChange={(e) => setSubjects(e.target.value)}
                    maxLength={300}
                    placeholder="Math, React.js, Video Editing (comma separated)"
                    className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-ring/20"
                  />
                  <p className="text-xs text-muted-foreground">List everything you are comfortable teaching. At least one required, max 300 chars.</p>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-foreground">Experience (Years)<RequiredMark /></label>
                  <input
                    type="number"
                    required
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                    min={0}
                    max={80}
                    step={1}
                    inputMode="numeric"
                    placeholder="e.g. 3"
                    className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-ring/20"
                  />
                  <FieldHint>Whole number between 0 and 80.</FieldHint>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-foreground">Certifications (Optional)</label>
                  <input
                    type="text"
                    value={certifications}
                    onChange={(e) => setCertifications(e.target.value)}
                    maxLength={300}
                    placeholder="e.g. AWS Certified Developer, IELTS 8.0"
                    className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-ring/20"
                  />
                  <FieldHint>Optional. Up to 300 characters.</FieldHint>
                </div>
              </div>
            )}

            {/* STEP 3: Teaching Details */}
            {step === 3 && (
              <div className="flex flex-col gap-5 animate-in slide-in-from-right-4 fade-in duration-300">
                <h2 className="text-lg font-semibold text-foreground border-b pb-2">Step 3 — Teaching Details</h2>
                
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-foreground">Hourly Rate (₹)<RequiredMark /></label>
                  <div className="relative">
                    <IndianRupee aria-hidden className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="number"
                      required
                      value={fee}
                      onChange={(e) => setFee(e.target.value)}
                      onBlur={() => setFeeTouched(true)}
                      onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault() }}
                      min="50"
                      max="50000"
                      step="1"
                      inputMode="numeric"
                      placeholder="e.g. 800"
                      className="w-full rounded-xl border border-input bg-background py-2.5 pl-10 pr-4 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-ring/20"
                    />
                  </div>
                  {feeTouched && (fee.trim() === "" || Number(fee) <= 0) && (
                    <p className="text-xs text-red-600 dark:text-red-400">Please enter your hourly rate to continue.</p>
                  )}
                  <p className="text-xs text-muted-foreground">Required. Between ₹50 and ₹50,000 — you can update it later.</p>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-foreground">Teaching Mode<RequiredMark /></label>
                  <div className="grid grid-cols-3 gap-3">
                    {["Online", "Offline", "Both"].map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setTeachingMode(mode)}
                        className={`rounded-xl border py-3 text-sm font-medium transition-colors ${teachingMode === mode ? 'border-primary bg-primary/10 text-primary' : 'border-input bg-background text-foreground hover:bg-muted'}`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-4 rounded-xl bg-blue-50/50 p-4 border border-blue-100 dark:bg-blue-950/20 dark:border-blue-900/50">
                  <p className="text-sm text-foreground space-y-2">
                    <strong className="block text-primary">Next Steps after Submission:</strong>
                    1. Your profile will be explicitly marked as <strong className="font-semibold text-amber-600 dark:text-amber-400">Pending Verification</strong>.<br/>
                    2. You will be redirected to your new Provider Profile.<br/>
                    3. Admins will review your details before your listings become publicly visible in search.
                  </p>
                </div>
              </div>
            )}

            {/* Navigation Actions */}
            <div className="mt-4 flex flex-col gap-2">
              {step < 3 && ((step === 1 && step1Reason) || (step === 2 && step2Reason)) && (
                <DisabledReason reason={step === 1 ? step1Reason : step2Reason} />
              )}
              {step === 3 && step3Reason && <DisabledReason reason={step3Reason} />}
              <div className="flex gap-3">
              {step > 1 && (
                <button
                  type="button"
                  onClick={goToPrevStep}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-input bg-background px-4 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted active:scale-[0.98]"
                >
                  <ArrowLeft className="h-4 w-4" /> Back
                </button>
              )}
              
              {step < 3 ? (
                <button
                  type="button"
                  onClick={goToNextStep}
                  disabled={(step === 1 && !validateStep1()) || (step === 2 && !validateStep2())}
                  className="flex flex-[2] items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98] disabled:opacity-50"
                >
                  Continue <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={loading || !validateStep3()}
                  className="flex flex-[2] items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      Submit Application <CheckCircle2 className="h-4 w-4" />
                    </>
                  )}
                </button>
              )}
            </div>
            </div>
          </form>

        </div>
      </div>
    </div>
  )
}

