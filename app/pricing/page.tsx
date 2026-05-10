"use client"

import { useState } from "react"
import { useAuth } from "@/context/auth-context"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  Check,
  X,
  Crown,
  Sparkles,
  Star,
  Zap,
  Eye,
  TrendingUp,
  ShieldCheck,
  ArrowRight,
  Info,
} from "lucide-react"

const plans = [
  {
    id: "free" as const,
    name: "Free Listing",
    price: 0,
    period: "month",
    description: "Get started with basic visibility on the platform",
    icon: Sparkles,
    features: [
      "Basic profile listing",
      "Appear in search results",
      "Contact via WhatsApp",
      "Basic profile analytics",
    ],
    limitations: [
      "No featured placement",
      "No verified badge priority",
      "No priority ranking",
      "No visibility boost",
    ],
    recommended: false,
    visibility: "Standard",
  },
  {
    id: "badge" as const,
    name: "Silver Listing",
    price: 299,
    period: "month",
    description: "Stand out with enhanced visibility and a featured badge",
    icon: Star,
    features: [
      "Everything in Free plan",
      "Featured badge on profile",
      "Increased search visibility",
      "Priority in filter results",
      "2x profile views",
    ],
    limitations: [
      "No top placement",
      "No homepage feature",
    ],
    recommended: false,
    visibility: "2x Boost",
  },
  {
    id: "top3" as const,
    name: "Gold Listing",
    price: 799,
    period: "month",
    description: "Appear in the top results for your city with maximum impact",
    icon: Crown,
    features: [
      "Everything in Silver plan",
      "Top 3 ranking in your city",
      "Highlighted profile card",
      "Verified badge priority",
      "5x more profile views",
      "Priority WhatsApp leads",
    ],
    limitations: [],
    recommended: true,
    visibility: "5x Boost",
  },
  {
    id: "spotlight" as const,
    name: "Premium Featured",
    price: 1499,
    period: "month",
    description: "Dominate your city with maximum visibility and premium placement",
    icon: Zap,
    features: [
      "Everything in Gold plan",
      "City spotlight banner",
      "Featured on homepage",
      "10x more profile views",
      "Dedicated account manager",
      "Priority support",
      "Custom profile branding",
    ],
    limitations: [],
    recommended: false,
    visibility: "10x Boost",
  },
]

const benefits = [
  {
    icon: Eye,
    title: "Increased Visibility",
    description: "Get seen by thousands of parents actively searching for tutors.",
  },
  {
    icon: TrendingUp,
    title: "Priority Ranking",
    description: "Appear above non-featured tutors in all search results and listings.",
  },
  {
    icon: ShieldCheck,
    title: "Verified Badge",
    description: "Build trust with a verified badge that parents look for.",
  },
]

