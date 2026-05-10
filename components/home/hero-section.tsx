"use client"

import Link from "next/link"
import { Search, BookOpen, ShieldCheck, MapPin, CheckCircle2 } from "lucide-react"
import { useStats } from "./use-stats"
import { AnimatedCounter } from "@/components/ui/animated-counter"

export function HeroSection() {
  const { stats } = useStats()

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-primary/95 to-primary px-4 py-16 md:py-28">
      {/* Subtle background pattern */}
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
            href="/#tutors"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-[22px] py-[12px] text-base font-medium text-[#1f2937] shadow-[0_6px_18px_rgba(0,0,0,0.08)] transition-all duration-250 ease-out hover:-translate-y-[1px] hover:bg-gray-100 active:scale-[0.98] sm:w-auto"
          >
            <Search className="h-4 w-4" />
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


      </div>
    </section>
  )
}
