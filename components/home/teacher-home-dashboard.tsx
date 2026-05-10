"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { useAuth } from "@/context/auth-context"
import { createClient } from "@/utils/supabase/client"
import { VerificationBanner, VerificationBadge } from "@/components/verification-status"
import {
  Eye,
  Crown,
  ShieldCheck,
  Users,
  TrendingUp,
  MessageSquare,
  User,
  Zap,
  Settings,
  ArrowRight,
  AlertTriangle,
  BarChart3,
  Calendar,
} from "lucide-react"

export function TeacherHomeDashboard() {
  const { user } = useAuth()
  const supabase = createClient()
  const [profileViews, setProfileViews] = useState(0)
  const [inquiriesCount, setInquiriesCount] = useState(0)
  const [weeklyViews, setWeeklyViews] = useState<{ day: string; views: number }[]>([])
  const [recentEnquiries, setRecentEnquiries] = useState<any[]>([])
  const [weeklyDelta, setWeeklyDelta] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      if (!user?.id) return
      try {
        const { data: tutorRow } = await supabase
          .from("tutors")
          .select("id")
          .eq("user_id", user.id)
          .maybeSingle()
        const tutorId = tutorRow?.id
        if (!tutorId || cancelled) return

        const [{ count: totalViewsCount }, { data: viewsRows }, { count: bookingsTotal }, { data: enquiriesRows }] = await Promise.all([
          supabase.from("profile_views").select("id", { count: "exact", head: true }).eq("tutor_id", tutorId),
          supabase
            .from("profile_views")
            .select("created_at")
            .eq("tutor_id", tutorId)
            .gte("created_at", new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString()),
          supabase.from("bookings").select("id", { count: "exact", head: true }).eq("tutor_id", tutorId),
          supabase
            .from("bookings")
            .select("id, created_at, notes, session_mode, parent_id, profiles!parent_id(name)")
            .eq("tutor_id", tutorId)
            .order("created_at", { ascending: false })
            .limit(4),
        ])

        if (cancelled) return
        setProfileViews(totalViewsCount || 0)
        setInquiriesCount(bookingsTotal || 0)

        // Build last-7-day chart and compute previous-7-day delta.
        const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
        const today = new Date()
        const last7: { day: string; views: number }[] = []
        for (let i = 6; i >= 0; i--) {
          const d = new Date(today)
          d.setDate(today.getDate() - i)
          d.setHours(0, 0, 0, 0)
          last7.push({ day: dayLabels[d.getDay()], views: 0 })
        }
        let prevWeek = 0
        ;(viewsRows || []).forEach((r: any) => {
          const dt = new Date(r.created_at)
          const diffDays = Math.floor((today.setHours(0, 0, 0, 0) - new Date(dt).setHours(0, 0, 0, 0)) / (1000 * 60 * 60 * 24))
          if (diffDays >= 0 && diffDays < 7) {
            last7[6 - diffDays].views += 1
          } else if (diffDays >= 7 && diffDays < 14) {
            prevWeek += 1
          }
        })
        const currWeek = last7.reduce((s, r) => s + r.views, 0)
        setWeeklyViews(last7)
        if (prevWeek === 0 && currWeek === 0) {
          setWeeklyDelta(null)
        } else if (prevWeek === 0) {
          setWeeklyDelta(100)
        } else {
          setWeeklyDelta(Math.round(((currWeek - prevWeek) / prevWeek) * 100))
        }

        setRecentEnquiries((enquiriesRows || []).map((b: any) => ({
          id: b.id,
          name: b.profiles?.name || "Student",
          subject: b.session_mode ? `${b.session_mode === "online" ? "Online" : b.session_mode === "offline" ? "In-person" : "Online or In-person"} session` : "Inquiry",
          message: b.notes || "Booking request received.",
          date: new Date(b.created_at).toLocaleDateString(),
        })))
      } catch (err) {
        console.error("Failed to load teacher dashboard analytics:", err)
      }
    }
    load()
    return () => { cancelled = true }
  }, [user?.id])

  if (!user) return null

  const isVerified = user.verificationStatus === "approved"
  const maxViews = Math.max(1, ...weeklyViews.map((v) => v.views))
  const canOpenPublicProfile = Boolean(user.tutorData?.user_id)

  return (
    <div className="bg-background px-4 py-10">
      <div className="mx-auto max-w-6xl">
        {/* Welcome Header */}
        <div className="mb-8 animate-fade-in">
          <h1 className="text-3xl font-bold text-foreground">
            Welcome back, {user.name.split(" ")[0]}
          </h1>
          <p className="mt-1 text-muted-foreground">
            {"Here's an overview of your teaching profile and activity."}
          </p>
        </div>

        {/* Verification Banner — status-aware */}
        {!isVerified && (
          <div className="mb-6 animate-fade-in">
            <VerificationBanner status={user.verificationStatus} />
          </div>
        )}

        {/* Stats Cards */}
        <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4 animate-fade-in-up">
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                <Eye className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="text-2xl font-bold text-foreground">{profileViews}</div>
                <div className="text-xs text-muted-foreground">Profile Views</div>
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                <MessageSquare className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="text-2xl font-bold text-foreground">{inquiriesCount}</div>
                <div className="text-xs text-muted-foreground">Enquiries</div>
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                <ShieldCheck className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="text-2xl font-bold capitalize text-foreground">
                  {isVerified ? "Verified" : user.verificationStatus === "pending" ? "Pending" : "No"}
                </div>
                <div className="text-xs text-muted-foreground">Verification</div>
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                <Crown className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="text-2xl font-bold capitalize text-foreground">{user.activePlan}</div>
                <div className="text-xs text-muted-foreground">Current Plan</div>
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
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-500 ease-out"
              style={{ width: `${user.profileCompletion}%` }}
            />
          </div>
          {user.profileCompletion < 100 && (
            <p className="mt-2 text-xs text-muted-foreground">
              Complete your profile to attract more students.{" "}
              <Link href="/profile" className="font-medium text-primary hover:underline">
                Complete now
              </Link>
            </p>
          )}
        </div>

        {/* Quick Actions */}
        <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4 animate-fade-in-up animation-delay-200">
          <Link
            href="/profile"
            className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card p-4 text-center shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5"
          >
            <User className="h-5 w-5 text-primary" />
            <span className="text-xs font-medium text-foreground">Edit Profile</span>
          </Link>
          {user.verificationStatus === "approved" ? (
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-green-200 bg-green-50 p-4 text-center shadow-sm dark:border-green-800/40 dark:bg-green-950/20">
              <ShieldCheck className="h-5 w-5 text-green-600 dark:text-green-400" />
              <span className="text-xs font-medium text-green-700 dark:text-green-400">Verified</span>
            </div>
          ) : user.verificationStatus === "pending" ? (
            <div
              aria-disabled="true"
              className="flex cursor-not-allowed flex-col items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-center shadow-sm dark:border-amber-800/40 dark:bg-amber-950/20"
            >
              <ShieldCheck className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              <span className="text-xs font-medium text-amber-700 dark:text-amber-400">Pending Review</span>
            </div>
          ) : (
            <Link
              href="/verify-account"
              className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card p-4 text-center shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5"
            >
              <ShieldCheck className="h-5 w-5 text-primary" />
              <span className="text-xs font-medium text-foreground">
                {user.verificationStatus === "rejected" ? "Re-submit" : "Get Verified"}
              </span>
            </Link>
          )}
          <Link
            href="/pricing"
            className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card p-4 text-center shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5"
          >
            <Zap className="h-5 w-5 text-primary" />
            <span className="text-xs font-medium text-foreground">Upgrade Plan</span>
          </Link>
          <Link
            href={canOpenPublicProfile ? `/tutor/${user.tutorData.user_id}` : "#"}
            onClick={(e) => {
              if (!canOpenPublicProfile) {
                e.preventDefault()
                console.error("Sending ID:", user.tutorData?.user_id)
                return
              }
              console.log("Sending ID:", user.tutorData?.user_id)
            }}
            className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card p-4 text-center shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5"
          >
            <Eye className="h-5 w-5 text-primary" />
            <span className="text-xs font-medium text-foreground">View Public Profile</span>
          </Link>
        </div>

        {/* Two Column Layout: Analytics + Enquiries */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Weekly Profile Views Chart */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm animate-fade-in-up animation-delay-300">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-bold text-foreground">Profile Views</h2>
              </div>
              <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                This Week
              </span>
            </div>
            <div className="flex items-end gap-2">
              {weeklyViews.some((v) => v.views > 0) ? weeklyViews.map((item, idx) => (
                <div key={`${item.day}-${idx}`} className="flex flex-1 flex-col items-center gap-1.5">
                  <span className="text-[10px] font-medium text-muted-foreground">{item.views}</span>
                  <div
                    className="w-full rounded-t-lg bg-primary/20 transition-all hover:bg-primary/40"
                    style={{ height: `${(item.views / maxViews) * 120}px` }}
                  />
                  <span className="text-[10px] font-medium text-muted-foreground">{item.day}</span>
                </div>
              )) : (
                <div className="w-full h-32 flex items-center justify-center text-muted-foreground text-sm opacity-60">
                  No views recorded this week.
                </div>
              )}
            </div>
            {weeklyDelta !== null && (
              <div className="mt-4 flex items-center gap-2 rounded-xl bg-muted/50 p-3">
                <TrendingUp className="h-4 w-4 text-primary" />
                <span className="text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">{weeklyDelta >= 0 ? "+" : ""}{weeklyDelta}%</span>{" "}
                  {weeklyDelta >= 0 ? "more" : "fewer"} views than last week
                </span>
              </div>
            )}
          </div>

          {/* Recent Student Enquiries */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm animate-fade-in-up animation-delay-300">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-bold text-foreground">Student Enquiries</h2>
              </div>
              <Link
                href="/tutor-dashboard"
                className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                View all
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="flex flex-col gap-3">
              {recentEnquiries.length > 0 ? recentEnquiries.map((enquiry: any) => (
                <div
                  key={enquiry.id}
                  className="flex items-start gap-3 rounded-xl border border-border bg-muted/30 p-3.5 transition-colors hover:bg-muted/50"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
                    <User className="h-4 w-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-foreground">{enquiry.name}</span>
                      <span className="shrink-0 text-[10px] text-muted-foreground">{enquiry.date}</span>
                    </div>
                    <span className="mt-0.5 inline-block rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                      {enquiry.subject}
                    </span>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground truncate">
                      {enquiry.message}
                    </p>
                  </div>
                </div>
              )) : (
                <div className="w-full h-32 flex flex-col items-center justify-center text-muted-foreground text-sm opacity-60 border border-dashed rounded-xl">
                  <MessageSquare className="h-6 w-6 mb-2 opacity-50" />
                  No student inquiries yet.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Upgrade CTA for free plan */}
        {user.activePlan === "free" && (
          <div className="mt-8 rounded-2xl border border-primary/20 bg-primary/5 p-6 text-center shadow-sm animate-fade-in-up animation-delay-400">
            <Crown className="mx-auto mb-3 h-8 w-8 text-primary" />
            <h3 className="mb-1 text-lg font-bold text-foreground">Upgrade Your Listing</h3>
            <p className="mb-4 text-sm text-muted-foreground">
              Get featured on the homepage, rank higher in search results, and attract more students.
            </p>
            <Link
              href="/pricing"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98]"
            >
              <Zap className="h-4 w-4" />
              View Plans
            </Link>
          </div>
        )}

        {/* Upcoming Sessions (dummy) */}
        <div className="mt-8 rounded-2xl border border-border bg-card p-6 shadow-sm animate-fade-in-up animation-delay-400">
          <div className="mb-4 flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-bold text-foreground">Upcoming Sessions</h2>
          </div>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Calendar className="mb-3 h-10 w-10 text-muted-foreground/40" />
            <p className="text-sm font-medium text-muted-foreground">No upcoming sessions</p>
            <p className="mt-1 text-xs text-muted-foreground/70">
              Sessions booked by parents will appear here.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
