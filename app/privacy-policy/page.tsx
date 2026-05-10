import type { Metadata } from "next"
import Link from "next/link"
import { Shield, ArrowLeft } from "lucide-react"

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Learn how EduNova India collects, uses, and protects your personal information. Read our full privacy policy for details on data handling, cookies, and your rights.",
}

const sections = [
  {
    title: "1. Information We Collect",
    content: [
      "When you create an account on EduNova India, we may collect the following types of information:",
      "Account Information: Your name, email address, phone number, city, and role (parent or teacher). Teachers may also provide qualifications, subjects, experience, and profile photos.",
      "Usage Data: Information about how you interact with our platform, including pages visited, search queries, and session duration.",
      "Device Information: Browser type, operating system, IP address, and device identifiers collected automatically through standard web technologies.",
      "Cookies & Local Storage: We use cookies and browser storage to maintain your session, remember preferences, and improve your experience.",
    ],
  },
  {
    title: "2. How We Use Your Data",
    content: [
      "We use the information we collect to:",
      "Provide and maintain the EduNova India platform, including tutor search, profile display, and booking features.",
      "Verify teacher accounts and display trust badges to parents.",
      "Process transactions and communicate with you about your account, bookings, and platform updates.",
      "Improve our services through aggregated analytics and usage patterns.",
      "Send relevant notifications about new features, plan upgrades, or important service changes (you can opt out at any time).",
    ],
  },
  {
    title: "3. Third-Party Services",
    content: [
      "EduNova India integrates with trusted third-party services to deliver core functionality:",
      "Razorpay: We use Razorpay to process payments for teacher subscription plans. In our current stage, payments may operate in test mode. Razorpay's own privacy policy governs how they handle payment data.",
      "Analytics: We may use analytics tools to understand traffic patterns and improve user experience. These tools collect anonymized data and do not identify individual users.",
      "WhatsApp: Contact links on tutor profiles open WhatsApp externally. We do not store or access any WhatsApp conversations.",
    ],
  },
  {
    title: "4. Data Storage & Retention",
    content: [
      "Your personal data is stored securely and retained only as long as necessary to provide our services or comply with legal obligations.",
      "Account data is retained for the duration of your active account. If you delete your account, we will remove your personal data within 30 days, except where retention is required by law.",
      "Anonymized and aggregated data may be retained indefinitely for analytics and service improvement purposes.",
    ],
  },
  {
    title: "5. Data Sharing",
    content: [
      "We do not sell your personal information to third parties.",
      "Teacher profile information (name, subjects, qualifications, city, and ratings) is publicly visible on the platform to help parents find suitable tutors.",
      "We may share data with service providers who assist in operating the platform (e.g., hosting, payment processing), subject to strict confidentiality agreements.",
      "We may disclose information if required by law, regulation, or legal process.",
    ],
  },
  {
    title: "6. Your Rights",
    content: [
      "You have the right to access, correct, or delete your personal data at any time through your profile settings.",
      "You may request a copy of your data or ask us to restrict its processing by contacting us at the email below.",
      "You can opt out of non-essential communications through your notification preferences.",
      "If you believe your data has been handled improperly, you may lodge a complaint with the appropriate data protection authority.",
    ],
  },
  {
    title: "7. Security",
    content: [
      "We implement industry-standard security measures including encrypted connections (HTTPS), secure authentication, and access controls to protect your data.",
      "While we strive to protect your information, no method of electronic transmission or storage is 100% secure. We encourage you to use strong passwords and keep your login credentials confidential.",
    ],
  },
  {
    title: "8. Contact Us",
    content: [
      "If you have any questions, concerns, or requests regarding this Privacy Policy or your personal data, please contact us:",
      "Email: support@edunovaindia.com",
      "Address: Sector 62, Noida, Uttar Pradesh 201301, India",
      "You may also reach us through our Contact page.",
    ],
  },
]

export default function PrivacyPolicyPage() {
  return (
    <main className="bg-background px-4 py-16">
      <article className="mx-auto max-w-3xl">
        {/* Back link */}
        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>

        {/* Header */}
        <header className="mb-10 animate-fade-in-up">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
              <Shield className="h-5 w-5 text-primary" />
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl text-balance">
              Privacy Policy
            </h1>
          </div>
          <p className="text-base leading-relaxed text-muted-foreground text-pretty">
            Your privacy matters to us. This policy explains what information we
            collect, how we use it, and the choices you have regarding your
            personal data on EduNova India.
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            Last updated: 1 March 2026
          </p>
        </header>

        {/* Sections */}
        <div className="flex flex-col gap-8 animate-fade-in-up animation-delay-100">
          {sections.map((section) => (
            <section key={section.title} className="flex flex-col gap-3">
              <h2 className="text-lg font-bold text-foreground">
                {section.title}
              </h2>
              <div className="flex flex-col gap-2">
                {section.content.map((paragraph, i) => (
                  <p
                    key={i}
                    className="text-sm leading-relaxed text-muted-foreground"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>

        {/* Footer note */}
        <footer className="mt-12 rounded-2xl border border-border bg-card p-6 text-center animate-fade-in-up animation-delay-200">
          <p className="text-sm text-muted-foreground">
            By using EduNova India, you agree to this Privacy Policy. We may
            update it from time to time and will notify you of significant
            changes.
          </p>
        </footer>
      </article>
    </main>
  )
}
