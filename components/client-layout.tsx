"use client"

import { AuthProvider } from "@/context/auth-context"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { ScrollToTop } from "@/components/scroll-to-top"
import { Toaster } from "sonner"
import type { ReactNode } from "react"

export function ClientLayout({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <div className="flex min-h-screen flex-col">
        <Navbar />
        <main className="flex-1 animate-fade-in-up">{children}</main>
        <Footer />
        <ScrollToTop />
        <Toaster position="top-right" richColors closeButton />
      </div>
    </AuthProvider>
  )
}
