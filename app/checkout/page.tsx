"use client"

import { useSearchParams, useRouter } from "next/navigation"
import { useAuth } from "@/context/auth-context"
import { useState, useEffect, useCallback, Suspense } from "react"
import Link from "next/link"
import { toast } from "sonner"
import {
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
  Lock,
  Loader2,
  Crown,
  Star,
  Zap,
  AlertTriangle,
  IndianRupee,
} from "lucide-react"

const planDetails: Record<
  string,
  {
    name: string
    price: number
    priceInPaise: number
    period: string
    icon: typeof Crown
    features: string[]
  }
> = {
  badge: {
    name: "Silver Listing",
    price: 299,
    priceInPaise: 29900,
    period: "month",
    icon: Star,
    features: [
      "Featured badge on profile",
      "Increased search visibility",
      "Priority in filter results",
      "2x profile views",
    ],
  },
  top3: {
    name: "Gold Listing",
    price: 799,
    priceInPaise: 79900,
    period: "month",
    icon: Crown,
    features: [
      "Top 3 ranking in your city",
      "Highlighted profile card",
      "Verified badge priority",
      "5x more profile views",
      "Priority WhatsApp leads",
    ],
  },
  spotlight: {
    name: "Premium Featured",
    price: 1499,
    priceInPaise: 149900,
    period: "month",
    icon: Zap,
    features: [
      "City spotlight banner",
      "Featured on homepage",
      "10x more profile views",
      "Dedicated account manager",
      "Priority support",
      "Custom profile branding",
    ],
  },
}

function CheckoutContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { user, isLoggedIn, selectPlan } = useAuth()
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const planId = searchParams.get("plan") ?? ""
  const plan = planDetails[planId]

  useEffect(() => {
    if (!isLoggedIn) {
      router.push("/login")
      return
    }
    // Block users who do not have an active tutor profile (pure learners)
    if (!user?.isTutor) {
      router.push("/pricing")
      return
    }
  }, [isLoggedIn, user, router])

  const handleRazorpayPayment = useCallback(async () => {
    if (loading) return
    setLoading(true)

    try {
      // Step 1: Create order on backend
      const res = await fetch("/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId }),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || "Failed to create order")
      }

      const orderData = await res.json()

      // Step 2: Check that Razorpay script is loaded
      if (typeof window === "undefined" || !window.Razorpay) {
        throw new Error(
          "Razorpay SDK not loaded. Please refresh the page and try again."
        )
      }

      const razorpayKeyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID
      if (!razorpayKeyId) {
        throw new Error("Razorpay key not configured")
      }

      // Step 3: Open Razorpay Checkout popup
      const options: RazorpayOptions = {
        key: razorpayKeyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "EduNova India",
        description: `${plan.name} - Monthly Subscription`,
        order_id: orderData.orderId,
        handler: async (response: RazorpayResponse) => {
          // Payment callback received. Verify signature on server before plan activation.
          const verifyRes = await fetch("/api/verify-payment", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId: response.razorpay_order_id,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
            }),
          })

          if (!verifyRes.ok) {
            const verifyErr = await verifyRes.json().catch(() => ({}))
            setLoading(false)
            toast.error("Payment verification failed", {
              description:
                verifyErr.error ||
                "We could not verify your payment. If money was deducted, contact support.",
            })
            return
          }

          await selectPlan(planId as "badge" | "top3" | "spotlight")
          setSuccess(true)
          setLoading(false)
          toast.success("Payment successful!", {
            description: `Your plan has been upgraded to ${plan.name}.`,
          })

          setTimeout(() => {
            router.push("/tutor-dashboard")
          }, 3000)
        },
        prefill: {
          name: user?.name ?? "",
          email: user?.email ?? "",
          contact: user?.phone ?? "",
        },
        notes: {
          planId,
          planName: plan.name,
        },
        theme: {
          color: "#2563eb",
        },
        modal: {
          ondismiss: () => {
            setLoading(false)
            toast.info("Payment cancelled", {
              description: "You can try again anytime.",
            })
          },
        },
      }

      const rzp = new window.Razorpay(options)

      rzp.on("payment.failed", (response: unknown) => {
        setLoading(false)
        console.error("Payment failed:", response)
        toast.error("Payment failed", {
          description:
            "Something went wrong with your payment. Please try again.",
        })
      })

      rzp.open()
    } catch (error) {
      setLoading(false)
      const message =
        error instanceof Error ? error.message : "Something went wrong"
      toast.error("Payment error", { description: message })
    }
  }, [loading, planId, plan, user, selectPlan, router])

  if (!isLoggedIn || user?.role === "parent") {
    return null
  }

  if (!plan) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-background px-4">
        <div className="text-center animate-fade-in">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-muted">
            <AlertTriangle className="h-10 w-10 text-muted-foreground" />
          </div>
          <h1 className="mb-2 text-2xl font-bold text-foreground">
            Invalid Plan
          </h1>
          <p className="mb-6 text-muted-foreground">
            The selected plan is not valid. Please choose a plan from the
            pricing page.
          </p>
          <Link
            href="/pricing"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-all hover:bg-primary/90"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Pricing
          </Link>
        </div>
      </div>
    )
  }

  const Icon = plan.icon
  const gst = Math.round(plan.price * 0.18)
  const total = plan.price + gst

  if (success) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-background px-4">
        <div className="text-center animate-scale-in">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
            <CheckCircle2 className="h-10 w-10 text-green-600 dark:text-green-400" />
          </div>
          <h1 className="mb-2 text-2xl font-bold text-foreground">
            Payment Successful!
          </h1>
          <p className="mb-2 text-muted-foreground">
            Your plan has been upgraded to{" "}
            <span className="font-semibold text-foreground">{plan.name}</span>.
          </p>
          <p className="mb-6 text-sm text-muted-foreground">
            Redirecting to your dashboard...
          </p>
          <div className="flex items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-background px-4 py-8 md:py-16">
      <div className="mx-auto max-w-4xl">
        {/* Back Button */}
        <Link
          href="/pricing"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Pricing
        </Link>

        <h1 className="mb-8 text-2xl font-bold text-foreground sm:text-3xl animate-fade-in-up">
          Checkout
        </h1>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
          {/* Payment Section */}
          <div className="lg:col-span-3 animate-fade-in-up animation-delay-100">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
              {/* Plan Card */}
              <div className="mb-6 flex items-center gap-4 rounded-xl bg-primary/5 p-5">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
                  <Icon className="h-7 w-7 text-primary" />
                </div>
                <div className="flex-1">
                  <h2 className="text-lg font-bold text-foreground">
                    {plan.name}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Monthly subscription
                  </p>
                </div>
                <div className="text-right">
                  <div className="flex items-baseline gap-0.5">
                    <span className="text-2xl font-bold text-foreground">
                      {"₹"}
                      {plan.price.toLocaleString("en-IN")}
                    </span>
                    <span className="text-sm text-muted-foreground">/mo</span>
                  </div>
                </div>
              </div>

              {/* Features List */}
              <ul className="mb-6 flex flex-col gap-3">
                {plan.features.map((f) => (
                  <li
                    key={f}
                    className="flex items-start gap-2.5 text-sm text-foreground"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600 dark:text-green-400" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              {/* Price Breakdown */}
              <div className="mb-6 rounded-xl border border-border bg-muted/30 p-4">
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span>Subtotal</span>
                  <span>
                    {"₹"}
                    {plan.price.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between text-sm text-muted-foreground">
                  <span>GST (18%)</span>
                  <span>
                    {"₹"}
                    {gst.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="mt-3 border-t border-border pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-base font-bold text-foreground">
                      Total
                    </span>
                    <span className="text-base font-bold text-foreground">
                      {"₹"}
                      {total.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              </div>

              {/* Razorpay Pay Button */}
              <button
                type="button"
                onClick={handleRazorpayPayment}
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3.5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-70"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Initializing Payment...
                  </>
                ) : (
                  <>
                    <IndianRupee className="h-4 w-4" />
                    {"Pay ₹"}
                    {total.toLocaleString("en-IN")} with Razorpay
                  </>
                )}
              </button>

              {/* Security Notice */}
              <div className="mt-4 flex items-center gap-2 rounded-xl bg-muted/50 px-4 py-3 text-xs text-muted-foreground">
                <Lock className="h-3.5 w-3.5 shrink-0" />
                <span>
                  Payments are securely processed by Razorpay. We never store
                  your card details.
                </span>
              </div>

              {/* Test Mode Banner */}
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-700 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-400">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>
                  Running in <strong>TEST MODE</strong>. Use Razorpay test
                  credentials to simulate payments. No real charges will be
                  made.
                </span>
              </div>
            </div>
          </div>

          {/* Order Summary Sidebar */}
          <div className="lg:col-span-2 animate-fade-in-up animation-delay-200">
            <div className="sticky top-24 rounded-2xl border border-border bg-card p-6 shadow-sm">
              <h2 className="mb-5 text-lg font-bold text-foreground">
                Order Summary
              </h2>

              {/* Plan Info */}
              <div className="mb-5 flex items-center gap-3 rounded-xl bg-primary/5 p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                  <Icon className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-foreground">
                    {plan.name}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Monthly subscription
                  </p>
                </div>
              </div>

              {/* Features Mini List */}
              <ul className="mb-5 flex flex-col gap-2">
                {plan.features.slice(0, 3).map((f) => (
                  <li
                    key={f}
                    className="flex items-start gap-2 text-xs text-muted-foreground"
                  >
                    <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                    <span>{f}</span>
                  </li>
                ))}
                {plan.features.length > 3 && (
                  <li className="text-xs text-muted-foreground">
                    +{plan.features.length - 3} more benefits
                  </li>
                )}
              </ul>

              {/* Total */}
              <div className="border-t border-border pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-base font-bold text-foreground">
                    Total
                  </span>
                  <span className="text-base font-bold text-foreground">
                    {"₹"}
                    {total.toLocaleString("en-IN")}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Includes 18% GST
                </p>
              </div>

              {/* Teacher Details */}
              {user && (
                <div className="mt-5 border-t border-border pt-4">
                  <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Billing Details
                  </h3>
                  <div className="flex flex-col gap-1 text-sm text-foreground">
                    <span className="font-medium">{user.name}</span>
                    <span className="text-muted-foreground">{user.email}</span>
                    {user.city && (
                      <span className="text-muted-foreground">{user.city}</span>
                    )}
                  </div>
                </div>
              )}

              {/* Razorpay Trust Badge */}
              <div className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-muted/50 px-3 py-2.5">
                <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-xs font-medium text-muted-foreground">
                  Secured by Razorpay
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  )
}
