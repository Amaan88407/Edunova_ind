import { createClient } from "@/utils/supabase/client"

// Uploads a single verification document via the server route
// (`/api/verification/upload`). The server uses the service-role key so the
// upload is never blocked by Storage RLS. The browser sends the user's
// Supabase access token so the server can verify identity before writing.
//
// Returns the path + public URL of the uploaded object on success.
export async function uploadVerificationDocument(
  file: File,
  fieldId: string
): Promise<{ path: string; url: string }> {
  const supabase = createClient()
  const {
    data: { session },
  } = await supabase.auth.getSession()
  if (!session?.access_token) {
    throw new Error("You are signed out. Please sign in again to upload.")
  }

  const formData = new FormData()
  formData.append("file", file)
  formData.append("field", fieldId)

  const res = await fetch("/api/verification/upload", {
    method: "POST",
    body: formData,
    headers: {
      Authorization: `Bearer ${session.access_token}`,
    },
  })

  let body: any = null
  try {
    body = await res.json()
  } catch {
    /* ignore */
  }

  if (!res.ok) {
    const msg = body?.error || `Upload failed (HTTP ${res.status})`
    throw new Error(msg)
  }

  return { path: body.path as string, url: body.url as string }
}
