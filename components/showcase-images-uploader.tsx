"use client"

import { useCallback, useRef, useState, useEffect } from "react"
import { Loader2, Plus, X, ImagePlus } from "lucide-react"
import { toast } from "sonner"
import { createClient } from "@/utils/supabase/client"

const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"]
const MAX_BYTES = 5 * 1024 * 1024 // 5 MB
const MAX_IMAGES = 12
const TARGET_MAX_DIMENSION = 1600

interface ShowcaseImagesUploaderProps {
  userId: string
  tutorId: string | null
  /** Current set of public URLs already saved on the tutor row. */
  value: string[]
  /** Called with the next set of URLs after every successful change. */
  onChange: (urls: string[]) => void
  /** Optional className for the wrapper. */
  className?: string
}

async function downscale(file: File): Promise<Blob> {
  if (typeof window === "undefined") return file
  if (file.size <= 384 * 1024) return file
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
    if (longest <= TARGET_MAX_DIMENSION && file.size <= 1.5 * 1024 * 1024) return file
    const scale = Math.min(1, TARGET_MAX_DIMENSION / longest)
    const w = Math.round(img.width * scale)
    const h = Math.round(img.height * scale)
    const canvas = document.createElement("canvas")
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext("2d")
    if (!ctx) return file
    ctx.drawImage(img, 0, 0, w, h)
    const out = file.type === "image/png" ? "image/png" : "image/jpeg"
    const blob: Blob | null = await new Promise((r) => canvas.toBlob((b) => r(b), out, 0.85))
    return blob && blob.size < file.size ? blob : file
  } catch {
    return file
  }
}

function extFromMime(mime: string) {
  if (mime === "image/png") return "png"
  if (mime === "image/webp") return "webp"
  return "jpg"
}

/**
 * Multi-image showcase uploader for a tutor's public profile.
 *
 *   • Stores files in the existing public `profile-images` bucket under
 *     `${userId}/showcase/<timestamp>-<random>.<ext>` so the bucket's
 *     existing RLS policy (keyed off the first folder = userId) keeps
 *     uploads/deletes locked to the owner.
 *   • Persists the array of public URLs to `tutors.showcase_images` and
 *     surfaces toasts on every error.
 */
export function ShowcaseImagesUploader({
  userId,
  tutorId,
  value,
  onChange,
  className = "",
}: ShowcaseImagesUploaderProps) {
  const supabase = createClient()
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [removingUrl, setRemovingUrl] = useState<string | null>(null)
  const [items, setItems] = useState<string[]>(value || [])

  useEffect(() => {
    setItems(value || [])
  }, [value])

  const persist = useCallback(
    async (next: string[]) => {
      setItems(next)
      onChange(next)
      if (!tutorId) return
      const { error } = await supabase
        .from("tutors")
        .update({ showcase_images: next })
        .eq("id", tutorId)
      if (error) {
        toast.error("Couldn't save showcase images", { description: error.message })
      }
    },
    [onChange, supabase, tutorId],
  )

  const handleFiles = useCallback(
    async (files: FileList | null) => {
      if (!files || !files.length || busy) return
      if (!userId) {
        toast.error("Please sign in to upload images")
        return
      }
      const remaining = MAX_IMAGES - items.length
      if (remaining <= 0) {
        toast.error(`You can upload up to ${MAX_IMAGES} showcase images`)
        return
      }
      const toUpload = Array.from(files).slice(0, remaining)
      setBusy(true)
      const uploadedUrls: string[] = []
      try {
        for (const file of toUpload) {
          if (!ALLOWED_TYPES.includes(file.type)) {
            toast.error(`Skipped "${file.name}"`, { description: "Only JPG, PNG, or WebP." })
            continue
          }
          if (file.size > MAX_BYTES) {
            toast.error(`Skipped "${file.name}"`, { description: "Each image must be 5 MB or less." })
            continue
          }
          const compressed = await downscale(file)
          const ext = extFromMime(compressed.type || file.type)
          const objectName = `${userId}/showcase/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
          const { error: upErr } = await supabase.storage
            .from("profile-images")
            .upload(objectName, compressed, {
              cacheControl: "3600",
              contentType: compressed.type || file.type,
              upsert: false,
            })
          if (upErr) {
            toast.error(`Upload failed: ${file.name}`, { description: upErr.message })
            continue
          }
          const { data: pub } = supabase.storage.from("profile-images").getPublicUrl(objectName)
          if (pub?.publicUrl) uploadedUrls.push(pub.publicUrl)
        }
        if (uploadedUrls.length) {
          await persist([...items, ...uploadedUrls])
          toast.success(
            uploadedUrls.length === 1
              ? "Image added to showcase"
              : `${uploadedUrls.length} images added to showcase`,
          )
        }
      } finally {
        setBusy(false)
        if (inputRef.current) inputRef.current.value = ""
      }
    },
    [busy, items, persist, supabase, userId],
  )

  const handleRemove = useCallback(
    async (url: string) => {
      if (removingUrl) return
      setRemovingUrl(url)
      try {
        // Best-effort delete from storage. Public URL → object path.
        const marker = "/profile-images/"
        const idx = url.indexOf(marker)
        if (idx >= 0) {
          const objectPath = url.slice(idx + marker.length).split("?")[0]
          await supabase.storage.from("profile-images").remove([objectPath])
        }
        await persist(items.filter((u) => u !== url))
      } catch (err: any) {
        toast.error("Couldn't remove image", { description: err?.message || "Please try again." })
      } finally {
        setRemovingUrl(null)
      }
    },
    [items, persist, removingUrl, supabase],
  )

  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {items.map((url) => (
          <div
            key={url}
            className="group relative aspect-square overflow-hidden rounded-xl border border-border bg-muted"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt="Showcase"
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <button
              type="button"
              onClick={() => handleRemove(url)}
              disabled={removingUrl === url}
              aria-label="Remove image"
              className="absolute right-1.5 top-1.5 z-10 inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white opacity-0 shadow transition-opacity hover:bg-black/80 group-hover:opacity-100 disabled:opacity-50"
            >
              {removingUrl === url ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-4 w-4" />}
            </button>
          </div>
        ))}

        {items.length < MAX_IMAGES && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="flex aspect-square flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/40 text-muted-foreground transition-colors hover:border-primary hover:bg-muted/60 hover:text-primary disabled:opacity-60"
            aria-label="Add showcase images"
          >
            {busy ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span className="text-xs font-medium">Uploading…</span>
              </>
            ) : items.length === 0 ? (
              <>
                <ImagePlus className="h-6 w-6" />
                <span className="text-xs font-semibold">Add Photos</span>
              </>
            ) : (
              <>
                <Plus className="h-5 w-5" />
                <span className="text-xs font-semibold">Add More</span>
              </>
            )}
          </button>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        Upload up to {MAX_IMAGES} images (teaching setup, certificates, achievements, artwork). JPG, PNG, or WebP — max 5 MB each.
      </p>

      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/jpeg,image/jpg,image/png,image/webp"
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
    </div>
  )
}
