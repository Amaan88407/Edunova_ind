import fs from "fs/promises"
import path from "path"

export type ChatParticipantRole = "parent" | "teacher"

export interface Chat {
  id: string
  parentEmail: string
  tutorEmail: string
  createdAt: string
  lastMessageAt: string | null
  lastMessagePreview: string | null
  unreadForParent: number
  unreadForTutor: number
}

export interface Message {
  id: string
  chatId: string
  senderRole: ChatParticipantRole
  text: string
  createdAt: string
  readAt: string | null
}

interface ChatStoreShape {
  chats: Chat[]
  messages: Message[]
}

const defaultStore: ChatStoreShape = {
  chats: [],
  messages: [],
}

const storeFilePath = path.join(process.cwd(), "data", "chats.json")

async function ensureStoreFile(): Promise<void> {
  try {
    await fs.access(storeFilePath)
  } catch {
    const dir = path.dirname(storeFilePath)
    await fs.mkdir(dir, { recursive: true })
    await fs.writeFile(storeFilePath, JSON.stringify(defaultStore, null, 2), "utf8")
  }
}

async function readStore(): Promise<ChatStoreShape> {
  await ensureStoreFile()
  const raw = await fs.readFile(storeFilePath, "utf8")
  try {
    const parsed = JSON.parse(raw) as Partial<ChatStoreShape>
    return {
      chats: Array.isArray(parsed.chats) ? parsed.chats : [],
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
    }
  } catch {
    await fs.writeFile(storeFilePath, JSON.stringify(defaultStore, null, 2), "utf8")
    return { ...defaultStore }
  }
}

async function writeStore(store: ChatStoreShape): Promise<void> {
  await ensureStoreFile()
  await fs.writeFile(storeFilePath, JSON.stringify(store, null, 2), "utf8")
}

export async function listChatsForUser(email: string, role: ChatParticipantRole): Promise<Chat[]> {
  const store = await readStore()
  if (role === "parent") {
    return store.chats.filter((c) => c.parentEmail === email)
  }
  return store.chats.filter((c) => c.tutorEmail === email)
}

export async function getChatByIdForUser(
  chatId: string,
  email: string,
  role: ChatParticipantRole
): Promise<Chat | null> {
  const store = await readStore()
  const chat = store.chats.find((c) => c.id === chatId)
  if (!chat) return null
  if (role === "parent" && chat.parentEmail !== email) return null
  if (role === "teacher" && chat.tutorEmail !== email) return null
  return chat
}

export async function listMessagesForChat(chatId: string): Promise<Message[]> {
  const store = await readStore()
  return store.messages
    .filter((m) => m.chatId === chatId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export async function createOrGetChat(params: {
  parentEmail: string
  tutorEmail: string
}): Promise<Chat> {
  const store = await readStore()
  let chat =
    store.chats.find(
      (c) => c.parentEmail === params.parentEmail && c.tutorEmail === params.tutorEmail
    ) ?? null

  if (!chat) {
    const now = new Date().toISOString()
    chat = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2),
      parentEmail: params.parentEmail,
      tutorEmail: params.tutorEmail,
      createdAt: now,
      lastMessageAt: null,
      lastMessagePreview: null,
      unreadForParent: 0,
      unreadForTutor: 0,
    }
    store.chats.push(chat)
    await writeStore(store)
  }

  return chat
}

export async function appendMessage(params: {
  chatId: string
  senderRole: ChatParticipantRole
  text: string
}): Promise<{ chat: Chat; message: Message } | null> {
  const store = await readStore()
  const chatIndex = store.chats.findIndex((c) => c.id === params.chatId)
  if (chatIndex === -1) return null

  const now = new Date().toISOString()
  const message: Message = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2),
    chatId: params.chatId,
    senderRole: params.senderRole,
    text: params.text,
    createdAt: now,
    readAt: null,
  }

  store.messages.push(message)

  const chat = store.chats[chatIndex]
  chat.lastMessageAt = now
  chat.lastMessagePreview = params.text.slice(0, 140)

  if (params.senderRole === "parent") {
    chat.unreadForTutor += 1
  } else {
    chat.unreadForParent += 1
  }

  store.chats[chatIndex] = chat
  await writeStore(store)

  return { chat, message }
}

export async function markMessagesRead(params: {
  chatId: string
  role: ChatParticipantRole
}): Promise<void> {
  const store = await readStore()
  const chatIndex = store.chats.findIndex((c) => c.id === params.chatId)
  if (chatIndex === -1) return

  const now = new Date().toISOString()

  store.messages = store.messages.map((m) =>
    m.chatId === params.chatId && m.readAt === null && m.senderRole !== params.role
      ? { ...m, readAt: now }
      : m
  )

  const chat = store.chats[chatIndex]
  if (params.role === "parent") {
    chat.unreadForParent = 0
  } else {
    chat.unreadForTutor = 0
  }
  store.chats[chatIndex] = chat

  await writeStore(store)
}

