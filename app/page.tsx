"use client"

import { useAuth } from "@/context/auth-context"
import { HeroSection } from "@/components/home/hero-section"
import { TutorGrid } from "@/components/home/tutor-grid"
import { TestimonialsSection } from "@/components/home/testimonials-section"
import { FaqSection } from "@/components/home/faq-section"
import { CtaSection } from "@/components/home/cta-section"
import { TeacherHomeDashboard } from "@/components/home/teacher-home-dashboard"
import { GuestLanding } from "@/components/home/guest-landing"

export default function HomePage() {
  const { user, isLoggedIn } = useAuth()

  // Guest users see the public landing page
  if (!isLoggedIn) {
    return <GuestLanding />
  }

  // All logged-in users see the full tutor marketplace so unified accounts can still search and book.
  return (
    <>
      <HeroSection />
      <TutorGrid />
      <CtaSection />
      <TestimonialsSection />
      <FaqSection />
    </>
  )
}
