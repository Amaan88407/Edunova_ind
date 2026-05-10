"use client"

import { useAuth } from "@/context/auth-context"
import { useRouter } from "next/navigation"
import { useEffect, useState, useCallback } from "react"
import Link from "next/link"
import { supabase } from "@/lib/supabase"
import { uploadVerificationDocument } from "@/lib/upload-verification"
import {
  ShieldCheck,
  Upload,
  FileText,
  ImageIcon,
  Video,
  MapPin,
  X,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Loader2,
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
    id: "government-id",
    label: "Government ID",
    description: "Aadhar Card, PAN Card, or Passport",
    required: true,
    acceptedFormats: ["PDF", "JPG", "PNG"],
    acceptAttr: ".pdf,.jpg,.jpeg,.png",
    icon: FileText,
  },
  {
    id: "educational-certificates",
    label: "Educational Certificates",
    description: "Degree, diploma, or relevant qualification certificates",
    required: true,
    acceptedFormats: ["PDF", "JPG", "PNG"],
    acceptAttr: ".pdf,.jpg,.jpeg,.png",
    icon: FileText,
  },
  {
    id: "teaching-experience",
    label: "Teaching Experience Proof",
    description: "Experience letter, recommendation, or employment proof",
    required: false,
    acceptedFormats: ["PDF", "JPG", "PNG"],
    acceptAttr: ".pdf,.jpg,.jpeg,.png",
    icon: FileText,
  },
  {
    id: "profile-photo",
    label: "Profile Photo",
    description: "A clear, professional headshot photo",
    required: true,
    acceptedFormats: ["JPG", "PNG"],
    acceptAttr: ".jpg,.jpeg,.png",
    icon: ImageIcon,
  },
  {
    id: "demo-video",
    label: "Short Demo Class Video",
    description: "A 2-5 minute demo of your teaching style",
    required: false,
    acceptedFormats: ["MP4"],
    acceptAttr: ".mp4",
    icon: Video,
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
  type: string
}

// Per-file size cap. Videos can be larger than other documents.
const MAX_SIZE_BYTES = 10 * 1024 * 1024 // 10 MB
const MAX_VIDEO_SIZE_BYTES = 50 * 1024 * 1024 // 50 MB

const ACCEPTED_MIME: Record<string, string[]> = {
  pdf: ["application/pdf"],
  jpg: ["image/jpeg", "image/jpg"],
  jpeg: ["image/jpeg", "image/jpg"],
  png: ["image/png"],
  mp4: ["video/mp4"],
}

// Replace any character that could break a Supabase storage object key.
// Allowed: letters, numbers, dot, dash, underscore.
const sanitizeFileName = (name: string): string => {
  const base = name.replace(/\s+/g, "_").replace(/[^A-Za-z0-9._-]/g, "")
  return base.length ? base : "document"
}

