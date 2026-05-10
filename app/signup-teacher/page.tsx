"use client"

import { useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"

export default function SignupTeacherRedirect() {
  const router = useRouter()
  const searchParams = useSearchParams()

  useEffect(() => {
    const redirect = searchParams.get("redirect")
    if (redirect) {
      router.replace(`/signup-parent?role=teacher&redirect=${encodeURIComponent(redirect)}`)
    } else {
      router.replace("/signup-parent?role=teacher")
    }
  }, [router, searchParams])

  return null
}
