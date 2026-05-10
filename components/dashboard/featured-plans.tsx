"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  Sparkles,
  Star,
  Crown,
  Check,
  Eye,
  TrendingUp,
  MessageCircle,
} from "lucide-react"
import { featuredPlans } from "@/lib/data"
import { useAuth } from "@/context/auth-context"
import { toast } from "sonner"

const planIcons: Record<string, React.ElementType> = {
  badge: Sparkles,
  top3: Star,
  spotlight: Crown,
}

const benefits = [
  {
    icon: Eye,
    title: "More Visibility",
    description: "Get seen by thousands of parents actively searching for tutors in your city.",
  },
  {
    icon: MessageCircle,
    title: "More Leads",
    description: "Featured tutors receive up to 5x more WhatsApp inquiries from parents.",
  },
  {
    icon: TrendingUp,
    title: "Priority Ranking",
    description: "Appear above non-featured tutors in all search results and listings.",
  },
]

export function FeaturedPlans() {
  const router = useRouter()
  const { user } = useAuth()
  const [activePlan, setActivePlan] = useState<string | null>(user?.activePlan ?? null)
  const [featuredEnabled, setFeaturedEnabled] = useState(
    user?.activePlan !== "free" && user?.activePlan !== undefined
  )

  const handleChoosePlan = (planId: string) => {
    if (activePlan === planId) {
      toast.info("You already have this plan", {
        description: "Current plan is already active.",
      })
      return
    }

    setActivePlan(planId)
    setFeaturedEnabled(true)
    router.push(`/checkout?plan=${encodeURIComponent(planId)}`)
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Section Header */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <Sparkles className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">Featured Plans</h2>
            <p className="text-sm text-muted-foreground">
              Boost your profile visibility and get more students
            </p>
          </div>
        </div>
      </div>

      {/* Featured Toggle */}
      <div className="flex items-center justify-between rounded-2xl border border-border bg-card p-5 shadow-sm">
        <div className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-foreground">Featured Status</span>
          <span className="text-xs text-muted-foreground">
            {featuredEnabled
              ? "Your profile is featured and visible to more parents"
              : "Enable to boost your profile visibility"}
          </span>
        </div>
        <button
          onClick={() => setFeaturedEnabled(!featuredEnabled)}
          className={`relative h-7 w-12 rounded-full transition-colors duration-200 ${
            featuredEnabled ? "bg-primary" : "bg-muted"
          }`}
          role="switch"
          aria-checked={featuredEnabled}
          aria-label="Toggle featured status"
        >
          <span
            className={`absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-card shadow-sm transition-transform duration-200 ${
              featuredEnabled ? "translate-x-5" : "translate-x-0"
            }`}
          />
        </button>
      </div>

      {/* Pricing Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {featuredPlans.map((plan) => {
          const Icon = planIcons[plan.id] || Sparkles
          const isActive = activePlan === plan.id
          return (
            <div
              key={plan.id}
              className={`relative flex flex-col gap-4 rounded-2xl border p-6 shadow-sm transition-all duration-200 hover:shadow-md ${
                plan.recommended
                  ? "border-primary ring-2 ring-primary/20"
                  : isActive
                    ? "border-primary/50"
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
                </div>
              </div>

              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-extrabold text-foreground">
                  {"₹"}
                  {plan.price.toLocaleString("en-IN")}
                </span>
                <span className="text-sm text-muted-foreground">/{plan.period}</span>
              </div>

              <p className="text-sm leading-relaxed text-muted-foreground">
                {plan.description}
              </p>

              <ul className="flex flex-col gap-2.5">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm text-foreground">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => handleChoosePlan(plan.id)}
                className={`mt-auto rounded-xl px-4 py-2.5 text-sm font-semibold transition-all active:scale-[0.98] ${
                  plan.recommended
                    ? "bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
                    : isActive
                      ? "bg-primary/10 text-primary"
                      : "border border-border bg-card text-foreground hover:bg-accent"
                }`}
              >
                {isActive ? "Current Plan" : "Choose Plan"}
              </button>
            </div>
          )
        })}
      </div>

      {/* Benefits Section */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <h3 className="mb-5 text-base font-bold text-foreground">
          Why Get Featured?
        </h3>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          {benefits.map((b) => (
            <div key={b.title} className="flex flex-col gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                <b.icon className="h-4 w-4 text-primary" />
              </div>
              <h4 className="text-sm font-semibold text-foreground">{b.title}</h4>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {b.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
