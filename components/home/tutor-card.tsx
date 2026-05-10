"use client"

import { useRouter } from "next/navigation"
import {
  MapPin,
  Clock,
  IndianRupee,
  Star,
  MessageCircle,
  Eye,
  ShieldCheck,
  Sparkles,
  Heart,
  Flame,
  Award,
  Wifi,
  WifiOff,
} from "lucide-react"
import type { Tutor } from "@/lib/data"
import { TutorAvatar } from "@/components/tutor-avatar"
import { useAuth } from "@/context/auth-context"

export function TutorCard({ tutor }: { tutor: Tutor }) {
  const router = useRouter()
  const { user, isLoggedIn, toggleSaveTutor, isTutorSaved } = useAuth()
  const isFeatured = tutor.isFeatured
  const isVerified = tutor.isVerified && tutor.verificationStatus === "approved"
  const isTopRated = tutor.topRated
  const isParent = isLoggedIn && (user?.role === "parent" || user?.role === "student")
  const saved = isTutorSaved(tutor.id)

  return (
    <div
      className={`group flex flex-col overflow-hidden rounded-xl border bg-card shadow-[0_8px_24px_rgba(0,0,0,0.08)] transition-all duration-300 ease-out hover:shadow-[0_14px_32px_rgba(0,0,0,0.12)] hover:-translate-y-[6px] ${
        isFeatured
          ? "border-primary/40 ring-1 ring-primary/20"
          : "border-border"
      }`}
    >
      {/* Featured Banner */}
      {isFeatured && (
        <div className="flex items-center justify-center gap-1.5 bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">
          <Sparkles className="h-3 w-3" />
          Featured Profile
        </div>
      )}

      {/* Image */}
      <div className="relative flex h-44 w-full items-center justify-center overflow-hidden bg-muted transition-transform duration-500 ease-out group-hover:scale-105 sm:h-52">
        <TutorAvatar src={tutor.image} name={tutor.name} size={120} />
        {/* Rating Badge with review count */}
        <div className="absolute right-3 top-3 flex items-center gap-1 rounded-lg bg-card/90 px-2 py-1 text-xs font-semibold text-foreground shadow-sm backdrop-blur-sm">
          <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
          {tutor.rating}
          <span className="text-muted-foreground font-normal">({tutor.reviewCount})</span>
        </div>
        {/* Verified Badge */}
        {isVerified && (
          <div className="absolute left-3 top-3 flex items-center gap-1 rounded-lg bg-primary/90 px-2 py-1 text-xs font-semibold text-primary-foreground shadow-sm backdrop-blur-sm">
            <ShieldCheck className="h-3 w-3" />
            Verified
          </div>
        )}
        {/* Mode Tag */}
        {tutor.mode && (
          <div className="absolute left-3 bottom-3 flex items-center gap-1 rounded-lg bg-card/90 px-2 py-1 text-xs font-medium text-foreground shadow-sm backdrop-blur-sm">
            {tutor.mode === "online" ? (
              <><Wifi className="h-3 w-3 text-green-500" /> Online</>
            ) : tutor.mode === "offline" ? (
              <><WifiOff className="h-3 w-3 text-muted-foreground" /> Offline</>
            ) : (
              <><Wifi className="h-3 w-3 text-green-500" /> Online / Offline</>
            )}
          </div>
        )}
        {/* Save Button */}
        {isParent && (
          <button
            type="button"
            onClick={() => toggleSaveTutor(tutor.id)}
            className="absolute bottom-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-border/70 bg-card/95 p-0 text-foreground shadow-sm backdrop-blur-sm transition-transform duration-200 hover:scale-110 hover:bg-card active:scale-95"
            aria-label={saved ? `Unsave ${tutor.name}` : `Save ${tutor.name}`}
          >
            <Heart
              className={`h-6 w-6 transition-colors ${
                saved ? "text-rose-500" : "text-zinc-700 dark:text-zinc-200"
              }`}
              stroke="currentColor"
              fill={saved ? "currentColor" : "none"}
              strokeWidth={2}
            />
          </button>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <h3 className="text-base font-bold text-foreground sm:text-lg">
            {tutor.name}
          </h3>
          {isVerified && (
            <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {isVerified && (
            <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
              <ShieldCheck className="h-2.5 w-2.5" />
              Verified Profile
            </span>
          )}
          {isTopRated && (
            <span className="inline-flex items-center gap-1 rounded-md bg-yellow-500/10 px-2 py-0.5 text-[10px] font-semibold text-yellow-600 dark:text-yellow-400">
              <Award className="h-2.5 w-2.5" />
              Top Rated
            </span>
          )}
          {isFeatured && (
            <span className="inline-flex items-center gap-1 rounded-md bg-orange-500/10 px-2 py-0.5 text-[10px] font-semibold text-orange-600 dark:text-orange-400">
              <Flame className="h-2.5 w-2.5" />
              Featured
            </span>
          )}
        </div>

        {/* Subject Tags */}
        <div className="flex flex-wrap gap-1.5">
          {tutor.subjects.map((subject) => (
            <span
              key={subject}
              className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary"
            >
              {subject}
            </span>
          ))}
        </div>

        {/* Details */}
        <div className="flex flex-col gap-1.5 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 shrink-0" />
            <span>{tutor.experience} experience</span>
          </div>
          <div className="flex items-center gap-2">
            <IndianRupee className="h-3.5 w-3.5 shrink-0" />
            <span className="font-semibold text-foreground">{tutor.fees}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span>{tutor.city}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-auto pt-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                if (!tutor.user_id) {
                  console.error("Sending ID:", tutor.user_id)
                  return
                }
                console.log("Sending ID:", tutor.user_id)
                router.push(`/tutor/${tutor.user_id}`)
              }}
              className="flex flex-1 items-center justify-center gap-2 rounded-[10px] bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-all duration-300 ease-out hover:bg-primary/90 hover:-translate-y-[2px] hover:shadow-md active:translate-y-0 active:scale-[0.98]"
            >
              <Eye className="h-4 w-4" />
              View Profile
            </button>
            <a
              href={`https://wa.me/91?text=Hi, I found you on EduNova. I'd like to inquire about your services.`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center rounded-[10px] border border-border px-3 py-2.5 text-sm font-medium text-green-600 transition-all duration-300 ease-out hover:bg-green-50 hover:border-green-200 hover:-translate-y-[2px] hover:shadow-sm dark:hover:bg-green-950/20 dark:hover:border-green-800 active:translate-y-0 active:scale-[0.98]"
              aria-label={`WhatsApp ${tutor.name}`}
            >
              <MessageCircle className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
