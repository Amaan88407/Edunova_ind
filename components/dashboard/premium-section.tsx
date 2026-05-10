"use client"

import { useState } from "react"
import { Crown, Check, X, Sparkles, BarChart3, IndianRupee, Bot } from "lucide-react"
import { parentPremiumPlans } from "@/lib/data"
import { useAuth } from "@/context/auth-context"
import { toast } from "sonner"

const featureIcons: Record<string, React.ElementType> = {
  comparison: BarChart3,
  analytics: BarChart3,
  benchmarking: IndianRupee,
  ai: Bot,
}

export function PremiumSection() {
  const { user, selectPlan } = useAuth()
  const [selectedPlan, setSelectedPlan] = useState<string | null>(user?.activePlan ?? null)

  const handleSelectPlan = (planId: string) => {
    setSelectedPlan(planId)
    selectPlan(planId as "basic" | "premium" | "premium-annual")
    const planName = parentPremiumPlans.find((p) => p.id === planId)?.name ?? planId
    toast.success(`Plan updated to ${planName}!`, {
      description: "Your subscription has been updated.",
    })
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Upgrade Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-primary px-6 py-8 shadow-lg">
        <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-primary-foreground/10" />
        <div className="absolute -bottom-4 -left-4 h-24 w-24 rounded-full bg-primary-foreground/5" />
        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-foreground/20">
              <Crown className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-primary-foreground">
                Upgrade to Premium
              </h3>
              <p className="text-sm text-primary-foreground/80">
                Unlock advanced tools to find the perfect tutor for your child
              </p>
            </div>
          </div>
          <button
            onClick={() =>
              document
                .getElementById("premium-plans")
                ?.scrollIntoView({ behavior: "smooth" })
            }
            className="shrink-0 rounded-xl bg-card px-6 py-2.5 text-sm font-semibold text-foreground shadow-md transition-all hover:shadow-lg hover:-translate-y-0.5 active:scale-[0.98]"
          >
            View Plans
          </button>
        </div>
      </div>

      {/* Premium Features Preview */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <h3 className="mb-5 text-base font-bold text-foreground">
          Premium Features
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {[
            {
              icon: BarChart3,
              title: "Advanced Comparison",
              description: "Compare tutors side by side on qualifications, experience, and fees",
              locked: true,
            },
            {
              icon: BarChart3,
              title: "Performance Analytics",
              description: "Track your child's learning progress and tutor effectiveness",
              locked: true,
            },
            {
              icon: IndianRupee,
              title: "Fee Benchmarking",
              description: "See how tutor fees compare to city averages for fair pricing",
              locked: true,
            },
            {
              icon: Bot,
              title: "AI Recommendations",
              description: "Get personalized tutor matches based on your child's needs",
              locked: true,
            },
          ].map((feature) => (
            <div
              key={feature.title}
              className="relative flex gap-3 rounded-xl border border-border bg-background p-4 transition-all hover:shadow-sm"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <feature.icon className="h-4 w-4 text-primary" />
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-foreground">
                    {feature.title}
                  </span>
                  {feature.locked && (
                    <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-600">
                      PRO
                    </span>
                  )}
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Pricing Cards */}
      <div id="premium-plans" className="scroll-mt-24">
        <h3 className="mb-5 text-lg font-bold text-foreground">Choose Your Plan</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {parentPremiumPlans.map((plan) => {
            const isSelected = selectedPlan === plan.id
            return (
              <div
                key={plan.id}
                className={`relative flex flex-col gap-4 rounded-2xl border p-6 shadow-sm transition-all duration-200 hover:shadow-md ${
                  plan.recommended
                    ? "border-primary ring-2 ring-primary/20"
                    : isSelected
                      ? "border-primary/50"
                      : "border-border"
                }`}
              >
                {plan.recommended && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground shadow-sm">
                      Most Popular
                    </span>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  {plan.price > 0 ? (
                    <Crown className="h-5 w-5 text-primary" />
                  ) : (
                    <Sparkles className="h-5 w-5 text-muted-foreground" />
                  )}
                  <h4 className="text-base font-bold text-foreground">{plan.name}</h4>
                </div>

                <div className="flex items-baseline gap-1">
                  {plan.price === 0 ? (
                    <span className="text-3xl font-extrabold text-foreground">Free</span>
                  ) : (
                    <>
                      <span className="text-3xl font-extrabold text-foreground">
                        {"₹"}
                        {plan.price}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        /{plan.period}
                      </span>
                    </>
                  )}
                </div>

                <p className="text-sm leading-relaxed text-muted-foreground">
                  {plan.description}
                </p>

                <ul className="flex flex-col gap-2">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-foreground">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <span>{f}</span>
                    </li>
                  ))}
                  {plan.limitations.map((l) => (
                    <li
                      key={l}
                      className="flex items-start gap-2 text-sm text-muted-foreground"
                    >
                      <X className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/50" />
                      <span>{l}</span>
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => handleSelectPlan(plan.id)}
                  className={`mt-auto rounded-xl px-4 py-2.5 text-sm font-semibold transition-all active:scale-[0.98] ${
                    plan.recommended
                      ? "bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
                      : isSelected
                        ? "bg-primary/10 text-primary"
                        : "border border-border bg-card text-foreground hover:bg-accent"
                  }`}
                >
                  {isSelected ? "Current Plan" : "Upgrade Now"}
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
