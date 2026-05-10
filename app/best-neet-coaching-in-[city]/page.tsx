import { cities } from "@/lib/data"
import { createClient } from "@/utils/supabase/client"
import Link from "next/link"
import {
  MapPin,
  Star,
  Clock,
  IndianRupee,
  ChevronRight,
  Search,
  BookOpen,
  ShieldCheck,
  GraduationCap,
  CheckCircle2,
  ArrowRight,
} from "lucide-react"
import type { Metadata } from "next"

const supabase = createClient()

interface PageProps {
  params: Promise<{ city: string }>
}

export async function generateStaticParams() {
  if (!cities || cities.length === 0) return []
  return cities.map((city) => ({
    city: city.toLowerCase().replace(/\s+/g, "-"),
  }))
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { city } = await params
  if (!city) return {}
  const cityName = city
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ")

  return {
    title: `Best NEET Coaching in ${cityName} 2026 - Top Institutes & Tutors | EduNova`,
    description: `Find the best NEET coaching institutes and tutors in ${cityName}. Compare top NEET preparation centers, fees, success rates, and reviews. Book a free trial class today.`,
  }
}

export default async function NeetCoachingPage({ params }: PageProps) {
  const { city } = await params
  if (!city) return null
  const cityName = city
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ")

  const { data: rawTutors } = await supabase.from("tutors").select("*").eq("verification_status", "approved")
  const tutors = (rawTutors || []).map(t => ({
    id: t.id,
    name: t.name,
    subjects: t.subjects_or_skills || [],
    experience: t.experience || "0 years",
    fees: t.hourly_rate ? `${t.hourly_rate}/hr` : "0/hr",
    city: t.city,
    rating: Number(t.rating) || 0,
    isVerified: true,
    isFeatured: !!t.featured,
  }))

  const cityTutors = tutors.filter(
    (t) =>
      t.city.toLowerCase() === cityName.toLowerCase() &&
      t.subjects.some((s: string) =>
        ["Biology", "Chemistry", "Physics"].includes(s)
      )
  )

  const allScienceTutors = tutors.filter((t) =>
    t.subjects.some((s: string) => ["Biology", "Chemistry", "Physics"].includes(s))
  )

  const displayTutors = cityTutors.length > 0 ? cityTutors : allScienceTutors.slice(0, 3)

  const faqs = [
    {
      question: `What is the average fee for NEET coaching in ${cityName}?`,
      answer: `NEET coaching fees in ${cityName} typically range from ₹500 to ₹2,000 per hour for private tutors. Institute-based coaching can range from ₹50,000 to ₹2,00,000 per year depending on the program and faculty quality.`,
    },
    {
      question: `How do I choose the best NEET tutor in ${cityName}?`,
      answer: `Look for tutors with proven NEET results, strong subject expertise in Physics, Chemistry, and Biology, good student reviews, and a teaching style that matches your learning needs. EduNova's verified tutor profiles help you compare and choose easily.`,
    },
    {
      question: "Is online NEET coaching effective?",
      answer:
        "Yes, online NEET coaching has proven highly effective, especially with one-on-one tutoring. Many top scorers in recent NEET exams prepared primarily through online coaching, benefiting from personalized attention and flexible scheduling.",
    },
    {
      question: `Are EduNova tutors in ${cityName} verified?`,
      answer:
        "Yes, all tutors on EduNova go through a thorough verification process including background checks, qualification verification, and optional demo class reviews. Look for the blue Verified badge on tutor profiles.",
    },
  ]

  return (
    <div className="bg-background">
      {/* Breadcrumb */}
      <div className="border-b border-border bg-card px-4 py-3">
        <div className="mx-auto flex max-w-6xl items-center gap-2 text-sm text-muted-foreground">
          <Link href="/" className="transition-colors hover:text-foreground">
            Home
          </Link>
          <ChevronRight className="h-3 w-3" />
          <Link href="/#tutors" className="transition-colors hover:text-foreground">
            Find Tutors
          </Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-foreground">NEET Coaching in {cityName}</span>
        </div>
      </div>

      {/* Hero */}
      <section className="bg-primary px-4 py-16 md:py-20">
        <div className="mx-auto max-w-6xl text-center">
          <h1 className="text-balance text-3xl font-extrabold tracking-tight text-primary-foreground md:text-4xl lg:text-5xl">
            Best NEET Coaching in {cityName}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-pretty text-base leading-relaxed text-primary-foreground/80 md:text-lg">
            Find top-rated NEET coaching institutes and private tutors in {cityName}.
            Compare fees, reviews, and success rates to find the perfect match.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/#tutors"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-card px-6 py-3 text-sm font-semibold text-foreground shadow-md transition-all hover:shadow-lg sm:w-auto"
            >
              <Search className="h-4 w-4" />
              Search NEET Tutors
            </Link>
            <Link
              href="/signup-teacher"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-2 border-primary-foreground/30 px-6 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary-foreground/10 sm:w-auto"
            >
              <BookOpen className="h-4 w-4" />
              Register as Tutor
            </Link>
          </div>
        </div>
      </section>

      {/* Why NEET Coaching */}
      <section className="px-4 py-16">
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-8 text-center text-2xl font-bold text-foreground md:text-3xl">
            Why Choose EduNova for NEET Preparation?
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: ShieldCheck,
                title: "Verified Tutors",
                desc: "Every tutor undergoes thorough background and qualification checks",
              },
              {
                icon: GraduationCap,
                title: "Expert Faculty",
                desc: "Tutors with years of NEET coaching experience and proven results",
              },
              {
                icon: Star,
                title: "Top Ratings",
                desc: "Highly rated tutors with feedback from real parents and students",
              },
              {
                icon: MapPin,
                title: `Local to ${cityName}`,
                desc: `Find tutors right in your ${cityName} neighbourhood for convenience`,
              },
            ].map((item) => (
              <div
                key={item.title}
                className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card p-6 text-center shadow-sm transition-all hover:shadow-md"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                  <item.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-sm font-bold text-foreground">{item.title}</h3>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tutor Listings */}
      <section className="bg-card px-4 py-16">
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-2 text-center text-2xl font-bold text-foreground md:text-3xl">
            Top NEET Tutors in {cityName}
          </h2>
          <p className="mb-8 text-center text-sm text-muted-foreground">
            Verified tutors specializing in NEET preparation
          </p>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {displayTutors.length > 0 ? displayTutors.map((tutor) => (
              <div
                key={tutor.id}
                className="flex flex-col gap-4 rounded-2xl border border-border bg-background p-5 shadow-sm transition-all hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-foreground">{tutor.name}</h3>
                  <div className="flex items-center gap-1 text-sm">
                    <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    <span className="font-medium text-foreground">{tutor.rating}</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {tutor.subjects.map((s: string) => (
                    <span
                      key={s}
                      className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary"
                    >
                      {s}
                    </span>
                  ))}
                </div>
                <div className="flex flex-col gap-1.5 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5" />
                    {tutor.experience} experience
                  </div>
                  <div className="flex items-center gap-2">
                    <IndianRupee className="h-3.5 w-3.5" />
                    {tutor.fees}
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5" />
                    {tutor.city}
                  </div>
                </div>
                {tutor.isVerified && (
                  <span className="inline-flex w-fit items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                    <ShieldCheck className="h-3 w-3" />
                    Verified
                  </span>
                )}
              </div>
            )) : (
              <div className="col-span-full flex flex-col items-center justify-center p-12 text-center rounded-2xl border border-border bg-card shadow-sm">
                <Search className="h-10 w-10 text-muted-foreground mb-4 opacity-50" />
                <p className="text-lg font-medium text-foreground">No NEET tutors found.</p>
                <p className="text-sm text-muted-foreground mt-2">Tutors will appear here once providers join the platform.</p>
              </div>
            )}
          </div>
          <div className="mt-8 text-center">
            <Link
              href="/#tutors"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90"
            >
              View All NEET Tutors
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Preparation Tips */}
      <section className="px-4 py-16">
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-8 text-center text-2xl font-bold text-foreground md:text-3xl">
            NEET Preparation Tips
          </h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {[
              {
                title: "Start Early and Be Consistent",
                desc: "Begin your NEET preparation at least 1-2 years before the exam. Consistency in studying daily is more effective than last-minute cramming.",
              },
              {
                title: "Focus on NCERT Textbooks",
                desc: "NCERT textbooks form the foundation of NEET questions. Master every concept, diagram, and example from your NCERT books before moving to reference materials.",
              },
              {
                title: "Practice Previous Year Papers",
                desc: "Solving previous year NEET papers helps you understand the exam pattern, marking scheme, and the type of questions asked frequently.",
              },
              {
                title: "Get a Good Tutor",
                desc: "A qualified NEET tutor can provide personalized guidance, clear doubts quickly, and help you develop effective problem-solving strategies.",
              },
            ].map((tip) => (
              <div
                key={tip.title}
                className="flex gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm"
              >
                <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10">
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-foreground">{tip.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    {tip.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-card px-4 py-16">
        <div className="mx-auto max-w-3xl">
          <h2 className="mb-8 text-center text-2xl font-bold text-foreground md:text-3xl">
            Frequently Asked Questions
          </h2>
          <div className="flex flex-col gap-4">
            {faqs.map((faq) => (
              <div
                key={faq.question}
                className="rounded-2xl border border-border bg-background p-6 shadow-sm"
              >
                <h3 className="text-sm font-bold text-foreground md:text-base">
                  {faq.question}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-primary px-4 py-16">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-balance text-2xl font-bold text-primary-foreground md:text-3xl">
            Ready to Start Your NEET Journey?
          </h2>
          <p className="mt-3 text-sm text-primary-foreground/80 md:text-base">
            Join thousands of students who found their ideal NEET tutor on EduNova
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/#tutors"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-card px-6 py-3 text-sm font-semibold text-foreground shadow-md transition-all hover:shadow-lg sm:w-auto"
            >
              Find Tutors Now
            </Link>
            <Link
              href="/signup-teacher"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-2 border-primary-foreground/30 px-6 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary-foreground/10 sm:w-auto"
            >
              Become a Tutor
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
