import { NextResponse } from "next/server"
import { incrementStats } from "@/lib/stats-store"

export async function POST() {
  await incrementStats({ totalParentsDelta: 1 })
  return NextResponse.json({ ok: true })
}

