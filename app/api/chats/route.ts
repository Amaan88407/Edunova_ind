import { NextResponse } from "next/server"
import { ChatParticipantRole, createOrGetChat, listChatsForUser } from "@/lib/chat-store"

function parseRole(value: string | null): ChatParticipantRole | null {
  if (value === "parent" || value === "teacher") return value
  return null
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const email = searchParams.get("email")
  const role = parseRole(searchParams.get("role"))

  if (!email || !role) {
    return NextResponse.json({ error: "email and role are required" }, { status: 400 })
  }

  const chats = await listChatsForUser(email, role)
  return NextResponse.json({ chats })
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  if (
    !body ||
    typeof body.parentEmail !== "string" ||
    typeof body.tutorEmail !== "string"
  ) {
    return NextResponse.json(
      { error: "parentEmail and tutorEmail are required" },
      { status: 400 }
    )
  }

  const chat = await createOrGetChat({
    parentEmail: body.parentEmail,
    tutorEmail: body.tutorEmail,
  })

  return NextResponse.json({ chat })
}

