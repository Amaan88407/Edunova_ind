"use client"

import { useEffect, useRef, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { useAuth } from "@/context/auth-context"
import { ArrowLeft, Loader2, MessageCircle } from "lucide-react"

import { createClient } from "@/utils/supabase/client"

const supabase = createClient()

interface Message {
  id: string
  sender_id: string
  receiver_id: string
  message: string
  created_at: string
}


export default function ChatPage() {
  const params = useParams()
  const router = useRouter()
  const { user, isLoggedIn } = useAuth()

  const chatId = String(params.id)
  const [otherUser, setOtherUser] = useState<{name: string, role: string} | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [text, setText] = useState("")
  const bottomRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!isLoggedIn || !user?.id) return

    const load = async () => {
      try {
        // Fetch other user profile
        const { data: profile } = await supabase
          .from("profiles")
          .select("name, role")
          .eq("id", chatId)
          .single()
        
        if (profile) setOtherUser(profile)

        // Fetch messages
        const { data: msgs } = await supabase
          .from("messages")
          .select("*")
          .or(`and(sender_id.eq.${user.id},receiver_id.eq.${chatId}),and(sender_id.eq.${chatId},receiver_id.eq.${user.id})`)
          .order("created_at", { ascending: true })

        setMessages(msgs || [])
      } finally {
        setLoading(false)
      }
    }

    load()

    // Realtime subscription
    const channel = supabase.channel('realtime_messages')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
        const newMessage = payload.new as Message
        if (
          (newMessage.sender_id === user.id && newMessage.receiver_id === chatId) ||
          (newMessage.sender_id === chatId && newMessage.receiver_id === user.id)
        ) {
          setMessages((prev) => [...prev, newMessage])
        }
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [chatId, isLoggedIn, user])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages.length])

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!text.trim() || sending || !user?.id) return

    setSending(true)
    try {
      const { error } = await supabase.from("messages").insert({
        sender_id: user.id,
        receiver_id: chatId,
        message: text.trim(),
      })
      if (!error) {
        setText("")
      }
    } finally {
      setSending(false)
    }
  }

  if (!isLoggedIn || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-background px-4">
        <div className="mx-auto max-w-md text-center">
          <p className="text-sm text-muted-foreground">
            Please log in to view this conversation.
          </p>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-background px-4">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    )
  }

  if (!otherUser) {
    return (
      <div className="bg-background px-4 py-8 md:py-12">
        <div className="mx-auto max-w-3xl">
          <button
            type="button"
            onClick={() => router.push("/chats")}
            className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Messages
          </button>
          <div className="rounded-2xl border border-border bg-card p-10 text-center shadow-sm">
            <MessageCircle className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">
              Conversation not found
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              It may have been removed or you may not have access to it.
            </p>
          </div>
        </div>
      </div>
    )
  }



  return (
    <div className="bg-background px-4 py-8 md:py-12">
      <div className="mx-auto flex h-[70vh] max-w-3xl flex-col rounded-2xl border border-border bg-card shadow-sm">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <button
            type="button"
            onClick={() => router.push("/chats")}
            className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>
          <div className="flex flex-col items-center gap-0.5">
            <span className="text-sm font-semibold text-foreground">
              {otherUser.name}
            </span>
            <span className="text-[11px] capitalize text-muted-foreground">
              {otherUser.role}
            </span>
          </div>
          <div className="w-10" />
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
          {messages.length === 0 ? (
            <div className="mt-10 flex flex-col items-center justify-center gap-2 text-center">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <MessageCircle className="h-5 w-5" />
              </span>
              <p className="text-sm font-medium text-foreground">No messages yet</p>
              <p className="text-xs text-muted-foreground">Say hello to start the conversation.</p>
            </div>
          ) : (
            messages.map((m: Message) => {
              const isMe = m.sender_id === user?.id
              return (
                <div
                  key={m.id}
                  className={`flex ${isMe ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-3 py-2 text-xs ${
                      isMe
                        ? "bg-primary text-primary-foreground rounded-br-sm"
                        : "bg-muted text-foreground rounded-bl-sm"
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">
                      {m.message}
                    </p>
                    <div className="mt-1 flex items-center justify-end gap-1 text-[10px] opacity-80">
                      <span>
                        {new Date(m.created_at).toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                      {isMe && (
                        <span>Sent</span>
                      )}
                    </div>
                  </div>
                </div>
              )
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <form
          onSubmit={handleSend}
          className="border-t border-border px-4 py-3"
        >
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type a message..."
              className="flex-1 rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/20"
            />
            <button
              type="submit"
              disabled={sending || !text.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60"
            >
              {sending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Send
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

