import Link from "next/link"
import {
  ChevronRight,
  Check,
  X,
  Star,
  Users,
  IndianRupee,
  MapPin,
  Monitor,
  BookOpen,
  Search,
  ArrowRight,
} from "lucide-react"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title:
    "Allen vs PhysicsWallah Comparison 2026 - Which is Better for NEET/JEE? | EduNova",
  description:
    "Detailed comparison of Allen and PhysicsWallah coaching institutes for NEET and JEE preparation. Compare fees, teaching methodology, results, and more.",
}

const comparisonData = [
  { feature: "Founded", allen: "1988", pw: "2014" },
  { feature: "Teaching Mode", allen: "Offline + Online", pw: "Primarily Online" },
  {
    feature: "Fee Range (Annual)",
    allen: "₹1,50,000 - ₹3,00,000",
    pw: "₹3,000 - ₹50,000",
  },
  { feature: "Student Base", allen: "2 Lakh+", pw: "10 Lakh+" },
  {
    feature: "Exam Focus",
    allen: "NEET, JEE Main & Advanced",
    pw: "NEET, JEE Main & Advanced",
  },
  { feature: "Study Material", allen: "Comprehensive printed material", pw: "Digital + printed notes" },
  { feature: "Test Series", allen: "Regular AIATS", pw: "Regular online tests" },
  {
    feature: "Doubt Resolution",
    allen: "In-person + online",
    pw: "Online chat + live sessions",
  },
  { feature: "Scholarships", allen: "Merit-based (TALLENTEX)", pw: "Frequent discounts" },
  {
    feature: "Centers",
    allen: "50+ cities across India",
    pw: "Vidyapeeth centers + online",
  },
]

const allenPros = [
  "Decades of proven track record",
  "Structured classroom environment",
  "Comprehensive study material",
  "Regular in-person doubt sessions",
  "Strong peer competition",
]

const allenCons = [
  "Expensive for most families",
  "Limited flexibility in schedule",
  "Relocation may be needed",
]

const pwPros = [
  "Extremely affordable pricing",
  "Flexible online learning",
  "Engaging teaching style",
  "Free content on YouTube",
  "Accessible from anywhere",
]

const pwCons = [
  "Less personal attention online",
  "Relatively newer institution",
  "Self-discipline required",
]

const faqs = [
  {
    question: "Which is better for NEET - Allen or PhysicsWallah?",
    answer:
      "Both are excellent for NEET. Allen offers a structured offline experience with decades of results, while PhysicsWallah provides affordable online coaching. If you need in-person guidance and can afford it, Allen is great. For budget-friendly, flexible preparation, PhysicsWallah is ideal.",
  },
  {
    question: "Is PhysicsWallah good for JEE Advanced?",
    answer:
      "PhysicsWallah has been expanding its JEE Advanced preparation. While Allen has a longer track record for JEE Advanced, PhysicsWallah's Lakshya and Arjuna batches have produced good results. Combine PW with a private tutor for best results.",
  },
  {
    question: "Can I supplement coaching with a private tutor?",
    answer:
      "Absolutely. Many students who attend Allen or PhysicsWallah also hire private tutors for weak subjects or personalized doubt clearing. EduNova helps you find verified private tutors to complement your coaching.",
  },
  {
    question: "What if neither Allen nor PW suits me?",
    answer:
      "Private tutoring through EduNova offers the most personalized approach. You get one-on-one attention, flexible scheduling, and a curriculum tailored to your specific needs and pace.",
  },
]

