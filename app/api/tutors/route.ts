import { NextResponse } from "next/server"
import { createClient } from "@/utils/supabase/server"
import { subjects, classes, cities } from "@/lib/data"

export async function GET(request: Request) {
  const supabase = await createClient()

  const { searchParams } = new URL(request.url)
  const city = searchParams.get("city")
  const subject = searchParams.get("subject")
  const mode = searchParams.get("teaching_mode")
  const minRating = searchParams.get("min_rating")
  const maxRate = searchParams.get("max_rate")

  let query = supabase.from("tutors").select("*").eq("verification_status", "approved")

  if (city) {
    query = query.ilike("city", `%${city}%`)
  }
  
  if (mode && mode !== "both") {
    // If they filter specifically for online or offline
    // A tutor with 'both' matches either filter.
    query = query.in("teaching_mode", [mode, "both"])
  }
  
  if (minRating) {
    query = query.gte("rating", Number(minRating))
  }
  
  if (maxRate && maxRate !== "") {
    query = query.lte("hourly_rate", Number(maxRate))
  }

  const { data: rawTutors, error } = await query

  let filtered = (rawTutors || []).map(t => ({
    id: t.id,
    user_id: t.user_id,
    name: t.name,
    subjects: t.subjects_or_skills || [],
    experience: t.experience || "0 years",
    fees: t.hourly_rate ? `${t.hourly_rate}/hr` : "0/hr",
    city: t.city,
    rating: Number(t.rating) || 0,
    reviewCount: Number(t.review_count) || 0,
    isVerified: true,
    verificationStatus: t.verification_status,
    isFeatured: !!t.featured,
    topRated: Number(t.rating) >= 4.8,
    mode: t.teaching_mode || "both",
    image: t.avatar || `/tutors/tutor-1.jpg`,
  }))

  if (subject) {
    filtered = filtered.filter((t) =>
      t.subjects.some((s: string) => s.toLowerCase().includes(subject.toLowerCase()))
    )
  }

  return NextResponse.json({
    tutors: filtered,
    total: filtered.length,
    filters: { subjects, classes, cities },
  })
}
