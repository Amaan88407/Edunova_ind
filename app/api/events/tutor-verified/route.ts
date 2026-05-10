import { NextResponse } from "next/server"
import { incrementStats } from "@/lib/stats-store"

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}))
  const city =
    typeof body.city === "string" && body.city.trim().length > 0
      ? (body.city as string).trim()
      : null

  await incrementStats({
    verifiedTutorsDelta: 1,
    cityForVerifiedTutor: city,
  })

  return NextResponse.json({ ok: true })
}

