// Single source of truth for the public base URL used in auth email links
// (verification + password reset). In production this MUST resolve to the
// deployed origin so Supabase emails never link back to localhost.
//
// Resolution order:
//   1. NEXT_PUBLIC_SITE_URL  — explicit override (recommended for prod)
//   2. NEXT_PUBLIC_VERCEL_URL — auto-injected by Vercel for previews
//   3. window.location.origin — runtime fallback in the browser
//   4. http://localhost:3000  — last-resort fallback for SSR in dev
//
// IMPORTANT: in addition to setting NEXT_PUBLIC_SITE_URL, you MUST add the
// same URL to your Supabase project's "Site URL" and "Redirect URLs"
// allowlist (Authentication → URL Configuration). Otherwise Supabase will
// silently fall back to the dashboard's configured Site URL when sending
// emails.

function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, "")
}

function ensureProtocol(url: string): string {
  if (/^https?:\/\//i.test(url)) return url
  return `https://${url}`
}

export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL
  if (explicit && explicit.trim()) {
    return stripTrailingSlash(ensureProtocol(explicit.trim()))
  }

  const vercel = process.env.NEXT_PUBLIC_VERCEL_URL
  if (vercel && vercel.trim()) {
    return stripTrailingSlash(ensureProtocol(vercel.trim()))
  }

  if (typeof window !== "undefined" && window.location?.origin) {
    return stripTrailingSlash(window.location.origin)
  }

  return "http://localhost:3000"
}

/** Build a fully-qualified URL on the public site. */
export function siteUrl(path: string = "/"): string {
  const base = getSiteUrl()
  if (!path) return base
  return path.startsWith("/") ? `${base}${path}` : `${base}/${path}`
}
