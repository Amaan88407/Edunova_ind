"use client"

import { useAuth } from "@/context/auth-context"
import { useRouter } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { useEffect, useState } from "react"
import { createClient } from "@/utils/supabase/client"
import { uploadVerificationDocument } from "@/lib/upload-verification"
import {
  User,
  MapPin,
  Clock,
  IndianRupee,
  CheckCircle2,
  LogOut,
  BookOpen,
  GraduationCap,
  Monitor,
  FileText,
  Save,
  Sparkles,
  ShieldCheck,
  LayoutDashboard,
  AlertTriangle,
  Bell,
  Eye,
  Crown,
  Search,
  ArrowRight,
  Zap,
  Settings,
  Loader2,
  Upload,
  CalendarDays,
  Star,
  Award,
} from "lucide-react"
import { VerificationSection } from "@/components/dashboard/verification-section"
import { VerificationBanner } from "@/components/verification-status"
import { toast } from "sonner"
import {
  validatePrice,
  validateBio,
  validateSubjectList,
  validateExperience,
  validateEducation,
  validateDocFile,
  sanitizeText,
  sanitizeMultiline,
  stripUnsafe,
} from "@/lib/validation"
import { RequiredMark, FieldHint, CharCounter } from "@/components/form-helpers"
const supabase = createClient()

type TabId = "profile" | "dashboard" | "notifications"
type BookingStatusFilter = "all" | "pending" | "confirmed" | "rejected" | "completed" | "cancelled"

const tabs: { id: TabId; label: string; icon: React.ElementType }[] = [
  { id: "profile", label: "Profile", icon: User },
  { id: "dashboard", label: "Bookings", icon: CalendarDays },
  { id: "notifications", label: "Notifications", icon: Bell },
]

