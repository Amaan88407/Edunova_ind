import { NextRequest, NextResponse } from "next/server"
import Razorpay from "razorpay"

const plans: Record<string, { name: string; priceInPaise: number }> = {
  badge: { name: "Verified Badge", priceInPaise: 29900 },
  top3: { name: "Top 3 Listing", priceInPaise: 79900 },
  spotlight: { name: "Spotlight Premium", priceInPaise: 149900 },
}

export async function POST(req: NextRequest) {
  try {
    const { planId } = await req.json()

    const plan = plans[planId]
    if (!plan) {
      return NextResponse.json({ error: "Invalid plan" }, { status: 400 })
    }

    const keyId = process.env.RAZORPAY_KEY_ID
    const keySecret = process.env.RAZORPAY_KEY_SECRET

    if (!keyId || !keySecret) {
      return NextResponse.json(
        { error: "Razorpay keys not configured" },
        { status: 500 }
      )
    }

    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    })

    const order = await razorpay.orders.create({
      amount: plan.priceInPaise,
      currency: "INR",
      receipt: `receipt_${planId}_${Date.now()}`,
      notes: {
        planId,
        planName: plan.name,
      },
    })

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      planName: plan.name,
    })
  } catch (error) {
    console.error("Razorpay order creation failed:", error)
    return NextResponse.json(
      { error: "Failed to create order" },
      { status: 500 }
    )
  }
}
