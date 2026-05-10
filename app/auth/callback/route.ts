import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { createAdminClient } from '@/utils/supabase/admin'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'

function normalizeRole(role?: string | null): "parent" | "teacher" {
  const r = (role || "").toLowerCase()
  if (r === "teacher" || r === "tutor" || r === "provider") return "teacher"
  return "parent"
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const type = requestUrl.searchParams.get('type')
  const next = requestUrl.searchParams.get('next')

  // Password recovery links arrive here as ?code=...&type=recovery — we MUST
  // forward the code to /reset-password where the client exchanges it for a
  // short-lived recovery session before allowing a password update.
  if (code && type === 'recovery') {
    const target = new URL('/reset-password', requestUrl.origin)
    target.searchParams.set('code', code)
    return NextResponse.redirect(target)
  }

  if (code) {
    try {
      const supabase = await createClient()
      const { data, error } = await supabase.auth.exchangeCodeForSession(code)

      if (error) {
        console.error("Error exchanging code for session:", error)
        return NextResponse.redirect(requestUrl.origin + '/login?error=verification_failed')
      }

      const authUser = data.session?.user
      if (authUser) {
        // Ensure profile exists — use admin to bypass RLS
          const adminClient = (() => {
            try {
              return createAdminClient()
            } catch {
              return null
            }
          })()

          const fallbackClient = createSupabaseClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            {
              global: {
                headers: {
                  Authorization: `Bearer ${data.session.access_token}`,
                },
              },
              auth: {
                autoRefreshToken: false,
                persistSession: false,
              },
            }
          )

          const profileClient = adminClient || fallbackClient
          const { data: existingProfile } = await profileClient
          .from("profiles")
          .select("id, role")
          .eq("id", authUser.id)
          .maybeSingle()

        const meta = authUser.user_metadata || {}
        const roleFromMeta = normalizeRole(meta.role)

        if (!existingProfile) {
          // Idempotent upsert — if /api/create-profile or another callback
          // raced us, the row already exists and this becomes a no-op.
          const { error: upsertErr } = await profileClient
            .from("profiles")
            .upsert(
              {
                id: authUser.id,
                email: authUser.email || "",
                role: roleFromMeta,
                name: meta.name || "",
                phone: meta.phone || "",
                city: meta.city || "",
              },
              { onConflict: "id", ignoreDuplicates: true }
            )
          if (upsertErr) {
            console.error("[auth/callback] Profile upsert failed:", upsertErr.message)
          } else {
            console.log("[auth/callback] Profile created/upserted with role:", roleFromMeta)
          }
        } else {
          console.log("[auth/callback] Existing profile found; role preserved:", existingProfile.role)
        }

        // Check if user is a tutor
        const { data: tutor } = await profileClient
          .from("tutors")
          .select("id")
          .eq("user_id", authUser.id)
          .maybeSingle()

        const role = existingProfile?.role || roleFromMeta

        // Email verification flow → land on a clean confirmation page that
        // shows "Email verified" and links to login. We deliberately sign
        // the user out of this server response so they explicitly log in
        // with their (verified) credentials, matching production norms.
        if (type === 'signup' || type === 'email' || next === '/verify-email-success') {
          await supabase.auth.signOut().catch(() => {})
          return NextResponse.redirect(requestUrl.origin + '/verify-email-success')
        }

        if (tutor || role === "teacher" || role === "tutor") {
          return NextResponse.redirect(requestUrl.origin + '/tutor-dashboard')
        }
      }

      return NextResponse.redirect(requestUrl.origin + '/dashboard-parent')
    } catch (error) {
      console.error("Unexpected error in auth callback:", error)
      return NextResponse.redirect(requestUrl.origin + '/login?error=verification_failed')
    }
  }

  return NextResponse.redirect(requestUrl.origin + '/login?error=missing_code')
}