export default function DashboardTeacherPage() {
  const { user, isLoggedIn, isLoading: isAuthLoading, logout, updateUser } = useAuth()
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<TabId>("profile")
  const [tutorId, setTutorId] = useState<string | null>(null)
  const [tutorVerified, setTutorVerified] = useState<boolean>(!!user?.isVerified)
  const [tutorVerificationStatus, setTutorVerificationStatus] = useState<string>(user?.verificationStatus || "none")
  const [isLoading, setIsLoading] = useState(true)

  const [subjects, setSubjects] = useState("")
  const [teachingMode, setTeachingMode] = useState("both")
  const [experience, setExperience] = useState("")
  const [fees, setFees] = useState("")
  const [description, setDescription] = useState("")
  const [languages, setLanguages] = useState("")
  const [education, setEducation] = useState("")
  const [certifications, setCertifications] = useState("")
  const [saved, setSaved] = useState(false)
  const [isUploading, setIsUploading] = useState(false)

  const [idFile, setIdFile] = useState<File | null>(null)
  const [qualFile, setQualFile] = useState<File | null>(null)
  const [idDocumentUrl, setIdDocumentUrl] = useState("")
  const [qualDocumentUrl, setQualDocumentUrl] = useState("")

  const [bookingsCount, setBookingsCount] = useState(0)
  const [profileViewsCount, setProfileViewsCount] = useState(0)
  const [reviewCount, setReviewCount] = useState(0)
  const [rating, setRating] = useState(0)
  const [planType, setPlanType] = useState("free")
  const [bookingSessions, setBookingSessions] = useState<any[]>([])
  const [bookedByMeSessions, setBookedByMeSessions] = useState<any[]>([])
  const [bookingStatusFilter, setBookingStatusFilter] = useState<BookingStatusFilter>("all")
  const [rescheduleBookingId, setRescheduleBookingId] = useState<string | null>(null)
  const [rescheduleDateTime, setRescheduleDateTime] = useState("")
  const [rescheduleReason, setRescheduleReason] = useState("")

  useEffect(() => {
    if (!isAuthLoading && !isLoggedIn) {
      router.replace("/login")
    }
  }, [isAuthLoading, isLoggedIn, router])

  // Keep dashboard verification state in sync with auth context (login / refresh / cross-page updates)
  useEffect(() => {
    if (user?.verificationStatus) {
      setTutorVerificationStatus(user.verificationStatus)
      setTutorVerified(!!user.isVerified)
    }
  }, [user?.verificationStatus, user?.isVerified])

  useEffect(() => {
    const fetchTutor = async () => {
      if (user?.id && user?.isTutor) {
        const { data } = await supabase.from("tutors").select("*").eq("user_id", user.id).single()
        if (data) {
          setTutorId(data.id)
          setTutorVerified(data.verified)
          const hasVerificationDocs = !!(data.id_document_url || data.qualification_document_url)
          const resolvedVerificationStatus = data.verification_status === "pending" && !hasVerificationDocs
            ? "none"
            : (data.verification_status || "none")
          setTutorVerificationStatus(resolvedVerificationStatus)
          setSubjects(Array.isArray(data.subjects_or_skills) ? data.subjects_or_skills.join(", ") : (data.subjects_or_skills || ""))
          setExperience(data.experience?.replace(/[^0-9.]/g, '') || "5")
          setFees(data.hourly_rate?.toString() || "800")
          setDescription(data.description || "")
          setLanguages(Array.isArray(data.languages) ? data.languages.join(", ") : (data.languages || ""))
          setEducation(data.education || "")
          setCertifications(data.certifications || "")
          setTeachingMode(data.teaching_mode || "both")
          setIdDocumentUrl(data.id_document_url || "")
          setQualDocumentUrl(data.qualification_document_url || "")
          setRating(data.rating || 0)
          setReviewCount(Number(data.review_count) || 0)
          setPlanType(data.plan_type || "free")

          const { data: bookingsData } = await supabase
            .from("bookings")
            .select("*, profiles!parent_id(name, email, phone)")
            .eq("tutor_id", data.id)
            .order("created_at", { ascending: false })
            
          if (bookingsData) {
            setBookingsCount(bookingsData.length)
            setBookingSessions(bookingsData)
          }

          // Real profile views count
          const { count: viewsCount } = await supabase
            .from("profile_views")
            .select("id", { count: "exact", head: true })
            .eq("tutor_id", data.id)
          setProfileViewsCount(viewsCount || 0)

          const { data: outgoingData } = await supabase
            .from("bookings")
            .select("*, tutor:tutors(name, city, subjects_or_skills, avatar)")
            .eq("parent_id", user.id)
            .order("created_at", { ascending: false })

          if (outgoingData) {
            setBookedByMeSessions(
              outgoingData.filter((booking: any) => booking.tutor_id !== data.id)
            )
          }
        }
      }
      setIsLoading(false)
    }
    fetchTutor()
  }, [user?.id, user?.role])

  // Realtime: refetch bookings when any change happens for this tutor or for bookings created by this user.
  useEffect(() => {
    if (!user?.id || !tutorId) return

    const refetchBookings = async () => {
      const { data: bookingsData } = await supabase
        .from("bookings")
        .select("*, profiles!parent_id(name, email, phone)")
        .eq("tutor_id", tutorId)
        .order("created_at", { ascending: false })
      if (bookingsData) {
        setBookingsCount(bookingsData.length)
        setBookingSessions(bookingsData)
      }

      const { data: outgoingData } = await supabase
        .from("bookings")
        .select("*, tutor:tutors(name, city, subjects_or_skills, avatar)")
        .eq("parent_id", user.id)
        .order("created_at", { ascending: false })
      if (outgoingData) {
        setBookedByMeSessions(outgoingData.filter((b: any) => b.tutor_id !== tutorId))
      }
    }

    const channel = supabase
      .channel(`bookings-tutor-${tutorId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "bookings", filter: `tutor_id=eq.${tutorId}` },
        () => { refetchBookings() }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "bookings", filter: `parent_id=eq.${user.id}` },
        () => { refetchBookings() }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [user?.id, tutorId])

  if (isAuthLoading || !isLoggedIn || !user) {
    return (
      <div className="flex min-h-[calc(100vh-60px)] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-r-transparent" />
      </div>
    )
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    // Validate inputs centrally before any DB or storage call
    const errors = [
      validateSubjectList(subjects),
      validateBio(description, { min: 30, max: 1000 }),
      validateEducation(education),
      experience ? validateExperience(experience) : null,
      validatePrice(fees, { min: 50, max: 50000 }),
    ].filter(Boolean) as string[]
    if (errors.length) {
      toast.error(errors[0])
      return
    }
    if (idFile) {
      const idErr = validateDocFile(idFile)
      if (idErr) { toast.error(`Government ID: ${idErr}`); return }
    }
    if (qualFile) {
      const qErr = validateDocFile(qualFile)
      if (qErr) { toast.error(`Qualification: ${qErr}`); return }
    }

    setIsUploading(true)

    const sanitizeFileName = (name: string) =>
      (name || "document")
        .replace(/\s+/g, "_")
        .replace(/[^A-Za-z0-9._-]/g, "")
        .slice(0, 120) || "document"

    try {
      // Ensure a tutor row exists. If not, create one (handles users that signed up
      // as parent and later switched to teacher, or any case where the row is missing).
      let activeTutorId = tutorId
      if (!activeTutorId) {
        const { data: existing } = await supabase
          .from("tutors")
          .select("id")
          .eq("user_id", user.id)
          .maybeSingle()
        if (existing?.id) {
          activeTutorId = existing.id
        } else {
          const { data: inserted, error: insertError } = await supabase
            .from("tutors")
            .insert({
              user_id: user.id,
              name: user.name || user.email || "Tutor",
              city: user.city || "",
              subjects_or_skills: [],
              hourly_rate: 0,
            })
            .select("id")
            .single()
          if (insertError || !inserted) {
            console.error("[tutor-dashboard] failed to create tutor row", insertError)
            toast.error("Could not create tutor profile. Please try again.")
            setIsUploading(false)
            return
          }
          activeTutorId = inserted.id
        }
        setTutorId(activeTutorId)
      }

      let finalIdUrl = idDocumentUrl
      if (idFile) {
        const safeName = sanitizeFileName(idFile.name)
        try {
          const { url } = await uploadVerificationDocument(idFile, "id")
          finalIdUrl = url
          setIdDocumentUrl(finalIdUrl)
        } catch (idUploadError: any) {
          console.error("[tutor-dashboard] id upload failed", {
            name: safeName,
            size: idFile.size,
            type: idFile.type,
            message: idUploadError?.message,
          })
          toast.error(`Failed to upload Government ID: ${idUploadError?.message || "Unknown error"}`)
        }
      }

      let finalQualUrl = qualDocumentUrl
      if (qualFile) {
        const safeName = sanitizeFileName(qualFile.name)
        try {
          const { url } = await uploadVerificationDocument(qualFile, "qual")
          finalQualUrl = url
          setQualDocumentUrl(finalQualUrl)
        } catch (qualUploadError: any) {
          console.error("[tutor-dashboard] qualification upload failed", {
            name: safeName,
            size: qualFile.size,
            type: qualFile.type,
            message: qualUploadError?.message,
          })
          toast.error(
            `Failed to upload Qualification Certificate: ${qualUploadError?.message || "Unknown error"}`
          )
        }
      }

      const updateData: any = {
        subjects_or_skills: subjects.split(",").map((s) => sanitizeText(stripUnsafe(s))).filter(Boolean),
        languages: languages.split(",").map((s) => sanitizeText(stripUnsafe(s))).filter(Boolean),
        experience: experience ? `${sanitizeText(experience)} years` : null,
        hourly_rate: Number(fees) || 0,
        teaching_mode: teachingMode,
        description: sanitizeMultiline(stripUnsafe(description)),
        education: sanitizeText(stripUnsafe(education)),
        certifications: sanitizeText(stripUnsafe(certifications)),
        id_document_url: finalIdUrl,
        qualification_document_url: finalQualUrl,
      }

      // Only set pending after at least one document URL actually exists.
      const hasVerificationDocs = [finalIdUrl, finalQualUrl].some((value) => {
        const normalized = (value || "").trim().toLowerCase()
        return normalized !== "" && normalized !== "null" && normalized !== "undefined"
      })

      let didSubmitForReview = false
      if ((idFile || qualFile) && tutorVerificationStatus !== "approved" && hasVerificationDocs) {
        updateData.verification_status = "pending"
        updateData.verified = false
        setTutorVerificationStatus("pending")
        setTutorVerified(false)
        didSubmitForReview = true
      }

      const { data: savedRow, error } = await supabase
        .from("tutors")
        .update(updateData)
        .eq("id", activeTutorId)
        .select()
        .single()

      if (error) {
        console.error("[tutor-dashboard] save failed", error)
        toast.error(`Failed to save profile: ${error.message}`)
        return
      }

      // Sync auth context so profile completion + verification badges update everywhere.
      updateUser({
        tutorData: savedRow || { ...(user.tutorData || {}), ...updateData },
        ...(didSubmitForReview ? { verificationStatus: "pending", isVerified: false } : {}),
      })

      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
      if (didSubmitForReview) {
        toast.success("Documents submitted. Your verification is under review.")
      } else {
        toast.success("Profile saved successfully")
      }
    } finally {
      setIsUploading(false)
      setIdFile(null)
      setQualFile(null)
    }
  }

  const updateBookingStatus = async (bookingId: string, status: "confirmed" | "rejected" | "cancelled" | "completed") => {
    const { error } = await supabase.from("bookings").update({ status }).eq("id", bookingId)
    if (error) {
      toast.error("Could not update booking status")
      return
    }
    setBookingSessions((prev) => prev.map((b) => (b.id === bookingId ? { ...b, status } : b)))
    toast.success(`Booking ${status}`)
  }

  const unreadCount = user.notifications.filter((n) => !n.read).length

  const markAllRead = () => {
    updateUser({
      notifications: user.notifications.map((n) => ({ ...n, read: true })),
    })
  }

  const completedSessionsCount = bookingSessions.filter((session) => session.status === "completed").length
  const filteredBookingSessions = bookingSessions.filter(
    (session) => bookingStatusFilter === "all" || session.status === bookingStatusFilter
  )
  const bookingStatusCounts = {
    all: bookingSessions.length,
    pending: bookingSessions.filter((session) => session.status === "pending").length,
    confirmed: bookingSessions.filter((session) => session.status === "confirmed").length,
    rejected: bookingSessions.filter((session) => session.status === "rejected").length,
    completed: bookingSessions.filter((session) => session.status === "completed").length,
    cancelled: bookingSessions.filter((session) => session.status === "cancelled").length,
  }
  const RESCHEDULE_MARKER = "[Reschedule Request]"
  const hasRescheduleRequest = (notes?: string) => Boolean(notes && notes.includes(RESCHEDULE_MARKER))
  const buildRescheduleNote = (existingNotes: string, requestedBy: "Parent" | "Tutor", dateTime: string, reason: string) => {
    const requestLine = `${RESCHEDULE_MARKER} by ${requestedBy} for ${new Date(dateTime).toLocaleString("en-IN")} | Reason: ${reason.trim()}`
    if (!existingNotes?.trim()) {
      return requestLine
    }
    return `${existingNotes}\n${requestLine}`
  }

  return (
    <div className="bg-background px-4 py-10">
      <div className="mx-auto max-w-6xl">
        {/* Header and Role Switcher */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-2">
            <h1 className="text-3xl font-bold text-foreground">Tutor / Skill Provider Dashboard</h1>
            <p className="text-muted-foreground">
              Manage your profile, featured plans, and verification
            </p>
          </div>

        </div>

        {/* Quick Stats */}
        <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-5 animate-fade-in-up">
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                <Eye className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="text-2xl font-bold text-foreground">{profileViewsCount}</div>
                <div className="text-xs text-muted-foreground">Profile Views</div>
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                <Star className="h-5 w-5 text-amber-500" />
              </div>
              <div>
                <div className="text-2xl font-bold capitalize text-foreground">{rating.toFixed(1)}</div>
                <div className="text-xs text-muted-foreground">
                  {reviewCount > 0
                    ? `Rating · ${reviewCount} ${reviewCount === 1 ? "review" : "reviews"}`
                    : "No reviews yet"}
                </div>
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                <Crown className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="text-2xl font-bold capitalize text-foreground">{planType}</div>
                <div className="text-xs text-muted-foreground">Active Plan</div>
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                <ShieldCheck className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="text-2xl font-bold text-foreground">
                  {tutorVerificationStatus === "approved"
                    ? "Verified"
                    : tutorVerificationStatus === "pending"
                      ? "Pending"
                      : "No"}
                </div>
                <div className="text-xs text-muted-foreground">Status</div>
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                <CalendarDays className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="text-2xl font-bold text-foreground">{completedSessionsCount}</div>
                <div className="text-xs text-muted-foreground">Completed Sessions</div>
              </div>
            </div>
          </div>
        </div>

        {/* Profile Completion */}
        <div className="mb-8 rounded-2xl border border-border bg-card p-5 shadow-sm animate-fade-in-up animation-delay-100">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm font-medium text-foreground">Profile Completion</span>
            <span className="text-sm font-semibold text-primary">{user.profileCompletion}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-500 ease-out"
              style={{ width: `${user.profileCompletion}%` }}
            />
          </div>
          {user.profileCompletion < 100 && (
            <p className="mt-2 text-xs text-muted-foreground">
              Complete your profile to attract more students.{" "}
              <Link href="/teacher/complete-profile" className="font-medium text-primary hover:underline">
                Complete now
              </Link>
            </p>
          )}
        </div>

        {/* Quick Actions */}
        <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 animate-fade-in-up animation-delay-200">
          <Link
            href="/profile"
            className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card p-4 text-center shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5"
          >
            <User className="h-5 w-5 text-primary" />
            <span className="text-xs font-medium text-foreground">My Profile</span>
          </Link>
          <Link
            href="/pricing"
            className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card p-4 text-center shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5"
          >
            <Zap className="h-5 w-5 text-primary" />
            <span className="text-xs font-medium text-foreground">Upgrade Plan</span>
          </Link>
          <Link
            href="/contact"
            className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card p-4 text-center shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5"
          >
            <Settings className="h-5 w-5 text-primary" />
            <span className="text-xs font-medium text-foreground">Get Help</span>
          </Link>
        </div>

        {/* Verification Banner — status-aware */}
        {!tutorVerified && (
          <div className="mb-6">
            <VerificationBanner
              status={(tutorVerificationStatus as "none" | "pending" | "approved" | "rejected") || "none"}
            />
          </div>
        )}

        {/* Tab Navigation */}
        <div className="mb-8 flex gap-1 overflow-x-auto scrollbar-hide rounded-2xl border border-border bg-card p-1.5 shadow-sm">
          {tabs.map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 rounded-xl border-0 bg-none px-4 py-2.5 text-sm font-medium shadow-none transition-all whitespace-nowrap ${
                  activeTab === tab.id
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
                {tab.id === "notifications" && unreadCount > 0 && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-primary-foreground">
                    {unreadCount}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {/* Profile Tab */}
        {activeTab === "profile" && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3 animate-fade-in">
            {/* Profile Summary Card */}
            <div className="lg:col-span-1">
              <div className="rounded-2xl border border-border bg-card p-6 shadow-md">
                <div className="flex flex-col items-center gap-4 text-center">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 overflow-hidden relative flex-shrink-0">
                    {user.profilePhoto ? (
                      <Image
                        src={user.profilePhoto}
                        alt={`${user.name} profile`}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <User className="h-10 w-10 text-primary" />
                    )}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-foreground">{user.name}</h2>
                    <p className="text-sm text-muted-foreground">{user.email}</p>
                  </div>

                  <span className="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700 dark:bg-green-900/30 dark:text-green-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Active
                  </span>

                  <div className="w-full border-t border-border pt-4">
                    <div className="flex flex-col gap-3">
                      {user.city && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <MapPin className="h-4 w-4 text-primary" />
                          {user.city}
                        </div>
                      )}
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Clock className="h-4 w-4 text-primary" />
                        {experience} years experience
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <IndianRupee className="h-4 w-4 text-primary" />
                        {fees}/hr
                      </div>
                    </div>
                  </div>

                  <Link
                    href="/profile"
                    className="inline-flex items-center gap-1 text-sm font-medium text-primary transition-colors hover:text-primary/80"
                  >
                    View Full Profile
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              {/* Quick Stats */}
              <div className="mt-4 grid grid-cols-2 gap-4">
                <div className="rounded-2xl border border-border bg-card p-4 text-center shadow-sm">
                  <div className="text-2xl font-bold text-primary">{profileViewsCount}</div>
                  <div className="text-xs text-muted-foreground">Profile Views</div>
                </div>
                <div className="rounded-2xl border border-border bg-card p-4 text-center shadow-sm">
                  <div className="text-2xl font-bold text-primary">{bookingsCount}</div>
                  <div className="text-xs text-muted-foreground">Inquiries</div>
                </div>
              </div>
            </div>

            {/* Editable Form */}
            <div className="lg:col-span-2">
              <div className="rounded-2xl border border-border bg-card p-6 shadow-md">
                <h2 className="mb-6 text-xl font-bold text-foreground">
                  Edit Your Profile
                </h2>

                <form onSubmit={handleSave} className="flex flex-col gap-5">
                  <div className="flex flex-col gap-1.5">
                    <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                      <BookOpen className="h-4 w-4 text-primary" />
                      Subjects<RequiredMark />
                    </label>
                    <input
                      type="text"
                      value={subjects}
                      onChange={(e) => setSubjects(e.target.value)}
                      maxLength={300}
                      placeholder="e.g. Mathematics, Physics"
                      className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/20"
                    />
                    <FieldHint>Comma-separated list. At least one subject required, max 300 characters.</FieldHint>
                  </div>



                  <div className="flex flex-col gap-1.5">
                    <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                      <Monitor className="h-4 w-4 text-primary" />
                      Teaching Mode
                    </label>
                    <select
                      value={teachingMode}
                      onChange={(e) => setTeachingMode(e.target.value)}
                      className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-ring/20"
                    >
                      <option value="online">Online</option>
                      <option value="offline">Offline</option>
                      <option value="both">Both</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                      <BookOpen className="h-4 w-4 text-primary" />
                      Languages
                    </label>
                    <input
                      type="text"
                      value={languages}
                      onChange={(e) => setLanguages(e.target.value)}
                      maxLength={120}
                      placeholder="e.g. English, Hindi"
                      className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/20"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                      <GraduationCap className="h-4 w-4 text-primary" />
                      Education
                    </label>
                    <input
                      type="text"
                      value={education}
                      onChange={(e) => setEducation(e.target.value)}
                      maxLength={200}
                      placeholder="e.g. B.Tech in Computer Science from IIT Delhi"
                      className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/20"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                      <Award className="h-4 w-4 text-primary" />
                      Certifications
                    </label>
                    <input
                      type="text"
                      value={certifications}
                      onChange={(e) => setCertifications(e.target.value)}
                      maxLength={300}
                      placeholder="e.g. AWS Certified Solutions Architect"
                      className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/20"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                        <Clock className="h-4 w-4 text-primary" />
                        Experience (years)
                      </label>
                      <input
                        type="number"
                        value={experience}
                        onChange={(e) => setExperience(e.target.value)}
                        min="0"
                        max="80"
                        step="1"
                        inputMode="numeric"
                        className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-ring/20"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                        <IndianRupee className="h-4 w-4 text-primary" />
                        Fees (per hour)
                      </label>
                      <input
                        type="number"
                        value={fees}
                        onChange={(e) => setFees(e.target.value)}
                        min="50"
                        max="50000"
                        step="1"
                        inputMode="numeric"
                        className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-ring/20"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                      <FileText className="h-4 w-4 text-primary" />
                      Description<RequiredMark />
                    </label>
                    <textarea
                      rows={4}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      minLength={30}
                      maxLength={1000}
                      placeholder="Tell parents about your teaching style..."
                      className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm leading-relaxed text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/20"
                    />
                    <div className="flex items-center justify-between gap-3">
                      <FieldHint>Minimum 30 characters required so parents learn about your style.</FieldHint>
                      <CharCounter value={description} min={30} max={1000} />
                    </div>
                  </div>

                  {/* Verification Documents — status-aware */}
                  {tutorVerificationStatus === "approved" ? (
                    <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm dark:border-green-800/50 dark:bg-green-950/20">
                      <ShieldCheck className="h-5 w-5 shrink-0 text-green-600 dark:text-green-400" />
                      <div>
                        <p className="font-semibold text-green-800 dark:text-green-300">Profile Verified</p>
                        <p className="text-xs text-green-700/80 dark:text-green-400/80">
                          Your verification documents have been approved.
                        </p>
                      </div>
                    </div>
                  ) : tutorVerificationStatus === "pending" ? (
                    <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm dark:border-amber-800/50 dark:bg-amber-950/20">
                      <Loader2 className="h-5 w-5 shrink-0 animate-spin text-amber-600 dark:text-amber-400" />
                      <div>
                        <p className="font-semibold text-amber-800 dark:text-amber-300">Verification under review</p>
                        <p className="text-xs text-amber-700/80 dark:text-amber-400/80">
                          Your verification request is under review. We will notify you once a decision is made.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 rounded-xl border border-border bg-muted/30 p-4">
                      <div className="flex flex-col gap-2">
                        <label className="text-sm font-medium text-foreground">Government ID</label>
                        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-background p-4 text-center transition-colors hover:border-primary/50 hover:bg-primary/5">
                          <Upload className="h-5 w-5 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">
                            {idFile ? idFile.name : idDocumentUrl ? "Update Government ID" : "Upload Government ID"}
                          </span>
                          <input
                            type="file"
                            className="hidden"
                            accept=".pdf,.jpg,.jpeg,.png"
                            onChange={(e) => {
                              if (e.target.files?.[0]) setIdFile(e.target.files[0])
                            }}
                          />
                        </label>
                        {idDocumentUrl && !idFile && (
                          <a href={idDocumentUrl} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline">
                            View Current Document
                          </a>
                        )}
                      </div>

                      <div className="flex flex-col gap-2">
                        <label className="text-sm font-medium text-foreground">Qualification Certificate</label>
                        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-background p-4 text-center transition-colors hover:border-primary/50 hover:bg-primary/5">
                          <Upload className="h-5 w-5 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">
                            {qualFile ? qualFile.name : qualDocumentUrl ? "Update Qualification Certificate" : "Upload Qualification Certificate"}
                          </span>
                          <input
                            type="file"
                            className="hidden"
                            accept=".pdf,.jpg,.jpeg,.png"
                            onChange={(e) => {
                              if (e.target.files?.[0]) setQualFile(e.target.files[0])
                            }}
                          />
                        </label>
                        {qualDocumentUrl && !qualFile && (
                          <a href={qualDocumentUrl} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline">
                            View Current Document
                          </a>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-4">
                    <button
                      type="submit"
                      disabled={isUploading}
                      className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
                    >
                      {isUploading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4" />
                      )}
                      {isUploading ? "Saving..." : "Save Changes"}
                    </button>
                    {saved && (
                      <span className="flex items-center gap-1 text-sm font-medium text-green-600 dark:text-green-400">
                        <CheckCircle2 className="h-4 w-4" />
                        Changes saved!
                      </span>
                    )}
                  </div>
                </form>
              </div>

              {/* Logout */}
              <div className="mt-6">
                <button
                  onClick={logout}
                  className="inline-flex items-center gap-2 rounded-xl border border-destructive/30 px-6 py-2.5 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Dashboard Tab (Bookings) */}
        {activeTab === "dashboard" && (
          <div className="animate-fade-in grid grid-cols-1 gap-6">
            <h2 className="text-xl font-bold text-foreground">Booking Management</h2>

            {bookedByMeSessions.length > 0 && (
              <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                <h3 className="mb-3 text-base font-semibold text-foreground">My Bookings (Booked by You)</h3>
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  {bookedByMeSessions.map((session) => (
                    <div key={session.id} className="rounded-xl border border-border bg-background p-4">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <div className="font-semibold text-foreground">{session.tutor?.name || "Tutor"}</div>
                        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                          Booked as Tutor
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(session.booking_date).toLocaleDateString("en-IN", {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                      <div className="mt-1 text-xs text-muted-foreground capitalize">
                        Mode: {session.session_mode || "online"} • Status: {session.status}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {bookingSessions.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {(["all", "pending", "confirmed", "rejected", "completed", "cancelled"] as BookingStatusFilter[]).map((status) => (
                  <button
                    key={status}
                    onClick={() => setBookingStatusFilter(status)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                      bookingStatusFilter === status
                        ? "border-foreground bg-foreground text-background"
                        : "border-border bg-card text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                    }`}
                  >
                    <span>{status === "all" ? "All" : status === "confirmed" ? "Accepted" : status.charAt(0).toUpperCase() + status.slice(1)}</span>
                    <span className={`rounded-full px-1.5 text-[10px] ${
                      bookingStatusFilter === status
                        ? "bg-background/20 text-background"
                        : "bg-muted text-foreground"
                    }`}>
                      {bookingStatusCounts[status]}
                    </span>
                  </button>
                ))}
              </div>
            )}
            {bookingSessions.length === 0 ? (
              <div className="rounded-2xl border border-border bg-card p-10 text-center shadow-sm">
                <CalendarDays className="mx-auto mb-4 h-10 w-10 text-muted-foreground/50" />
                <h3 className="mb-2 text-lg font-semibold text-foreground">No Bookings Yet</h3>
                <p className="text-sm text-muted-foreground">When students book a session with you, it will appear here.</p>
              </div>
            ) : filteredBookingSessions.length === 0 ? (
              <div className="rounded-2xl border border-border bg-card p-10 text-center shadow-sm">
                <CalendarDays className="mx-auto mb-4 h-10 w-10 text-muted-foreground/50" />
                <h3 className="mb-2 text-lg font-semibold text-foreground">No {bookingStatusFilter} bookings</h3>
                <p className="text-sm text-muted-foreground">Try switching the status filter to view more sessions.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {filteredBookingSessions.map((session) => {
                  const canRequestReschedule = session.status === "pending" || session.status === "confirmed"
                  const hasActiveRescheduleRequest = hasRescheduleRequest(session.notes)

                  return (
                  <div key={session.id} className="rounded-2xl border border-border bg-card p-5 shadow-sm transition-all hover:shadow-md">
                    <div className="mb-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                          <User className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <div className="font-semibold text-foreground">{session.student_name || "Student"}</div>
                          <div className="text-xs text-muted-foreground">
                            {new Date(session.booking_date).toLocaleDateString("en-IN", {
                              weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit"
                            })}
                          </div>
                        </div>
                      </div>
                      <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                        session.status === "confirmed" ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-300" :
                        session.status === "completed" ? "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/40 dark:bg-sky-950/30 dark:text-sky-300" :
                        session.status === "rejected" ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-300" :
                        session.status === "cancelled" ? "border-border bg-muted/50 text-muted-foreground" :
                        "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-300"
                      }`}>
                        <span className={`inline-block h-1.5 w-1.5 rounded-full ${
                          session.status === "confirmed" ? "bg-emerald-500" :
                          session.status === "completed" ? "bg-sky-500" :
                          session.status === "rejected" ? "bg-rose-500" :
                          session.status === "cancelled" ? "bg-zinc-400" :
                          "bg-amber-500"
                        }`} />
                        {session.status === "confirmed"
                          ? "Accepted"
                          : session.status.charAt(0).toUpperCase() + session.status.slice(1)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mb-4 rounded-xl bg-muted/40 p-3">
                      <div>
                        <div className="text-[10px] font-medium uppercase text-muted-foreground">Mode</div>
                        <div className="text-sm font-medium text-foreground flex items-center gap-1.5 mt-0.5">
                          {session.session_mode === "offline" ? <MapPin className="h-3.5 w-3.5 text-primary" /> : <Monitor className="h-3.5 w-3.5 text-primary" />}
                          <span className="capitalize">{session.session_mode}</span>
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-medium uppercase text-muted-foreground">Parent Contact</div>
                        <div className="text-sm font-medium text-foreground mt-0.5 truncate">{session.parent_contact || "N/A"}</div>
                      </div>
                      {session.subject && (
                        <div className="col-span-2">
                          <div className="text-[10px] font-medium uppercase text-muted-foreground">Subject</div>
                          <div className="text-sm font-medium text-foreground mt-0.5">{session.subject}</div>
                        </div>
                      )}
                    </div>

                    {session.notes && (
                      <div className="mb-4 text-xs text-muted-foreground bg-accent/30 rounded-lg p-2.5 border border-border/50">
                        <span className="font-semibold text-foreground/80">Notes:</span> {session.notes}
                      </div>
                    )}
                    {hasActiveRescheduleRequest && (
                      <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-2.5 py-1 text-[11px] font-medium text-foreground">
                        <span className="inline-block h-1.5 w-1.5 rounded-full bg-indigo-500" />
                        Reschedule requested
                      </span>
                    )}

                    {session.meeting_link && session.session_mode === "online" && (
                      <div className="mb-3 text-xs text-muted-foreground">
                        <span className="font-semibold text-foreground/80">Google Meet: </span>
                        <a href={session.meeting_link} target="_blank" rel="noreferrer" className="text-primary hover:underline truncate block">{session.meeting_link}</a>
                      </div>
                    )}
                    {session.location && session.session_mode === "offline" && (
                      <div className="mb-3 text-xs text-muted-foreground">
                        <span className="font-semibold text-foreground/80">Address: </span>
                        <span>{session.location}</span>
                      </div>
                    )}

                    <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
                      {session.status === "pending" && (
                        <>
                          <button
                            onClick={() => updateBookingStatus(session.id, "confirmed")}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-foreground px-3 text-xs font-semibold text-background transition-colors hover:bg-foreground/90"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Accept
                          </button>
                          <button
                            onClick={() => updateBookingStatus(session.id, "rejected")}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted/60"
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {session.status === "confirmed" && new Date(session.booking_date) <= new Date() && (
                        <button
                          onClick={() => updateBookingStatus(session.id, "completed")}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-foreground px-3 text-xs font-semibold text-background transition-colors hover:bg-foreground/90"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Mark Completed
                        </button>
                      )}
                      {(session.status === "pending" || session.status === "confirmed") && (
                        <button
                          onClick={() => updateBookingStatus(session.id, "cancelled")}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-destructive transition-colors hover:bg-destructive/5"
                        >
                          Cancel
                        </button>
                      )}
                      {canRequestReschedule && (
                        <button
                          onClick={() => {
                            setRescheduleBookingId(session.id)
                            setRescheduleDateTime("")
                            setRescheduleReason("")
                          }}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted/60"
                        >
                          Request Reschedule
                        </button>
                      )}
                    </div>
                    {rescheduleBookingId === session.id && (
                      <div className="mt-3 rounded-xl border border-border bg-muted/20 p-3">
                        <p className="mb-2 text-xs font-semibold text-foreground">Reschedule Request</p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          <input
                            type="datetime-local"
                            value={rescheduleDateTime}
                            onChange={(e) => setRescheduleDateTime(e.target.value)}
                            className="rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:border-primary focus:outline-none"
                          />
                          <input
                            type="text"
                            value={rescheduleReason}
                            onChange={(e) => setRescheduleReason(e.target.value)}
                            placeholder="Reason"
                            className="rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                          />
                        </div>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <button
                            onClick={async () => {
                              if (!rescheduleDateTime || !rescheduleReason.trim()) {
                                toast.error("Please add date/time and reason")
                                return
                              }

                              const nextNotes = buildRescheduleNote(session.notes || "", "Tutor", rescheduleDateTime, rescheduleReason)
                              const { error } = await supabase
                                .from("bookings")
                                .update({ notes: nextNotes })
                                .eq("id", session.id)

                              if (error) {
                                toast.error("Could not request reschedule")
                                return
                              }

                              setBookingSessions((prev) =>
                                prev.map((b) =>
                                  b.id === session.id ? { ...b, notes: nextNotes } : b
                                )
                              )
                              setRescheduleBookingId(null)
                              setRescheduleDateTime("")
                              setRescheduleReason("")
                              toast.success("Reschedule request sent")
                            }}
                            className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                          >
                            Send Request
                          </button>
                          <button
                            onClick={() => {
                              setRescheduleBookingId(null)
                              setRescheduleDateTime("")
                              setRescheduleReason("")
                            }}
                            className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                    {session.status === "confirmed" && new Date(session.booking_date) > new Date() && (
                      <p className="mt-2 text-[11px] text-muted-foreground">
                        You can mark this session completed after the scheduled time.
                      </p>
                    )}
                    {session.status === "completed" && (
                      <p className="mt-2 text-[11px] text-muted-foreground">
                        Session completed. Parent can now leave a review.
                      </p>
                    )}
                  </div>
                )})}
              </div>
            )}
          </div>
        )}



        {/* Notifications Tab */}
        {activeTab === "notifications" && (
          <div className="animate-fade-in">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-foreground">Notifications</h2>
              {unreadCount > 0 && (
                <button
                  onClick={markAllRead}
                  className="text-sm font-medium text-primary transition-colors hover:text-primary/80"
                >
                  Mark all as read
                </button>
              )}
            </div>
            <div className="flex flex-col gap-3">
              {user.notifications.length === 0 ? (
                <div className="rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
                  <Bell className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">No notifications yet</p>
                </div>
              ) : (
                user.notifications.map((notif) => (
                  <div
                    key={notif.id}
                    className={`rounded-2xl border bg-card p-5 shadow-sm transition-all ${
                      notif.read ? "border-border" : "border-primary/30 bg-primary/5"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          notif.type === "success"
                            ? "bg-green-100 dark:bg-green-900/30"
                            : notif.type === "warning"
                              ? "bg-amber-100 dark:bg-amber-900/30"
                              : "bg-primary/10"
                        }`}
                      >
                        {notif.type === "success" ? (
                          <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
                        ) : (
                          <Bell className="h-4 w-4 text-primary" />
                        )}
                      </div>
                      <div className="flex-1">
                        <h4 className="text-sm font-semibold text-foreground">{notif.title}</h4>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{notif.message}</p>
                        <p className="mt-1 text-[10px] text-muted-foreground/60">
                          {new Date(notif.date).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                      {!notif.read && (
                        <div className="h-2 w-2 shrink-0 rounded-full bg-primary" />
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
