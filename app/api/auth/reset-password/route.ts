import { NextResponse } from "next/server"

export async function POST(request: Request) {
  const body = await request.json()

  if (!body.email) {
    return NextResponse.json(
      { error: "Email is required" },
      { status: 400 }
    )
  }

  // Simulate sending email
  return NextResponse.json({
    message: "If an account with that email exists, a reset link has been sent.",
    success: true,
  })
}
