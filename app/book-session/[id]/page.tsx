"use client"

import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { useEffect, useState } from "react"
import { useAuth } from "@/context/auth-context"
import { createClient } from "@/utils/supabase/client"
import { TutorAvatar } from "@/components/tutor-avatar"
import {
  validateName,
  validatePhone,
  validateSubject,
  validateUrl,
  validateAddress,
  sanitizeText,
  sanitizeMultiline,
  sanitizeDigits,
  stripUnsafe,
} from "@/lib/validation"
import { RequiredMark, FieldHint, CharCounter } from "@/components/form-helpers"
import {


  ArrowLeft,
  BookOpen,
  MapPin,
  Clock,
  IndianRupee,
  Star,
  ShieldCheck,
  Calendar,
  User,
  Phone,
  FileText,
  Monitor,
  CheckCircle2,
  Lock,
  AlertTriangle,
  Loader2,
} from "lucide-react"

const supabase = createClient()

const timeSlots = [
  "9:00 AM",
  "10:00 AM",
  "11:00 AM",
  "12:00 PM",
  "2:00 PM",
  "3:00 PM",
  "4:00 PM",
  "5:00 PM",
  "6:00 PM",
  "7:00 PM",
]

export default function BookSessionPage() {
  const params = useParams()
  const router = useRouter()
  const { isLoggedIn, user } = useAuth()
  const tutorId = params.id as string

  // All hooks must be called before any conditional returns
  const [selectedDate, setSelectedDate] = useState("")
  const [selectedTime, setSelectedTime] = useState("")
  const [selectedSubject, setSelectedSubject] = useState("")
  const [sessionMode, setSessionMode] = useState<"online" | "offline">("online")
  const [meetingLink, setMeetingLink] = useState("")
  const [location, setLocation] = useState("")
  const [studentName, setStudentName] = useState("")
  const [parentContact, setParentContact] = useState("")
  const [notes, setNotes] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isBooked, setIsBooked] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [tutor, setTutor] = useState<any | null>(null)
  const [tutorLoading, setTutorLoading] = useState(true)

  // Use useEffect to fetch from Supabase
  useEffect(() => {
    const fetchTutor = async () => {
      const { data, error } = await supabase.from("tutors").select("*").eq("id", params?.id).single()
      if (data) {
        setTutor({
          id: data.id,
          userId: data.user_id,
          name: data.name,
          subjects: data.subjects_or_skills || [],
          experience: data.experience || "0 years",
          fees: data.hourly_rate ? `${data.hourly_rate}` : "0",
          city: data.city,
          image: data.avatar || `/tutors/tutor-1.jpg`,
          rating: Number(data.rating) || 0,
          isVerified: true,
          verificationStatus: "approved"
        })
      }
      setTutorLoading(false)
    }
    if (params?.id) fetchTutor()
  }, [params?.id])

  // All initial checks
  if (!isLoggedIn) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-background px-4">
        <div className="mx-auto max-w-md text-center animate-fade-in">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
            <Lock className="h-10 w-10 text-primary" />
          </div>
          <h1 className="mb-2 text-2xl font-bold text-foreground">Login Required</h1>
          <p className="mb-6 text-muted-foreground">
            Please log in to book a session.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              href={`/login-parent?redirect=${encodeURIComponent(`/book-session/${tutorId}`)}`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98]"
            >
              Log In
            </Link>
            <Link
              href={`/signup-parent?redirect=${encodeURIComponent(`/book-session/${tutorId}`)}`}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-6 py-2.5 text-sm font-medium text-foreground transition-all hover:bg-accent active:scale-[0.98]"
            >
              Sign Up
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (tutorLoading) {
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
          <h1 className="mb-2 text-2xl font-bold text-foreground">Provider Not Found</h1>
          <p className="mb-6 text-muted-foreground">
            {"The provider you're trying to book doesn't exist or has been removed."}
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

  const isVerified = tutor.isVerified && tutor.verificationStatus === "approved"

  // Get min date (today)
  const today = new Date()
  const minDate = today.toISOString().split("T")[0]
  // Max date: 30 days from now
  const maxDate = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .split("T")[0]

  const validate = () => {
    const newErrors: Record<string, string> = {}
    if (!selectedDate) newErrors.date = "Please select a date"
    if (!selectedTime) newErrors.time = "Please select a time slot"

    const subjErr = validateSubject(selectedSubject || "")
    if (subjErr) newErrors.subject = subjErr

    const nameErr = validateName(studentName)
    if (nameErr) newErrors.studentName = nameErr

    const phoneErr = validatePhone(parentContact, "+91")
    if (phoneErr) newErrors.parentContact = phoneErr

    if (sessionMode === "online") {
      const urlErr = validateUrl(meetingLink)
      if (urlErr) newErrors.meetingLink = urlErr
    } else {
      const addrErr = validateAddress(location)
      if (addrErr) newErrors.location = addrErr
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleBooking = async () => {
    if (isSubmitting) return
    if (!validate()) return

    setIsSubmitting(true)

    // Prevent booking unverified providers
    if (!tutor?.isVerified) {
      setErrors({ submit: "Only verified tutors can be booked. Please choose another provider." })
      setIsSubmitting(false)
      return
    }

    // Construct proper ISO timestamp from date and time
    const bookingDateStr = `${selectedDate}T${convertTime12to24(selectedTime)}:00Z`

    // Prevent duplicate slot bookings for same tutor + date time
    const { data: existingSlot } = await supabase
      .from("bookings")
      .select("id")
      .eq("tutor_id", tutor.id)
      .eq("booking_date", bookingDateStr)
      .in("status", ["pending", "confirmed"])
      .limit(1)
      .maybeSingle()

    if (existingSlot) {
      setErrors({ submit: "This time slot is already taken. Please choose a different slot." })
      setIsSubmitting(false)
      return
    }

    try {
      const insertPayload: any = {
        parent_id: user?.id,
        tutor_id: tutor.id,
        booking_date: bookingDateStr,
        status: 'pending',
        student_name: sanitizeText(stripUnsafe(studentName)),
        parent_contact: sanitizeDigits(parentContact),
        notes: sanitizeMultiline(stripUnsafe(notes)).slice(0, 500),
        session_mode: sessionMode,
        subject: selectedSubject ? sanitizeText(stripUnsafe(selectedSubject)) : null,
      }

      if (sessionMode === 'online') {
        insertPayload.meeting_link = meetingLink.trim()
      } else {
        insertPayload.location = sanitizeText(stripUnsafe(location))
      }

      const { data, error } = await supabase.from("bookings").insert(insertPayload).select().single()

      if (error) {
        console.error("Booking error", {
          message: error.message,
          details: (error as any).details,
          hint: (error as any).hint,
          code: (error as any).code,
        })
        const friendly = error.message
          ? `Failed to book session: ${error.message}`
          : "Failed to book session. Please try again."
        setErrors({ submit: friendly })
      } else {
        setIsBooked(true)
      }
    } catch (e) {
      console.error(e)
      setErrors({ submit: "An unexpected error occurred during booking." })
    }

    setIsSubmitting(false)
  }

  // helper to convert 12hr to 24hr string for ISO
  const convertTime12to24 = (time12h: string) => {
    const [time, modifier] = time12h.split(' ')
    let [hours, minutes] = time.split(':')
    if (hours === '12') hours = '00'
    if (modifier === 'PM') hours = String(parseInt(hours, 10) + 12)
    return `${hours.padStart(2, '0')}:${minutes}`
  }

  // Success state
  if (isBooked) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-background px-4">
        <div className="mx-auto max-w-md text-center animate-scale-in">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
            <CheckCircle2 className="h-10 w-10 text-green-600 dark:text-green-400" />
          </div>
          <h1 className="mb-2 text-2xl font-bold text-foreground">Service Booked Successfully</h1>
          <p className="mb-2 text-muted-foreground">
            Your service with <span className="font-semibold text-foreground">{tutor.name}</span> has been booked.
          </p>
          <div className="mx-auto mb-6 max-w-xs rounded-xl border border-border bg-card p-4 text-left shadow-sm">
            <div className="flex flex-col gap-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Date</span>
                <span className="font-medium text-foreground">
                  {new Date(selectedDate).toLocaleDateString("en-IN", {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Time</span>
                <span className="font-medium text-foreground">{selectedTime}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Mode</span>
                <span className="font-medium capitalize text-foreground">{sessionMode}</span>
              </div>
              {sessionMode === "online" ? (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Meeting Link</span>
                  <a href={meetingLink} target="_blank" rel="noreferrer" className="text-sm font-medium text-primary hover:underline truncate max-w-[50%]">
                    {meetingLink || "Not set"}
                  </a>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Location</span>
                  <span className="font-medium text-foreground truncate max-w-[50%]">{location || "Not set"}</span>
                </div>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98]"
            >
              Back to Home
            </Link>
            <Link
              href={user?.isTutor ? "/tutor-dashboard" : "/dashboard-parent"}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-6 py-2.5 text-sm font-medium text-foreground transition-all hover:bg-accent active:scale-[0.98]"
            >
              Go to Dashboard
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-background px-4 py-8 md:py-12">
      <div className="mx-auto max-w-5xl">
        {/* Back Button */}
        <Link
          href={`/tutor/${tutor.userId || tutor.id}`}
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Profile
        </Link>

        <h1 className="mb-8 text-2xl font-bold text-foreground md:text-3xl animate-fade-in-up">
          Book a Service
        </h1>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Left: Tutor Info + Form */}
          <div className="flex flex-col gap-6 lg:col-span-2">
            {/* Tutor Info Card */}
            <div className="flex gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm animate-fade-in-up">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted">
                <TutorAvatar src={tutor.image} name={tutor.name} size={80} />
              </div>
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-foreground">{tutor.name}</h2>
                  {isVerified && (
                    <ShieldCheck className="h-4 w-4 text-primary" />
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                {tutor.subjects.map((s: string) => (
                    <span
                      key={s}
                      className="rounded-lg bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary"
                    >
                      {s}
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {tutor.experience}
                  </span>
                  <span className="flex items-center gap-1">
                    <IndianRupee className="h-3 w-3" />
                    {tutor.fees}
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {tutor.city}
                  </span>
                  <span className="flex items-center gap-1">
                    <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                    {tutor.rating}
                  </span>
                </div>
              </div>
            </div>

            {/* Booking Form */}
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm animate-fade-in-up animation-delay-100">
              <h3 className="mb-5 text-lg font-bold text-foreground">Session Details</h3>

              <div className="flex flex-col gap-5">
                {/* Subject / Service Selection */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="session-subject"
                    className="flex items-center gap-2 text-sm font-medium text-foreground"
                  >
                    <BookOpen className="h-4 w-4 text-primary" />
                    Subject / Service
                  </label>
                  <select
                    id="session-subject"
                    value={selectedSubject}
                    onChange={(e) => {
                      setSelectedSubject(e.target.value)
                      setErrors((prev) => ({ ...prev, subject: "" }))
                    }}
                    className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-ring/20"
                  >
                    <option value="">Select a subject</option>
                    {(tutor.subjects || []).map((subject: string) => (
                      <option key={subject} value={subject}>
                        {subject}
                      </option>
                    ))}
                  </select>
                  {errors.subject && (
                    <p className="text-xs text-destructive">{errors.subject}</p>
                  )}
                </div>

                {/* Date Selection */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="session-date"
                    className="flex items-center gap-2 text-sm font-medium text-foreground"
                  >
                    <Calendar className="h-4 w-4 text-primary" />
                    Select Date
                  </label>
                  <input
                    id="session-date"
                    type="date"
                    min={minDate}
                    max={maxDate}
                    value={selectedDate}
                    onChange={(e) => {
                      setSelectedDate(e.target.value)
                      setErrors((prev) => ({ ...prev, date: "" }))
                    }}
                    className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-ring/20"
                  />
                  {errors.date && (
                    <p className="text-xs text-destructive">{errors.date}</p>
                  )}
                </div>

                {/* Time Slots */}
                <div className="flex flex-col gap-1.5">
                  <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                    <Clock className="h-4 w-4 text-primary" />
                    Select Time Slot
                  </label>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {timeSlots.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => {
                          setSelectedTime(slot)
                          setErrors((prev) => ({ ...prev, time: "" }))
                        }}
                        className={`rounded-xl border px-3 py-2 text-xs font-medium transition-all active:scale-95 ${
                          selectedTime === slot
                            ? "border-primary bg-primary text-primary-foreground shadow-sm"
                            : "border-border bg-background text-muted-foreground hover:border-primary/50 hover:bg-accent"
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                  {errors.time && (
                    <p className="text-xs text-destructive">{errors.time}</p>
                  )}
                </div>

                {/* Session Mode */}
                <div className="flex flex-col gap-1.5">
                  <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                    <Monitor className="h-4 w-4 text-primary" />
                    Session Mode
                  </label>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setSessionMode("online")}
                      className={`flex flex-1 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-all active:scale-95 ${
                        sessionMode === "online"
                          ? "border-primary bg-primary text-primary-foreground shadow-sm"
                          : "border-border bg-background text-muted-foreground hover:border-primary/50"
                      }`}
                    >
                      Online
                    </button>
                    <button
                      type="button"
                      onClick={() => setSessionMode("offline")}
                      className={`flex flex-1 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-all active:scale-95 ${
                        sessionMode === "offline"
                          ? "border-primary bg-primary text-primary-foreground shadow-sm"
                          : "border-border bg-background text-muted-foreground hover:border-primary/50"
                      }`}
                    >
                      Offline
                    </button>
                  </div>
                </div>

                {/* Conditional field by mode: Google Meet Link (online) or Address (offline) */}
                {sessionMode === "online" ? (
                  <div className="flex flex-col gap-1.5 animate-fade-in">
                    <label htmlFor="meeting-link" className="flex items-center gap-2 text-sm font-medium text-foreground">
                      <Monitor className="h-4 w-4 text-primary" />
                      Google Meet Link
                      <span className="text-destructive">*</span>
                    </label>
                    <input
                      id="meeting-link"
                      type="url"
                      placeholder="https://meet.google.com/xyz-abc-def"
                      value={meetingLink}
                      onChange={(e) => {
                        setMeetingLink(e.target.value)
                        setErrors((prev) => ({ ...prev, meetingLink: "" }))
                      }}
                      className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/20"
                    />
                    {errors.meetingLink && <p className="text-xs text-destructive">{errors.meetingLink}</p>}
                    {!errors.meetingLink && <FieldHint>Required — must start with https:// (Google Meet, Zoom, etc.).</FieldHint>}
                  </div>
                ) : (
                  <div className="flex flex-col gap-1.5 animate-fade-in">
                    <label htmlFor="location" className="flex items-center gap-2 text-sm font-medium text-foreground">
                      <MapPin className="h-4 w-4 text-primary" />
                      Address
                      <span className="text-destructive">*</span>
                    </label>
                    <textarea
                      id="location"
                      rows={3}
                      placeholder="Enter the full address for the offline session"
                      value={location}
                      onChange={(e) => {
                        setLocation(e.target.value)
                        setErrors((prev) => ({ ...prev, location: "" }))
                      }}
                      className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/20"
                    />
                    {errors.location && <p className="text-xs text-destructive">{errors.location}</p>}
                    {!errors.location && <FieldHint>Required — minimum 10 characters with full street, area and city.</FieldHint>}
                  </div>
                )}

                {/* Student Name */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="student-name"
                    className="flex items-center gap-2 text-sm font-medium text-foreground"
                  >
                    <User className="h-4 w-4 text-primary" />
                    Student Name<RequiredMark />
                  </label>
                  <input
                    id="student-name"
                    type="text"
                    placeholder="Enter student's full name"
                    value={studentName}
                    maxLength={50}
                    autoComplete="name"
                    onChange={(e) => {
                      setStudentName(e.target.value)
                      setErrors((prev) => ({ ...prev, studentName: "" }))
                    }}
                    className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/20"
                  />
                  {errors.studentName && (
                    <p className="text-xs text-destructive">{errors.studentName}</p>
                  )}
                  {!errors.studentName && <FieldHint>Required — letters only, 2–50 characters.</FieldHint>}
                </div>

                {/* Parent Contact */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="parent-contact"
                    className="flex items-center gap-2 text-sm font-medium text-foreground"
                  >
                    <Phone className="h-4 w-4 text-primary" />
                    Parent Contact Number<RequiredMark />
                  </label>
                  <input
                    id="parent-contact"
                    type="tel"
                    placeholder="10-digit mobile number"
                    maxLength={10}
                    value={parentContact}
                    onChange={(e) => {
                      setParentContact(e.target.value.replace(/\D/g, ""))
                      setErrors((prev) => ({ ...prev, parentContact: "" }))
                    }}
                    className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/20"
                  />
                  {errors.parentContact && (
                    <p className="text-xs text-destructive">{errors.parentContact}</p>
                  )}
                  {!errors.parentContact && <FieldHint>Required — 10 digits, no spaces or country code.</FieldHint>}
                </div>

                {/* Notes */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="booking-notes"
                    className="flex items-center gap-2 text-sm font-medium text-foreground"
                  >
                    <FileText className="h-4 w-4 text-primary" />
                    Additional Notes
                    <span className="text-xs text-muted-foreground">(Optional)</span>
                  </label>
                  <textarea
                    id="booking-notes"
                    rows={3}
                    placeholder="Any specific topics or requirements..."
                    value={notes}
                    maxLength={500}
                    onChange={(e) => setNotes(e.target.value)}
                    className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm leading-relaxed text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/20"
                  />
                  <div className="flex items-center justify-between gap-3">
                    <FieldHint>Optional. Helps the provider prepare for the session.</FieldHint>
                    <CharCounter value={notes} max={500} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Booking Summary */}
          <div className="lg:col-span-1">
            <div className="sticky top-24 rounded-2xl border border-border bg-card p-6 shadow-sm animate-fade-in-up animation-delay-200">
              <h3 className="mb-5 text-lg font-bold text-foreground">Booking Summary</h3>

              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted">
                    <TutorAvatar src={tutor.image} name={tutor.name} size={48} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{tutor.name}</p>
                    <p className="text-xs text-muted-foreground">{tutor.subjects.join(", ")}</p>
                  </div>
                </div>

                <div className="border-t border-border" />

                <div className="flex flex-col gap-2.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Date</span>
                    <span className="font-medium text-foreground">
                      {selectedDate
                        ? new Date(selectedDate).toLocaleDateString("en-IN", {
                            weekday: "short",
                            day: "numeric",
                            month: "short",
                          })
                        : "Not selected"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Time</span>
                    <span className="font-medium text-foreground">
                      {selectedTime || "Not selected"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Mode</span>
                    <span className="font-medium capitalize text-foreground">
                      {sessionMode}
                    </span>
                  </div>
                </div>

                <div className="border-t border-border" />

                {errors.submit && (
                  <p className="mt-3 rounded-lg border border-destructive/20 bg-destructive/10 p-2 text-center text-xs font-medium text-destructive">
                    {errors.submit}
                  </p>
                )}

                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-foreground">Session Fee</span>
                  <span className="text-lg font-bold text-primary">
                    {"₹"}{tutor.fees}
                  </span>
                </div>

                <button
                  onClick={handleBooking}
                  disabled={isSubmitting}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-md transition-all hover:bg-primary/90 hover:shadow-lg hover:-translate-y-0.5 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Booking...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Confirm Booking
                    </>
                  )}
                </button>

                <p className="text-center text-xs text-muted-foreground">
                  You can contact the tutor via WhatsApp after booking.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
