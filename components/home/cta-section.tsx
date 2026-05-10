import Link from "next/link"
import { Search, BookOpen, ArrowRight, UserCheck } from "lucide-react"
import { useAuth } from "@/context/auth-context"

export function CtaSection() {
  const { user } = useAuth()

  return (
    <section className="bg-primary px-4 py-12 md:py-16">
      <div className="mx-auto max-w-6xl">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 items-stretch">
          {/* For Students & Learners */}
          <div className="flex h-full min-h-[260px] flex-col items-center justify-between gap-4 rounded-2xl bg-primary-foreground/10 p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-foreground/20">
              <Search className="h-6 w-6 text-primary-foreground" />
            </div>
            <h3 className="text-center text-2xl font-bold text-primary-foreground">
              Explore Skills Now
            </h3>
            <p className="text-center text-sm leading-relaxed text-primary-foreground/80">
              Browse hundreds of verified providers across India. Filter by skill,
              category, city, and mode to find the perfect match.
            </p>
            <Link
              href="/#tutors"
              className="mx-auto inline-flex w-fit items-center gap-2 rounded-xl bg-card px-6 py-3 text-sm font-semibold text-foreground shadow-md transition-all hover:shadow-lg hover:-translate-y-0.5 active:scale-[0.98]"
            >
              Explore Skills
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* For Tutors & Skill Providers */}
          {user?.isTutor ? (
            <div className="flex h-full min-h-[260px] flex-col items-center justify-between gap-4 rounded-2xl bg-primary-foreground/10 p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-foreground/20">
                <UserCheck className="h-6 w-6 text-primary-foreground" />
              </div>
              <h3 className="text-center text-2xl font-bold text-primary-foreground">
                Your tutor profile is active.
              </h3>
              <p className="text-center text-sm leading-relaxed text-primary-foreground/80">
                Manage your profile, handle requests, and keep your availability updated to attract more learners.
              </p>
              <Link
                href="/tutor-dashboard"
                className="mx-auto inline-flex w-fit items-center gap-2 rounded-xl border-2 border-primary-foreground/40 px-6 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary-foreground/10 hover:-translate-y-0.5 active:scale-[0.98]"
              >
                My Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="flex h-full min-h-[260px] flex-col items-center justify-between gap-4 rounded-2xl bg-primary-foreground/10 p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-foreground/20">
                <BookOpen className="h-6 w-6 text-primary-foreground" />
              </div>
              <h3 className="text-center text-2xl font-bold text-primary-foreground">
                Become a Tutor / Skill Provider
              </h3>
              <p className="text-center text-sm leading-relaxed text-primary-foreground/80">
                Offer your skills — teach, perform, or provide services. Set your
                price, availability and location. Get verified and start earning.
              </p>
              <Link
                href="/become-tutor"
                className="mx-auto inline-flex w-fit items-center gap-2 rounded-xl border-2 border-primary-foreground/40 px-6 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary-foreground/10 hover:-translate-y-0.5 active:scale-[0.98]"
              >
                Register Now
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
