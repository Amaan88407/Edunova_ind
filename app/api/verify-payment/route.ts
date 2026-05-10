import { NextRequest, NextResponse } from "next/server"
import crypto from "crypto"

export async function POST(req: NextRequest) {
  try {
    const { orderId, paymentId, signature } = await req.json()

    if (!orderId || !paymentId || !signature) {
      return NextResponse.json(
        { error: "Missing required payment fields" },
        { status: 400 }
      )
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET
    if (!keySecret) {
      return NextResponse.json(
        { error: "Razorpay key secret not configured" },
        { status: 500 }
      )
    }

    const payload = `${orderId}|${paymentId}`
    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(payload)
      .digest("hex")

    if (expectedSignature !== signature) {
      return NextResponse.json(
        { error: "Payment signature verification failed" },
        { status: 400 }
      )
    }

    return NextResponse.json({ verified: true })
  } catch (error) {
    console.error("Payment verification failed:", error)
    return NextResponse.json(
      { error: "Failed to verify payment" },
      { status: 500 }
    )
  }
}
