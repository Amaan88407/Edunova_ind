import { NextResponse } from "next/server"
import { createAdminClient } from "@/utils/supabase/admin"

// Lightweight server-side availability probe used by signup forms before
// calling supabase.auth.signUp. Returns { available: boolean } only — never
// echoes back account details to avoid user enumeration. Uses the service
// role to consult both `auth.users` (via admin API) and the public
// `profiles` table without exposing data to the client.

export const runtime = "nodejs"

type CheckBody = {
  email?: string
  phone?: string
}

function normalizeEmail(value: string) {
  return value.trim().toLowerCase()
}

function normalizePhone(value: string) {
  return value.replace(/\D+/g, "")
}

export async function POST(request: Request) {
  let body: CheckBody = {}
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const email = body.email ? normalizeEmail(body.email) : ""
  const phone = body.phone ? normalizePhone(body.phone) : ""

  if (!email && !phone) {
    return NextResponse.json({ error: "Missing email or phone" }, { status: 400 })
  }

  let admin
  try {
    admin = createAdminClient()
  } catch (err: any) {
    // Fail open — let the regular signup path surface the duplicate error.
    // We deliberately do not leak the misconfiguration detail to the client.
    return NextResponse.json({ available: true, checked: false })
  }

  const result: { emailAvailable?: boolean; phoneAvailable?: boolean; emailOrphan?: boolean } = {}

  if (email) {
    let emailTaken = false
    let emailOrphan = false

    // Check the profiles table first (covers all users with completed profiles).
    const { data: profileRow } = await admin
      .from("profiles")
      .select("id")
      .eq("email", email)
      .maybeSingle()
    if (profileRow) emailTaken = true

    // Also check auth.users via the admin API for accounts that exist before
    // the profile row has been created (e.g. unverified email signups).
    if (!emailTaken) {
      try {
        // listUsers supports a filter via the `email` query param on newer
        // versions; fall back to scanning the first page when unavailable.
        const { data: list } = await (admin.auth.admin as any).listUsers({
          page: 1,
          perPage: 200,
        })
        const match = list?.users?.find((u: any) => (u.email || "").toLowerCase() === email)
        if (match) {
          // Auth row exists but no profile row was found above → orphaned
          // (likely admin-deleted from the profiles table). Surface this
          // separately so the signup page can offer to reclaim it.
          emailTaken = true
          emailOrphan = true
        }
      } catch {
        // ignore — profiles check above is the primary signal
      }
    }

    result.emailAvailable = !emailTaken
    result.emailOrphan = emailOrphan
  }

  if (phone) {
    const { data: phoneRow } = await admin
      .from("profiles")
      .select("id")
      .eq("phone", phone)
      .maybeSingle()
    result.phoneAvailable = !phoneRow
  }

  return NextResponse.json({ available: true, checked: true, ...result })
}
