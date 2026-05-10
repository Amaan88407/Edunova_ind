"use client"

import Link from "next/link"
import { useAuth } from "@/context/auth-context"
import { GraduationCap, Menu, X, Bell, MessageCircle } from "lucide-react"
import { useState, useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { VerificationBadge } from "@/components/verification-status"
import { UserAvatar } from "@/components/user-avatar"


export function Navbar() {
  const { user, isLoggedIn, logout } = useAuth()
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [unreadMessages, setUnreadMessages] = useState(0)
  const [mounted, setMounted] = useState(false)
  const pathname = usePathname()

  // Prevent hydration mismatch
  useEffect(() => {
    setMounted(true)
  }, [])

  const handleLogout = async () => {
    try {
      await logout()
    } catch (e) {
      console.error('Logout error', e)
      window.location.href = '/'
    }
  }

  // Close mobile menu on route change
  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden"
    } else {
      document.body.style.overflow = ""
    }
    return () => {
      document.body.style.overflow = ""
    }
  }, [mobileOpen])

  // Lightweight unread chat count
  useEffect(() => {
    const load = async () => {
      if (!isLoggedIn || !user) {
        setUnreadMessages(0)
        return
      }
      try {
        const params = new URLSearchParams({
          role: user.role,
          email: user.email,
        })
        const res = await fetch(`/api/chats?${params.toString()}`, {
          cache: "no-store",
        })
        if (!res.ok) return
        const json = await res.json()
        const chats = (json.chats ?? []) as Array<{
          unreadForParent: number
          unreadForTutor: number
        }>
        const total = chats.reduce((sum, c) => {
          if (user.role === "parent") return sum + (c.unreadForParent ?? 0)
          return sum + (c.unreadForTutor ?? 0)
        }, 0)
        setUnreadMessages(total)
      } catch {
        setUnreadMessages(0)
      }
    }

    load()

    const interval = setInterval(load, 30000)
    return () => clearInterval(interval)
  }, [isLoggedIn, user])

  const dashboardLink =
    user?.isTutor ? "/tutor-dashboard" : "/dashboard-parent"

  const unreadCount = user?.notifications?.filter((n) => !n.read).length ?? 0

  // Only compute auth-dependent state after mount to prevent hydration mismatch
  const isParent = mounted && isLoggedIn && user && !user.isTutor
  const isTeacher = mounted && isLoggedIn && user?.isTutor
  const isLoggedInMounted = mounted && isLoggedIn

  // Admin gate — must match the list in app/admin/verify-tutors/page.tsx.
  const ADMIN_EMAILS = [
    "admin@edunova.com",
    "admin@example.com",
    "sidhant@quashbugs.com",
  ]
  const isAdmin = !!(mounted && isLoggedIn && user?.email && ADMIN_EMAILS.includes(user.email))

  return (
    <nav className="sticky top-0 z-50 border-b border-border bg-card/95 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.1)] backdrop-blur-md">
      <div className="relative mx-auto flex max-w-6xl items-center justify-between px-4 py-3 lg:px-6">
        {/* Logo */}
        <Link href="/" className="group flex items-center gap-2">
          <div className="flex items-center justify-center rounded-lg bg-primary p-1.5 transition-transform group-hover:scale-105">
            <GraduationCap className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="text-lg font-bold tracking-tight text-foreground">
            EduNova India
          </span>
        </Link>

        {/* Desktop Center Links (Absolute Center) */}
        <div className="hidden absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 items-center gap-8 lg:flex">
          {/* Home - hidden for tutors */}
          {(!isLoggedInMounted || !user?.isTutor) && (
            <Link
              href="/"
              className={`relative py-1 text-sm font-medium transition-colors after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 after:bg-primary after:transition-all hover:text-foreground hover:after:w-full ${
                pathname === "/" ? "text-foreground after:w-full" : "text-muted-foreground"
              }`}
            >
              Home
            </Link>
          )}

          {/* Find Tutors - visible to all logged in users */}
          {isLoggedInMounted && (
            <Link
              href="/#tutors"
              className={`relative py-1 text-sm font-medium transition-colors after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 after:bg-primary after:transition-all hover:text-foreground hover:after:w-full ${
                pathname === "/find-tutors" ? "text-foreground after:w-full" : "text-muted-foreground"
              }`}
            >
              Find Tutors
            </Link>
          )}

          {/* Dashboard - ONLY for Tutors */}
          {isLoggedInMounted && user?.isTutor && (
              <Link
                href={dashboardLink}
                className={`relative py-1 text-sm font-medium transition-colors after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 after:bg-primary after:transition-all hover:text-foreground hover:after:w-full ${
                  pathname.includes("dashboard")
                    ? "text-foreground after:w-full"
                    : "text-muted-foreground"
                }`}
              >
                My Dashboard
              </Link>
          )}

          {/* Pricing - Featured Plans only for tutor users */}
          {isLoggedInMounted && isTeacher && (
            <Link
              href="/pricing"
              className={`relative py-1 text-sm font-medium transition-colors after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 after:bg-primary after:transition-all hover:text-foreground hover:after:w-full ${
                pathname === "/pricing"
                  ? "text-foreground after:w-full"
                  : "text-muted-foreground"
              }`}
            >
              Featured Plans
            </Link>
          )}

          {/* Profile - all logged in users */}
          {isLoggedInMounted && (
            <Link
              href={isTeacher ? "/tutor-profile" : "/profile"}
              className={`relative inline-flex items-center gap-2 py-1 text-sm font-medium transition-colors after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 after:bg-primary after:transition-all hover:text-foreground hover:after:w-full ${
                pathname === "/profile" || pathname === "/tutor-profile"
                  ? "text-foreground after:w-full"
                  : "text-muted-foreground"
              }`}
              aria-label="Profile"
            >
              <UserAvatar src={user?.profilePhoto} name={user?.name || "U"} size={28} />
              <span>Profile</span>
            </Link>
          )}

          {/* Contact - only when NOT logged in */}
          {!isLoggedInMounted && (
            <Link
              href="/contact"
              className={`relative py-1 text-sm font-medium transition-colors after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 after:bg-primary after:transition-all hover:text-foreground hover:after:w-full ${
                pathname === "/contact"
                  ? "text-foreground after:w-full"
                  : "text-muted-foreground"
              }`}
            >
              Contact
            </Link>
          )}
        </div>

        {/* Desktop Right */}
        <div className="hidden items-center gap-4 lg:flex">
          {isLoggedInMounted ? (
            <>
              {/* Only non-tutors see "Become Provider" */}
              {!user?.isTutor && (
                <Link
                  href="/become-tutor"
                  className="hidden md:inline-flex rounded-lg px-4 py-2 text-sm font-medium text-amber-600 transition-colors hover:bg-accent dark:text-amber-400"
                >
                  Become Provider
                </Link>
              )}
              {isTeacher && (
                <VerificationBadge
                  status={user?.verificationStatus || "none"}
                  size="sm"
                  className="hidden md:inline-flex"
                />
              )}
              {isAdmin && (
                <Link
                  href="/admin"
                  className="hidden md:inline-flex rounded-lg px-3 py-2 text-sm font-medium text-primary transition-colors hover:bg-accent"
                >
                  Admin
                </Link>
              )}
              {unreadMessages > 0 && (
                <Link
                  href="/chats"
                  className="relative rounded-lg p-2 text-foreground transition-colors hover:bg-accent"
                  aria-label={`${unreadMessages} unread messages`}
                >
                  <MessageCircle className="h-5 w-5" />
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                    {unreadMessages}
                  </span>
                </Link>
              )}
              <Link
                href={dashboardLink}
                className="hidden md:inline-flex relative rounded-lg p-2 text-foreground transition-colors hover:bg-accent"
                aria-label={unreadCount > 0 ? `${unreadCount} unread notifications` : "Notifications"}
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-primary-foreground">
                    {unreadCount}
                  </span>
                )}
              </Link>
              <button
                onClick={handleLogout}
                className="hidden md:inline-flex rounded-xl bg-primary px-5 py-2 text-sm font-medium text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98]"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="rounded-xl bg-primary px-5 py-2 text-sm font-medium text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98]"
              >
                Sign Up
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-accent md:hidden"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? (
            <X className="h-5 w-5" />
          ) : (
            <Menu className="h-5 w-5" />
          )}
        </button>
      </div>

      {/* Mobile Menu Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 top-[60px] z-40 bg-foreground/20 backdrop-blur-sm md:hidden animate-fade-in"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile Menu Panel */}
      <div
        className={`fixed left-0 right-0 top-[60px] z-50 max-h-[calc(100vh-60px)] overflow-y-auto border-b border-border bg-card shadow-lg transition-all duration-300 ease-in-out will-change-transform md:hidden ${
          mobileOpen
            ? "translate-y-0 opacity-100"
            : "-translate-y-4 pointer-events-none opacity-0"
        }`}
      >
        <div className="flex flex-col gap-1 px-4 py-4">
          {(!isLoggedInMounted || !user?.isTutor) && (
            <Link
              href="/"
              className={`rounded-lg px-3 py-3 text-sm font-medium transition-colors hover:bg-accent hover:text-foreground ${
                pathname === "/" ? "bg-accent text-foreground" : "text-muted-foreground"
              }`}
            >
              Home
            </Link>
          )}

          {/* Find Tutors - visible to all logged in users */}
          {isLoggedInMounted && (
            <Link
              href="/#tutors"
              className={`rounded-lg px-3 py-3 text-sm font-medium transition-colors hover:bg-accent hover:text-foreground ${
                pathname === "/find-tutors" ? "bg-accent text-foreground" : "text-muted-foreground"
              }`}
            >
              Find Tutors
            </Link>
          )}

          {/* Dashboards */}
          {isLoggedInMounted && user?.isTutor && (
              <Link
                href={dashboardLink}
                className={`rounded-lg px-3 py-3 text-sm font-medium transition-colors hover:bg-accent hover:text-foreground ${
                  pathname.includes("dashboard")
                    ? "bg-accent text-foreground"
                    : "text-muted-foreground"
                }`}
              >
                My Dashboard
              </Link>
          )}

          {/* Pricing - Featured Plans for all logged in users */}
          {isLoggedInMounted && (
            <Link
              href="/pricing"
              className={`rounded-lg px-3 py-3 text-sm font-medium transition-colors hover:bg-accent hover:text-foreground ${
                pathname === "/pricing"
                  ? "bg-accent text-foreground"
                  : "text-muted-foreground"
              }`}
            >
              Featured Plans
            </Link>
          )}

          {/* Profile - moved to main list */}
          {isLoggedInMounted && (
            <Link
              href={isTeacher ? "/tutor-profile" : "/profile"}
              className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors hover:bg-accent hover:text-foreground ${
                pathname === "/profile" || pathname === "/tutor-profile"
                  ? "bg-accent text-foreground"
                  : "text-muted-foreground"
              }`}
            >
              <UserAvatar src={user?.profilePhoto} name={user?.name || "U"} size={28} />
              <span>Profile</span>
            </Link>
          )}

          {/* Notifications */}
          {isLoggedInMounted && (
            <Link
              href={dashboardLink}
              className="flex items-center justify-between rounded-lg px-3 py-3 text-sm font-medium transition-colors hover:bg-accent hover:text-foreground text-muted-foreground"
            >
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4" />
                Notifications
              </div>
              {unreadCount > 0 && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-primary-foreground">
                  {unreadCount}
                </span>
              )}
            </Link>
          )}

          {/* Contact - only when NOT logged in */}
          {!isLoggedInMounted && (
            <Link
              href="/contact"
              className={`rounded-lg px-3 py-3 text-sm font-medium transition-colors hover:bg-accent hover:text-foreground ${
                pathname === "/contact"
                  ? "bg-accent text-foreground"
                  : "text-muted-foreground"
              }`}
            >
              Contact
            </Link>
          )}

          {isLoggedInMounted ? (
            <>
              {!user?.isTutor && (
                <Link
                  href="/become-tutor"
                  className="rounded-lg px-3 py-3 text-sm font-medium text-amber-600 transition-colors hover:bg-accent dark:text-amber-400"
                >
                  Become Provider
                </Link>
              )}
              {user?.isTutor && (
                <VerificationBadge
                  status={user?.verificationStatus || "none"}
                  size="sm"
                  className="self-start"
                />
              )}
              {isAdmin && (
                <Link
                  href="/admin"
                  className="rounded-lg px-3 py-3 text-sm font-medium text-primary transition-colors hover:bg-accent"
                >
                  Admin
                </Link>
              )}
              <button
                onClick={handleLogout}
                className="mt-1 rounded-xl bg-primary px-3 py-3 text-center text-sm font-medium text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98]"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-3 py-3 text-sm font-medium text-foreground transition-colors hover:bg-accent"
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="mt-1 rounded-xl bg-primary px-3 py-3 text-center text-sm font-medium text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98]"
              >
                Sign Up
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}
