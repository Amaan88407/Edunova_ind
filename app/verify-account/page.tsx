"use client"

import { useAuth } from "@/context/auth-context"
import { useRouter } from "next/navigation"
import { useEffect, useState, useCallback } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { supabase } from "@/lib/supabase"
import { uploadVerificationDocument } from "@/lib/upload-verification"
import {
  ShieldCheck,
  Upload,
  FileText,
  ImageIcon,
  MapPin,
  X,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Loader2,
  User,
  GraduationCap,
  Clock,
} from "lucide-react"

interface UploadField {
  id: string
  label: string
  description: string
  required: boolean
  acceptedFormats: string[]
  acceptAttr: string
  icon: React.ElementType
}

const uploadFields: UploadField[] = [
  {
    id: "aadhaar",
    label: "Aadhaar / ID Proof",
    description: "Aadhaar Card, PAN Card, Voter ID, or Passport",
    required: true,
    acceptedFormats: ["PDF", "JPG", "PNG"],
    acceptAttr: ".pdf,.jpg,.jpeg,.png",
    icon: FileText,
  },
  {
    id: "qualification",
    label: "Qualification Certificate",
    description: "Degree, diploma, or relevant qualification certificates",
    required: true,
    acceptedFormats: ["PDF", "JPG", "PNG"],
    acceptAttr: ".pdf,.jpg,.jpeg,.png",
    icon: GraduationCap,
  },
  {
    id: "profile-photo",
    label: "Profile Photo",
    description: "A clear, professional headshot photo",
    required: true,
    acceptedFormats: ["JPG", "PNG"],
    acceptAttr: ".jpg,.jpeg,.png",
    icon: User,
  },
  {
    id: "institute-verification",
    label: "Institute Verification Document",
    description: "Letter from institution or employer confirming your role",
    required: false,
    acceptedFormats: ["PDF", "JPG", "PNG"],
    acceptAttr: ".pdf,.jpg,.jpeg,.png",
    icon: ImageIcon,
  },
  {
    id: "address-proof",
    label: "Address Proof",
    description: "Utility bill, bank statement, or rental agreement",
    required: true,
    acceptedFormats: ["PDF", "JPG", "PNG"],
    acceptAttr: ".pdf,.jpg,.jpeg,.png",
    icon: MapPin,
  },
]

interface FileInfo {
  file: File
  name: string
  size: string
  progress: number
}

const MAX_SIZE_BYTES = 10 * 1024 * 1024 // 10 MB
const MAX_VIDEO_SIZE_BYTES = 50 * 1024 * 1024 // 50 MB

const ACCEPTED_MIME: Record<string, string[]> = {
  pdf: ["application/pdf"],
  jpg: ["image/jpeg", "image/jpg"],
  jpeg: ["image/jpeg", "image/jpg"],
  png: ["image/png"],
  mp4: ["video/mp4"],
}

const sanitizeFileName = (name: string): string => {
  const base = name.replace(/\s+/g, "_").replace(/[^A-Za-z0-9._-]/g, "")
  return base.length ? base : "document"
}

const validateUpload = (field: UploadField, file: File): string | null => {
  const isVideo = file.type.startsWith("video/")
  const cap = isVideo ? MAX_VIDEO_SIZE_BYTES : MAX_SIZE_BYTES
  if (file.size <= 0) return "File appears to be empty."
  if (file.size > cap) return `File too large. Max ${isVideo ? "50 MB" : "10 MB"}.`
  const allowed = field.acceptedFormats
    .flatMap((fmt) => ACCEPTED_MIME[fmt.toLowerCase()] || [])
  if (file.type) {
    if (!allowed.includes(file.type)) {
      return `Unsupported file type. Allowed: ${field.acceptedFormats.join(", ")}.`
    }
  } else {
    const ext = (file.name.split(".").pop() || "").toLowerCase()
    if (!field.acceptedFormats.map((f) => f.toLowerCase()).includes(ext)) {
      return `Unsupported file extension. Allowed: ${field.acceptedFormats.join(", ")}.`
    }
  }
  return null
}

