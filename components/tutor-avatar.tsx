"use client"

import { useState } from "react"
import Image from "next/image"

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

function getColorForName(name: string): string {
  const safeName = typeof name === "string" ? name : "Tutor"
  let hash = 0
  for (let i = 0; i < safeName.length; i++) {
    hash = safeName.charCodeAt(i) + ((hash << 5) - hash)
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length]
}

function getInitials(name: string): string {
  const safeName = typeof name === "string" && name.trim() ? name : "Tutor"
  return safeName
    .split(" ")
    .map((n) => n?.[0] || "")
    .join("")
    .toUpperCase()
    .slice(0, 2)
}

interface TutorAvatarProps {
  src: string
  name: string
  size?: number
  className?: string
}

export function TutorAvatar({ src, name, size = 80, className = "" }: TutorAvatarProps) {
  const [hasError, setHasError] = useState(false)
  const safeName = typeof name === "string" && name.trim() ? name : "Tutor"
  const safeSrc = typeof src === "string" ? src.trim() : ""
  // Treat non-remote URLs (the legacy `/tutors/tutor-N.jpg` placeholders
  // and any blank/relative value) as "no real image" so we always fall
  // back to a coloured initials avatar instead of a broken <Image>.
  const isRemote = /^https?:\/\//i.test(safeSrc)

  if (hasError || !safeSrc || !isRemote) {
    const colorClass = getColorForName(safeName)
    const initials = getInitials(safeName)
    const fontSize = size < 48 ? "text-sm" : size < 80 ? "text-lg" : "text-2xl"

    return (
      <div
        className={`${colorClass} flex items-center justify-center rounded-full text-white font-semibold ${fontSize} ${className}`}
        style={{ width: size, height: size, minWidth: size, minHeight: size }}
        role="img"
        aria-label={`${safeName} avatar`}
      >
        {initials}
      </div>
    )
  }

  return (
    <Image
      src={safeSrc}
      alt={`${safeName} profile photo`}
      width={size}
      height={size}
      className={`rounded-full object-cover ${className}`}
      style={{ width: size, height: size, minWidth: size, minHeight: size }}
      onError={() => setHasError(true)}
      unoptimized
      loading="lazy"
    />
  )
}