export default function ComparisonPage() {
  return (
    <div className="bg-background">
      {/* Breadcrumb */}
      <div className="border-b border-border bg-card px-4 py-3">
        <div className="mx-auto flex max-w-6xl items-center gap-2 text-sm text-muted-foreground">
          <Link href="/" className="transition-colors hover:text-foreground">
            Home
          </Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-foreground">
            Allen vs PhysicsWallah Comparison
          </span>
        </div>
      </div>

      {/* Hero */}
      <section className="bg-primary px-4 py-16 md:py-20">
        <div className="mx-auto max-w-6xl text-center">
          <h1 className="text-balance text-3xl font-extrabold tracking-tight text-primary-foreground md:text-4xl lg:text-5xl">
            Allen vs PhysicsWallah
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-pretty text-base leading-relaxed text-primary-foreground/80 md:text-lg">
            A comprehensive comparison to help you choose the right coaching for
            NEET and JEE preparation in 2026
          </p>
        </div>
      </section>

      {/* Comparison Table */}
      <section className="px-4 py-16">
        <div className="mx-auto max-w-4xl">
          <h2 className="mb-8 text-center text-2xl font-bold text-foreground md:text-3xl">
            Head-to-Head Comparison
          </h2>
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px]">
                <thead>
                  <tr className="border-b border-border bg-muted">
                    <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">
                      Feature
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">
                      Allen
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">
                      PhysicsWallah
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {comparisonData.map((row, i) => (
                    <tr
                      key={row.feature}
                      className={`border-b border-border ${i % 2 === 0 ? "" : "bg-muted/30"}`}
                    >
                      <td className="px-6 py-3.5 text-sm font-medium text-foreground">
                        {row.feature}
                      </td>
                      <td className="px-6 py-3.5 text-sm text-muted-foreground">
                        {row.allen}
                      </td>
                      <td className="px-6 py-3.5 text-sm text-muted-foreground">
                        {row.pw}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Pros & Cons */}
      <section className="bg-card px-4 py-16">
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-8 text-center text-2xl font-bold text-foreground md:text-3xl">
            Pros & Cons
          </h2>
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            {/* Allen */}
            <div className="rounded-2xl border border-border bg-background p-6 shadow-sm">
              <h3 className="mb-4 text-lg font-bold text-foreground">Allen</h3>
              <div className="mb-4">
                <h4 className="mb-2 text-sm font-semibold text-green-600">
                  Advantages
                </h4>
                <ul className="flex flex-col gap-2">
                  {allenPros.map((p) => (
                    <li key={p} className="flex items-start gap-2 text-sm text-foreground">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-green-500" />
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="mb-2 text-sm font-semibold text-destructive">
                  Disadvantages
                </h4>
                <ul className="flex flex-col gap-2">
                  {allenCons.map((c) => (
                    <li
                      key={c}
                      className="flex items-start gap-2 text-sm text-muted-foreground"
                    >
                      <X className="mt-0.5 h-4 w-4 shrink-0 text-destructive/70" />
                      {c}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* PhysicsWallah */}
            <div className="rounded-2xl border border-border bg-background p-6 shadow-sm">
              <h3 className="mb-4 text-lg font-bold text-foreground">PhysicsWallah</h3>
              <div className="mb-4">
                <h4 className="mb-2 text-sm font-semibold text-green-600">
                  Advantages
                </h4>
                <ul className="flex flex-col gap-2">
                  {pwPros.map((p) => (
                    <li key={p} className="flex items-start gap-2 text-sm text-foreground">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-green-500" />
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="mb-2 text-sm font-semibold text-destructive">
                  Disadvantages
                </h4>
                <ul className="flex flex-col gap-2">
                  {pwCons.map((c) => (
                    <li
                      key={c}
                      className="flex items-start gap-2 text-sm text-muted-foreground"
                    >
                      <X className="mt-0.5 h-4 w-4 shrink-0 text-destructive/70" />
                      {c}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* The Alternative */}
      <section className="px-4 py-16">
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-8 text-center text-2xl font-bold text-foreground md:text-3xl">
            The Private Tutoring Alternative
          </h2>
          <div className="rounded-2xl border border-primary/20 bg-primary/5 p-8">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { icon: Users, title: "1-on-1 Attention", desc: "Personalized coaching focused entirely on your needs" },
                { icon: IndianRupee, title: "Flexible Pricing", desc: "Choose tutors that fit your budget, starting ₹500/hr" },
                { icon: Monitor, title: "Online & Offline", desc: "Study from home or in-person based on your preference" },
                { icon: Star, title: "Verified Quality", desc: "All tutors are background-checked and reviewed" },
              ].map((item) => (
                <div key={item.title} className="flex flex-col items-center gap-2 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                    <item.icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="text-sm font-bold text-foreground">{item.title}</h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">{item.desc}</p>
                </div>
              ))}
            </div>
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
            Find Your Perfect Tutor on EduNova
          </h2>
          <p className="mt-3 text-sm text-primary-foreground/80 md:text-base">
            Whether you supplement coaching or go private, EduNova has the right tutor for you
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/#tutors"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-card px-6 py-3 text-sm font-semibold text-foreground shadow-md transition-all hover:shadow-lg sm:w-auto"
            >
              <Search className="h-4 w-4" />
              Find Tutors Now
            </Link>
            <Link
              href="/signup-teacher"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-2 border-primary-foreground/30 px-6 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary-foreground/10 sm:w-auto"
            >
              <BookOpen className="h-4 w-4" />
              Become a Tutor
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
