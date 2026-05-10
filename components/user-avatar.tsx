"use client"

import { useState } from "react"
import Image from "next/image"

// Deterministic color palette matching the rest of the product.
const AVATAR_COLORS = [
  "bg-blue-500",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-indigo-500",
  "bg-teal-500",
  "bg-orange-500",
  "bg-cyan-500",
]

function colorForName(name: string) {
  const safe = typeof name === "string" && name.trim() ? name : "User"
  let hash = 0
  for (let i = 0; i < safe.length; i++) hash = safe.charCodeAt(i) + ((hash << 5) - hash)
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length]
}

function initialsFor(name: string) {
  const safe = typeof name === "string" && name.trim() ? name : "User"
  return safe
    .split(" ")
    .map((part) => part?.[0] || "")
    .join("")
    .toUpperCase()
    .slice(0, 2)
}

interface UserAvatarProps {
  src?: string | null
  name: string
  size?: number
  className?: string
  /**
   * Used by Next/Image to enable lazy/eager loading. Defaults to lazy.
   */
  priority?: boolean
}

/**
 * Circular avatar for any user (tutor or student).
 *
 *   • Renders the uploaded photo when `src` is a real http(s) URL.
 *   • Falls back to a colourful initials avatar (NOT a generic icon) when
 *     no photo is available or the network image fails to load.
 *   • Uses next/image so images are lazy-loaded and optimised.
 */
export function UserAvatar({
  src,
  name,
  size = 64,
  className = "",
  priority = false,
}: UserAvatarProps) {
  const [failed, setFailed] = useState(false)
  const safeName = typeof name === "string" && name.trim() ? name : "User"
  const url = typeof src === "string" ? src.trim() : ""
  const isRemote = url && /^https?:\/\//i.test(url)
  const isPlaceholder = url.startsWith("/tutors/") // legacy seeded fixtures

  if (failed || !url || isPlaceholder || !isRemote) {
    const fontSize = size < 36 ? "text-[11px]" : size < 56 ? "text-sm" : size < 96 ? "text-lg" : "text-2xl"
    return (
      <div
        className={`flex items-center justify-center rounded-full font-semibold text-white shadow-sm ring-1 ring-black/5 ${colorForName(safeName)} ${fontSize} ${className}`}
        style={{ width: size, height: size, minWidth: size, minHeight: size }}
        role="img"
        aria-label={`${safeName} avatar`}
      >
        {initialsFor(safeName)}
      </div>
    )
  }

  return (
    <Image
      src={url}
      alt={`${safeName} profile photo`}
      width={size}
      height={size}
      priority={priority}
      loading={priority ? undefined : "lazy"}
      className={`rounded-full object-cover ${className}`}
      style={{ width: size, height: size, minWidth: size, minHeight: size }}
      onError={() => setFailed(true)}
      unoptimized
    />
  )
}