export default function PricingPage() {
  const { isLoggedIn, selectPlan, user } = useAuth()
  const router = useRouter()
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null)
  const [showSuccess, setShowSuccess] = useState(false)
  const isLearnerOnly = isLoggedIn && !user?.isTutor
  const isTutor = isLoggedIn && user?.isTutor

  const handleSelectPlan = async (planId: string) => {
    if (!isLoggedIn) {
      toast.error("Please log in first", {
        description: "You need an account to select a plan.",
      })
      return
    }
    if (isLearnerOnly) {
      toast.error("Upgrade not available for parents", {
        description: "Only teachers can upgrade to paid listing plans.",
      })
      return
    }

    // Free plan: apply immediately
    if (planId === "free") {
      setSelectedPlan(planId)
      await selectPlan(planId as "free" | "badge" | "top3" | "spotlight")
      toast.success("Plan updated to Free Listing!", {
        description: "Your profile has been updated with the new plan.",
      })
      setShowSuccess(true)
      setTimeout(() => setShowSuccess(false), 3000)
      return
    }

    // Paid plans: redirect to checkout
    router.push(`/checkout?plan=${planId}`)
  }

  return (
    <div className="bg-background px-4 py-16">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-12 text-center animate-fade-in-up">
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl md:text-5xl text-balance">
            Choose Your Plan
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg text-pretty">
            Boost your profile visibility, get more students, and grow your teaching business with our flexible plans.
          </p>
        </div>

        {/* Parent Notice */}
        {isLearnerOnly && (
          <div className="mb-8 flex items-center justify-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm font-medium text-amber-800 shadow-sm dark:border-amber-800/40 dark:bg-amber-950/20 dark:text-amber-300">
            <Info className="h-5 w-5 shrink-0" />
            <span>Parents get free listings — only teachers can upgrade to paid listing plans.</span>
          </div>
        )}

        {/* Success Message */}
        {showSuccess && (
          <div className="mb-8 flex items-center justify-center gap-2 rounded-2xl border border-green-200 bg-green-50 px-5 py-4 text-sm font-medium text-green-700 shadow-sm animate-fade-in dark:border-green-800/40 dark:bg-green-950/20 dark:text-green-400">
            <Check className="h-5 w-5" />
            Plan selected successfully! Your profile has been updated.
          </div>
        )}

        {/* Pricing Grid */}
        <div className="mb-16 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 animate-fade-in-up animation-delay-100">
          {plans.map((plan) => {
            const Icon = plan.icon
            const isActive = selectedPlan === plan.id || (isLoggedIn && user?.activePlan === plan.id)

            return (
              <div
                key={plan.id}
                className={`relative flex flex-col gap-5 rounded-2xl border p-6 shadow-sm transition-all duration-200 hover:shadow-md ${
                  plan.recommended
                    ? "border-primary ring-2 ring-primary/20"
                    : isActive
                      ? "border-primary/50 ring-1 ring-primary/10"
                      : "border-border"
                }`}
              >
                {plan.recommended && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground shadow-sm">
                      Recommended
                    </span>
                  </div>
                )}

                {/* Plan icon & name */}
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                      plan.recommended ? "bg-primary/10" : "bg-muted"
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 ${plan.recommended ? "text-primary" : "text-muted-foreground"}`}
                    />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-foreground">{plan.name}</h3>
                    <span className="text-[11px] font-semibold text-primary">
                      {plan.visibility}
                    </span>
                  </div>
                </div>

                {/* Pricing */}
                <div className="flex items-baseline gap-1">
                  {plan.price === 0 ? (
                    <span className="text-3xl font-extrabold text-foreground">Free</span>
                  ) : (
                    <>
                      <span className="text-3xl font-extrabold text-foreground">
                        {"₹"}{plan.price.toLocaleString("en-IN")}
                      </span>
                      <span className="text-sm text-muted-foreground">/{plan.period}</span>
                    </>
                  )}
                </div>

                <p className="text-sm leading-relaxed text-muted-foreground">
                  {plan.description}
                </p>

                {/* Features */}
                <ul className="flex flex-1 flex-col gap-2">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-foreground">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <span>{f}</span>
                    </li>
                  ))}
                  {plan.limitations.map((l) => (
                    <li key={l} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <X className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/50" />
                      <span>{l}</span>
                    </li>
                  ))}
                </ul>

                {/* CTA */}
                <button
                  onClick={() => handleSelectPlan(plan.id)}
                  disabled={isLearnerOnly && plan.price > 0}
                  className={`mt-auto rounded-xl px-4 py-2.5 text-sm font-semibold transition-all active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 ${
                    plan.recommended
                      ? "bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
                      : isActive
                        ? "bg-primary/10 text-primary"
                        : "border border-border bg-card text-foreground hover:bg-accent"
                  }`}
                >
                  {isLearnerOnly && plan.price > 0
                    ? "Teachers Only"
                    : isActive
                      ? "Current Plan"
                      : plan.price === 0
                        ? "Get Started"
                        : `Upgrade to ${plan.name.split(" ")[0]}`}
                </button>
              </div>
            )
          })}
        </div>

        {/* Benefits Section */}
        <div className="rounded-2xl border border-border bg-card p-8 shadow-sm animate-fade-in-up animation-delay-200">
          <h2 className="mb-6 text-center text-xl font-bold text-foreground">
            Why Upgrade?
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            {benefits.map((b) => (
              <div key={b.title} className="flex flex-col items-center gap-3 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
                  <b.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-base font-semibold text-foreground">{b.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {b.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        {!isLoggedIn && (
          <div className="mt-12 text-center animate-fade-in-up animation-delay-300">
            <p className="text-muted-foreground">
              Ready to get started?{" "}
              <Link
                href="/signup"
                className="inline-flex items-center gap-1 font-semibold text-primary transition-colors hover:text-primary/80"
              >
                Create your account
                <ArrowRight className="h-4 w-4" />
              </Link>
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
