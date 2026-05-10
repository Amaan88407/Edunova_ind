"use client"

import { useEffect, useMemo, useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/context/auth-context"
import { createClient } from "@/utils/supabase/client"
import {
  CheckCircle2,
  XCircle,
  FileText,
  Loader2,
  User,
  GraduationCap,
  Clock,
  ShieldCheck,
  Download,
  ExternalLink,
} from "lucide-react"
import { toast } from "sonner"
import { TutorAvatar } from "@/components/tutor-avatar"

const supabase = createClient()

const ADMIN_EMAILS = [
  "admin@edunova.com",
  "admin@example.com",
  "sidhant@quashbugs.com",
]

type VerificationStatus = "pending" | "approved" | "rejected"
type FilterStatus = VerificationStatus | "all"

type TutorInfo = {
  id: string
  name: string
  email: string
  phone: string
  city: string
  subjects: string[]
  experience: string
  hourly_rate: number
  id_document_url: string
  qualification_document_url: string
  verification_notes: string
  verification_status: VerificationStatus
  avatar: string
  created_at: string
}

const STATUS_BADGE: Record<
  VerificationStatus,
  { label: string; className: string; icon: React.ComponentType<{ className?: string }> }
> = {
  pending: {
    label: "Pending",
    icon: Clock,
    className:
      "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  },
  approved: {
    label: "Verified",
    icon: ShieldCheck,
    className:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
  },
  rejected: {
    label: "Rejected",
    icon: XCircle,
    className: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  },
}

function StatusBadge({ status }: { status: VerificationStatus }) {
  const cfg = STATUS_BADGE[status]
  const Icon = cfg.icon
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${cfg.className}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {cfg.label}
    </span>
  )
}

// Resolve a value from the storage bucket — accept full public URLs as-is,
// or treat the stored value as a bucket path and produce the public URL.
function resolveDocUrl(value: string): string {
  if (!value) return ""
  if (/^https?:\/\//i.test(value)) return value
  const { data } = supabase.storage.from("tutor-documents").getPublicUrl(value)
  return data?.publicUrl || value
}

function isImageUrl(url: string): boolean {
  return /\.(png|jpe?g|gif|webp|avif|svg)(\?|$)/i.test(url)
}

function DocumentPreview({
  url,
  label,
  icon: Icon,
}: {
  url: string
  label: string
  icon: React.ComponentType<{ className?: string }>
}) {
  if (!url) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-dashed border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
        <Icon className="h-4 w-4" />
        {label}: not uploaded
      </div>
    )
  }

  const resolved = resolveDocUrl(url)
  const isImage = isImageUrl(resolved)

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border bg-muted/40 p-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-medium text-foreground">
          <Icon className="h-4 w-4 text-primary" />
          {label}
        </div>
        <div className="flex items-center gap-2">
          <a
            href={resolved}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary/20"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Preview
          </a>
          <a
            href={resolved}
            download
            className="inline-flex items-center gap-1 rounded-lg bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground hover:bg-secondary/80"
          >
            <Download className="h-3.5 w-3.5" />
            Download
          </a>
        </div>
      </div>
      {isImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={resolved}
          alt={label}
          className="h-32 w-full rounded-lg object-cover"
        />
      ) : (
        <a
          href={resolved}
          target="_blank"
          rel="noreferrer"
          className="block truncate rounded-lg bg-background px-3 py-2 text-xs text-muted-foreground hover:text-foreground"
          title={resolved}
        >
          {resolved}
        </a>
      )}
    </div>
  )
}

