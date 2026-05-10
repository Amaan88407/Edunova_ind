"use client"

import { useAuth } from "@/context/auth-context"
import { createClient } from "@/utils/supabase/client"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import Link from "next/link"
import { TutorAvatar } from "@/components/tutor-avatar"
import { ProfilePhotoUploader } from "@/components/profile-photo-uploader"
import {


  MapPin,
  Clock,
  IndianRupee,
  Star,
  ShieldCheck,
  Award,
  Flame,
  Wifi,
  WifiOff,
  Edit3,
  Loader2,
  ArrowLeft,
  ChevronRight,
  TrendingUp,
  Users,
  BookOpen
} from "lucide-react"

const supabase = createClient()

export default function TutorProfilePage() {
  const { user, isLoggedIn, isLoading: isAuthLoading, updateUser } = useAuth()
  const router = useRouter()
  
  const [tutor, setTutor] = useState<any | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!isAuthLoading && !isLoggedIn) {
      router.push("/login-parent")
    } else if (!isAuthLoading && isLoggedIn && !user?.isTutor) {
      router.replace("/profile")
    }
  }, [isAuthLoading, isLoggedIn, user, router])

  const fetchTutor = async () => {
    if (!user?.id) {
      setIsLoading(false)
      return
    }

    try {
      // We fetch fresh data from DB to ensure we have total students taught, sessions, etc.
      const { data, error } = await supabase
        .from("tutors")
        .select("*")
        .eq("user_id", user.id)
        .limit(1)
        .maybeSingle()

      if (error) {
        console.error("Error fetching tutor-profile:", error)
      }

      if (data) {
        // Fetch bookings separately to prevent RLS or join crashes
        let completedSessions = 0
        try {
          const { count } = await supabase
            .from("bookings")
            .select("*", { count: "exact", head: true })
            .eq("tutor_id", data.id)
            .eq("status", "completed")
          completedSessions = count || 0
        } catch (bookingsErr) {
          console.error("Error fetching bookings count:", bookingsErr)
        }

        let inquiriesCount = 0
        try {
          const { count } = await supabase
            .from("bookings")
            .select("*", { count: "exact", head: true })
            .eq("tutor_id", data.id)
          inquiriesCount = count || 0
        } catch (err) {
          console.error("Error fetching inquiries count:", err)
        }

        let profileViewsCount = 0
        try {
          const { count } = await supabase
            .from("profile_views")
            .select("id", { count: "exact", head: true })
            .eq("tutor_id", data.id)
          profileViewsCount = count || 0
        } catch (err) {
          console.error("Error fetching profile views count:", err)
        }

          setTutor({
          id: data.id,
          name: data.name,
          subjects: data.subjects_or_skills || [],
          experience: data.experience || "0 years",
          fees: data.hourly_rate ? `${data.hourly_rate}/hr` : "0/hr",
          city: data.city,
          image: data.avatar || user.profilePhoto || null,
          description: data.description,
          rating: Number(data.rating) || 0,
          reviewCount: Number(data.review_count) || 0,
          topRated: Number(data.rating) >= 4.8,

          mode: data.teaching_mode || "both",
          languages: data.languages || [],
          education: data.education || "",
          certifications: data.certifications || "",
          idDocumentUrl: data.id_document_url || null,
          qualificationDocumentUrl: data.qualification_document_url || null,
          isFeatured: !!data.featured,
          isVerified: data.verification_status === "approved",
          verificationStatus: data.verification_status,
          completedSessions,
          inquiriesCount,
          profileViewsCount,
          totalStudents: data.total_students || 0
        })
      } else {
        setTutor(null)
      }
    } catch (err) {
      console.error("Unexpected error loading tutor profile:", err)
      setTutor(null)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (isAuthLoading) return
    if (user?.id) {
      fetchTutor()
    } else {
      setIsLoading(false)
    }
  }, [user?.id, isAuthLoading])

  if (isLoading || isAuthLoading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-background px-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!tutor) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-background px-4">
        <div className="text-center">
          <h2 className="text-xl font-bold text-foreground">Provider profile not found</h2>
          <p className="mt-2 text-muted-foreground">It seems there was an error loading your provider data, or it doesn't exist.</p>
          <Link
            href="/become-tutor"
            className="mt-6 inline-flex rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90"
          >
            Create Provider Profile
          </Link>
        </div>
      </div>
    )
  }

  const bio = tutor.description || "You have not added a bio yet."
  const hasVerificationDocs = [tutor.idDocumentUrl, tutor.qualificationDocumentUrl].some((value) => {
    if (typeof value !== "string") return false
    const normalized = value.trim().toLowerCase()
    return normalized !== "" && normalized !== "null" && normalized !== "undefined"
  })

  return (
    <div className="bg-background px-4 py-8 md:py-12">
      <div className="mx-auto max-w-4xl">
        {/* Breadcrumb / Back */}
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/tutor-dashboard"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
          <Link
            href="/tutor-dashboard" // or "/teacher/complete-profile" based on actual edit route
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 active:scale-[0.98]"
          >
            <Edit3 className="h-4 w-4" />
            Edit Profile
          </Link>
        </div>

        {/* Highlight Banner if pending with uploaded documents */}
        {tutor.verificationStatus === "pending" && hasVerificationDocs && (
          <div className="mb-8 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-400">
            <span className="font-bold">Pending Verification:</span> Your provider profile is currently under review. Once approved, you will be listed in public search.
          </div>
        )}

        {/* Highlight Banner if verified */}
        {tutor.isVerified && (
          <div className="mb-8 flex items-center gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-800 dark:border-green-900/50 dark:bg-green-950/20 dark:text-green-400">
            <ShieldCheck className="h-5 w-5" />
            Your provider profile is Verified and visible to clients!
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
          {/* Main Content */}
          <div className="flex flex-col gap-8">
            
            {/* Header Card */}
            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm animate-fade-in-up">
              <div className="flex flex-col gap-6 p-6 sm:flex-row sm:items-start sm:p-8">
                {/* Avatar + upload */}
                <div className="relative flex shrink-0 flex-col items-center gap-3 self-center sm:self-start">
                  <ProfilePhotoUploader
                    userId={user.id}
                    userName={tutor.name || user.name}
                    currentUrl={tutor.image || user.profilePhoto || null}
                    size={144}
                    syncTutorRow
                    onChange={(url) => {
                      setTutor((prev: any) => (prev ? { ...prev, image: url } : prev))
                      updateUser({ profilePhoto: url })
                    }}
                  />
                  {tutor.isVerified && (
                    <div className="inline-flex items-center gap-1 rounded-lg bg-primary/90 px-2 py-1 text-xs font-semibold text-primary-foreground">
                      <ShieldCheck className="h-3 w-3" />
                      Verified
                    </div>
                  )}
                </div>

                {/* Basic Info */}
                <div className="flex flex-1 flex-col gap-3">
                  <div>
                    <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
                      {tutor.name}
                    </h1>
                    
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {tutor.isVerified && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                          <ShieldCheck className="h-3 w-3" />
                          Verified Provider
                        </span>
                      )}
                      {tutor.topRated && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-yellow-500/10 px-2.5 py-1 text-xs font-semibold text-yellow-600 dark:text-yellow-400">
                          <Award className="h-3 w-3" />
                          Top Rated
                        </span>
                      )}
                      {tutor.mode && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                          {tutor.mode === "online" ? (
                            <><Wifi className="h-3 w-3 text-green-500" /> Online</>
                          ) : tutor.mode === "offline" ? (
                            <><WifiOff className="h-3 w-3" /> Offline</>
                          ) : (
                            <><Wifi className="h-3 w-3 text-green-500" /> Online / Offline</>
                          )}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Rating summary */}
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1 rounded-lg bg-yellow-50 px-3 py-1.5 dark:bg-yellow-900/20">
                      <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                      <span className="text-sm font-bold text-foreground">{tutor.rating}</span>
                    </div>
                    <span className="text-sm text-muted-foreground">
                      {tutor.reviewCount} {tutor.reviewCount === 1 ? "review" : "reviews"}
                    </span>
                  </div>

                  {/* Quick Details */}
                  <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 shrink-0" />
                      <span>{tutor.experience} experience</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <IndianRupee className="h-4 w-4 shrink-0" />
                      <span>{tutor.fees}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 shrink-0" />
                      <span>{tutor.city}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Skills & Languages Box */}
              <div className="border-t border-border bg-muted/20 px-6 py-4 sm:px-8">
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <span className="text-sm font-medium text-muted-foreground w-20">Skills:</span>
                    <div className="flex flex-wrap gap-2">
                      {tutor.subjects.length > 0 ? (
                        tutor.subjects.map((subject: string) => (
                          <span key={subject} className="rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-primary">
                            {subject}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs italic text-muted-foreground/70">No skills added yet</span>
                      )}
                    </div>
                  </div>
                  {Array.isArray(tutor.languages) && tutor.languages.length > 0 && (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                      <span className="text-sm font-medium text-muted-foreground w-20">Languages:</span>
                      <div className="flex flex-wrap gap-2">
                        {tutor.languages.map((lang: string) => (
                          <span key={lang} className="rounded-md bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
                            {lang}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* About Box */}
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm animate-fade-in-up animation-delay-100 sm:p-8">
              <div className="mb-4 flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <BookOpen className="h-4 w-4" />
                </span>
                <h2 className="text-lg font-bold tracking-tight text-foreground">About Me</h2>
              </div>
              <p className="max-w-3xl whitespace-pre-line break-words text-[15px] leading-7 text-muted-foreground">
                {bio}
              </p>
            </div>

            {/* Education & Certs */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 animate-fade-in-up animation-delay-150">
              <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-6 shadow-sm">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <BookOpen className="h-3.5 w-3.5" />
                  </span>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">Education</h3>
                </div>
                {tutor.education ? (
                  <p className="whitespace-pre-line break-words text-sm leading-6 text-muted-foreground">{tutor.education}</p>
                ) : (
                  <p className="text-sm italic text-muted-foreground/70">No education details added yet.</p>
                )}
              </div>
              <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-6 shadow-sm">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-yellow-500/10 text-yellow-600 dark:text-yellow-400">
                    <Award className="h-3.5 w-3.5" />
                  </span>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">Certifications</h3>
                </div>
                {tutor.certifications ? (
                  <p className="whitespace-pre-line break-words text-sm leading-6 text-muted-foreground">{tutor.certifications}</p>
                ) : (
                  <p className="text-sm italic text-muted-foreground/70">No certifications added yet.</p>
                )}
              </div>
            </div>

          </div>

          {/* Right Sidebar Stats */}
          <div className="flex flex-col gap-6">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm animate-fade-in-up animation-delay-200">
              <h2 className="mb-4 text-lg font-bold text-foreground">Performance Loop</h2>
              
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between rounded-xl bg-muted/40 p-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-primary/10 p-2 text-primary">
                      <Users className="h-5 w-5" />
                    </div>
                    <span className="text-sm font-medium text-foreground">Total Students</span>
                  </div>
                  <span className="text-lg font-bold text-foreground">{tutor.totalStudents}</span>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-muted/40 p-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-green-500/10 p-2 text-green-600 dark:text-green-400">
                      <TrendingUp className="h-5 w-5" />
                    </div>
                    <span className="text-sm font-medium text-foreground">Sessions</span>
                  </div>
                  <span className="text-lg font-bold text-foreground">{tutor.completedSessions}</span>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-muted/40 p-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-yellow-500/10 p-2 text-yellow-600 dark:text-yellow-400">
                      <Star className="h-5 w-5" />
                    </div>
                    <span className="text-sm font-medium text-foreground">Avg. Rating</span>
                  </div>
                  <span className="text-lg font-bold text-foreground">{tutor.rating}</span>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-2 border-t border-border pt-6 text-sm">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Profile Views</span>
                  <span className="font-semibold text-foreground">{tutor.profileViewsCount ?? 0}</span>
                </div>
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Contact Inquiries</span>
                  <span className="font-semibold text-foreground">{tutor.inquiriesCount ?? 0}</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-primary to-primary/80 p-6 text-primary-foreground shadow-sm animate-fade-in-up animation-delay-300">
              <h3 className="mb-2 font-bold">Want more clients?</h3>
              <p className="mb-4 text-sm text-primary-foreground/80">Upgrade to a Featured listing to rank higher in search results and get up to 5x more bookings.</p>
              <Link
                href="/pricing"
                className="inline-flex w-full items-center justify-between rounded-xl bg-background px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-muted active:scale-[0.98]"
              >
                View Plans <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
