"use client"

import { useParams, useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import Link from "next/link"
import { useAuth } from "@/context/auth-context"
import { ErrorBoundary } from "@/components/error-boundary"
import { createClient } from "@/utils/supabase/client"
import { TutorAvatar } from "@/components/tutor-avatar"
import {


  MapPin,
  Clock,
  IndianRupee,
  Star,
  ShieldCheck,
  MessageCircle,
  ArrowLeft,
  BookOpen,
  Award,
  Phone,
  Lock,
  Heart,
  Flame,
  Wifi,
  WifiOff,
  Loader2,
} from "lucide-react"

const supabase = createClient()

function TutorProfileContent() {
  const params = useParams()
  const router = useRouter()
  const { isLoggedIn, user, toggleSaveTutor, isTutorSaved } = useAuth()
  const canBookService = isLoggedIn
  const isParent = isLoggedIn && (user?.role === "parent" || user?.role === "student")
  const routeTutorId = Array.isArray(params?.id) ? params.id[0] : params?.id
  
  const [tutor, setTutor] = useState<any | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)

  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState("")
  const [isSubmittingReview, setIsSubmittingReview] = useState(false)

  const [canReview, setCanReview] = useState(false)
  const [userReview, setUserReview] = useState<any | null>(null)

  const formatReviewDate = (value: any): string => {
    if (!value) return "Recently"
    try {
      const parsed = new Date(value)
      if (Number.isNaN(parsed.getTime())) return "Recently"
      return parsed.toLocaleDateString("en-IN", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    } catch {
      return "Recently"
    }
  }

  const fetchTutor = async (tutorId: string) => {
    setIsLoading(true)
    setFetchError(null)

    console.log("URL ID:", tutorId)

    try {
      const { data, error } = await supabase
        .from("tutors")
        .select(`
          *,
          profile:profiles!tutors_user_id_fkey ( avatar, name ),
          reviews (
            id,
            rating,
            comment,
            created_at,
            profiles (name)
          )
        `)
        .eq("user_id", tutorId)
        .maybeSingle()

      console.log("Tutor fetch result:", data)
      console.log("Error:", error)

      if (error) {
        console.error("Unexpected error loading tutor profile:", error)
        setTutor(null)
        setFetchError("Something went wrong")
        return
      }

      if (data && data.verification_status === "approved") {
        // Prefer the avatar saved on the tutor row, fall back to the
        // profile avatar so newly uploaded photos always render even if
        // the tutor row hasn't been re-synced yet.
        const tutorAvatarUrl = (data.avatar && String(data.avatar).startsWith("http"))
          ? data.avatar
          : (data.profile?.avatar && String(data.profile.avatar).startsWith("http"))
            ? data.profile.avatar
            : ""
        setTutor({
          id: data.id,
          userId: data.user_id,
          name: data.name,
          subjects: data.subjects_or_skills || [],
          experience: data.experience || "0 years",
          fees: data.hourly_rate ? `${data.hourly_rate}/hr` : "0/hr",
          city: data.city,
          image: tutorAvatarUrl || `/tutors/tutor-1.jpg`,
          showcaseImages: Array.isArray(data.showcase_images) ? data.showcase_images : [],
          description: data.description,
          rating: Number(data.rating) || 0,
          reviewCount: Number(data.review_count) || 0,
          topRated: Number(data.rating) >= 4.8,
          mode: data.teaching_mode || "both",
          languages: data.languages || [],
          education: data.education || "",
          certifications: data.certifications || "",
          totalStudents: data.total_students || 0,
          isFeatured: false,
          isVerified: true,
          verificationStatus: "approved",
          reviews: data.reviews?.map((r: any) => ({
            id: r.id,
            rating: r.rating,
            comment: r.comment,
            date: r.created_at,
            clientName: r.profiles?.name || "Client"
          })) || []
        })
      } else {
        setTutor(null)
      }
    } catch (error) {
      console.error("Unexpected error loading tutor profile:", error)
      setTutor(null)
      setFetchError("Unexpected error occurred while loading this profile.")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    console.log("URL ID:", routeTutorId)

    if (!routeTutorId || typeof routeTutorId !== "string") {
      setTutor(null)
      setFetchError("Invalid provider profile link.")
      setIsLoading(false)
      return
    }

    fetchTutor(routeTutorId)
  }, [routeTutorId])

  // Record a genuine public profile view (deduped + ignores the tutor viewing themselves, enforced server-side).
  useEffect(() => {
    const tid = tutor?.id
    if (!tid) return
    // Don't count the tutor opening their own profile (client guard; server enforces too).
    if (user?.id && tutor?.userId && user.id === tutor.userId) return
    try {
      let visitorKey: string | null = null
      if (typeof window !== "undefined") {
        visitorKey = window.localStorage.getItem("edunova_visitor_key")
        if (!visitorKey) {
          visitorKey = (typeof crypto !== "undefined" && "randomUUID" in crypto)
            ? crypto.randomUUID()
            : `v_${Date.now()}_${Math.random().toString(36).slice(2)}`
          window.localStorage.setItem("edunova_visitor_key", visitorKey)
        }
      }
      supabase.rpc("record_profile_view", { p_tutor_id: tid, p_visitor_key: visitorKey }).then(() => {})
    } catch (err) {
      console.error("Failed to record profile view:", err)
    }
  }, [tutor?.id, tutor?.userId, user?.id])

  useEffect(() => {
    const fetchReviewStatus = async () => {
      const currentTutorId = tutor?.id
      if (user?.role === "parent" && currentTutorId) {
        try {
          // Check for completed booking
          const { data: bookings } = await supabase
            .from("bookings")
            .select("id")
            .eq("parent_id", user.id)
            .eq("tutor_id", currentTutorId)
            .eq("status", "completed")
            .limit(1)

          setCanReview(!!bookings && bookings.length > 0)

          // Check for existing review
          const { data: reviews } = await supabase
            .from("reviews")
            .select("*")
            .eq("parent_id", user.id)
            .eq("tutor_id", currentTutorId)
            .limit(1)

          if (reviews && reviews.length > 0) {
            setUserReview(reviews[0])
            setReviewRating(Number(reviews[0]?.rating) || 5)
            setReviewComment(reviews[0]?.comment || "")
          } else {
            setUserReview(null)
            setReviewRating(5)
            setReviewComment("")
          }
        } catch (err) {
          console.error("Failed to load review status:", err)
          setCanReview(false)
          setUserReview(null)
          setReviewRating(5)
          setReviewComment("")
        }
      }
    }
    fetchReviewStatus()
  }, [user?.id, user?.role, tutor?.id])

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || user.role !== "parent" || !tutor) return
    setIsSubmittingReview(true)

    if (userReview) {
      await supabase.from("reviews")
        .update({ rating: reviewRating, comment: reviewComment })
        .eq("id", userReview.id)
    } else {
      const currentTutorId = tutor?.id
      if (!currentTutorId) {
        setIsSubmittingReview(false)
        return
      }
      await supabase.from("reviews").insert({
        tutor_id: currentTutorId,
        parent_id: user.id,
        rating: reviewRating,
        comment: reviewComment
      })
    }

    if (typeof routeTutorId === "string" && routeTutorId) {
      await fetchTutor(routeTutorId)
    }
    setIsSubmittingReview(false)
  }

  const handleDeleteReview = async () => {
    if (!userReview) return
    setIsSubmittingReview(true)
    await supabase.from("reviews").delete().eq("id", userReview.id)
    setUserReview(null)
    setReviewRating(5)
    setReviewComment("")
    if (typeof routeTutorId === "string" && routeTutorId) {
      await fetchTutor(routeTutorId)
    }
    setIsSubmittingReview(false)
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-background px-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!tutor) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-background px-4">
        <div className="text-center animate-fade-in">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-muted">
            <BookOpen className="h-10 w-10 text-muted-foreground" />
          </div>
          <h1 className="mb-2 text-2xl font-bold text-foreground">
            {fetchError ? "Unexpected Error" : "Tutor not found"}
          </h1>
          <p className="mb-6 text-muted-foreground">
            {fetchError || "The tutor you're looking for doesn't exist or has been removed."}
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-all hover:bg-primary/90"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
        </div>
      </div>
    )
  }

  // Guest users: show login prompt
  if (!isLoggedIn) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-background px-4">
        <div className="mx-auto max-w-md text-center animate-fade-in">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
            <Lock className="h-10 w-10 text-primary" />
          </div>
          <h1 className="mb-2 text-2xl font-bold text-foreground">Login Required</h1>
          <p className="mb-6 text-muted-foreground">
            Please log in or sign up as a client to view full provider profiles and book services.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              href={`/login?redirect=${encodeURIComponent(`/tutor/${routeTutorId || ""}`)}`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98]"
            >
              Log In as Client
            </Link>
            <Link
              href={`/signup?redirect=${encodeURIComponent(`/tutor/${routeTutorId || ""}`)}`}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-6 py-2.5 text-sm font-medium text-foreground transition-all hover:bg-accent active:scale-[0.98]"
            >
              Sign Up as Client
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const tutorId = tutor?.id || ""
  const tutorName = tutor?.name || "N/A"
  const tutorImage = tutor?.image || "/tutors/tutor-1.jpg"
  const tutorBio = tutor?.description || "This provider has not added a bio yet."
  const tutorMode = tutor?.mode || "both"
  const tutorCity = tutor?.city || "N/A"
  const tutorFees = tutor?.fees || "0"
  const tutorExperience = tutor?.experience || "N/A"
  const tutorRating = Number(tutor?.rating ?? 0)
  const tutorReviewCount = Number(tutor?.reviewCount ?? 0)
  const tutorTotalStudents = Number(tutor?.totalStudents ?? 0)
  const tutorLanguages = Array.isArray(tutor?.languages) ? (tutor?.languages || []) : []
  const tutorSubjects = Array.isArray(tutor?.subjects) ? (tutor?.subjects || []) : []
  const tutorReviews = Array.isArray(tutor?.reviews) ? (tutor?.reviews || []) : []
  const tutorEducation = tutor?.education || ""
  const tutorCertifications = tutor?.certifications || ""
  const isFeatured = Boolean(tutor?.isFeatured)
  const isTopRated = Boolean(tutor?.topRated)
  const isVerified = Boolean(tutor?.isVerified && tutor?.verificationStatus === "approved")
  const bio = tutorBio
  const isClient = user?.role === "parent" || user?.role === "student"
  const saved = isClient && tutorId ? isTutorSaved(tutorId) : false

  try {
    return (
    <div className="bg-background px-4 py-8 md:py-16">
      <div className="mx-auto max-w-4xl">
        {/* Back Button */}
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Providers
        </Link>

        {/* Profile Card */}
        <div className="animate-fade-in-up overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          {/* Header Section */}
          <div className="flex flex-col gap-6 p-6 sm:flex-row sm:items-start sm:p-8">
            {/* Tutor Image */}
            <div className="relative flex h-48 w-48 shrink-0 items-center justify-center self-center overflow-hidden rounded-2xl bg-muted sm:self-start">
              <TutorAvatar src={tutorImage} name={tutorName} size={140} />
              {isVerified && (
                <div className="absolute bottom-2 left-2 flex items-center gap-1 rounded-lg bg-primary/90 px-2 py-1 text-xs font-semibold text-primary-foreground backdrop-blur-sm">
                  <ShieldCheck className="h-3 w-3" />
                  Verified
                </div>
              )}
              {isClient && (
                <button
                  type="button"
                  onClick={() => tutorId && toggleSaveTutor(tutorId)}
                  className="absolute right-2 top-2 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-border/70 bg-card/95 p-0 text-foreground shadow-sm backdrop-blur-sm transition-transform duration-200 hover:scale-110 hover:bg-card active:scale-95"
                  aria-label={saved ? `Unsave ${tutorName}` : `Save ${tutorName}`}
                >
                  <Heart
                    className={`h-6 w-6 transition-colors ${
                      saved ? "text-rose-500" : "text-zinc-700 dark:text-zinc-200"
                    }`}
                    stroke="currentColor"
                    fill={saved ? "currentColor" : "none"}
                    strokeWidth={2}
                  />
                </button>
              )}
            </div>

            {/* Tutor Info */}
            <div className="flex flex-1 flex-col gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
                    {tutorName}
                  </h1>
                  {isVerified && (
                    <ShieldCheck className="h-5 w-5 shrink-0 text-primary" />
                  )}
                </div>
                {isFeatured && (
                  <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                    <Award className="h-3 w-3" />
                    Featured Provider
                  </span>
                )}
                {/* Trust Badges */}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {isVerified && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                      <ShieldCheck className="h-3 w-3" />
                      Verified Provider
                    </span>
                  )}
                  {isTopRated && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-yellow-500/10 px-2.5 py-1 text-xs font-semibold text-yellow-600 dark:text-yellow-400">
                      <Award className="h-3 w-3" />
                      Top Rated
                    </span>
                  )}
                  {isFeatured && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-orange-500/10 px-2.5 py-1 text-xs font-semibold text-orange-600 dark:text-orange-400">
                      <Flame className="h-3 w-3" />
                      Featured
                    </span>
                  )}
                  {tutorMode && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                      {tutorMode === "online" ? (
                        <><Wifi className="h-3 w-3 text-green-500" /> Online</>
                      ) : tutorMode === "offline" ? (
                        <><WifiOff className="h-3 w-3" /> Offline</>
                      ) : (
                        <><Wifi className="h-3 w-3 text-green-500" /> Online / Offline</>
                      )}
                    </span>
                  )}
                </div>
              </div>

              {/* Rating */}
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 rounded-lg bg-yellow-50 px-3 py-1.5 dark:bg-yellow-900/20">
                  <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                  <span className="text-sm font-bold text-foreground">{tutorRating}</span>
                </div>
                <span className="text-sm text-muted-foreground">
                  {tutorReviewCount} {tutorReviewCount === 1 ? "review" : "reviews"}
                </span>
              </div>

              {/* Subject & Language Tags */}
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-muted-foreground mr-1">Skills:</span>
                  {tutorSubjects.map((subject: string) => (
                    <span
                      key={subject}
                      className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary"
                    >
                      {subject}
                    </span>
                  ))}
                </div>
                {tutorLanguages.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-muted-foreground mr-1">Languages:</span>
                    {tutorLanguages.map((lang: string) => (
                      <span
                        key={lang}
                        className="rounded-lg bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground"
                      >
                        {lang}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Quick Details */}
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 shrink-0" />
                  <span>{tutorExperience} experience</span>
                </div>
                <div className="flex items-center gap-2">
                  <IndianRupee className="h-4 w-4 shrink-0" />
                  <span>{tutorFees}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 shrink-0" />
                  <span>{tutorCity}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-border" />

          {/* About Section */}
          <div className="p-6 sm:p-8">
            <div className="mb-4 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <BookOpen className="h-4 w-4" />
              </span>
              <h2 className="text-lg font-bold tracking-tight text-foreground">About</h2>
            </div>
            <p className="max-w-3xl whitespace-pre-line break-words text-[15px] leading-7 text-muted-foreground">
              {bio}
            </p>
          </div>

          {/* Divider */}
          <div className="border-t border-border" />

          {/* Details Grid */}
          <div className="grid grid-cols-1 gap-6 p-6 sm:grid-cols-2 lg:grid-cols-4 sm:p-8">
            <div className="flex flex-col gap-1 rounded-xl border border-border bg-muted/40 p-4">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Experience
              </span>
              <span className="text-lg font-bold text-foreground">{tutorExperience}</span>
            </div>
            <div className="flex flex-col gap-1 rounded-xl border border-border bg-muted/40 p-4">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Fee
              </span>
              <span className="text-lg font-bold text-foreground">{"₹"}{tutorFees}</span>
            </div>
            <div className="flex flex-col gap-1 rounded-xl border border-border bg-muted/40 p-4">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Total Students
              </span>
              <span className="text-lg font-bold text-foreground">{tutorTotalStudents}</span>
            </div>
            <div className="flex flex-col gap-1 rounded-xl border border-border bg-muted/40 p-4">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Location
              </span>
              <span className="text-lg font-bold text-foreground">{tutorCity}</span>
            </div>
          </div>

          {/* Education & Certs */}
          <div className="border-t border-border" />
          <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2 sm:gap-6 sm:p-8">
            <div className="flex flex-col gap-2 rounded-xl border border-border bg-muted/30 p-5">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <BookOpen className="h-3.5 w-3.5" />
                </span>
                <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">Education</h3>
              </div>
              {tutorEducation ? (
                <p className="whitespace-pre-line break-words text-sm leading-6 text-muted-foreground">{tutorEducation}</p>
              ) : (
                <p className="text-sm italic text-muted-foreground/70">No education details added yet.</p>
              )}
            </div>
            <div className="flex flex-col gap-2 rounded-xl border border-border bg-muted/30 p-5">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-yellow-500/10 text-yellow-600 dark:text-yellow-400">
                  <Award className="h-3.5 w-3.5" />
                </span>
                <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">Certifications</h3>
              </div>
              {tutorCertifications ? (
                <p className="whitespace-pre-line break-words text-sm leading-6 text-muted-foreground">{tutorCertifications}</p>
              ) : (
                <p className="text-sm italic text-muted-foreground/70">No certifications added yet.</p>
              )}
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-border" />

          {/* Divider */}
          <div className="border-t border-border" />

          {/* Skill Showcase Gallery */}
          {Array.isArray(tutor?.showcaseImages) && tutor.showcaseImages.length > 0 && (
            <>
              <div className="p-6 sm:p-8">
                <div className="mb-5 flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <BookOpen className="h-4 w-4" />
                  </span>
                  <h2 className="text-lg font-bold tracking-tight text-foreground">
                    Skill Showcase
                    <span className="ml-2 font-medium text-muted-foreground">({tutor.showcaseImages.length})</span>
                  </h2>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {tutor.showcaseImages.map((url: string, idx: number) => (
                    <a
                      key={`${url}-${idx}`}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group relative aspect-square overflow-hidden rounded-xl border border-border bg-muted"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt={`${tutorName} showcase ${idx + 1}`}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </a>
                  ))}
                </div>
              </div>
              <div className="border-t border-border" />
            </>
          )}

          {/* Reviews Section */}
          <div className="p-6 sm:p-8">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-yellow-500/10 text-yellow-600 dark:text-yellow-400">
                  <Star className="h-4 w-4" />
                </span>
                <h2 className="text-lg font-bold tracking-tight text-foreground">
                  Reviews <span className="font-medium text-muted-foreground">({tutorReviewCount})</span>
                </h2>
              </div>
              <div className="flex items-center gap-1 rounded-lg bg-yellow-50 px-3 py-1.5 dark:bg-yellow-900/20">
                <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                <span className="text-sm font-bold text-foreground">{tutorRating}</span>
              </div>
            </div>

            {tutorReviews.length > 0 ? (
              <div className="flex flex-col gap-4">
                {tutorReviews.map((review: any, idx: number) => (
                  (() => {
                    const safeReview = review || {}
                    const reviewDate = formatReviewDate(safeReview?.date)
                    const reviewRatingValue = Number(safeReview?.rating || 0)
                    const reviewClientName = safeReview?.clientName || "Client"
                    const reviewCommentText = safeReview?.comment || "No comment provided."
                    return (
                  <div
                    key={safeReview?.id || `${reviewClientName}-${reviewDate}-${idx}`}
                    className="rounded-xl border border-border bg-muted/30 p-4"
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-sm font-semibold text-foreground">
                        {reviewClientName}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {reviewDate}
                      </span>
                    </div>
                    <div className="mb-2 flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3.5 w-3.5 ${
                            i < reviewRatingValue
                              ? "fill-yellow-400 text-yellow-400"
                              : "fill-muted text-muted"
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {reviewCommentText}
                    </p>
                  </div>
                    )
                  })()
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 px-4 py-10 text-center">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <Star className="h-5 w-5" />
                </span>
                <p className="text-sm font-medium text-foreground">No reviews yet</p>
                <p className="text-xs text-muted-foreground">Reviews from completed sessions will appear here.</p>
              </div>
            )}
          </div>

          {isParent && (
            <div className="p-6 sm:p-8 border-t border-border">
              <h2 className="mb-4 text-lg font-bold text-foreground">
                {userReview ? "Edit Your Review" : "Write a Review"}
              </h2>
              {!canReview && !userReview ? (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-950/20 dark:text-amber-300">
                  You can only review tutors after completing a session.
                </div>
              ) : (
                <form onSubmit={handleReviewSubmit} className="flex flex-col gap-4">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-foreground">Rating:</span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setReviewRating(star)}
                          className="p-1"
                        >
                          <Star
                            className={`h-5 w-5 ${
                              star <= reviewRating ? "fill-yellow-400 text-yellow-400" : "fill-muted text-muted"
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    required
                    placeholder="Share your experience with this provider..."
                    rows={3}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    className="rounded-xl border border-input bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                  <div className="flex justify-end gap-3">
                    {userReview && (
                      <button
                        type="button"
                        onClick={handleDeleteReview}
                        disabled={isSubmittingReview}
                        className="rounded-xl border border-destructive/30 px-6 py-2.5 text-sm font-semibold text-destructive transition-all hover:bg-destructive/10 disabled:opacity-50"
                      >
                        Delete
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={isSubmittingReview}
                      className="rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                    >
                      {isSubmittingReview ? "Submitting..." : userReview ? "Update" : "Submit"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Divider */}
          <div className="border-t border-border" />

          {/* Actions */}
          <div className="flex flex-col gap-3 p-6 sm:flex-row sm:p-8">
            <a
              href={`https://wa.me/91?text=Hi ${tutorName}, I found you on EduNova. I'd like to inquire about your services.`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-3 text-sm font-semibold text-white transition-all hover:bg-green-700 active:scale-[0.98]"
            >
              <MessageCircle className="h-4 w-4" />
              Contact on WhatsApp
            </a>
            {canBookService ? (
              <Link
                href={`/book-session/${tutor?.id ?? routeTutorId}`}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-primary bg-primary/5 px-5 py-3 text-sm font-semibold text-primary transition-all hover:bg-primary/10 active:scale-[0.98]"
              >
                <Phone className="h-4 w-4" />
                Book a Service
              </Link>
            ) : (
              <div className="flex flex-1 flex-col items-center gap-2 rounded-xl border border-border bg-muted/30 px-5 py-3">
                <span className="text-sm font-medium text-muted-foreground">
                  Log in to book a service
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
    )
  } catch (err) {
    console.error("Render crash:", err)
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-background px-4">
        <div className="text-center animate-fade-in">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-muted">
            <BookOpen className="h-10 w-10 text-muted-foreground" />
          </div>
          <h1 className="mb-2 text-2xl font-bold text-foreground">Something went wrong</h1>
          <p className="mb-6 text-muted-foreground">We could not render this tutor profile right now.</p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-all hover:bg-primary/90"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
        </div>
      </div>
    )
  }
}

export default function TutorProfilePage() {
  return (
    <ErrorBoundary>
      <TutorProfileContent />
    </ErrorBoundary>
  )
}
