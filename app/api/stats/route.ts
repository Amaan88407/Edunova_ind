import { NextResponse } from "next/server"
import { readStats } from "@/lib/stats-store"

export async function GET() {
  const stats = await readStats()

  return NextResponse.json({
    verified_tutors: stats.verifiedTutors,
    total_parents: stats.totalParents,
    cities_covered: stats.citiesCovered,
    bookings_completed: stats.bookingsCompleted,
    source: "local-fallback",
  })
}

