"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import {
  Search,
  BookOpen,
  ShieldCheck,
  Users,
  ArrowRight,
  CreditCard,
  Monitor,
  CheckCircle2,
  Lock,
  Star,
  Award,
  Flame,
} from "lucide-react"
import { Sparkles } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { TutorAvatar } from "@/components/tutor-avatar"
import { TestimonialsSection } from "./testimonials-section"
import { FaqSection } from "./faq-section"
import { useStats } from "./use-stats"
import { AnimatedCounter } from "@/components/ui/animated-counter"

const steps = [
  {
    icon: Search,
    title: "Browse Providers",
    description: "Search verified providers by skill, city, and category to find the right match.",
  },
  {
    icon: ShieldCheck,
    title: "Connect & Verify",
    description: "View detailed profiles, check credentials, and connect with providers directly.",
  },
  {
    icon: BookOpen,
    title: "Book Services",
    description: "Schedule sessions online or offline, choose your preferred time, and get started.",
  },
]

const benefits = [
  {
    icon: ShieldCheck,
    title: "Verified Providers",
    description: "Every provider undergoes ID checks, qualification verification, and background screening.",
  },
  {
    icon: BookOpen,
    title: "Easy Booking",
    description: "Book services with a few clicks. Choose dates, time slots, and online or offline mode.",
  },
  {
    icon: CreditCard,
    title: "Secure Payments",
    description: "All transactions are processed securely through Razorpay with full data encryption.",
  },
  {
    icon: Monitor,
    title: "Flexible Options",
    description: "Learn online or offline. Choose from hundreds of providers across 30+ cities in India.",
  },
]

