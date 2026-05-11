"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/context/auth-context"
import { createClient } from "@/utils/supabase/client"
import { toast } from "sonner"
import {
  User,
  MapPin,
  Clock,
  IndianRupee,
  BookOpen,
  Monitor,
  FileText,
  Save,
  Loader2,
  CalendarDays,
  Globe,
  Upload,
  CheckCircle2,
  ChevronLeft,
} from "lucide-react"
import Link from "next/link"
import { RequiredMark, FieldHint, CharCounter } from "@/components/form-helpers"
import { ProfilePhotoUploader } from "@/components/profile-photo-uploader"
import { ShowcaseImagesUploader } from "@/components/showcase-images-uploader"

const supabase = createClient()

const DAYS_OF_WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

export default function CompleteProfilePage() {
  const { user, isLoggedIn, isLoading: isAuthLoading } = useAuth()
  const router = useRouter()
  
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [tutorId, setTutorId] = useState<string | null>(null)

  // Form State
  const [name, setName] = useState("")
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [showcaseImages, setShowcaseImages] = useState<string[]>([])
  const [city, setCity] = useState("")
  const [teachingMode, setTeachingMode] = useState("online")
  
  const [subjects, setSubjects] = useState("")
  const [classesTaught, setClassesTaught] = useState("")
  const [experience, setExperience] = useState("")
  const [description, setDescription] = useState("")
  
  const [hourlyFee, setHourlyFee] = useState("")
  const [monthlyFee, setMonthlyFee] = useState("")
  
  const [daysAvailable, setDaysAvailable] = useState<string[]>([])
  const [timeSlots, setTimeSlots] = useState("")
  
  const [demoClass, setDemoClass] = useState(false)
  const [languages, setLanguages] = useState("")

  useEffect(() => {
    if (!isAuthLoading && !isLoggedIn) {
      router.replace("/login")
    }
  }, [isAuthLoading, isLoggedIn, router])

  useEffect(() => {
    const fetchTutorData = async () => {
      if (user?.id) {
        // Fetch base profile
        setName(user.name || "")
        setCity(user.city || "")
        setPhotoUrl(user.profilePhoto || null)

        // Fetch tutor-specific data
        const { data } = await supabase.from("tutors").select("*").eq("user_id", user.id).maybeSingle()
        if (data) {
          setTutorId(data.id)
          setTeachingMode(data.teaching_mode || "online")
          setSubjects(data.subjects_or_skills?.join(", ") || "")
          setClassesTaught(data.classes_taught?.join(", ") || "")
          setExperience(data.experience?.replace(/[^0-9.]/g, '') || "")
          setDescription(data.description || "")
          setHourlyFee(data.hourly_rate?.toString() || "")
          setMonthlyFee(data.monthly_rate?.toString() || "")
          setDaysAvailable(data.days_available || [])
          setTimeSlots(data.time_slots?.join(", ") || "")
          setDemoClass(data.demo_class || false)
          // Prefer the dedicated languages_spoken column; fall back to the legacy
          // `languages` array so older rows continue to populate the form.
          setLanguages(((data.languages_spoken && data.languages_spoken.length ? data.languages_spoken : data.languages) || []).join(", "))
          setShowcaseImages(Array.isArray(data.showcase_images) ? data.showcase_images : [])
          // If the tutor row missing avatar but profile has one, surface it.
          if (!data.avatar && user.profilePhoto) setPhotoUrl(user.profilePhoto)
          else if (data.avatar) setPhotoUrl(data.avatar)
        }
      }
      setIsLoading(false)
    }
    fetchTutorData()
  }, [user?.id])

  const toggleDay = (day: string) => {
    setDaysAvailable(prev => prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day])
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    setIsSaving(true)

    try {
      // Photo is uploaded immediately by ProfilePhotoUploader and the URL
      // is already saved to both `profiles.avatar` and `tutors.avatar`,
      // so we only need to forward the latest URL for the rest of the
      // payload below.
      const avatarUrl = photoUrl ?? null

      // Update public profile (name + city). Surface errors to the user.
      const { error: profileErr } = await supabase
        .from("profiles")
        .update({ name, city, avatar: avatarUrl })
        .eq("id", user.id)
      if (profileErr) {
        toast.error("Couldn't save profile", { description: profileErr.message })
        return
      }

      // Format arrays safely
      const formattedSubjects = subjects.split(",").map(s => s.trim()).filter(Boolean)
      const formattedClasses = classesTaught.split(",").map(c => c.trim()).filter(Boolean)
      const formattedSlots = timeSlots.split(",").map(t => t.trim()).filter(Boolean)
      const formattedLangs = languages.split(",").map(l => l.trim()).filter(Boolean)

      const tutorPayload: Record<string, any> = {
        user_id: user.id,
        name,
        city,
        avatar: avatarUrl,
        teaching_mode: teachingMode,
        subjects_or_skills: formattedSubjects,
        classes_taught: formattedClasses,
        experience: experience ? `${experience} years` : null,
        description,
        hourly_rate: Number(hourlyFee) || 0,
        monthly_rate: Number(monthlyFee) || 0,
        days_available: daysAvailable,
        time_slots: formattedSlots,
        demo_class: demoClass,
        // Mirror to both columns so legacy code (which reads `languages`)
        // and the new code (which reads `languages_spoken`) stay in sync.
        languages: formattedLangs,
        languages_spoken: formattedLangs,
        showcase_images: showcaseImages,
      }

      let tutorErr: any = null
      let resolvedTutorId = tutorId
      if (tutorId) {
        const res = await supabase.from("tutors").update(tutorPayload).eq("id", tutorId)
        tutorErr = res.error
      } else {
        const res = await supabase.from("tutors").insert(tutorPayload).select("id").maybeSingle()
        tutorErr = res.error
        if (res.data?.id) {
          resolvedTutorId = res.data.id
          setTutorId(res.data.id)
        }
      }
      if (tutorErr) {
        toast.error("Couldn't save tutor profile", { description: tutorErr.message })
        return
      }
      void resolvedTutorId

      setSaveSuccess(true)
      setTimeout(() => {
        setSaveSuccess(false)
        router.push("/tutor-dashboard")
      }, 1500)
    } catch (error) {
      console.error(error)
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading || isAuthLoading) {
    return (
      <div className="flex min-h-[calc(100vh-60px)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="min-h-[calc(100vh-60px)] bg-muted/30 px-4 py-10">
      <div className="mx-auto max-w-4xl">
        <Link href="/tutor-dashboard" className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
          <ChevronLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
        
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Complete Your Profile</h1>
          <p className="text-muted-foreground mt-2">Finish setting up your professional profile to start attracting students.</p>
        </div>

        <form onSubmit={handleSave} className="space-y-8">
          
          {/* 1. Basic Information */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8 animate-fade-in-up">
            <h2 className="text-lg font-bold text-foreground mb-6 flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs text-primary">1</span>
              Basic Information
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-2 block text-sm font-medium text-foreground text-center">Profile Photo</label>
                <div className="flex justify-center">
                  <ProfilePhotoUploader
                    userId={user!.id}
                    userName={name || user?.name || "Tutor"}
                    currentUrl={photoUrl}
                    size={112}
                    syncTutorRow
                    onChange={(url) => setPhotoUrl(url)}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-foreground">Full Name<RequiredMark /></label>
                <div className="relative">
                  <User aria-hidden className="pointer-events-none absolute left-3 top-3 z-10 h-4 w-4 text-muted-foreground" />
                  <input required type="text" value={name || ""} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-input bg-background py-2.5 pl-10 pr-4 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-ring/20" />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-foreground">City<RequiredMark /></label>
                <div className="relative">
                  <MapPin aria-hidden className="pointer-events-none absolute left-3 top-3 z-10 h-4 w-4 text-muted-foreground" />
                  <input required type="text" value={city || ""} onChange={(e) => setCity(e.target.value)} className="w-full rounded-xl border border-input bg-background py-2.5 pl-10 pr-4 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-ring/20" />
                </div>
              </div>

              <div className="sm:col-span-2 flex flex-col gap-2">
                <label className="text-sm font-medium text-foreground">Teaching Mode<RequiredMark /></label>
                <div className="relative">
                  <Monitor aria-hidden className="pointer-events-none absolute left-3 top-3 z-10 h-4 w-4 text-muted-foreground" />
                  <select value={teachingMode} onChange={(e) => setTeachingMode(e.target.value)} className="w-full appearance-none rounded-xl border border-input bg-background py-2.5 pl-10 pr-4 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-ring/20">
                    <option value="online">Online only</option>
                    <option value="offline">Offline / In-person</option>
                    <option value="both">Both Online & Offline</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Teaching Details */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8 animate-fade-in-up animation-delay-100">
            <h2 className="text-lg font-bold text-foreground mb-6 flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs text-primary">2</span>
              Teaching Details
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="sm:col-span-2 flex flex-col gap-2">
                <label className="text-sm font-medium text-foreground">Subjects / Skills Taught<RequiredMark /></label>
                <div className="relative">
                  <BookOpen aria-hidden className="pointer-events-none absolute left-3 top-3 z-10 h-4 w-4 text-muted-foreground" />
                  <input required type="text" value={subjects || ""} onChange={(e) => setSubjects(e.target.value)} placeholder="e.g. Mathematics, Physics, React" className="w-full rounded-xl border border-input bg-background py-2.5 pl-10 pr-4 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-ring/20" />
                </div>
                <p className="text-xs text-muted-foreground">Separate multiple subjects with commas.</p>
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-foreground">Classes / Grades Taught (Optional)</label>
                <input type="text" value={classesTaught || ""} onChange={(e) => setClassesTaught(e.target.value)} placeholder="e.g. 10th, 12th, College" className="w-full rounded-xl border border-input bg-background py-2.5 px-4 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-ring/20" />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-foreground">Total Experience (Years)<RequiredMark /></label>
                <input required type="number" min="0" value={experience || ""} onChange={(e) => setExperience(e.target.value)} className="w-full rounded-xl border border-input bg-background py-2.5 px-4 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-ring/20" />
              </div>

              <div className="sm:col-span-2 flex flex-col gap-2">
                <label className="text-sm font-medium text-foreground">Professional Description / Bio<RequiredMark /></label>
                <textarea required rows={4} minLength={30} maxLength={1000} value={description || ""} onChange={(e) => setDescription(e.target.value)} placeholder="Describe your teaching methodology, achievements, and why students should choose you..." className="w-full rounded-xl border border-input bg-background py-2.5 px-4 text-sm leading-relaxed text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-ring/20" />
                <div className="flex items-center justify-between gap-3">
                  <FieldHint>Minimum 30 characters required so parents understand your style.</FieldHint>
                  <CharCounter value={description || ""} min={30} max={1000} />
                </div>
              </div>
            </div>
          </div>

          {/* 3. Pricing */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8 animate-fade-in-up animation-delay-200">
            <h2 className="text-lg font-bold text-foreground mb-6 flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs text-primary">3</span>
              Pricing
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-foreground">Hourly Fee (₹)<RequiredMark /></label>
                <div className="relative">
                  <IndianRupee aria-hidden className="pointer-events-none absolute left-3 top-3 z-10 h-4 w-4 text-muted-foreground" />
                  <input required type="number" min="0" value={hourlyFee || ""} onChange={(e) => setHourlyFee(e.target.value)} className="w-full rounded-xl border border-input bg-background py-2.5 pl-10 pr-4 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-ring/20" />
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-foreground">Monthly Fee (₹) [Optional]</label>
                <div className="relative">
                  <IndianRupee aria-hidden className="pointer-events-none absolute left-3 top-3 z-10 h-4 w-4 text-muted-foreground" />
                  <input type="number" min="0" value={monthlyFee || ""} onChange={(e) => setMonthlyFee(e.target.value)} className="w-full rounded-xl border border-input bg-background py-2.5 pl-10 pr-4 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-ring/20" />
                </div>
              </div>
            </div>
          </div>

          {/* 4. Availability */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8 animate-fade-in-up animation-delay-300">
            <h2 className="text-lg font-bold text-foreground mb-6 flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs text-primary">4</span>
              Availability
            </h2>
            <div className="grid grid-cols-1 gap-6">
              <div className="flex flex-col gap-3">
                <label className="text-sm font-medium text-foreground">Days Available<RequiredMark /></label>
                <div className="flex flex-wrap gap-2">
                  {DAYS_OF_WEEK.map(day => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDay(day)}
                      className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors border ${daysAvailable.includes(day) ? "bg-primary text-primary-foreground border-primary" : "bg-card text-muted-foreground border-border hover:border-primary/50"}`}
                    >
                      {day}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-foreground">Time Slots Taught</label>
                <div className="relative">
                  <Clock aria-hidden className="pointer-events-none absolute left-3 top-3 z-10 h-4 w-4 text-muted-foreground" />
                  <input type="text" value={timeSlots || ""} onChange={(e) => setTimeSlots(e.target.value)} placeholder="e.g. 4 PM - 6 PM, Morning sessions" className="w-full rounded-xl border border-input bg-background py-2.5 pl-10 pr-4 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-ring/20" />
                </div>
                <p className="text-xs text-muted-foreground">Separate multiple slots with commas.</p>
              </div>
            </div>
          </div>

          {/* 5. Optional */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8 animate-fade-in-up animation-delay-400">
            <h2 className="text-lg font-bold text-foreground mb-6 flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs text-primary">5</span>
              Additional Offerings (Optional)
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="flex items-center gap-4 border border-border rounded-xl p-4">
                <input type="checkbox" id="demoClass" checked={demoClass} onChange={(e) => setDemoClass(e.target.checked)} className="h-5 w-5 rounded border-muted text-primary focus:ring-primary" />
                <label htmlFor="demoClass" className="flex flex-col cursor-pointer">
                  <span className="text-sm font-medium text-foreground">Offer Free Demo Class</span>
                  <span className="text-xs text-muted-foreground">Show students you provide a trial session.</span>
                </label>
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-foreground">Languages Spoken<RequiredMark /></label>
                <div className="relative">
                  <Globe aria-hidden className="pointer-events-none absolute left-3 top-3 z-10 h-4 w-4 text-muted-foreground" />
                  <input type="text" value={languages || ""} onChange={(e) => setLanguages(e.target.value)} placeholder="e.g. English, Hindi, Spanish" className="w-full rounded-xl border border-input bg-background py-2.5 pl-10 pr-4 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-ring/20" />
                </div>
              </div>
            </div>
          </div>

          {/* 6. Skill Showcase */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8 animate-fade-in-up animation-delay-500">
            <h2 className="text-lg font-bold text-foreground mb-2 flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs text-primary">6</span>
              Skill Showcase (Optional)
            </h2>
            <p className="mb-5 text-sm text-muted-foreground">
              Showcase your teaching setup, certificates, achievements, artwork, or any photos that demonstrate your expertise. These will be visible on your public profile.
            </p>
            <ShowcaseImagesUploader
              userId={user!.id}
              tutorId={tutorId}
              value={showcaseImages}
              onChange={setShowcaseImages}
            />
          </div>

          <div className="flex items-center justify-end gap-4 border-t border-border pt-6">
            {saveSuccess && (
              <span className="flex items-center gap-2 text-sm font-medium text-green-600 dark:text-green-400">
                <CheckCircle2 className="h-5 w-5" />
                Profile Updated!
              </span>
            )}
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center justify-center rounded-xl bg-primary px-8 py-3 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:bg-primary/90 hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0 disabled:pointer-events-none disabled:opacity-50"
            >
              {isSaving ? (
                <><Loader2 className="h-5 w-5 animate-spin mr-2" /> Saving Profile...</>
              ) : (
                <><Save className="h-5 w-5 mr-2" /> Save & Complete Profile</>
              )}
            </button>
          </div>

        </form>
      </div>
    </div>
  )
}
