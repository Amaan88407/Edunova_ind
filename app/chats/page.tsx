"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { MessageCircle, ArrowRight, Loader2 } from "lucide-react"
import { useAuth } from "@/context/auth-context"
import { createClient } from "@/utils/supabase/client"

const supabase = createClient()

interface ChatListItem {
  id: string
  otherUser: { name: string, email: string, role: string }
  lastMessageAt: string
  lastMessagePreview: string
  unread: number
}

export default function ChatsPage() {
  const { user, isLoggedIn } = useAuth()
  const [chats, setChats] = useState<ChatListItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isLoggedIn || !user) return

    const load = async () => {
      try {
        const { data, error } = await supabase
          .from("messages")
          .select(`
            *,
            sender:profiles!sender_id(name, role, email),
            receiver:profiles!receiver_id(name, role, email)
          `)
          .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
          .order("created_at", { ascending: false })

        if (data) {
          const chatMap = new Map<string, any>()
          data.forEach((msg) => {
            const isMeSender = msg.sender_id === user.id
            const otherUser = isMeSender ? msg.receiver : msg.sender
            const otherUserId = isMeSender ? msg.receiver_id : msg.sender_id

            if (!chatMap.has(otherUserId)) {
              chatMap.set(otherUserId, {
                id: otherUserId,
                otherUser: otherUser || { name: "Unknown", role: "unknown", email: "" },
                lastMessageAt: msg.created_at,
                lastMessagePreview: msg.message,
                unread: 0
              })
            }
          })
          setChats(Array.from(chatMap.values()))
        }
      } catch {
        setChats([])
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [isLoggedIn, user])

  if (!isLoggedIn || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-background px-4">
        <div className="mx-auto max-w-md text-center">
          <p className="text-sm text-muted-foreground">
            Please log in to view your messages.
          </p>
        </div>
      </div>
    )
  }

  const unreadKey = user.role === "parent" ? "unreadForParent" : "unreadForTutor"

  return (
    <div className="bg-background px-4 py-8 md:py-12">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-primary" />
            <h1 className="text-xl font-bold text-foreground md:text-2xl">
              Messages
            </h1>
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-[40vh] items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : chats.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-10 text-center shadow-sm">
            <MessageCircle className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">
              No conversations yet
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              You can start a chat after sending an enquiry or booking a session.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {chats
              .slice()
              .sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt))
              .map((chat) => {
                const unread = chat.unread

                return (
                  <Link
                    key={chat.id}
                    href={`/chats/${chat.id}`}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 text-left shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5"
                  >
                    <div className="flex flex-1 flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-foreground">
                          {chat.otherUser.name}
                        </p>
                        {unread > 0 && (
                          <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold text-primary-foreground">
                            {unread} new
                          </span>
                        )}
                      </div>
                      <p className="line-clamp-1 text-xs text-muted-foreground">
                        {chat.lastMessagePreview ?? "No messages yet"}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                )
              })}
          </div>
        )}
      </div>
    </div>
  )
}

