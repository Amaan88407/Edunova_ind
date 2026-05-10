"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/context/auth-context"
import { supabase } from "@/lib/supabase"
import { uploadVerificationDocument } from "@/lib/upload-verification"
import {
  ShieldCheck,
  FileText,
  Upload,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  X,
} from "lucide-react"

export function VerificationSection() {
  const { user, updateUser } = useAuth()
  const [status, setStatus] = useState<"pending" | "approved" | "rejected" | "none">(
    (user?.verificationStatus as "pending" | "approved" | "rejected" | "none") || "none"
  )
  const [govIdFile, setGovIdFile] = useState<File | null>(null)
  const [qualFile, setQualFile] = useState<File | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  // Stay synced with auth context (handles refresh/login persistence)
  useEffect(() => {
    if (user?.verificationStatus) {
      setStatus(user.verificationStatus as "pending" | "approved" | "rejected" | "none")
    }
  }, [user?.verificationStatus])

  useEffect(() => {
    const fetchStatus = async () => {
      if (user?.id) {
        const { data } = await supabase
          .from("tutors")
          .select("verification_status")
          .eq("user_id", user.id)
          .single()
        if (data) {
          const next = (data.verification_status || "none") as "pending" | "approved" | "rejected" | "none"
          setStatus(next)
          if (user.verificationStatus !== next) {
            updateUser({
              verificationStatus: next,
              isVerified: next === "approved",
            })
          }
        }
      }
      setIsLoading(false)
    }
    fetchStatus()
  }, [user?.id])

  const handleSubmit = async () => {
    if (!user?.id || !govIdFile || !qualFile) return
    setIsSubmitting(true)

    const sanitizeFileName = (name: string) =>
      (name || "document")
        .replace(/\s+/g, "_")
        .replace(/[^A-Za-z0-9._-]/g, "")
        .slice(0, 120) || "document"

    try {
      // Upload Gov ID via server route (service-role bypasses RLS).
      let govUrl = ""
      try {
        const { url } = await uploadVerificationDocument(govIdFile, "gov_id")
        govUrl = url
      } catch (govError: any) {
        console.error("[verification-section] gov id upload failed", govError)
      }

      // Upload Qualification
      let qualUrl = ""
      try {
        const { url } = await uploadVerificationDocument(qualFile, "qual")
        qualUrl = url
      } catch (qualError: any) {
        console.error("[verification-section] qualification upload failed", qualError)
      }

      const hasUploadedDocs = !!(govUrl || qualUrl)

      // Update Database (try update first, fall back to insert with NOT NULL placeholders)
      const updatePayload: Record<string, unknown> = {
        verification_status: hasUploadedDocs ? "pending" : null,
        verified: false,
      }
      if (govUrl) updatePayload.id_document_url = govUrl
      if (qualUrl) updatePayload.qualification_document_url = qualUrl

      const { data: updated, error: updateError } = await supabase
        .from("tutors")
        .update(updatePayload)
        .eq("user_id", user.id)
        .select("id")

      if (updateError) {
        console.error("[verification-section] tutors update failed", updateError)
      }

      if (!updateError && (!updated || updated.length === 0)) {
        const { error: insertError } = await supabase.from("tutors").insert({
          user_id: user.id,
          name: user.name || "Tutor",
          city: user.city || "",
          subjects_or_skills: [],
          hourly_rate: 0,
          ...updatePayload,
        })
        if (insertError) {
          console.error("[verification-section] tutors insert failed", insertError)
        }
      }

      if (hasUploadedDocs) {
        setStatus("pending")
        updateUser({ verificationStatus: "pending", isVerified: false })
      }
    } catch (error) {
      console.error("[verification-section] unexpected error", error)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex h-40 items-center justify-center rounded-2xl border border-border bg-card">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <ShieldCheck className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">
              {status === "approved"
                ? "Verification"
                : status === "pending"
                  ? "Verification In Review"
                  : status === "rejected"
                    ? "Verification"
                    : "Get Verified"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {status === "approved"
                ? "Your profile is verified."
                : status === "pending"
                  ? "We are reviewing your submitted documents."
                  : status === "rejected"
                    ? "Please re-upload valid documents to continue."
                    : "Upload your documents to get verified (Free)"}
            </p>
          </div>
        </div>
      </div>

      {status === "approved" && (
        <div className="flex items-center gap-4 rounded-2xl border border-green-200 bg-green-50 p-6 dark:border-green-800/50 dark:bg-green-950/20">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/40">
            <CheckCircle2 className="h-6 w-6 text-green-600 dark:text-green-400" />
          </div>
          <div>
            <h3 className="font-semibold text-green-800 dark:text-green-300">Profile Verified</h3>
            <p className="text-sm text-green-700/80 dark:text-green-400/80">
              Your profile is verified and visible to all students.
            </p>
          </div>
        </div>
      )}

      {status === "pending" && (
        <div className="flex items-center gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-6 dark:border-amber-800/50 dark:bg-amber-950/20">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/40">
            <Clock className="h-6 w-6 text-amber-600 dark:text-amber-400" />
          </div>
          <div>
            <h3 className="font-semibold text-amber-800 dark:text-amber-300">Pending Verification</h3>
            <p className="text-sm text-amber-700/80 dark:text-amber-400/80">
              We are reviewing your documents. You will be notified once approved.
            </p>
          </div>
        </div>
      )}

      {(status === "none" || status === "rejected") && (
        <>
          {status === "rejected" && (
            <div className="flex items-center gap-3 rounded-2xl border border-destructive/20 bg-destructive/10 p-4">
              <XCircle className="h-5 w-5 shrink-0 text-destructive" />
              <p className="text-sm font-medium text-destructive">
                Your previous verification was rejected. Please re-upload valid documents.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Gov ID */}
            <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                  <FileText className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">Government ID</h3>
                  <p className="text-xs text-muted-foreground">Aadhar, PAN, or Passport</p>
                </div>
              </div>
              
              <div className="mt-2">
                {govIdFile ? (
                  <div className="flex items-center justify-between rounded-xl border border-primary/20 bg-primary/5 p-3">
                    <span className="truncate text-sm font-medium text-primary">
                      {govIdFile.name}
                    </span>
                    <button onClick={() => setGovIdFile(null)} className="text-muted-foreground hover:text-foreground">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <label className="flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/30 py-6 transition-colors hover:border-primary/50 hover:bg-muted/50">
                    <Upload className="h-5 w-5 text-muted-foreground" />
                    <span className="text-sm font-medium text-foreground">Upload Document</span>
                    <input
                      type="file"
                      className="hidden"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => {
                        if (e.target.files?.[0]) setGovIdFile(e.target.files[0])
                      }}
                    />
                  </label>
                )}
              </div>
            </div>

            {/* Qualification */}
            <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                  <FileText className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">Educational Certificates</h3>
                  <p className="text-xs text-muted-foreground">Highest qualification degree/diploma</p>
                </div>
              </div>
              
              <div className="mt-2">
                {qualFile ? (
                  <div className="flex items-center justify-between rounded-xl border border-primary/20 bg-primary/5 p-3">
                    <span className="truncate text-sm font-medium text-primary">
                      {qualFile.name}
                    </span>
                    <button onClick={() => setQualFile(null)} className="text-muted-foreground hover:text-foreground">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <label className="flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/30 py-6 transition-colors hover:border-primary/50 hover:bg-muted/50">
                    <Upload className="h-5 w-5 text-muted-foreground" />
                    <span className="text-sm font-medium text-foreground">Upload Document</span>
                    <input
                      type="file"
                      className="hidden"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => {
                        if (e.target.files?.[0]) setQualFile(e.target.files[0])
                      }}
                    />
                  </label>
                )}
              </div>
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <button
              onClick={handleSubmit}
              disabled={!govIdFile || !qualFile || isSubmitting}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-8 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Submitting
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  Submit for Verification
                </>
              )}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
