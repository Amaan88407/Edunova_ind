"use client"

import { createContext, useContext, useState, useCallback, useEffect, useRef, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/utils/supabase/client"
import { humanizeAuthError } from "@/lib/auth-errors"
import { siteUrl } from "@/lib/site-url"

type Role = "teacher" | "student" | "parent" | "tutor"
type VerificationStatus = "none" | "pending" | "approved" | "rejected"
type PlanId = "free" | "badge" | "top3" | "spotlight" | "basic" | "premium" | "premium-annual"

export interface User {
  id: string
  name: string
  email: string
  phone: string
  city: string
  role: string
  isTutor: boolean
  isVerified: boolean
  verificationStatus: VerificationStatus
  joinedDate: string
  profilePhoto: string | null
  activePlan: PlanId
  totalViews: number
  notifications: Notification[]
  profileCompletion: number
  teacherSubjects?: string[]
  teacherClasses?: string[]
  teachingMode?: string
  teacherExperience?: string
  teacherFees?: string
  teacherDescription?: string
  savedTutors?: (string | number)[]
  tutorData?: any
}

export interface Notification {
  id: string
  title: string
  message: string
  type: "info" | "success" | "warning"
  read: boolean
  date: string
}

interface AuthContextType {
  user: User | null
  isLoggedIn: boolean
  isLoading: boolean
  signup: (email: string, password: string, role: string, payload?: any) => Promise<{ error: string | null, errorKind?: string, retryAfterSeconds?: number, needsEmailVerification?: boolean, redirectPath?: string }>
  login: (email: string, password: string, allowedRoles?: string[], remember?: boolean) => Promise<{ error: string | null, errorKind?: string, retryAfterSeconds?: number, role?: string, isTutor?: boolean, redirectPath?: string }>
  resetPassword: (email: string) => Promise<{ error: string | null, errorKind?: string, retryAfterSeconds?: number }>
  logout: () => Promise<void>
  updateUser: (data: Partial<User>) => void
  submitVerification: () => Promise<void>
  selectPlan: (planId: PlanId) => Promise<void>
  toggleSaveTutor: (tutorId: string | number) => void
  isTutorSaved: (tutorId: string | number) => boolean
  getRememberedEmail: () => string | null
  clearRememberedEmail: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

function normalizeRole(role?: string | null): "parent" | "teacher" {
  const r = (role || "").toLowerCase()
  if (r === "teacher" || r === "tutor" || r === "provider") return "teacher"
  return "parent"
}

function getEffectiveRole(profileRole?: string | null, tutorData?: any, authRole?: string | null): "parent" | "teacher" {
  const normalizedProfileRole = normalizeRole(profileRole)
  const normalizedAuthRole = normalizeRole(authRole)
  if (tutorData || normalizedProfileRole === "teacher" || normalizedAuthRole === "teacher") {
    return "teacher"
  }
  return "parent"
}

function getRedirectPath(role: string, isTutor: boolean): string {
  if (isTutor) {
    return "/tutor-dashboard"
  }
  return "/dashboard-parent"
}

function calculateCompletion(user: User): number {
  if (user.role === "parent" || user.role === "student") {
    let score = 0
    if (user.name) score++
    if (user.email) score++
    if (user.phone) score++
    if (user.city) score++
    return Math.round((score / 4) * 100)
  }
  // Teacher / tutor: weight realistically-saved tutor fields so the bar reflects actual work.
  // Each criterion contributes equally; criteria that are not yet captured (avatar, availability)
  // are optional bonuses so a fully filled-in profile still reaches 100%.
  const t = user.tutorData || {}
  const checks: boolean[] = [
    !!user.name,
    !!user.city,
    Array.isArray(t.subjects_or_skills) ? t.subjects_or_skills.length > 0 : !!t.subjects_or_skills,
    !!t.experience,
    Number(t.hourly_rate) > 0,
    !!(t.description && String(t.description).trim().length > 0),
    !!t.education,
    !!t.teaching_mode,
    Array.isArray(t.languages) ? t.languages.length > 0 : !!t.languages,
    !!(t.id_document_url && t.qualification_document_url),
  ]
  const completed = checks.filter(Boolean).length
  return Math.min(Math.round((completed / checks.length) * 100), 100)
}

function createDefaultUser(
  data: { id: string; name: string; email: string; phone: string; city: string; role: string; tutorData?: any; avatar?: string | null }
): User {
  const guessedVerificationStatus = data.tutorData?.verification_status || "none"
  const effectiveRole = data.tutorData ? "teacher" : normalizeRole(data.role)
  // Prefer the explicit profile avatar; fall back to the tutor row avatar if
  // present so freshly-onboarded tutors see their photo immediately.
  const resolvedPhoto = data.avatar ?? data.tutorData?.avatar ?? null
  const base: User = {
    id: data.id,
    name: data.name,
    email: data.email,
    phone: data.phone,
    city: data.city,
    role: effectiveRole,
    isTutor: !!data.tutorData,
    isVerified: data.tutorData?.verified === true,
    verificationStatus: guessedVerificationStatus === "approved" ? "approved" : guessedVerificationStatus === "pending" ? "pending" : guessedVerificationStatus === "rejected" ? "rejected" : "none",
    joinedDate: new Date().toISOString(),
    profilePhoto: resolvedPhoto,
    activePlan: effectiveRole === "parent" ? "basic" : "free",
    totalViews: 0,
    notifications: [
      {
        id: "1",
        title: "Welcome to EduNova India!",
        message: "Complete your profile to get the most out of our platform.",
        type: "info",
        read: false,
        date: new Date().toISOString(),
      },
    ],
    profileCompletion: 0,
    savedTutors: [],
    tutorData: data.tutorData,
  }
  base.profileCompletion = calculateCompletion(base)
  return base
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()
  const supabase = createClient()
  const justLoggedInRef = useRef(false)
  const initialLoadDoneRef = useRef(false) // CRITICAL: Prevent concurrent auth calls

  useEffect(() => {
    let mounted = true
    const AUTH_LOAD_TIMEOUT_MS = 8000
    const authLoadTimeout = setTimeout(() => {
      if (mounted) {
        console.warn("⏱️ Auth initialization timed out. Falling back to signed-out state.")
        setUserState(null)
        setIsLoading(false)
      }
    }, AUTH_LOAD_TIMEOUT_MS)

    const fetchUserAndSetState = async (authUser: any, accessToken?: string, retryCount = 0) => {
      try {
        // CRITICAL: Sequential fetch to prevent concurrent auth locks
        let { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", authUser.id)
          .maybeSingle()
        const { data: tutorRecord } = await supabase
          .from("tutors")
          .select("*")
          .eq("user_id", authUser.id)
          .maybeSingle()
        if (!profile && accessToken) {
          try {
            const meta = authUser.user_metadata || {}
            const res = await fetch("/api/create-profile", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${accessToken}`,
              },
              body: JSON.stringify({
                role: normalizeRole(meta.role),
                email: authUser.email || "",
                name: meta.name || authUser.email || "",
                phone: meta.phone || "",
                city: meta.city || "",
              }),
            })

            if (res.ok) {
              const retry = await supabase
                .from("profiles")
                .select("*")
                .eq("id", authUser.id)
                .maybeSingle()
              profile = retry.data
              profileError = retry.error
            }
          } catch (e) {
            console.error("❌ Failed to auto-create profile during session load:", e)
          }
        }

        if (!profile) {
          if (retryCount === 0) {
            await new Promise(resolve => setTimeout(resolve, 1500))
            if (mounted) await fetchUserAndSetState(authUser, accessToken, 1)
            return
          }

          if (tutorRecord) {
            const meta = authUser.user_metadata || {}
            const tutorUser = createDefaultUser({
              id: authUser.id,
              name: meta.name || authUser.email || "",
              email: authUser.email || "",
              phone: meta.phone || "",
              city: meta.city || "",
              role: "teacher",
              tutorData: tutorRecord,
              avatar: tutorRecord.avatar || null,
            })
            if (mounted) {
              console.log("✅ [auth] Profile missing but tutor exists; preserving tutor role")
              setUserState(tutorUser)
              setIsLoading(false)
            }
            return
          }

          if (profileError) {
            console.error("❌ [auth] Profile load failed:", profileError)
          } else {
            console.error("❌ [auth] Profile missing and no tutor record:", authUser.email)
          }

          if (mounted) {
            setUserState(null)
            setIsLoading(false)
          }
          return
        }

        const loadedUser = createDefaultUser({
          id: authUser.id,
          name: profile.name || "",
          email: authUser.email || "",
          phone: profile.phone || "",
          city: profile.city || "",
          role: getEffectiveRole(profile.role, tutorRecord || null, authUser.user_metadata?.role || null),
          tutorData: tutorRecord || null,
          avatar: profile.avatar || tutorRecord?.avatar || null,
        })

        if (mounted) setUserState(loadedUser)
        if (mounted) setIsLoading(false)
      } catch (e) {
        console.error("❌ Error loading user profile:", e)
          if (mounted) setIsLoading(false)
        if (mounted) setIsLoading(false)
      } finally {
        // Cleanup handled above
      }
    }

    const loadSession = async () => {
      try {
        console.log("📍 [auth] Starting SINGLE auth session load...")
        const { data: { session }, error } = await supabase.auth.getSession()
        
        if (error) {
          console.error("❌ Error fetching session:", error)
          if (mounted) setIsLoading(false)
          return
        }
        if (session?.user) {
          console.log("✅ [auth] Session found, fetching user profile...")
          await fetchUserAndSetState(session.user, session.access_token)
                  console.log("ℹ️ [auth] No session found, user is logged out")
        } else {
          if (mounted) {
            setUserState(null)
            setIsLoading(false)
          }
        }
      } catch (e) {
        console.error("❌ Unexpected error fetching session:", e)
        if (mounted) setIsLoading(false)
      } finally {
        clearTimeout(authLoadTimeout)
        initialLoadDoneRef.current = true // Mark initial load as complete
      }
    }

    // CRITICAL: Load session ONLY ONCE at mount
    loadSession()

    // CRITICAL: onAuthStateChange should ONLY handle state changes, not initial load
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      // Skip if initial load is still happening to prevent concurrent calls
      if (!initialLoadDoneRef.current) {
        console.log("⏳ [auth] Skipping onAuthStateChange event during initial load:", event)
        return
      }

      console.log("🔄 [auth] Auth state changed:", event)

      try {
        if (event === "SIGNED_OUT" || !session) {
          console.log("🚪 [auth] User signed out")
          if (mounted) {
            setUserState(null)
            setIsLoading(false)
          }
        } else if (event === "TOKEN_REFRESHED") {
          console.log("🔃 [auth] Token refreshed")
          if (session?.user) {
            await fetchUserAndSetState(session.user, session.access_token)
          }
        } else if (event === "SIGNED_IN" && session?.user) {
          console.log("✅ [auth] User signed in")
          if (justLoggedInRef.current) {
            justLoggedInRef.current = false
            if (mounted) setIsLoading(false)
            return
          }
          await fetchUserAndSetState(session.user, session.access_token)
        }
      } catch (error: any) {
          console.error("❌ Auth state change error:", error)
          console.error("❌ Auth state change error:", error)
        // Handle refresh token failures gracefully
        if (error?.code === 'refresh_token_not_found' || error?.status === 400) {
          console.warn("⚠️ Session expired or invalid. Logging out user.")
          if (mounted) {
            setUserState(null)
            setIsLoading(false)
          }
          // Silently sign out to clear stale session
          supabase.auth.signOut().catch(e => console.error("❌ Signout on token error:", e))
        }
      }
    })

    return () => {
      mounted = false
      clearTimeout(authLoadTimeout)
      subscription.unsubscribe()
    }
  }, [])

  const signup = useCallback(async (email: string, password: string, role: string, payload: any = {}) => {
    try {
      const normalizedRole = normalizeRole(role)
      const callbackUrl = siteUrl("/auth/callback")

      const normalizedEmail = (email || "").trim().toLowerCase()

      if (payload.phone) {
        const cleanPhone = payload.phone.replace(/\D+/g, '')
        if (cleanPhone) {
          const { data: existingPhone } = await supabase
            .from("profiles")
            .select("id")
            .eq("phone", cleanPhone)
            .maybeSingle()
          if (existingPhone) {
            throw new Error("This phone number is already registered.")
          }
        }
      }

      const performSignUp = () => supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          emailRedirectTo: callbackUrl,
          // Store profile data in metadata so callback can create profile
          data: {
            role: normalizedRole,
            email: normalizedEmail,
            name: payload.name || "",
            phone: payload.phone || "",
            city: payload.city || "",
          },
        },
      })

      let { data, error } = await performSignUp()

      // If Supabase reports the email is already registered, the row may
      // be an orphan (admin deleted from `profiles` but auth.users still
      // has it). Try to reclaim it server-side and retry once.
      const looksDuplicate = (err: any) => {
        if (!err) return false
        const m = (err.message || "").toLowerCase()
        const s = (err as any)?.status
        return s === 422 || m.includes("already registered") || m.includes("already been registered") || m.includes("user already") || m.includes("duplicate") || m.includes("email_exists")
      }

      const looksDuplicateNoErr = (resp: any) => {
        return resp?.user && Array.isArray(resp.user.identities) && resp.user.identities.length === 0
      }

      if (looksDuplicate(error) || looksDuplicateNoErr(data)) {
        try {
          const reclaim = await fetch("/api/auth/reclaim-orphan", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: normalizedEmail }),
          })
          const json = await reclaim.json().catch(() => ({}))
          if (json?.reclaimed) {
            const retry = await performSignUp()
            data = retry.data
            error = retry.error
          }
        } catch (reclaimErr) {
          console.error("[signup] reclaim attempt failed:", reclaimErr)
        }
      }

      // -------------------------------------------------------------------
      // "Database error saving new user" recovery.
      //
      // Supabase Auth wraps any failure in the post-signUp database hook
      // (triggers, RLS, downstream tables) into this generic message. In
      // many cases the auth.users row was actually persisted before the
      // hook failed — login already works for the same credentials. Treat
      // this carefully: try to log the user in immediately to detect
      // success, and rely on /api/create-profile (idempotent upsert) to
      // heal the profile row.
      // -------------------------------------------------------------------
      const looksDbHookFailure = (err: any) => {
        if (!err) return false
        const m = (err.message || "").toLowerCase()
        return (
          m.includes("error saving new user") ||
          m.includes("database error saving") ||
          m.includes("unexpected_failure")
        )
      }

      if (error && looksDbHookFailure(error) && !looksDuplicate(error)) {
        console.warn("[signup] DB hook failure detected; probing whether auth row was persisted…")
        try {
          const probe = await supabase.auth.signInWithPassword({
            email: normalizedEmail,
            password,
          })
          if (probe.data?.user && !probe.error) {
            console.log("[signup] auth row exists despite hook error — treating as success")
            data = probe.data as any
            error = null
          } else {
            console.warn("[signup] probe sign-in failed:", probe.error?.message)
          }
        } catch (probeErr) {
          console.error("[signup] probe sign-in threw:", probeErr)
        }
      }

      if (error) {
        console.error("[signup] Supabase signup error:", error)
        if (looksDuplicate(error)) {
          throw new Error("This email is already registered.")
        }
        throw error
      }

      // Supabase enumeration-protection: when an email already exists with a
      // confirmed account, signUp returns no error but the returned user has
      // an empty identities array. Treat that as a duplicate.
      if (looksDuplicateNoErr(data)) {
        throw new Error("This email is already registered.")
      }

      // If the user got an immediate session (email confirmation disabled),
      // create their profile via the server-side API route. The API uses an
      // idempotent upsert so retries / concurrent /auth/callback calls are
      // safe. If this step fails we DO NOT surface an error to the UI —
      // the next successful login (or /auth/callback) will heal the profile.
      if (data.session && data.user) {
        const callCreateProfile = async () => {
          const res = await fetch("/api/create-profile", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${data.session!.access_token}`,
            },
            body: JSON.stringify({
              role: normalizedRole,
              email: normalizedEmail,
              name: payload.name || "",
              phone: payload.phone || "",
              city: payload.city || "",
            }),
          })
          return res
        }

        try {
          let res = await callCreateProfile()
          if (!res.ok && res.status >= 500) {
            // Transient server error — one retry after a short backoff.
            await new Promise((r) => setTimeout(r, 600))
            res = await callCreateProfile()
          }
          if (res.ok) {
            console.log("[signup] profile created/upserted")
          } else {
            const body = await res.json().catch(() => ({}))
            // Only conflict (409) is interesting; surface it. Everything
            // else is logged and silently deferred to first login.
            if (res.status === 409 && body?.error) {
              throw new Error(body.error)
            }
            console.warn("[signup] profile creation deferred:", body.error || res.status)
          }
        } catch (apiErr: any) {
          // Network / unexpected error — DO NOT fail the signup; the auth
          // user exists, profile heal will happen on first login.
          if (apiErr instanceof Error && apiErr.message?.includes("already linked")) {
            throw apiErr
          }
          console.warn("[signup] could not reach create-profile API; will heal on login:", apiErr?.message)
        }
      }
      // If no session (email confirmation required), the /auth/callback route
      // will create the profile when the user clicks the email link.

      return {
        error: null,
        needsEmailVerification: !data.session,
        redirectPath: "/dashboard-parent",
      }
    } catch (err: any) {
      console.error("Signup failed:", err)
      const friendly = humanizeAuthError(err)
      return { error: friendly.message, errorKind: friendly.kind, retryAfterSeconds: friendly.retryAfterSeconds }
    }
  }, [])

  const login = useCallback(async (email: string, password: string, allowedRoles?: string[], remember: boolean = false) => {
    try {
      // Store email if remember me is checked
      if (remember && typeof window !== 'undefined') {
        localStorage.setItem('edunova-remember-email', email)
        localStorage.setItem('edunova-remember-me', 'true')
      } else if (!remember && typeof window !== 'undefined') {
        localStorage.removeItem('edunova-remember-email')
        localStorage.removeItem('edunova-remember-me')
      }

      const { data, error } = await supabase.auth.signInWithPassword({ email, password })

      if (error) {
        console.error("Supabase login error:", error)
        throw error
      }

      if (!data?.user) throw new Error("User missing from auth data")
      const meta = data.user.user_metadata || {}
      const normalizedMetaRole = normalizeRole(meta.role)
      const fetchProfile = async () => {
        return await supabase
          .from("profiles")
          .select("*")
          .eq("id", data.user.id)
          .maybeSingle()
      }

      let { data: profile, error: profileError } = await fetchProfile()

      if (!profile) {
        // Retry profile fetch before deciding anything.
        await new Promise((resolve) => setTimeout(resolve, 400))
        const retry = await fetchProfile()
        profile = retry.data
        profileError = retry.error
      }

      if (!profile && data.session?.access_token) {
        try {
          const res = await fetch("/api/create-profile", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${data.session.access_token}`,
            },
            body: JSON.stringify({
              role: normalizedMetaRole,
              email: data.user.email || email,
              name: meta.name || data.user.email || "",
              phone: meta.phone || "",
              city: meta.city || "",
            }),
          })

          if (res.ok) {
            const refetch = await fetchProfile()
            profile = refetch.data
            profileError = refetch.error
          } else {
            const body = await res.json().catch(() => ({}))
            console.error("[auth/login] create-profile recovery failed:", body.error)
          }
        } catch (apiErr) {
          console.error("[auth/login] could not reach create-profile API:", apiErr)
        }
      }

      const { data: tutorRecord } = await supabase
        .from("tutors")
        .select("id")
        .eq("user_id", data.user.id)
        .maybeSingle()

      console.log("[auth/login] fetched profile:", profile)
      console.log("[auth/login] profile role:", profile?.role ?? null)
      console.log("[auth/login] tutor record exists:", !!tutorRecord)

      if (profileError) {
        console.error("[auth/login] profile fetch error:", profileError)
      }

      const isUserTutor = !!tutorRecord
      const effectiveProfile = profile || {
        name: meta.name || data.user.email || "",
        phone: meta.phone || "",
        city: meta.city || "",
        role: normalizedMetaRole,
      }

      const resolvedRole = isUserTutor
        ? "teacher"
        : (effectiveProfile.role ? normalizeRole(effectiveProfile.role) : (normalizedMetaRole === "teacher" ? "teacher" : "parent"))

      const loadedUser = createDefaultUser({
        id: data.user.id,
        name: effectiveProfile.name || meta.name || data.user.email || "",
        email: data.user.email || "",
        phone: effectiveProfile.phone || meta.phone || "",
        city: effectiveProfile.city || meta.city || "",
        role: resolvedRole,
        tutorData: tutorRecord || null,
        avatar: (profile as any)?.avatar || tutorRecord?.avatar || null,
      })

      if (!profile && !tutorRecord) {
        console.warn("[auth/login] profile still missing after recovery; continuing with auth metadata")
      }

      setUserState(loadedUser)
      justLoggedInRef.current = true
      setIsLoading(false)

      return {
        error: null,
        role: resolvedRole,
        isTutor: isUserTutor,
        redirectPath: getRedirectPath(resolvedRole, isUserTutor),
      }
    } catch (err: any) {
      console.error("Login error:", err)
      setIsLoading(false)
      if (!remember && typeof window !== 'undefined') {
        localStorage.removeItem('edunova-remember-email')
        localStorage.removeItem('edunova-remember-me')
      }
      const friendly = humanizeAuthError(err)
      return { error: friendly.message, errorKind: friendly.kind, retryAfterSeconds: friendly.retryAfterSeconds }
    }
  }, [])

  const logout = useCallback(async () => {
    try {
      // Clear remember me on logout
      if (typeof window !== 'undefined') {
        localStorage.removeItem('edunova-remember-email')
        localStorage.removeItem('edunova-remember-me')
      }
      await supabase.auth.signOut()
    } catch (e) {
      console.error("Logout error:", e)
    } finally {
      setUserState(null)
      setIsLoading(false)
      router.push("/")
    }
  }, [router])

  const resetPassword = useCallback(async (email: string) => {
    try {
      const redirectTo = siteUrl("/reset-password")
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo })
      if (error) throw error
      return { error: null }
    } catch (err: any) {
      const friendly = humanizeAuthError(err)
      return { error: friendly.message, errorKind: friendly.kind, retryAfterSeconds: friendly.retryAfterSeconds }
    }
  }, [])

  const updateUser = useCallback((data: Partial<User>) => {
    setUserState((prev) => {
      if (!prev) return prev
      const updated = { ...prev, ...data }
      updated.profileCompletion = calculateCompletion(updated)
      return updated
    })
  }, [])

  const submitVerification = useCallback(async () => {
    if (!user) return

    setUserState((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        verificationStatus: "pending",
        isVerified: false,
        tutorData: prev.tutorData
          ? { ...prev.tutorData, verification_status: "pending", verified: false }
          : prev.tutorData,
        notifications: [
          ...prev.notifications,
          {
            id: Date.now().toString(),
            title: "Verification Submitted",
            message: "Your documents are under review. We'll notify you within 24-48 hours.",
            type: "success" as const,
            read: false,
            date: new Date().toISOString(),
          },
        ],
      }
    })
  }, [user])

  const selectPlan = useCallback(async (planId: PlanId) => {
    if (user && user.role !== "parent") {
      try {
        const { data: tutorRecord } = await supabase
          .from("tutors").select("id").eq("user_id", user.id).maybeSingle()
        if (tutorRecord) {
          const startDate = new Date()
          const expiryDate = new Date()
          expiryDate.setMonth(expiryDate.getMonth() + 1)
          await supabase.from("tutors").update({
            plan_type: planId,
            plan_status: "active",
            plan_start_date: startDate.toISOString(),
            plan_expiry: expiryDate.toISOString(),
          }).eq("id", tutorRecord.id)
        }
      } catch (err) {
        console.error("Failed to update plan:", err)
      }
    }
    setUserState((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        activePlan: planId,
        notifications: [
          ...prev.notifications,
          {
            id: Date.now().toString(),
            title: "Plan Updated",
            message: `Your plan has been changed to ${planId}.`,
            type: "success" as const,
            read: false,
            date: new Date().toISOString(),
          },
        ],
      }
    })
  }, [user])

  const toggleSaveTutor = useCallback((tutorId: string | number) => {
    setUserState((prev) => {
      if (!prev || prev.role !== "parent") return prev
      const current = prev.savedTutors ?? []
      const updated = current.includes(tutorId)
        ? current.filter((id) => id !== tutorId)
        : [...current, tutorId]
      return { ...prev, savedTutors: updated }
    })
  }, [])

  const isTutorSaved = useCallback((tutorId: string | number): boolean => {
    return user?.savedTutors?.includes(tutorId) ?? false
  }, [user?.savedTutors])

  const getRememberedEmail = useCallback(() => {
    if (typeof window !== 'undefined') {
      const isRemembered = localStorage.getItem('edunova-remember-me')
      if (isRemembered) {
        return localStorage.getItem('edunova-remember-email')
      }
    }
    return null
  }, [])

  const clearRememberedEmail = useCallback(() => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('edunova-remember-email')
      localStorage.removeItem('edunova-remember-me')
    }
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoggedIn: !!user,
        isLoading,
        login,
        signup,
        resetPassword,
        logout,
        updateUser,
        submitVerification,
        selectPlan,
        toggleSaveTutor,
        isTutorSaved,
        getRememberedEmail,
        clearRememberedEmail,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