export function GuestLanding() {
  const { stats } = useStats()
  const [previewTutors, setPreviewTutors] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchFeaturedTutors = async () => {
      setIsLoading(true)
      const { data, error } = await supabase
        .from("tutors")
        .select("*")
        .eq("featured", true)
        .eq("verification_status", "approved")
        .limit(3)
      
      if (data && !error) {
        setPreviewTutors(data.map(t => ({
          id: t.id,
          name: t.name,
          subjects: t.subjects_or_skills || [],
          experience: t.experience || "0 years",
          fees: t.hourly_rate ? `${t.hourly_rate}/hr` : "0/hr",
          city: t.city,
          image: t.avatar,
          rating: Number(t.rating) || 0,
          reviewCount: Number(t.review_count) || 0,
          topRated: Number(t.rating) >= 4.8,
          isFeatured: true,
          isVerified: !!t.verified,
          verificationStatus: t.verification_status || "pending",
        })))
      }
      setIsLoading(false)
    }
    fetchFeaturedTutors()
  }, [])

  return (
    <>
      {/* SECTION 1 - Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary/95 to-primary px-4 py-16 md:py-28">
        <div className="absolute inset-0 opacity-10" aria-hidden="true">
          <div className="absolute -left-20 -top-20 h-72 w-72 rounded-full bg-primary-foreground/20" />
          <div className="absolute -bottom-16 -right-16 h-96 w-96 rounded-full bg-primary-foreground/10" />
        </div>

        <div className="relative mx-auto max-w-6xl text-center">
          <div className="animate-fade-in-up">
            <h1 className="text-balance text-4xl font-extrabold tracking-tight text-primary-foreground sm:text-5xl md:text-6xl lg:text-7xl">
              Find Trusted Tutors &
              <br />
              Skill Providers Near You
            </h1>
          </div>
          <p className="mx-auto mt-6 max-w-2xl text-pretty text-base leading-relaxed text-primary-foreground/90 md:mt-8 md:text-xl animate-fade-in-up animation-delay-100">
            Connect with verified tutors for academic subjects and experienced skill providers for practical learning.
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-6 md:mt-12 animate-fade-in-up animation-delay-200">
            <Link
              href="/signup"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-[22px] py-[12px] text-base font-medium text-[#1f2937] shadow-[0_6px_18px_rgba(0,0,0,0.08)] transition-all duration-250 ease-out hover:-translate-y-[1px] hover:bg-gray-100 active:scale-[0.98] sm:w-auto"
            >
              <Search className="h-5 w-5" />
              Search Tutors & Providers
            </Link>
            <Link
              href="/signup"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white bg-transparent px-[22px] py-[12px] text-base font-medium text-white transition-all duration-250 ease-out hover:-translate-y-[1px] hover:bg-white/15 active:scale-[0.98] sm:w-auto"
            >
              <BookOpen className="h-5 w-5" />
              Become a Tutor / Skill Provider
            </Link>
          </div>

          <div className="mt-8 flex items-center justify-center gap-2 text-xs text-primary-foreground/60 md:mt-10 animate-fade-in animation-delay-300">
            <ShieldCheck className="h-4 w-4" />
            <span>All tutors and skill providers are verified before listing</span>
          </div>
        </div>
      </section>



      {/* SECTION 2 - How EduNova Works */}
      <section className="bg-background px-4 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12 text-center">
            <h2 className="text-balance text-3xl font-bold text-foreground md:text-4xl animate-fade-in-up">
              How EduNova Works
            </h2>
            <p className="mt-3 text-muted-foreground animate-fade-in-up animation-delay-100">
              Three simple steps to find the right tutor or skill provider for you
            </p>
          </div>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            {steps.map((step, i) => (
              <div
                key={step.title}
                className={`flex flex-col items-center gap-4 rounded-2xl border border-border bg-card p-8 text-center shadow-sm transition-all hover:shadow-md hover:-translate-y-1 animate-fade-in-up animation-delay-${(i + 1) * 100}`}
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
                  <step.icon className="h-7 w-7 text-primary" />
                </div>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                  {i + 1}
                </span>
                <h3 className="text-lg font-bold text-foreground">{step.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 3 - Featured Tutors Preview */}
      <section className="bg-card px-4 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12 text-center">
            <h2 className="text-balance text-3xl font-bold text-foreground md:text-4xl animate-fade-in-up">
              Meet Our Top Tutors & Skill Providers
            </h2>
            <p className="mt-3 text-muted-foreground animate-fade-in-up animation-delay-100">
              Verified experts ready to help you succeed
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {isLoading ? (
              <div className="col-span-full py-12 text-center text-muted-foreground animate-pulse">
                Loading featured tutors...
              </div>
            ) : previewTutors.length > 0 ? (
              previewTutors.map((tutor: any) => {
                const isVerified = tutor.isVerified && tutor.verificationStatus === "approved"
                return (
                <div
                  key={tutor.id}
                  className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-sm transition-all hover:shadow-md"
                >
                  {/* Image */}
                  <div className="relative flex h-44 w-full items-center justify-center overflow-hidden bg-muted sm:h-52">
                    <TutorAvatar src={tutor.image} name={tutor.name} size={120} />
                    {/* Rating Badge */}
                    <div className="absolute right-3 top-3 flex items-center gap-1 rounded-lg bg-white border border-border px-2 py-1 text-xs font-semibold text-foreground shadow-sm">
                      <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                      {tutor.rating}
                      <span className="text-muted-foreground font-normal">({tutor.reviewCount})</span>
                    </div>
                    {/* Verified Badge */}
                    {isVerified && (
                      <div className="absolute left-3 top-3 flex items-center gap-1 rounded-lg bg-white border border-border px-2 py-1 text-xs font-semibold text-foreground shadow-sm">
                        <ShieldCheck className="h-3 w-3" />
                        Verified
                      </div>
                    )}
                  </div>
                  {/* Minimal Info */}
                  <div className="flex flex-col items-center gap-2 p-5 text-center">
                    <h3 className="text-lg font-bold text-foreground">{tutor.name}</h3>
                    {/* Trust Badges */}
                    <div className="flex flex-wrap justify-center gap-1.5">
                      {isVerified && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                          <ShieldCheck className="h-2.5 w-2.5" />
                          Verified
                        </span>
                      )}
                      {tutor.topRated && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-yellow-500/10 px-2 py-0.5 text-[10px] font-semibold text-yellow-600 dark:text-yellow-400">
                          <Award className="h-2.5 w-2.5" />
                          Top Rated
                        </span>
                      )}
                      {tutor.isFeatured && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-orange-500/10 px-2 py-0.5 text-[10px] font-semibold text-orange-600 dark:text-orange-400">
                          <Flame className="h-2.5 w-2.5" />
                          Featured
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap justify-center gap-1.5">
                      {tutor.subjects.map((s: string) => (
                        <span
                          key={s}
                          className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                    <p className="text-sm font-semibold text-foreground">{"₹"}{tutor.fees}</p>
                    <p className="text-sm text-muted-foreground">{tutor.city}</p>
                  </div>

                  {/* Locked Overlay */}
                  <div className="flex items-center justify-center gap-2 border-t border-border bg-muted/50 px-4 py-3">
                    <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">
                      Sign up to view full details
                    </span>
                  </div>
                </div>
                )
              })
            ) : (
              <div className="col-span-full flex flex-col items-center justify-center p-12 text-center rounded-2xl border border-border bg-card shadow-sm">
                <Sparkles className="h-10 w-10 text-muted-foreground mb-4 opacity-50" />
                <p className="text-lg font-medium text-foreground">Featured tutors will appear here once verified tutors join the platform.</p>
              </div>
            )}
          </div>

          {/* Sign-up prompt */}
          <div className="mt-10 rounded-2xl border border-primary/20 bg-primary/5 p-6 text-center animate-fade-in-up">
            <p className="mb-4 text-sm font-medium text-foreground">
              Sign up to view full tutor profiles and book sessions
            </p>
            <Link
              href="/signup-parent"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98]"
            >
              Sign Up to Find Tutors
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 4 - Benefits / Features */}
      <section className="bg-background px-4 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12 text-center">
            <h2 className="text-balance text-3xl font-bold text-foreground md:text-4xl animate-fade-in-up">
              Why Choose EduNova?
            </h2>
            <p className="mt-3 text-muted-foreground animate-fade-in-up animation-delay-100">
              Everything you need to find the right tutor, all in one place
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map((b, i) => (
              <div
                key={b.title}
                className={`flex h-full min-h-[240px] flex-col items-center text-center justify-between gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5 animate-fade-in-up animation-delay-${(i + 1) * 100}`}
              >
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                  <b.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-base font-bold text-foreground">{b.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {b.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 5 - Testimonials (reuse existing) */}
      <TestimonialsSection />

      {/* CTA before FAQ */}
      <section className="bg-primary px-4 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="flex flex-col gap-5 rounded-2xl bg-gradient-to-br from-primary-foreground/10 via-primary-foreground/5 to-primary-foreground/10 border border-primary-foreground/20 p-8 shadow-lg">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-foreground/20">
                <Search className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-2xl font-bold text-primary-foreground">
                Find Tutors Now
              </h3>
              <p className="text-sm leading-relaxed text-primary-foreground/80">
                Browse hundreds of verified tutors across India. Sign up to
                search, filter, and connect with the right tutor.
              </p>
              <Link
                href="/signup-parent"
                className="mt-auto inline-flex w-fit min-h-[44px] items-center gap-2 rounded-xl bg-card px-6 py-3 text-sm font-semibold text-foreground shadow-md transition-all hover:shadow-lg hover:-translate-y-0.5 active:scale-[0.98]"
              >
                Sign Up to Find Tutors
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="flex flex-col gap-5 rounded-2xl bg-gradient-to-br from-primary-foreground/10 via-primary-foreground/5 to-primary-foreground/10 border border-primary-foreground/20 p-8 shadow-lg">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-foreground/20">
                <BookOpen className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-2xl font-bold text-primary-foreground">
                Become a Provider
              </h3>
              <p className="text-sm leading-relaxed text-primary-foreground/80">
                Offer your skills — teach, perform, or provide services. Set your
                price, availability and location. Get verified and start earning.
              </p>
              <Link
                href="/signup"
                className="mt-auto inline-flex w-fit items-center gap-2 rounded-xl border-2 border-primary-foreground/40 px-6 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary-foreground/10 hover:-translate-y-0.5 active:scale-[0.98]"
              >
                Register Now
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <FaqSection />
    </>
  )
}