export default function AdminVerifyTutorsPage() {
  const { user, isLoggedIn, isLoading: authLoading } = useAuth()
  const router = useRouter()
  const [tutors, setTutors] = useState<TutorInfo[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<FilterStatus>("pending")
  const [actingId, setActingId] = useState<string | null>(null)

  const isAdmin = !!user?.email && ADMIN_EMAILS.includes(user.email)

  const fetchTutors = useCallback(async () => {
    setLoading(true)
    const { data: tutorsData, error: tutorsError } = await supabase
      .from("tutors")
      .select("*, profile:profiles(email)")
      .in("verification_status", ["pending", "approved", "rejected"])
      .order("created_at", { ascending: false })

    if (tutorsError) {
      toast.error("Failed to load tutors", { description: tutorsError.message })
      setTutors([])
    } else if (tutorsData) {
      setTutors(
        tutorsData.map((t: any) => ({
          id: t.id,
          name: t.name || "Unnamed",
          email: t.profile?.email || t.email || "Unknown",
          phone: t.phone || "—",
          city: t.city || "—",
          subjects: t.subjects_or_skills || [],
          experience: t.experience || "Not provided",
          hourly_rate: t.hourly_rate || 0,
          id_document_url: t.id_document_url || "",
          qualification_document_url: t.qualification_document_url || "",
          verification_notes: t.verification_notes || "",
          verification_status:
            (t.verification_status as VerificationStatus) || "pending",
          avatar: t.avatar || "",
          created_at: t.created_at,
        }))
      )
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    if (authLoading) return
    if (!isLoggedIn) {
      toast.error("Please login first")
      router.replace("/login-teacher")
      return
    }
    if (!isAdmin) {
      toast.error("Unauthorized access. Admin only.")
      router.replace("/")
      return
    }
    fetchTutors()
  }, [authLoading, isLoggedIn, isAdmin, router, fetchTutors])

  const updateStatus = async (
    id: string,
    name: string,
    next: VerificationStatus
  ) => {
    setActingId(id)
    const { error } = await supabase
      .from("tutors")
      .update({
        verification_status: next,
        verified: next === "approved",
      })
      .eq("id", id)

    setActingId(null)

    if (error) {
      toast.error(
        `Failed to ${next === "approved" ? "approve" : "reject"} tutor`,
        { description: error.message }
      )
      return
    }

    toast.success(
      next === "approved"
        ? `${name} has been verified.`
        : `${name} has been rejected.`
    )

    setTutors((prev) =>
      prev.map((t) => (t.id === id ? { ...t, verification_status: next } : t))
    )
  }

  const counts = useMemo(() => {
    const c: Record<FilterStatus, number> = {
      all: tutors.length,
      pending: 0,
      approved: 0,
      rejected: 0,
    }
    for (const t of tutors) c[t.verification_status] += 1
    return c
  }, [tutors])

  const filtered = useMemo(
    () =>
      filter === "all"
        ? tutors
        : tutors.filter((t) => t.verification_status === filter),
    [tutors, filter]
  )

  if (authLoading || !isLoggedIn || !isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center p-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  const tabs: { id: FilterStatus; label: string }[] = [
    { id: "pending", label: "Pending" },
    { id: "approved", label: "Verified" },
    { id: "rejected", label: "Rejected" },
    { id: "all", label: "All" },
  ]

  return (
    <div className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-col gap-2">
          <h1 className="text-3xl font-bold text-foreground">
            Admin Verification Panel
          </h1>
          <p className="text-muted-foreground">
            Review uploaded documents and approve or reject tutor profiles.
          </p>
        </div>

        <div className="mb-6 flex flex-wrap gap-2">
          {tabs.map((tab) => {
            const active = filter === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-foreground hover:bg-muted"
                }`}
              >
                {tab.label}
                <span
                  className={`inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full px-1.5 text-xs font-semibold ${
                    active
                      ? "bg-primary-foreground/20 text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {counts[tab.id]}
                </span>
              </button>
            )
          })}
        </div>

        {loading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-12 text-center shadow-sm">
            <User className="mx-auto mb-4 h-12 w-12 text-muted-foreground/50" />
            <h3 className="text-lg font-semibold text-foreground">
              No tutors in this category
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
              {filter === "pending"
                ? "All caught up — there are no tutors waiting for review."
                : "Nothing to show for this filter right now."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {filtered.map((tutor) => {
              const status = tutor.verification_status
              const isActing = actingId === tutor.id
              return (
                <div
                  key={tutor.id}
                  className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6 shadow-sm md:flex-row"
                >
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted">
                    <TutorAvatar src={tutor.avatar} name={tutor.name} size={80} />
                  </div>

                  <div className="flex flex-1 flex-col gap-3">
                    <div className="flex w-full flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="text-xl font-bold text-foreground">
                          {tutor.name}
                        </h3>
                        <p className="text-sm font-medium text-muted-foreground">
                          {tutor.email}
                          {tutor.phone !== "—" ? ` • ${tutor.phone}` : ""}
                        </p>
                      </div>
                      <StatusBadge status={status} />
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
                      <div>
                        <p className="text-xs text-muted-foreground">City</p>
                        <p className="font-medium text-foreground">
                          {tutor.city}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Experience
                        </p>
                        <p className="font-medium text-foreground">
                          {tutor.experience}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Hourly Rate
                        </p>
                        <p className="font-medium text-foreground">
                          ₹{tutor.hourly_rate}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Subjects</p>
                        <p
                          className="line-clamp-1 font-medium text-foreground"
                          title={tutor.subjects.join(", ")}
                        >
                          {tutor.subjects.length > 0
                            ? tutor.subjects.join(", ")
                            : "None specified"}
                        </p>
                      </div>
                    </div>

                    {tutor.verification_notes && (
                      <div className="rounded-xl bg-muted/50 p-4 text-sm text-foreground">
                        <p className="mb-1 text-xs font-semibold text-muted-foreground">
                          Notes from tutor:
                        </p>
                        <p>{tutor.verification_notes}</p>
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <DocumentPreview
                        url={tutor.id_document_url}
                        label="Government ID"
                        icon={FileText}
                      />
                      <DocumentPreview
                        url={tutor.qualification_document_url}
                        label="Qualification"
                        icon={GraduationCap}
                      />
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-3 border-t border-border pt-4">
                      <button
                        disabled={isActing || status === "approved"}
                        onClick={() =>
                          updateStatus(tutor.id, tutor.name, "approved")
                        }
                        className="inline-flex items-center gap-2 rounded-xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-green-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isActing ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4" />
                        )}
                        {status === "approved" ? "Approved" : "Approve"}
                      </button>
                      <button
                        disabled={isActing || status === "rejected"}
                        onClick={() =>
                          updateStatus(tutor.id, tutor.name, "rejected")
                        }
                        className="inline-flex items-center gap-2 rounded-xl border border-destructive/20 bg-destructive/10 px-5 py-2.5 text-sm font-semibold text-destructive transition-all hover:bg-destructive/20 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isActing ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <XCircle className="h-4 w-4" />
                        )}
                        {status === "rejected" ? "Rejected" : "Reject"}
                      </button>
                      <div className="ml-auto text-xs text-muted-foreground">
                        Applied on:{" "}
                        {new Date(tutor.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
