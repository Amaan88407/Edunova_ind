import { NextResponse } from "next/server"
import { createAdminClient } from "@/utils/supabase/admin"

// POST /api/auth/reclaim-orphan
//
// Removes an "orphan" auth.users row whose matching public.profiles row
// has been deleted (typically by an admin cleaning up the database).
// Without this, the email keeps reporting "already registered" forever
// during signup even though no usable account exists.
//
// Policy:
//   * The auth user is reclaimable ONLY when there is no row in
//     public.profiles with the same id.
//   * To avoid wiping a brand-new in-flight signup (auth row created,
//     profile row not yet inserted), we require the auth row to be older
//     than a short cool-down (default 10 minutes).

export const runtime = "nodejs"

const ORPHAN_MIN_AGE_MS = 10 * 60 * 1000 // 10 minutes

function normalizeEmail(value: string) {
  return value.trim().toLowerCase()
}

export async function POST(request: Request) {
  let body: { email?: string } = {}
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const email = body.email ? normalizeEmail(body.email) : ""
  if (!email) {
    return NextResponse.json({ error: "Email required" }, { status: 400 })
  }

  let admin
  try {
    admin = createAdminClient()
  } catch {
    return NextResponse.json({ reclaimed: false, reason: "admin_unavailable" })
  }

  // Step 1: find the auth user by email.
  let target: any = null
  try {
    const { data: list } = await (admin.auth.admin as any).listUsers({ page: 1, perPage: 200 })
    target = list?.users?.find((u: any) => (u.email || "").toLowerCase() === email) || null
  } catch (err) {
    console.error("[reclaim-orphan] listUsers failed:", err)
    return NextResponse.json({ reclaimed: false, reason: "lookup_failed" })
  }

  if (!target) {
    return NextResponse.json({ reclaimed: false, reason: "no_auth_user" })
  }

  // Step 2: confirm there is NO profile row for this auth id.
  const { data: profileRow } = await admin
    .from("profiles")
    .select("id")
    .eq("id", target.id)
    .maybeSingle()
  if (profileRow) {
    return NextResponse.json({ reclaimed: false, reason: "profile_exists" })
  }

  // Step 3: enforce minimum age so we don't race against an in-flight signup.
  const createdAt = target.created_at ? new Date(target.created_at).getTime() : 0
  if (createdAt && Date.now() - createdAt < ORPHAN_MIN_AGE_MS) {
    return NextResponse.json({ reclaimed: false, reason: "too_recent" })
  }

  // Step 4: delete the orphan auth user.
  const { error: delErr } = await admin.auth.admin.deleteUser(target.id)
  if (delErr) {
    console.error("[reclaim-orphan] deleteUser failed:", delErr)
    return NextResponse.json({ reclaimed: false, reason: "delete_failed" })
  }

  return NextResponse.json({ reclaimed: true })
}
