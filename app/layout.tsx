import Script from "next/script"
import type { Metadata, Viewport } from "next"
import { Inter } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import "./globals.css"
import { ClientLayout } from "@/components/client-layout"

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" })

export const metadata: Metadata = {
  title: {
    default: "EduNova India - Find the Perfect Tutor for Your Child",
    template: "%s | EduNova India",
  },
  description:
    "EduNova India connects parents with verified tutors across India. Search for qualified tutors by subject, class, and city. NEET, JEE, Board exam coaching and more.",
  keywords: [
    "tutor",
    "tutoring",
    "India",
    "education",
    "NEET coaching",
    "JEE coaching",
    "online tutor",
    "home tutor",
    "verified tutor",
    "EduNova",
  ],
  generator: "v0.app",
  authors: [{ name: "EduNova India" }],
  openGraph: {
    title: "EduNova India - Find the Perfect Tutor for Your Child",
    description:
      "Connect with verified tutors across India for personalized learning.",
    type: "website",
    locale: "en_IN",
    siteName: "EduNova India",
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: "/favicon.ico",
  },
}

export const viewport: Viewport = {
  themeColor: "#2563eb",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className={`${inter.variable} font-sans antialiased`}>
        <Script
          src="https://checkout.razorpay.com/v1/checkout.js"
          strategy="lazyOnload"
        />
        <ClientLayout>{children}</ClientLayout>
        <Analytics />
      </body>
    </html>
  )
}
