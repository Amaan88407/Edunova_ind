"use client"

import { useAuth } from "@/context/auth-context"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useEffect, useMemo, useState, type ElementType } from "react"
import { createClient } from "@/utils/supabase/client"
import { toast } from "sonner"
import {
  Bell,
  CalendarDays,
  CheckCircle2,
  Heart,
  LayoutDashboard,
  Loader2,
  LogOut,
} from "lucide-react"

const supabase = createClient()

type BookingStatus = "pending" | "confirmed" | "rejected" | "completed" | "cancelled"
type TabId = "overview" | "bookings" | "notifications"

interface Booking {
  id: string
  tutorId: string
  tutorName: string
  tutorImage: string
  subjects: string[]
  subject?: string
  date: string
  time: string
  mode: "online" | "offline"
  status: BookingStatus | string
  studentName: string
  parentContact: string
  notes: string
  meetingLink?: string
  location?: string
  fees: string
  bookedAt: string
}

interface TutorCard {
  id: string
  name: string
  subjects: string[]
  fees: string
  city: string
  image: string
  rating: number
  reviewCount: number
}

const tabs: { id: TabId; label: string; icon: ElementType }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "bookings", label: "My Bookings", icon: CalendarDays },
  { id: "notifications", label: "Notifications", icon: Bell },
]

function DashboardLoading() {
  return (
    <div className="flex min-h-[calc(100vh-60px)] items-center justify-center bg-background">
      <div className="text-center">
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
        <p className="mt-3 text-sm text-muted-foreground">Loading dashboard...</p>
      </div>
    </div>
  )
}

