import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import { createAdminClient } from "@/utils/supabase/admin"

function normalizeRole(role?: string | null): "parent" | "teacher" {
  const r = (role || "").toLowerCase()
  if (r === "teacher" || r === "tutor" || r === "provider") return "teacher"
  return "parent"
}

export async function POST(request: Request) {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    // Accept a Bearer token in the Authorization header.
    // This is required because cookie-based auth isn't reliable
    // immediately after signInWithPassword on the client.
    const authHeader = request.headers.get("Authorization")
    const accessToken = authHeader?.replace(/^Bearer\s+/i, "").trim()

    if (!accessToken) {
      return NextResponse.json({ error: "Missing authorization token" }, { status: 401 })
    }

    if (!url || !anonKey) {
      return NextResponse.json({ error: "Missing Supabase client credentials" }, { status: 500 })
    }

    const adminClient = (() => {
      try {
        return createAdminClient()
      } catch {
        return null
      }
    })()

    const fallbackClient = createClient(url, anonKey, {
      global: {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    const authClient = adminClient || fallbackClient

    // Verify the token via the selected client.
    const { data: { user }, error: authError } = await authClient.auth.getUser(accessToken)

    if (authError || !user) {
      console.error("Token verification failed:", authError?.message)
      return NextResponse.json({ error: "Invalid or expired token" }, { status: 401 })
    }

    const body = await request.json()
    const { role, email, name, phone, city } = body
    const normalizedRole = normalizeRole(role)
    const cleanPhone = typeof phone === "string" ? phone.replace(/\D+/g, "") : ""

    const { data: existingProfile } = await authClient
      .from("profiles")
      .select("id, role")
      .eq("id", user.id)
      .maybeSingle()

    // Role is immutable after first profile creation — never overwrite.
    if (existingProfile) {
      console.log("[create-profile] Profile already exists; preserving role:", existingProfile.role)
      return NextResponse.json({ success: true, skipped: true })
    }

    // Defensive duplicate-phone check: even though signup already guards
    // this client-side, the server is the source of truth.
    if (cleanPhone) {
      const { data: phoneOwner } = await authClient
        .from("profiles")
        .select("id")
        .eq("phone", cleanPhone)
        .maybeSingle()
      if (phoneOwner && phoneOwner.id !== user.id) {
        return NextResponse.json(
          { error: "Phone number already linked to another account." },
          { status: 409 }
        )
      }
    }

    // Use upsert (onConflict: id) so concurrent requests racing for the
    // same auth user — e.g. /auth/callback and the post-signup client call
    // both firing — never produce a duplicate-key 23505. The first one
    // wins, the second becomes a no-op.
    const { error: profileInsertError } = await authClient
      .from("profiles")
      .upsert(
        {
          id: user.id,
          email: email || user.email || "",
          role: normalizedRole,
          name: name || "",
          phone: cleanPhone,
          city: city || "",
        },
        { onConflict: "id", ignoreDuplicates: true }
      )

    if (profileInsertError) {
      console.error("[create-profile] Upsert failed:", profileInsertError)
      // Translate unique-constraint violations into clean messages.
      const code = (profileInsertError as any).code
      const msg = (profileInsertError.message || "").toLowerCase()
      if (code === "23505" || msg.includes("duplicate")) {
        // Race winner already inserted the row — verify and treat as success.
        const { data: nowExists } = await authClient
          .from("profiles")
          .select("id")
          .eq("id", user.id)
          .maybeSingle()
        if (nowExists) {
          return NextResponse.json({ success: true, racedOk: true })
        }
        if (msg.includes("phone")) {
          return NextResponse.json(
            { error: "Phone number already linked to another account." },
            { status: 409 }
          )
        }
        if (msg.includes("email")) {
          return NextResponse.json(
            { error: "This email is already registered. Please log in instead." },
            { status: 409 }
          )
        }
      }
      return NextResponse.json({ error: profileInsertError.message }, { status: 500 })
    }

    console.log("[create-profile] Profile created:", { email: user.email, role: normalizedRole })
    return NextResponse.json({ success: true })
  } catch (err: any) {
    console.error("Error in /api/create-profile:", err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
