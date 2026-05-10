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
  ArrowRight,
  Users,
  Heart,
  CheckCircle2,
} from "lucide-react"
import { cities } from "@/lib/data"
import { createClient } from "@/utils/supabase/client"
import type { Metadata } from "next"

const supabase = createClient()

export const metadata: Metadata = {
  title:
    "Top 10 Tutors Near Me 2026 - Find Verified Local Tutors | EduNova India",
  description:
    "Find the top 10 verified tutors near you. Browse ratings, experience, fees, and subjects. Connect with the best local tutors for home or online tuition.",
}

export default async function TopTutorsNearMePage() {
  const { data: rawTutors, error } = await supabase
    .from("tutors")
    .select("*")
    .eq("verification_status", "approved")
    .order("rating", { ascending: false })
    .limit(10)
    
  const topTutors = (rawTutors || []).map(t => ({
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

  const faqs = [
    {
      question: "How do I find the best tutor near me?",
      answer:
        "Use EduNova's search filters to find tutors by subject, class, and city. Check their ratings, experience, and verification status. Contact them via WhatsApp for a trial class before making your decision.",
    },
    {
      question: "Are home tutors better than coaching institutes?",
      answer:
        "Home tutors offer personalized 1-on-1 attention which is often more effective than large coaching classes. They can adapt their teaching to your child's pace and focus on specific weak areas.",
    },
    {
      question: "How much do private tutors charge per hour?",
      answer:
        "Private tutor fees in India range from ₹300 to ₹2,500 per hour depending on the subject, experience, city, and whether it's online or offline. Science and Math tutors for competitive exams tend to charge more.",
    },
    {
      question: "Can I get online tutoring through EduNova?",
      answer:
        "Yes, many tutors on EduNova offer online tutoring via Zoom, Google Meet, or other platforms. You can filter by teaching mode to find online-only or hybrid tutors.",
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
          <span className="text-foreground">Top 10 Tutors Near Me</span>
        </div>
      </div>

      {/* Hero */}
      <section className="bg-primary px-4 py-16 md:py-20">
        <div className="mx-auto max-w-6xl text-center">
          <h1 className="text-balance text-3xl font-extrabold tracking-tight text-primary-foreground md:text-4xl lg:text-5xl">
            Top 10 Tutors Near Me
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-pretty text-base leading-relaxed text-primary-foreground/80 md:text-lg">
            Discover the highest-rated, verified tutors across India. Find the
            perfect teacher for your child based on subject, experience, and location.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/#tutors"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-card px-6 py-3 text-sm font-semibold text-foreground shadow-md transition-all hover:shadow-lg sm:w-auto"
            >
              <Search className="h-4 w-4" />
              Search All Tutors
            </Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-b border-border bg-card px-4 py-10">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 sm:grid-cols-4">
          {[
            { icon: Users, value: "500+", label: "Verified Tutors" },
            { icon: MapPin, value: "50+", label: "Cities" },
            { icon: Heart, value: "10k+", label: "Happy Parents" },
            { icon: ShieldCheck, value: "100%", label: "Verified" },
          ].map((s) => (
            <div key={s.label} className="flex flex-col items-center gap-2 text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                <s.icon className="h-5 w-5 text-primary" />
              </div>
              <div className="text-xl font-bold text-foreground">{s.value}</div>
              <div className="text-xs text-muted-foreground">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Top Tutors List */}
      <section className="px-4 py-16">
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-2 text-center text-2xl font-bold text-foreground md:text-3xl">
            Our Highest-Rated Tutors
          </h2>
          <p className="mb-8 text-center text-sm text-muted-foreground">
            Sorted by rating - the best teachers on EduNova
          </p>
          <div className="flex flex-col gap-4">
            {topTutors.length > 0 ? topTutors.map((tutor, index) => (
              <div
                key={tutor.id}
                className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm transition-all hover:shadow-md sm:flex-row sm:items-center"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-lg font-bold text-primary">
                  {index + 1}
                </div>
                <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:gap-6">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-foreground">
                        {tutor.name}
                      </h3>
                      {tutor.isVerified && (
                        <ShieldCheck className="h-4 w-4 text-primary" />
                      )}
                      {tutor.isFeatured && (
                        <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                          Featured
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {tutor.subjects.map((s: string) => (
                        <span
                          key={s}
                          className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                      <span className="font-semibold text-foreground">{tutor.rating}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {tutor.experience}
                    </div>
                    <div className="flex items-center gap-1">
                      <IndianRupee className="h-3.5 w-3.5" />
                      {tutor.fees}
                    </div>
                    <div className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {tutor.city}
                    </div>
                  </div>
                </div>
              </div>
            )) : (
              <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl border border-border bg-card shadow-sm">
                <Search className="h-10 w-10 text-muted-foreground mb-4 opacity-50" />
                <p className="text-lg font-medium text-foreground">No tutors have registered yet.</p>
                <p className="text-sm text-muted-foreground mt-2">Tutors will appear here once providers join the platform.</p>
              </div>
            )}
          </div>
          <div className="mt-8 text-center">
            <Link
              href="/#tutors"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90"
            >
              Browse All Tutors
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Browse by City */}
      <section className="bg-card px-4 py-16">
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-2 text-center text-2xl font-bold text-foreground md:text-3xl">
            Find Tutors by City
          </h2>
          <p className="mb-8 text-center text-sm text-muted-foreground">
            We have verified tutors across 50+ cities in India
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {cities.slice(0, 20).map((c) => (
              <Link
                key={c}
                href={`/best-neet-coaching-in-${c.toLowerCase().replace(/\s+/g, "-")}`}
                className="rounded-xl border border-border bg-background px-4 py-2 text-sm font-medium text-foreground transition-all hover:border-primary/50 hover:bg-primary/5 hover:text-primary"
              >
                {c}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="px-4 py-16">
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-8 text-center text-2xl font-bold text-foreground md:text-3xl">
            How to Find the Right Tutor
          </h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                step: "1",
                title: "Search & Filter",
                desc: "Use our search to find tutors by subject, class, city, and teaching mode. Compare profiles and ratings.",
              },
              {
                step: "2",
                title: "Connect & Trial",
                desc: "Reach out via WhatsApp or our platform. Many tutors offer a free trial class so you can evaluate their teaching style.",
              },
              {
                step: "3",
                title: "Start Learning",
                desc: "Choose the tutor that fits best and start regular classes. Track progress and switch anytime if needed.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card p-6 text-center shadow-sm"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground">
                  {item.step}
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
            Ready to Find Your Ideal Tutor?
          </h2>
          <p className="mt-3 text-sm text-primary-foreground/80 md:text-base">
            Join thousands of parents who trust EduNova for quality education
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