export default function DashboardParentPage() {
  const { user, isLoggedIn, isLoading: isAuthLoading, logout, updateUser } = useAuth()
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<TabId>("overview")
  const [bookings, setBookings] = useState<Booking[]>([])
  const [savedTutors, setSavedTutors] = useState<TutorCard[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState("")
  const [bookingStatusFilter, setBookingStatusFilter] = useState<"all" | BookingStatus>("all")
  const [overviewBookingStatusFilter, setOverviewBookingStatusFilter] = useState<"all" | BookingStatus>("all")

  useEffect(() => {
    if (!isAuthLoading && isLoggedIn && user?.isTutor) {
      router.replace("/tutor-dashboard")
    }
  }, [isAuthLoading, isLoggedIn, router, user?.isTutor])

  useEffect(() => {
    if (!isAuthLoading && !isLoggedIn) {
      router.replace("/login")
    }
  }, [isAuthLoading, isLoggedIn, router])

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!user?.id) {
        setIsLoading(false)
        return
      }

      setIsLoading(true)
      setLoadError("")

      try {
        const { data: bookingRows, error: bookingError } = await supabase
          .from("bookings")
          .select("*")
          .eq("parent_id", user.id)
          .order("booking_date", { ascending: false })

        if (bookingError) {
          console.error("Failed to load bookings:", bookingError)
        }

        const rawBookings = bookingRows || []
        const tutorIds = [...new Set(rawBookings.map((booking: any) => booking.tutor_id).filter(Boolean))]
        const tutorMap = new Map<string, any>()

        if (tutorIds.length > 0) {
          const { data: tutorRows, error: tutorError } = await supabase
            .from("tutors")
            .select("id, name, avatar, subjects_or_skills, hourly_rate, city, rating, review_count")
            .in("id", tutorIds)

          if (tutorError) {
            console.error("Failed to load booking tutor details:", tutorError)
          }

          tutorRows?.forEach((tutor: any) => {
            tutorMap.set(tutor.id, tutor)
          })
        }

        setBookings(
          rawBookings.map((booking: any) => {
            const tutor = tutorMap.get(booking.tutor_id)
            return {
              id: booking.id,
              tutorId: booking.tutor_id,
              tutorName: tutor?.name || "Tutor",
              tutorImage: tutor?.avatar || "/tutors/tutor-1.jpg",
              subjects: tutor?.subjects_or_skills || [],
              date: booking.booking_date,
              time: new Date(booking.booking_date).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }),
              mode: booking.session_mode || "online",
              status: booking.status || "pending",
              studentName: booking.student_name || "Student",
              parentContact: booking.parent_contact || "",
              notes: booking.notes || "",
              meetingLink: booking.meeting_link || undefined,
              location: booking.location || undefined,
              fees: tutor?.hourly_rate ? `${tutor.hourly_rate}` : "800",
              bookedAt: booking.created_at,
              subject: booking.subject || undefined,
            }
          })
        )

        if (user.savedTutors && user.savedTutors.length > 0) {
          const { data: tutorRows, error: tutorError } = await supabase
            .from("tutors")
            .select("id, name, avatar, subjects_or_skills, hourly_rate, city, rating, review_count")
            .in("id", user.savedTutors)
            .eq("verification_status", "approved")

          if (tutorError) {
            console.error("Failed to load saved tutors:", tutorError)
          }

          setSavedTutors(
            (tutorRows || []).map((tutor: any) => ({
              id: tutor.id,
              name: tutor.name,
              subjects: tutor.subjects_or_skills || [],
              fees: tutor.hourly_rate ? `${tutor.hourly_rate}/hr` : "0/hr",
              city: tutor.city || "",
              image: tutor.avatar || "/tutors/tutor-1.jpg",
              rating: Number(tutor.rating) || 0,
              reviewCount: Number(tutor.review_count) || 0,
            }))
          )
        } else {
          setSavedTutors([])
        }
      } catch (error) {
        console.error("Failed to load parent dashboard data:", error)
        setLoadError("Could not load dashboard data. Please refresh and try again.")
        toast.error("Could not load dashboard data. Please refresh and try again.")
      } finally {
        setIsLoading(false)
      }
    }

    if (isLoggedIn && user?.id) {
      fetchDashboardData()
    }
  }, [isLoggedIn, user?.id, user?.savedTutors])

  // Realtime: refetch bookings when their status changes (e.g. tutor accepts/rejects).
  useEffect(() => {
    if (!isLoggedIn || !user?.id) return

    const refetchBookings = async () => {
      const { data: bookingRows } = await supabase
        .from("bookings")
        .select("*")
        .eq("parent_id", user.id)
        .order("booking_date", { ascending: false })

      const rawBookings = bookingRows || []
      const tutorIds = [...new Set(rawBookings.map((b: any) => b.tutor_id).filter(Boolean))]
      const tutorMap = new Map<string, any>()
      if (tutorIds.length > 0) {
        const { data: tutorRows } = await supabase
          .from("tutors")
          .select("id, name, avatar, subjects_or_skills, hourly_rate, city, rating, review_count")
          .in("id", tutorIds)
        tutorRows?.forEach((t: any) => tutorMap.set(t.id, t))
      }

      setBookings(
        rawBookings.map((booking: any) => {
          const tutor = tutorMap.get(booking.tutor_id)
          return {
            id: booking.id,
            tutorId: booking.tutor_id,
            tutorName: tutor?.name || "Tutor",
            tutorImage: tutor?.avatar || "/tutors/tutor-1.jpg",
            subjects: tutor?.subjects_or_skills || [],
            date: booking.booking_date,
            time: new Date(booking.booking_date).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }),
            mode: booking.session_mode || "online",
            status: booking.status || "pending",
            studentName: booking.student_name || "Student",
            parentContact: booking.parent_contact || "",
            notes: booking.notes || "",
            meetingLink: booking.meeting_link || undefined,
            location: booking.location || undefined,
            fees: tutor?.hourly_rate ? `${tutor.hourly_rate}` : "800",
            bookedAt: booking.created_at,
            subject: booking.subject || undefined,
          }
        })
      )
    }

    const channel = supabase
      .channel(`bookings-parent-${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "bookings", filter: `parent_id=eq.${user.id}` },
        () => { refetchBookings() }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [isLoggedIn, user?.id])

  const unreadCount = user?.notifications?.filter((notification) => !notification.read).length || 0
  const completedSessionsCount = bookings.filter((booking) => booking.status === "completed").length
  const bookingStatusCounts = useMemo(
    () => ({
      all: bookings.length,
      pending: bookings.filter((booking) => booking.status === "pending").length,
      confirmed: bookings.filter((booking) => booking.status === "confirmed").length,
      rejected: bookings.filter((booking) => booking.status === "rejected").length,
      completed: bookings.filter((booking) => booking.status === "completed").length,
      cancelled: bookings.filter((booking) => booking.status === "cancelled").length,
    }),
    [bookings]
  )

  const filteredBookings = bookings.filter(
    (booking) => bookingStatusFilter === "all" || booking.status === bookingStatusFilter
  )
  const overviewBookings = bookings
    .filter((booking) => overviewBookingStatusFilter === "all" || booking.status === overviewBookingStatusFilter)
    .slice(0, 2)

  const markAllRead = () => {
    if (!user) return
    updateUser({
      notifications: user.notifications.map((notification) => ({ ...notification, read: true })),
    })
  }

  if (isAuthLoading || !isLoggedIn || !user) {
    return <DashboardLoading />
  }

  if (isLoading) {
    return <DashboardLoading />
  }

  return (
    <div className="bg-background px-4 py-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Welcome back, {user.name}</h1>
            <p className="text-muted-foreground">Manage your bookings, saved tutors, and subscription</p>
          </div>
          <button
            onClick={logout}
            className="inline-flex items-center gap-2 rounded-xl border border-destructive/30 px-4 py-2.5 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>

        {loadError && (
          <div className="mb-6 rounded-2xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {loadError}
          </div>
        )}

        <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                <CalendarDays className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="text-2xl font-bold text-foreground">{bookings.length}</div>
                <div className="text-xs text-muted-foreground">Bookings</div>
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                <Heart className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="text-2xl font-bold text-foreground">{savedTutors.length}</div>
                <div className="text-xs text-muted-foreground">Saved Tutors</div>
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                <CheckCircle2 className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="text-2xl font-bold text-foreground">{completedSessionsCount}</div>
                <div className="text-xs text-muted-foreground">Completed</div>
              </div>
            </div>
          </div>
        </div>

        <div className="mb-8 rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm font-medium text-foreground">Profile Completion</span>
            <span className="text-sm font-semibold text-primary">{user.profileCompletion}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary" style={{ width: `${user.profileCompletion}%` }} />
          </div>
          {user.profileCompletion < 100 && (
            <p className="mt-2 text-xs text-muted-foreground">
              Complete your profile to get better recommendations. <Link href="/profile" className="font-medium text-primary hover:underline">Complete now</Link>
            </p>
          )}
        </div>

        <div className="mb-8 flex gap-1 overflow-x-auto rounded-2xl border border-border bg-card p-1.5 shadow-sm">
          {tabs.map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium whitespace-nowrap ${
                  activeTab === tab.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
                {tab.id === "notifications" && unreadCount > 0 && (
                  <span className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-[10px] font-bold text-primary-foreground">
                    {unreadCount}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {activeTab === "overview" && (
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-foreground">Recent Bookings</h2>
                <select
                  value={overviewBookingStatusFilter}
                  onChange={(e) => setOverviewBookingStatusFilter(e.target.value as "all" | BookingStatus)}
                  className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="all">All</option>
                  <option value="pending">Pending</option>
                  <option value="confirmed">Accepted</option>
                  <option value="rejected">Rejected</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              {overviewBookings.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 px-4 py-10 text-center">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <CalendarDays className="h-5 w-5" />
                  </span>
                  <p className="text-sm font-medium text-foreground">No bookings yet</p>
                  <p className="text-xs text-muted-foreground">Your upcoming and past sessions will appear here.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {overviewBookings.map((booking) => {
                    const statusBadge =
                      booking.status === "confirmed"
                        ? { cls: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-300", dot: "bg-emerald-500", label: "Accepted" }
                        : booking.status === "rejected"
                          ? { cls: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-300", dot: "bg-rose-500", label: "Rejected" }
                          : booking.status === "completed"
                            ? { cls: "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/40 dark:bg-sky-950/30 dark:text-sky-300", dot: "bg-sky-500", label: "Completed" }
                            : booking.status === "cancelled"
                              ? { cls: "border-border bg-muted/50 text-muted-foreground", dot: "bg-zinc-400", label: "Cancelled" }
                              : { cls: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-300", dot: "bg-amber-500", label: "Pending" }
                    return (
                      <div key={booking.id} className="rounded-xl border border-border p-4 transition-colors hover:bg-muted/30">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <div className="font-medium text-foreground">{booking.tutorName}</div>
                            <div className="text-xs text-muted-foreground">
                              {new Date(booking.date).toLocaleDateString("en-IN")} • {booking.time}
                            </div>
                          </div>
                          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${statusBadge.cls}`}>
                            <span className={`inline-block h-1.5 w-1.5 rounded-full ${statusBadge.dot}`} />
                            {statusBadge.label}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-foreground">Saved Tutors</h2>
                <span className="text-sm text-muted-foreground">{savedTutors.length} saved</span>
              </div>
              {savedTutors.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border bg-muted/20 px-4 py-8 text-center">
                  <p className="text-sm font-medium text-foreground">No saved tutors yet</p>
                  <p className="text-xs text-muted-foreground">Tap the heart on any tutor to save them here.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {savedTutors.map((tutor) => (
                    <div key={tutor.id} className="rounded-xl border border-border p-4">
                      <div className="font-medium text-foreground">{tutor.name}</div>
                      <div className="text-xs text-muted-foreground">{tutor.city || "India"} • {tutor.fees}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "bookings" && (
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <div className="mb-4 flex flex-wrap gap-1.5">
              {(["all", "pending", "confirmed", "rejected", "completed", "cancelled"] as const).map((status) => (
                <button
                  key={status}
                  onClick={() => setBookingStatusFilter(status)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    bookingStatusFilter === status
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-background text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  }`}
                >
                  <span>{status === "all"
                    ? "All"
                    : status === "confirmed"
                      ? "Accepted"
                      : status.charAt(0).toUpperCase() + status.slice(1)}</span>
                  <span className={`rounded-full px-1.5 text-[10px] ${
                    bookingStatusFilter === status ? "bg-background/20 text-background" : "bg-muted text-foreground"
                  }`}>
                    {bookingStatusCounts[status]}
                  </span>
                </button>
              ))}
            </div>

            {filteredBookings.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 px-4 py-10 text-center">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <CalendarDays className="h-5 w-5" />
                </span>
                <p className="text-sm font-medium text-foreground">No bookings in this view</p>
                <p className="text-xs text-muted-foreground">Try a different filter to see more sessions.</p>
              </div>
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {filteredBookings.map((booking) => {
                  const statusBadge =
                    booking.status === "confirmed"
                      ? { cls: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-300", dot: "bg-emerald-500", label: "Accepted" }
                      : booking.status === "rejected"
                        ? { cls: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-300", dot: "bg-rose-500", label: "Rejected" }
                        : booking.status === "completed"
                          ? { cls: "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/40 dark:bg-sky-950/30 dark:text-sky-300", dot: "bg-sky-500", label: "Completed" }
                          : booking.status === "cancelled"
                            ? { cls: "border-border bg-muted/50 text-muted-foreground", dot: "bg-zinc-400", label: "Cancelled" }
                            : { cls: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-300", dot: "bg-amber-500", label: "Pending" }
                  return (
                    <div key={booking.id} className="rounded-2xl border border-border bg-card p-5 shadow-sm transition-shadow hover:shadow-md">
                      <div className="mb-3 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-foreground">{booking.tutorName}</div>
                          <div className="truncate text-xs text-muted-foreground">{booking.studentName}</div>
                        </div>
                        <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${statusBadge.cls}`}>
                          <span className={`inline-block h-1.5 w-1.5 rounded-full ${statusBadge.dot}`} />
                          {statusBadge.label}
                        </span>
                      </div>
                      {booking.subject && (
                        <div className="mb-2 inline-flex items-center rounded-md border border-border bg-muted/40 px-2 py-0.5 text-[11px] font-medium text-foreground">
                          {booking.subject}
                        </div>
                      )}
                      <div className="text-xs text-muted-foreground">
                        {new Date(booking.date).toLocaleDateString("en-IN", {
                          weekday: "short", day: "numeric", month: "short", year: "numeric",
                        })} • {booking.time} • <span className="capitalize">{booking.mode}</span>
                      </div>
                      {booking.notes && (
                        <div className="mt-3 rounded-lg border border-border bg-muted/30 px-3 py-2 text-[11px] leading-5 text-muted-foreground">
                          <span className="font-semibold text-foreground/80">Note:</span> {booking.notes}
                        </div>
                      )}
                      {booking.mode === "online" && booking.meetingLink && (
                        <a
                          href={booking.meetingLink}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 block truncate text-xs text-primary hover:underline"
                        >
                          <span className="font-semibold text-foreground/80">Google Meet:</span> {booking.meetingLink}
                        </a>
                      )}
                      {booking.mode === "offline" && booking.location && (
                        <div className="mt-2 text-xs text-muted-foreground">
                          <span className="font-semibold text-foreground/80">Address:</span> {booking.location}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === "notifications" && (
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-foreground">Notifications</h2>
              <button onClick={markAllRead} className="text-sm font-medium text-primary hover:underline">
                Mark all read
              </button>
            </div>
            {user.notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 px-4 py-10 text-center">
                <p className="text-sm font-medium text-foreground">No notifications</p>
                <p className="text-xs text-muted-foreground">You're all caught up.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {user.notifications.map((notification) => (
                  <div key={notification.id} className={`rounded-xl border p-4 ${notification.read ? "border-border" : "border-primary/30 bg-primary/5"}`}>
                    <div className="font-medium text-foreground">{notification.title}</div>
                    <p className="text-sm text-muted-foreground">{notification.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
