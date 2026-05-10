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

  if (code) {
    try {
      const supabase = await createClient()
      const { data, error } = await supabase.auth.exchangeCodeForSession(code)

      if (error) {
        console.error("Error exchanging code for session:", error)
        return NextResponse.redirect(requestUrl.origin + '/login-parent?error=verification_failed')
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
          await profileClient.from("profiles").insert({
            id: authUser.id,
            email: authUser.email || "",
            role: roleFromMeta,
            name: meta.name || "",
            phone: meta.phone || "",
            city: meta.city || "",
          })
          console.log("[auth/callback] Profile created with role:", roleFromMeta)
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

        if (tutor || role === "teacher" || role === "tutor") {
          return NextResponse.redirect(requestUrl.origin + '/tutor-dashboard')
        }
      }

      return NextResponse.redirect(requestUrl.origin + '/dashboard-parent')
    } catch (error) {
      console.error("Unexpected error in auth callback:", error)
      return NextResponse.redirect(requestUrl.origin + '/login-parent?error=verification_failed')
    }
  }

  return NextResponse.redirect(requestUrl.origin + '/login-parent?error=missing_code')
}
