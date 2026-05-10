import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  const pathname = request.nextUrl.pathname
  const isProtectedRoute = pathname.startsWith('/tutor-dashboard') ||
                           pathname.startsWith('/dashboard-parent') ||
                           pathname.startsWith('/admin')
  const authCookies = request.cookies.getAll()
  const hasAuthCookie = authCookies.some((cookie) => cookie.name.includes('auth-token'))

  // Fast-path all non-protected routes and avoid external auth round-trips.
  if (!isProtectedRoute) {
    return NextResponse.next({ request })
  }

  if (!hasAuthCookie) {
    const defaultLoginPath = request.nextUrl.pathname.startsWith('/tutor-dashboard') ? '/login-teacher' : '/login-parent'
    const url = request.nextUrl.clone()
    url.pathname = defaultLoginPath

    // Check if the route asks for a redirect parameter.
    url.searchParams.set("redirect", request.nextUrl.pathname)
    return NextResponse.redirect(url)
  }

  return NextResponse.next({ request })
}
