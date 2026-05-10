"use client"

import { useCallback, useRef, useState, useEffect } from "react"
import { Camera, Loader2, Trash2, Upload, X } from "lucide-react"
import { toast } from "sonner"
import { createClient } from "@/utils/supabase/client"
import { UserAvatar } from "@/components/user-avatar"

const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"]
const MAX_BYTES = 5 * 1024 * 1024 // 5 MB
const TARGET_MAX_DIMENSION = 1024 // px

interface ProfilePhotoUploaderProps {
  userId: string
  userName: string
  currentUrl: string | null | undefined
  size?: number
  /**
   * When true, the uploader also writes the new URL to `tutors.avatar`
   * for the row referenced by `user_id = userId`. The profile row in
   * `profiles` is always updated.
   */
  syncTutorRow?: boolean
  /**
   * Called with the new URL (or null when removed) AFTER the database
   * has been updated.
   */
  onChange?: (url: string | null) => void
  /**
   * Visual style for the surrounding wrapper. The avatar itself is
   * always a circle.
   */
  className?: string
}

/**
 * Reads a file into a downscaled, JPEG/PNG/WebP-compressed Blob using a
 * canvas. Returns the original file if compression isn't beneficial or
 * fails. Only runs in the browser.
 */
async function downscaleImage(file: File): Promise<Blob> {
  if (typeof window === "undefined") return file
  // Skip work for tiny files.
  if (file.size <= 256 * 1024) return file

  try {
    const dataUrl: string = await new Promise((resolve, reject) => {
      const fr = new FileReader()
      fr.onload = () => resolve(fr.result as string)
      fr.onerror = reject
      fr.readAsDataURL(file)
    })

    const img: HTMLImageElement = await new Promise((resolve, reject) => {
      const i = new window.Image()
      i.onload = () => resolve(i)
      i.onerror = reject
      i.src = dataUrl
    })

    const longest = Math.max(img.width, img.height)
    if (longest <= TARGET_MAX_DIMENSION && file.size <= 1.5 * 1024 * 1024) {
      return file
    }
    const scale = Math.min(1, TARGET_MAX_DIMENSION / longest)
    const w = Math.round(img.width * scale)
    const h = Math.round(img.height * scale)

    const canvas = document.createElement("canvas")
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext("2d")
    if (!ctx) return file
    ctx.drawImage(img, 0, 0, w, h)

    const outputType = file.type === "image/png" ? "image/png" : "image/jpeg"
    const blob: Blob | null = await new Promise((resolve) => {
      canvas.toBlob((b) => resolve(b), outputType, 0.85)
    })
    if (!blob) return file
    return blob.size < file.size ? blob : file
  } catch (err) {
    console.warn("[ProfilePhotoUploader] compression failed, using original:", err)
    return file
  }
}

function extFromMime(mime: string) {
  if (mime === "image/png") return "png"
  if (mime === "image/webp") return "webp"
  return "jpg"
}