export default function VerifyAccountPage() {
  const { user, isLoggedIn, submitVerification } = useAuth()
  const router = useRouter()
  const [files, setFiles] = useState<Record<string, FileInfo>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [verificationStatus, setVerificationStatus] = useState<"none" | "pending" | "approved" | "rejected">(
    user?.verificationStatus || "none"
  )

  // Keep local state in sync with the auth context so the gate persists across
  // refreshes and reflects updates immediately after submitVerification().
  useEffect(() => {
    if (user?.verificationStatus) {
      setVerificationStatus(user.verificationStatus)
    }
  }, [user?.verificationStatus])

  useEffect(() => {
    if (!isLoggedIn) {
      router.push("/login-parent")
      return
    }

    const fetchStatus = async () => {
      if (!user?.id) return
      const { data } = await supabase
        .from("tutors")
        .select("verification_status,id_document_url,qualification_document_url")
        .eq("user_id", user.id)
        .maybeSingle()

      const status = data?.verification_status
      const hasDocs = !!(data?.id_document_url || data?.qualification_document_url)

      if (status === "pending" && hasDocs) {
        setVerificationStatus("pending")
        return
      }

      if (status === "approved" || status === "rejected") {
        setVerificationStatus(status)
        return
      }

      setVerificationStatus("none")
    }

    fetchStatus()
  }, [isLoggedIn, router, user?.id])

  const formatSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + " B"
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB"
    return (bytes / (1024 * 1024)).toFixed(1) + " MB"
  }

  const simulateUpload = useCallback((fieldId: string, fileName: string, fileSize: string) => {
    let progress = 0
    const interval = setInterval(() => {
      progress += Math.random() * 30 + 10
      if (progress >= 100) {
        progress = 100
        clearInterval(interval)
      }
      setFiles((prev) => {
        const existing = prev[fieldId]
        // Preserve the `file` reference; only update visual progress.
        if (!existing || !existing.file) return prev
        return {
          ...prev,
          [fieldId]: {
            ...existing,
            name: fileName,
            size: fileSize,
            progress: Math.min(progress, 100),
          },
        }
      })
    }, 200)
  }, [])

  const handleFileChange = useCallback(
    (fieldId: string, e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return

      const field = uploadFields.find((f) => f.id === fieldId)
      if (!field) return

      const validationError = validateUpload(field, file)
      if (validationError) {
        setErrors((prev) => ({ ...prev, [fieldId]: validationError }))
        e.target.value = ""
        return
      }

      const size = formatSize(file.size)
      setFiles((prev) => ({
        ...prev,
        [fieldId]: { file, name: file.name, size, progress: 0 },
      }))
      setErrors((prev) => {
        const next = { ...prev }
        delete next[fieldId]
        return next
      })
      simulateUpload(fieldId, file.name, size)
    },
    [simulateUpload]
  )

  const removeFile = useCallback((fieldId: string) => {
    setFiles((prev) => {
      const next = { ...prev }
      delete next[fieldId]
      return next
    })
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const newErrors: Record<string, string> = {}
    uploadFields.forEach((field) => {
      if (field.required && !files[field.id]) {
        newErrors[field.id] = `${field.label} is required`
      }
    })

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    if (!user?.id) {
      toast.error("Sign-in required", {
        description: "Please sign in again to submit verification.",
      })
      return
    }

    setSubmitting(true)

    // Upload each file. Track per-field outcomes so failures can be re-tried.
    const docUpdates: Record<string, string> = {}
    const uploadErrors: Record<string, string> = {}
    let requiredUploadFailed = false
    let successfulUploads = 0
    let attemptedUploads = 0

    for (const field of uploadFields) {
      const fileInfo = files[field.id]
      if (!fileInfo || !fileInfo.file) {
        if (field.required) {
          uploadErrors[field.id] = "File missing — please re-select."
          requiredUploadFailed = true
        }
        continue
      }

      attemptedUploads += 1
      const safeName = sanitizeFileName(fileInfo.file.name || fileInfo.name || "document")

      let publicUrl = ""
      try {
        const result = await uploadVerificationDocument(fileInfo.file, field.id)
        publicUrl = result.url
      } catch (uploadError: any) {
        console.error("[verify-account] upload failed", {
          field: field.id,
          name: safeName,
          size: fileInfo.file.size,
          type: fileInfo.file.type,
          message: uploadError?.message,
        })
        uploadErrors[field.id] = uploadError?.message || "Upload failed"
        if (field.required) requiredUploadFailed = true
        continue
      }

      successfulUploads += 1

      if (field.id === "aadhaar" || field.id === "government-id") {
        docUpdates.id_document_url = publicUrl
      } else if (field.id === "qualification" || field.id === "educational-certificates") {
        docUpdates.qualification_document_url = publicUrl
      }
    }

    if (requiredUploadFailed) {
      setErrors((prev) => ({ ...prev, ...uploadErrors }))
      const firstMsg = Object.values(uploadErrors)[0] || "Please re-upload your documents."
      toast.error("Document upload failed", { description: firstMsg })
      setSubmitting(false)
      return
    }

    // Defence in depth: never mark verification pending if nothing actually
    // landed in Storage. This prevents the row going pending while the bucket
    // stays empty (the original bug).
    if (attemptedUploads === 0 || successfulUploads === 0) {
      toast.error("No documents were uploaded", {
        description: "Please attach the required documents and try again.",
      })
      setSubmitting(false)
      return
    }

    try {
      const baseUpdate = {
        ...docUpdates,
        verification_status: "pending" as const,
        verified: false,
      }

      const { data: updated, error: updateError } = await supabase
        .from("tutors")
        .update(baseUpdate)
        .eq("user_id", user.id)
        .select("id")

      if (updateError) {
        console.error("[verify-account] tutors update failed", updateError)
      }

      if (!updateError && (!updated || updated.length === 0)) {
        // No tutor row yet — create one with required NOT NULL fields populated.
        const { error: insertError } = await supabase.from("tutors").insert({
          user_id: user.id,
          name: user.name || "Tutor",
          city: user.city || "",
          subjects_or_skills: [],
          hourly_rate: 0,
          ...baseUpdate,
        })
        if (insertError) {
          console.error("[verify-account] tutors insert failed", insertError)
          toast.error("Verification could not be saved", {
            description: insertError.message,
          })
          setSubmitting(false)
          return
        }
      } else if (updateError) {
        toast.error("Verification could not be saved", {
          description: updateError.message,
        })
        setSubmitting(false)
        return
      }

      setVerificationStatus("pending")
      await submitVerification()
    } catch (err) {
      console.error("[verify-account] unexpected error", err)
      toast.error("Unexpected error", {
        description: "Please try again in a moment.",
      })
      setSubmitting(false)
      return
    }

    // Fire-and-forget stats event for verified tutor
    if (user.role === "teacher") {
      const city = user.city || ""
      fetch("/api/events/tutor-verified", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ city }),
      }).catch(() => {
        // Non-blocking; ignore failures
      })
    }

    toast.success("Verification submitted!", {
      description: "Your documents are under review. We'll notify you within 24-48 hours.",
    })
    setSubmitting(false)
    setSubmitted(true)
  }

  if (!isLoggedIn || !user) {
    return null
  }

  if (verificationStatus === "pending") {
    return (
      <div className="flex min-h-[calc(100vh-60px)] items-center justify-center bg-background px-4 py-12">
        <div className="w-full max-w-lg animate-scale-in text-center">
          <div className="rounded-2xl border border-border bg-card p-8 shadow-md">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/30">
              <Clock className="h-8 w-8 text-amber-600 dark:text-amber-400" />
            </div>
            <h1 className="mb-2 text-2xl font-bold text-foreground">Verification Pending</h1>
            <p className="mb-4 text-sm leading-relaxed text-muted-foreground">
              Your documents are under review. You will be notified once verification is complete.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link
                href={user.role === "teacher" ? "/tutor-dashboard" : "/dashboard-parent"}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98]"
              >
                Go to Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/profile"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-6 py-3 text-sm font-semibold text-foreground transition-all hover:bg-accent active:scale-[0.98]"
              >
                View Profile
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (verificationStatus === "approved") {
    return (
      <div className="flex min-h-[calc(100vh-60px)] items-center justify-center bg-background px-4 py-12">
        <div className="w-full max-w-lg animate-scale-in text-center">
          <div className="rounded-2xl border border-border bg-card p-8 shadow-md">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
              <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
            </div>
            <h1 className="mb-2 text-2xl font-bold text-foreground">Account Verified</h1>
            <p className="mb-4 text-sm leading-relaxed text-muted-foreground">
              Your account is already verified. Thank you for completing verification.
            </p>
            <Link
              href={user.role === "teacher" ? "/tutor-dashboard" : "/dashboard-parent"}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98]"
            >
              Go to Dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (submitted) {
    return (
      <div className="flex min-h-[calc(100vh-60px)] items-center justify-center bg-background px-4 py-12">
        <div className="w-full max-w-lg animate-scale-in text-center">
          <div className="rounded-2xl border border-border bg-card p-8 shadow-md">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
              <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
            </div>
            <h1 className="mb-2 text-2xl font-bold text-foreground">
              Verification Request Submitted
            </h1>
            <p className="mb-4 text-sm leading-relaxed text-muted-foreground">
              Your documents have been received and are under review.
              Our team will verify them within 24-48 hours.
            </p>

            {/* Status Badge */}
            <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
              <div className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />
              Pending Review
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link
                href={user.role === "teacher" ? "/tutor-dashboard" : "/dashboard-parent"}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98]"
              >
                Go to Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/profile"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-6 py-3 text-sm font-semibold text-foreground transition-all hover:bg-accent active:scale-[0.98]"
              >
                View Profile
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const requiredCount = uploadFields.filter((f) => f.required).length
  const uploadedRequired = uploadFields.filter(
    (f) => f.required && files[f.id] && files[f.id].progress >= 100
  ).length

  return (
    <div className="bg-background px-4 py-10">
      <div className="mx-auto max-w-3xl">
        {/* Header */}
        <div className="mb-8 flex flex-col gap-4 animate-fade-in-up">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
              <ShieldCheck className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground md:text-3xl text-balance">
                Account Verification
              </h1>
              <p className="text-sm text-muted-foreground">
                Upload your documents to verify your account
              </p>
            </div>
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Please upload the following documents to complete your account verification.
            Verified accounts get higher trust, better visibility, and a verified badge.
          </p>

          {verificationStatus === "rejected" && (
            <div className="rounded-2xl border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
              Your previous verification was rejected. Please re-upload valid documents and submit again.
            </div>
          )}
        </div>

        {/* Progress */}
        <div className="mb-8 rounded-2xl border border-border bg-card p-5 shadow-sm animate-fade-in-up animation-delay-100">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm font-medium text-foreground">
              Upload Progress
            </span>
            <span className="text-sm font-semibold text-primary">
              {uploadedRequired} / {requiredCount} required
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-500 ease-out"
              style={{
                width: `${requiredCount > 0 ? (uploadedRequired / requiredCount) * 100 : 0}%`,
              }}
            />
          </div>
        </div>

        {/* Upload Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {uploadFields.map((field, index) => {
            const Icon = field.icon
            const uploaded = files[field.id]
            const isComplete = uploaded && uploaded.progress >= 100
            const hasError = !!errors[field.id]

            return (
              <div
                key={field.id}
                className={`rounded-2xl border bg-card p-5 shadow-sm transition-all animate-fade-in-up ${
                  hasError
                    ? "border-destructive/50"
                    : isComplete
                      ? "border-green-300 dark:border-green-700/50"
                      : "border-border"
                }`}
                style={{ animationDelay: `${(index + 2) * 100}ms` }}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        isComplete
                          ? "bg-green-100 dark:bg-green-900/30"
                          : "bg-primary/10"
                      }`}
                    >
                      {isComplete ? (
                        <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
                      ) : (
                        <Icon className="h-5 w-5 text-primary" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-foreground">
                          {field.label}
                        </h3>
                        {field.required ? (
                          <span className="rounded-md bg-destructive/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-destructive">
                            Required
                          </span>
                        ) : (
                          <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Optional
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {field.description}
                      </p>
                      <p className="mt-1 text-[11px] text-muted-foreground/70">
                        Accepted: {field.acceptedFormats.join(", ")}
                      </p>
                    </div>
                  </div>

                  {/* Upload / Preview */}
                  <div className="shrink-0 sm:ml-4">
                    {uploaded ? (
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-3 py-2 dark:border-green-800/50 dark:bg-green-950/20">
                          <div className="flex flex-col">
                            <span className="max-w-[160px] truncate text-xs font-medium text-green-700 dark:text-green-400">
                              {uploaded.name}
                            </span>
                            <span className="text-[10px] text-green-600/70 dark:text-green-500/70">
                              {uploaded.size}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFile(field.id)}
                            className="ml-1 rounded-lg p-1 text-green-600 transition-colors hover:bg-green-100 dark:text-green-400 dark:hover:bg-green-900/40"
                            aria-label={`Remove ${field.label}`}
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        {/* Progress bar */}
                        {uploaded.progress < 100 && (
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-primary transition-all duration-300"
                              style={{ width: `${uploaded.progress}%` }}
                            />
                          </div>
                        )}
                      </div>
                    ) : (
                      <label className="flex cursor-pointer items-center gap-2 rounded-xl border-2 border-dashed border-border bg-background px-4 py-2.5 text-sm text-muted-foreground transition-colors hover:border-primary/50 hover:bg-primary/5">
                        <Upload className="h-4 w-4" />
                        <span className="whitespace-nowrap">Upload File</span>
                        <input
                          type="file"
                          className="hidden"
                          accept={field.acceptAttr}
                          onChange={(e) => handleFileChange(field.id, e)}
                        />
                      </label>
                    )}
                  </div>
                </div>

                {hasError && (
                  <div className="mt-3 flex items-center gap-1.5 text-xs text-destructive">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {errors[field.id]}
                  </div>
                )}
              </div>
            )
          })}

          {/* Info Box */}
          <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5 animate-fade-in-up animation-delay-500">
            <p className="text-sm leading-relaxed text-foreground">
              <span className="font-semibold">What happens next?</span>{" "}
              Our team reviews submitted documents within 24-48 hours. Once verified,
              your profile will display a verified badge, increasing trust and visibility.
              You can track your verification status from your dashboard.
            </p>
          </div>

          {/* Submit */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between animate-fade-in-up animation-delay-500">
            <Link
              href={user.role === "teacher" ? "/tutor-dashboard" : "/dashboard-parent"}
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Skip for now
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-8 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 hover:shadow-md hover:-translate-y-0.5 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  Submit Verification Request
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
