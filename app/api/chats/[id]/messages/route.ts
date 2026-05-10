import { NextResponse } from "next/server"
import {
  appendMessage,
  ChatParticipantRole,
  getChatByIdForUser,
  listMessagesForChat,
  markMessagesRead,
} from "@/lib/chat-store"

function parseRole(value: string | null): ChatParticipantRole | null {
  if (value === "parent" || value === "teacher") return value
  return null
}

interface RouteContext {
  params: Promise<{ id: string }>
}

export async function GET(request: Request, context: RouteContext) {
  const { searchParams } = new URL(request.url)
  const email = searchParams.get("email")
  const role = parseRole(searchParams.get("role"))
  const { id: chatId } = await context.params

  if (!email || !role) {
    return NextResponse.json({ error: "email and role are required" }, { status: 400 })
  }

  const chat = await getChatByIdForUser(chatId, email, role)
  if (!chat) {
    return NextResponse.json({ error: "Chat not found" }, { status: 404 })
  }

  const messages = await listMessagesForChat(chatId)
  return NextResponse.json({ chat, messages })
}

export async function POST(request: Request, context: RouteContext) {
  const body = await request.json().catch(() => null)
  const { id: chatId } = await context.params

  if (!body || typeof body.text !== "string" || typeof body.senderRole !== "string") {
    return NextResponse.json(
      { error: "text and senderRole are required" },
      { status: 400 }
    )
  }

  const senderRole = body.senderRole as ChatParticipantRole
  if (senderRole !== "parent" && senderRole !== "teacher") {
    return NextResponse.json({ error: "Invalid senderRole" }, { status: 400 })
  }

  const result = await appendMessage({
    chatId,
    senderRole,
    text: body.text.slice(0, 1000),
  })

  if (!result) {
    return NextResponse.json({ error: "Chat not found" }, { status: 404 })
  }

  return NextResponse.json({ chat: result.chat, message: result.message })
}

export async function PUT(request: Request, context: RouteContext) {
  const { searchParams } = new URL(request.url)
  const role = parseRole(searchParams.get("role"))
  const { id: chatId } = await context.params

  if (!role) {
    return NextResponse.json({ error: "role is required" }, { status: 400 })
  }

  await markMessagesRead({ chatId, role })
  return NextResponse.json({ ok: true })
}