export default function GetVerifiedPage() {
  const { user, isLoggedIn, submitVerification } = useAuth()
  const router = useRouter()
  const [files, setFiles] = useState<Record<string, FileInfo>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [submitMessage, setSubmitMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!isLoggedIn) {
      router.push("/login")
    }
  }, [isLoggedIn, router])

  const formatSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + " B"
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB"
    return (bytes / (1024 * 1024)).toFixed(1) + " MB"
  }

  const validateFile = useCallback(
    (field: UploadField, file: File): string | null => {
      const isVideo = file.type.startsWith("video/")
      const cap = isVideo ? MAX_VIDEO_SIZE_BYTES : MAX_SIZE_BYTES
      if (file.size <= 0) {
        return "File appears to be empty."
      }
      if (file.size > cap) {
        return `File too large. Max ${isVideo ? "50 MB" : "10 MB"}.`
      }
      // MIME-type allowlist derived from the field's accepted formats.
      const allowed = field.acceptedFormats
        .flatMap((fmt) => ACCEPTED_MIME[fmt.toLowerCase()] || [])
      // Some browsers report empty type for unusual files; fall back to extension match.
      if (file.type) {
        if (!allowed.includes(file.type)) {
          return `Unsupported file type. Allowed: ${field.acceptedFormats.join(", ")}.`
        }
      } else {
        const ext = (file.name.split(".").pop() || "").toLowerCase()
        const extOk = field.acceptedFormats
          .map((f) => f.toLowerCase())
          .includes(ext)
        if (!extOk) {
          return `Unsupported file extension. Allowed: ${field.acceptedFormats.join(", ")}.`
        }
      }
      return null
    },
    []
  )

  const handleFileChange = useCallback(
    (fieldId: string, e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return

      const field = uploadFields.find((f) => f.id === fieldId)
      if (!field) return

      const validationError = validateFile(field, file)
      if (validationError) {
        setErrors((prev) => ({ ...prev, [fieldId]: validationError }))
        // reset native input so the same bad file can be re-selected after fixing
        e.target.value = ""
        return
      }

      setFiles((prev) => ({
        ...prev,
        [fieldId]: {
          file,
          name: file.name,
          size: formatSize(file.size),
          type: file.type,
        },
      }))
      setErrors((prev) => {
        const next = { ...prev }
        delete next[fieldId]
        return next
      })
    },
    [validateFile]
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
    setSubmitMessage(null)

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
      setSubmitMessage("You must be signed in to submit verification.")
      return
    }

    setSubmitting(true)

    // Upload each file. Track per-field outcomes so we can show meaningful errors.
    const docUpdates: Record<string, string> = {}
    const uploadErrors: Record<string, string> = {}
    let requiredUploadFailed = false
    let successfulUploads = 0

    for (const field of uploadFields) {
      const fileInfo = files[field.id]
      if (!fileInfo || !fileInfo.file) {
        if (field.required) {
          uploadErrors[field.id] = "File missing — please re-select."
          requiredUploadFailed = true
        }
        continue
      }

      const safeName = sanitizeFileName(fileInfo.file.name || fileInfo.name || "document")

      let publicUrl = ""
      try {
        const result = await uploadVerificationDocument(fileInfo.file, field.id)
        publicUrl = result.url
      } catch (uploadError: any) {
        console.error("[verification] upload failed", {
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

      // Map known fields to the tutors-table columns. Unknown fields are still
      // uploaded successfully and recorded in storage; they just don't have a
      // dedicated column to write to in the current schema.
      if (field.id === "government-id" || field.id === "aadhaar") {
        docUpdates.id_document_url = publicUrl
      } else if (field.id === "educational-certificates" || field.id === "qualification") {
        docUpdates.qualification_document_url = publicUrl
      }
    }

    if (requiredUploadFailed) {
      // Surface per-field errors and a top-level message so the user knows
      // exactly which docs to re-upload.
      setErrors((prev) => ({ ...prev, ...uploadErrors }))
      const firstMsg = Object.values(uploadErrors)[0] || "Please re-upload your documents."
      setSubmitMessage(`Document upload failed: ${firstMsg}`)
      setSubmitting(false)
      return
    }

    // Defence in depth: never mark verification pending if nothing landed in Storage.
    if (successfulUploads === 0) {
      setSubmitMessage("No documents were uploaded. Please attach the required documents and try again.")
      setSubmitting(false)
      return
    }

    // Persist to DB. Use upsert on user_id so verification still succeeds for
    // teachers whose tutor row hasn't been created yet.
    try {
      const tutorPayload: Record<string, unknown> = {
        user_id: user.id,
        verification_status: "pending",
        verified: false,
      }
      if (docUpdates.id_document_url) tutorPayload.id_document_url = docUpdates.id_document_url
      if (docUpdates.qualification_document_url) {
        tutorPayload.qualification_document_url = docUpdates.qualification_document_url
      }

      // Try update first to avoid clobbering existing tutor profile fields.
      const { data: updated, error: updateError } = await supabase
        .from("tutors")
        .update({
          ...docUpdates,
          verification_status: "pending",
          verified: false,
        })
        .eq("user_id", user.id)
        .select("id")

      if (updateError) {
        console.error("[verification] tutors update failed", updateError)
      }

      if (!updateError && (!updated || updated.length === 0)) {
        // No tutor row exists yet — create one with required fields populated
        // from the auth profile so the not-null constraints are satisfied.
        const { error: insertError } = await supabase.from("tutors").insert({
          ...tutorPayload,
          name: user.name || "Tutor",
          city: user.city || "",
          subjects_or_skills: [],
          hourly_rate: 0,
        })
        if (insertError) {
          console.error("[verification] tutors insert failed", insertError)
          setSubmitMessage(
            `Verification could not be saved: ${insertError.message}. Please try again.`
          )
          setSubmitting(false)
          return
        }
      } else if (updateError) {
        setSubmitMessage(
          `Verification could not be saved: ${updateError.message}. Please try again.`
        )
        setSubmitting(false)
        return
      }

      await submitVerification()
    } catch (err) {
      console.error("[verification] unexpected error", err)
      setSubmitMessage("An unexpected error occurred. Please try again.")
      setSubmitting(false)
      return
    }

    setSubmitting(false)
    setSubmitted(true)
  }

  if (!isLoggedIn || !user) {
    return null
  }

  // Block re-submission while a verification is already pending or approved.
  // The auth context populates `verificationStatus` from the tutors row on
  // session load, so this gate persists across refreshes and re-logins.
  if (user.verificationStatus === "pending" || user.verificationStatus === "approved") {
    const isApproved = user.verificationStatus === "approved"
    return (
      <div className="flex min-h-[calc(100vh-60px)] items-center justify-center bg-background px-4 py-12">
        <div className="w-full max-w-lg animate-scale-in text-center">
          <div className="rounded-2xl border border-border bg-card p-8 shadow-md">
            <div
              className={`mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full ${
                isApproved
                  ? "bg-green-100 dark:bg-green-900/30"
                  : "bg-amber-100 dark:bg-amber-900/30"
              }`}
            >
              {isApproved ? (
                <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
              ) : (
                <Loader2 className="h-8 w-8 animate-spin text-amber-600 dark:text-amber-400" />
              )}
            </div>
            <h1 className="mb-2 text-2xl font-bold text-foreground">
              {isApproved ? "You're Verified" : "Verification Under Review"}
            </h1>
            <p className="mb-6 text-sm leading-relaxed text-muted-foreground">
              {isApproved
                ? "Your profile has been verified and is visible to students with the verified badge."
                : "Your verification request is under review. Our team will notify you within 24-48 hours."}
            </p>
            <Link
              href="/tutor-dashboard"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98]"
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
              Documents Submitted Successfully
            </h1>
            <p className="mb-6 text-sm leading-relaxed text-muted-foreground">
              Your verification documents have been received. Our team will review them
              within 24-48 hours. You will be notified once your profile is verified.
            </p>
            <Link
              href="/tutor-dashboard"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98]"
            >
              Go to Dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const requiredCount = uploadFields.filter((f) => f.required).length
  const uploadedRequired = uploadFields.filter(
    (f) => f.required && files[f.id]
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
                Teacher Verification
              </h1>
              <p className="text-sm text-muted-foreground">
                Build Trust & Get More Students
              </p>
            </div>
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Verified teachers receive a blue badge on their profile, higher visibility in
            search results, and increased parent trust. Complete the verification below to
            unlock these benefits.
          </p>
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
            const hasError = !!errors[field.id]

            return (
              <div
                key={field.id}
                className={`rounded-2xl border bg-card p-5 shadow-sm transition-all animate-fade-in-up ${
                  hasError
                    ? "border-destructive/50"
                    : uploaded
                      ? "border-green-300 dark:border-green-700/50"
                      : "border-border"
                }`}
                style={{ animationDelay: `${(index + 2) * 100}ms` }}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        uploaded
                          ? "bg-green-100 dark:bg-green-900/30"
                          : "bg-primary/10"
                      }`}
                    >
                      {uploaded ? (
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
              Our team reviews submitted documents within 24-48 hours. Once approved,
              you will receive a verified badge on your profile, boosting your visibility
              and credibility with parents.
            </p>
          </div>

          {submitMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive animate-fade-in-up"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{submitMessage}</span>
            </div>
          )}

          {/* Submit */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between animate-fade-in-up animation-delay-500">
            <Link
              href="/tutor-dashboard"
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
                  Submit for Verification
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
