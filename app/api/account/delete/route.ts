import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import { createAdminClient } from "@/utils/supabase/admin"

// DELETE /api/account/delete
//
// Fully removes the calling user's account:
//   * deletes the row from `profiles` (cascades to tutors, bookings, reviews, messages, etc. via FKs)
//   * deletes the row from `auth.users` via the admin API
//
// Requires a valid Bearer access token in the Authorization header so we
// know which account is being removed. The caller can only delete *their
// own* account — admin/destructive operations on other accounts must go
// through Supabase dashboard.
export const runtime = "nodejs"

export async function DELETE(request: Request) {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!url || !anonKey) {
      return NextResponse.json({ error: "Missing Supabase client credentials" }, { status: 500 })
    }

    const authHeader = request.headers.get("Authorization")
    const accessToken = authHeader?.replace(/^Bearer\s+/i, "").trim()
    if (!accessToken) {
      return NextResponse.json({ error: "Missing authorization token" }, { status: 401 })
    }

    // Verify the token belongs to a real user.
    const userClient = createClient(url, anonKey, {
      global: { headers: { Authorization: `Bearer ${accessToken}` } },
      auth: { autoRefreshToken: false, persistSession: false },
    })
    const { data: { user }, error: authError } = await userClient.auth.getUser(accessToken)
    if (authError || !user) {
      return NextResponse.json({ error: "Invalid or expired token" }, { status: 401 })
    }

    let admin
    try {
      admin = createAdminClient()
    } catch {
      return NextResponse.json(
        { error: "Server is missing SUPABASE_SERVICE_ROLE_KEY; cannot complete deletion." },
        { status: 500 }
      )
    }

    const userId = user.id

    // Best-effort row deletions. The schema declares ON DELETE CASCADE on
    // tutors/bookings/reviews/messages from profiles, so deleting the
    // profile row alone is sufficient — but we also clean up things that
    // reference auth.users directly to avoid orphaned data.
    const cleanupErrors: string[] = []

    const tasks = [
      admin.from("profile_views").delete().eq("viewer_id", userId),
      admin.from("contact_messages").delete().eq("user_id", userId),
      admin.from("profiles").delete().eq("id", userId),
    ]
    const results = await Promise.allSettled(tasks)
    results.forEach((r, idx) => {
      if (r.status === "rejected") {
        cleanupErrors.push(`task ${idx}: ${String(r.reason)}`)
      } else if ((r.value as any)?.error) {
        cleanupErrors.push(`task ${idx}: ${(r.value as any).error.message}`)
      }
    })

    // Final step: delete the auth user. This is the critical bit — without
    // service role we cannot remove the auth row and the email stays
    // "registered" forever.
    const { error: authDeleteError } = await admin.auth.admin.deleteUser(userId)
    if (authDeleteError) {
      console.error("[delete-account] auth.admin.deleteUser failed:", authDeleteError)
      return NextResponse.json(
        {
          error: "Could not remove the auth account. Profile data was cleared but the login still exists.",
          detail: authDeleteError.message,
          cleanupErrors,
        },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true, cleanupErrors })
  } catch (err: any) {
    console.error("[delete-account] unexpected error:", err)
    return NextResponse.json({ error: err.message || "Unexpected server error" }, { status: 500 })
  }
}