export function ProfilePhotoUploader({
  userId,
  userName,
  currentUrl,
  size = 128,
  syncTutorRow = false,
  onChange,
  className = "",
}: ProfilePhotoUploaderProps) {
  const supabase = createClient()
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [displayUrl, setDisplayUrl] = useState<string | null>(currentUrl ?? null)

  useEffect(() => {
    setDisplayUrl(currentUrl ?? null)
  }, [currentUrl])

  // Clean up any object URL we created.
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const validateAndStage = useCallback((file: File) => {
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error("Unsupported file type", {
        description: "Please choose a JPG, PNG, or WebP image.",
      })
      return
    }
    if (file.size > MAX_BYTES) {
      toast.error("Image is too large", {
        description: "Maximum file size is 5 MB.",
      })
      return
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPendingFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }, [previewUrl])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) validateAndStage(file)
    // Reset so picking the same file again still triggers onChange.
    if (inputRef.current) inputRef.current.value = ""
  }

  const cancelPreview = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl(null)
    setPendingFile(null)
  }

  const cleanupOldFiles = useCallback(async (keepObjectName: string) => {
    try {
      const { data: list } = await supabase.storage
        .from("profile-images")
        .list(userId, { limit: 100 })
      if (!list?.length) return
      const toDelete = list
        .filter((entry) => entry.name && `${userId}/${entry.name}` !== keepObjectName)
        .map((entry) => `${userId}/${entry.name}`)
      if (toDelete.length) {
        await supabase.storage.from("profile-images").remove(toDelete)
      }
    } catch (err) {
      console.warn("[ProfilePhotoUploader] cleanup of old files failed:", err)
    }
  }, [supabase, userId])

  const handleSave = useCallback(async () => {
    if (!pendingFile || !userId || busy) return
    setBusy(true)
    try {
      // 1) Defensive validation — re-check the file we're about to upload.
      if (!ALLOWED_TYPES.includes(pendingFile.type)) throw new Error("Unsupported file type")
      if (pendingFile.size > MAX_BYTES) throw new Error("File too large")

      // 2) Optional downscale + compress before upload.
      const compressed = await downscaleImage(pendingFile)
      const ext = extFromMime(compressed.type || pendingFile.type)
      const objectName = `${userId}/avatar-${Date.now()}.${ext}`
      const contentType = compressed.type || pendingFile.type

      // 3) Upload to Supabase Storage (per-user folder enforced via RLS).
      const { error: uploadErr } = await supabase.storage
        .from("profile-images")
        .upload(objectName, compressed, {
          cacheControl: "3600",
          contentType,
          upsert: false,
        })
      if (uploadErr) throw uploadErr

      // 4) Public URL.
      const { data: pub } = supabase.storage.from("profile-images").getPublicUrl(objectName)
      const publicUrl = pub?.publicUrl
      if (!publicUrl) throw new Error("Could not generate public URL")

      // 5) Persist on the profiles row.
      const { error: profileErr } = await supabase
        .from("profiles")
        .update({ avatar: publicUrl })
        .eq("id", userId)
      if (profileErr) throw profileErr

      // 6) Mirror to the tutors row when applicable so tutor cards update.
      if (syncTutorRow) {
        const { error: tutorErr } = await supabase
          .from("tutors")
          .update({ avatar: publicUrl })
          .eq("user_id", userId)
        if (tutorErr) console.warn("[ProfilePhotoUploader] tutor avatar sync failed:", tutorErr)
      }

      // 7) Cleanup older files in the same folder to avoid orphans.
      await cleanupOldFiles(objectName)

      setDisplayUrl(publicUrl)
      cancelPreview()
      onChange?.(publicUrl)
      toast.success("Profile photo updated")
    } catch (err: any) {
      console.error("[ProfilePhotoUploader] upload failed:", err)
      toast.error("Couldn't upload photo", {
        description: err?.message || "Please try again.",
      })
    } finally {
      setBusy(false)
    }
  }, [pendingFile, userId, busy, supabase, syncTutorRow, cleanupOldFiles, onChange])

  const handleRemove = useCallback(async () => {
    if (!userId || removing) return
    setRemoving(true)
    try {
      const { data: list } = await supabase.storage
        .from("profile-images")
        .list(userId, { limit: 100 })
      if (list?.length) {
        await supabase.storage
          .from("profile-images")
          .remove(list.map((e) => `${userId}/${e.name}`))
      }
      const { error: profileErr } = await supabase
        .from("profiles")
        .update({ avatar: null })
        .eq("id", userId)
      if (profileErr) throw profileErr

      if (syncTutorRow) {
        await supabase.from("tutors").update({ avatar: null }).eq("user_id", userId)
      }

      setDisplayUrl(null)
      onChange?.(null)
      toast.success("Profile photo removed")
    } catch (err: any) {
      console.error("[ProfilePhotoUploader] remove failed:", err)
      toast.error("Couldn't remove photo", {
        description: err?.message || "Please try again.",
      })
    } finally {
      setRemoving(false)
    }
  }, [userId, removing, supabase, syncTutorRow, onChange])

  return (
    <div className={`flex flex-col items-center gap-3 ${className}`}>
      <div className="group relative" style={{ width: size, height: size }}>
        <div className="overflow-hidden rounded-full ring-4 ring-primary/10 transition-all group-hover:ring-primary/30">
          {previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewUrl}
              alt="Preview"
              width={size}
              height={size}
              className="rounded-full object-cover"
              style={{ width: size, height: size }}
            />
          ) : (
            <UserAvatar src={displayUrl} name={userName} size={size} />
          )}
        </div>

        {/* Camera overlay button — appears on hover or always on touch */}
        {!previewUrl && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy || removing}
            aria-label="Change profile photo"
            className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg ring-2 ring-background transition-transform hover:scale-110 active:scale-95 disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
          </button>
        )}

        {busy && previewUrl && (
          <div className="absolute inset-0 flex items-center justify-center rounded-full bg-background/60 backdrop-blur-sm">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp"
        capture="user"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Preview confirmation actions */}
      {previewUrl ? (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={handleSave}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-90 disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {busy ? "Uploading…" : "Save photo"}
          </button>
          <button
            type="button"
            onClick={cancelPreview}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground transition hover:bg-muted disabled:opacity-60"
          >
            <X className="h-4 w-4" />
            Cancel
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy || removing}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground transition hover:bg-muted disabled:opacity-60"
          >
            <Camera className="h-3.5 w-3.5" />
            {displayUrl ? "Change photo" : "Upload photo"}
          </button>
          {displayUrl && (
            <button
              type="button"
              onClick={handleRemove}
              disabled={busy || removing}
              className="inline-flex items-center gap-2 rounded-full border border-destructive/30 bg-destructive/5 px-4 py-2 text-xs font-semibold text-destructive transition hover:bg-destructive/10 disabled:opacity-60"
            >
              {removing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
              {removing ? "Removing…" : "Remove"}
            </button>
          )}
        </div>
      )}

      <p className="text-center text-[11px] text-muted-foreground">
        JPG, PNG, or WebP · up to 5&nbsp;MB
      </p>
    </div>
  )
}
