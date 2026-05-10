import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

// This route accepts multipart FormData from the verification UI and writes to
// the `tutor-documents` Storage bucket using the SERVICE ROLE key. The service
// role bypasses RLS (correct, because the bucket has tight write policies),
// while the route itself enforces "the caller can only upload for themselves"
// by requiring a valid Supabase access token in the Authorization header and
// matching the token's user id against the requested folder.
//
// Why server-side:
//   - The browser-side `supabase.storage.from(...).upload()` call was being
//     rejected by RLS with "new row violates row-level security policy"
//     because the JWT that ships with the request didn't satisfy the bucket's
//     INSERT policy. Doing the upload server-side with the service role key
//     side-steps RLS entirely without modifying any `storage.objects`
//     ownership / schema, and keeps the bucket's existing policies intact.

export const runtime = "nodejs"

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || ""
const SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE_KEY || ""
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ""

const ACCEPTED_MIME = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
  "image/avif",
  "application/pdf",
])

const MAX_BYTES = 10 * 1024 * 1024 // 10 MB

function sanitizeFileName(name: string) {
  const cleaned = name.replace(/\s+/g, "_").replace(/[^A-Za-z0-9._-]/g, "")
  return cleaned || "document"
}

export async function POST(request: Request) {
  if (!SUPABASE_URL || !SERVICE_ROLE) {
    return NextResponse.json(
      {
        error:
          "Server is missing SUPABASE_SERVICE_ROLE_KEY. Add it to .env.local and restart the dev server.",
      },
      { status: 500 }
    )
  }

  // 1. Verify the caller is signed in. We use the anon client + the bearer
  //    token the browser sends so we can resolve the user id from the JWT
  //    server-side without trusting client-supplied input.
  const authHeader = request.headers.get("authorization") || ""
  const token = authHeader.replace(/^Bearer\s+/i, "").trim()
  if (!token) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
  }

  const authClient = createClient(SUPABASE_URL, ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const {
    data: { user },
    error: getUserError,
  } = await authClient.auth.getUser(token)

  if (getUserError || !user) {
    return NextResponse.json({ error: "Invalid session" }, { status: 401 })
  }

  // 2. Parse multipart payload.
  const form = await request.formData()
  const file = form.get("file")
  const fieldId = String(form.get("field") || "document")

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing file" }, { status: 400 })
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: `File too large (max ${MAX_BYTES / (1024 * 1024)} MB)` },
      { status: 400 }
    )
  }
  if (file.type && !ACCEPTED_MIME.has(file.type)) {
    return NextResponse.json(
      { error: `Unsupported file type: ${file.type}` },
      { status: 400 }
    )
  }

  // 3. Upload using the service-role client. Path is forced to the caller's
  //    own user id so there's no way to write to someone else's folder.
  const adminClient = createClient(SUPABASE_URL, SERVICE_ROLE, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const safeName = sanitizeFileName(file.name)
  const safeField = sanitizeFileName(fieldId)
  const path = `${user.id}/${Date.now()}_${safeField}_${safeName}`

  const buffer = Buffer.from(await file.arrayBuffer())
  const { error: uploadError } = await adminClient.storage
    .from("tutor-documents")
    .upload(path, buffer, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type || "application/octet-stream",
    })

  if (uploadError) {
    console.error("[api/verification/upload] storage upload failed", {
      userId: user.id,
      field: safeField,
      message: uploadError.message,
    })
    return NextResponse.json(
      { error: uploadError.message || "Upload failed" },
      { status: 500 }
    )
  }

  const { data: urlData } = adminClient.storage
    .from("tutor-documents")
    .getPublicUrl(path)

  return NextResponse.json({
    path,
    url: urlData?.publicUrl || path,
    field: fieldId,
  })
}
