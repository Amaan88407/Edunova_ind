import type { Metadata } from "next"
import Link from "next/link"
import { FileText, ArrowLeft } from "lucide-react"

export const metadata: Metadata = {
  title: "Terms of Use",
  description:
    "Read the Terms of Use for EduNova India. Understand your rights and responsibilities when using our platform to find or offer tutoring services.",
}

const sections = [
  {
    title: "1. Acceptance of Terms",
    content: [
      "By accessing or using the EduNova India platform, you agree to be bound by these Terms of Use. If you do not agree to these terms, you should not use the platform.",
      "We reserve the right to update these terms at any time. Continued use of the platform after changes are posted constitutes acceptance of the revised terms.",
    ],
  },
  {
    title: "2. Use of the Platform",
    content: [
      "EduNova India provides a marketplace connecting parents seeking tutoring services with qualified teachers. The platform serves two primary user roles:",
      "Parents: Can search for tutors, view profiles, book sessions, and manage their child's tutoring needs.",
      "Teachers: Can create a profile, list their qualifications and subjects, set pricing, and connect with prospective students and parents.",
      "You agree to use the platform only for its intended educational purpose and not for any unlawful, fraudulent, or harmful activities.",
    ],
  },
  {
    title: "3. Accounts & Responsibilities",
    content: [
      "You must provide accurate and complete information when creating an account. You are responsible for maintaining the confidentiality of your login credentials.",
      "Teachers must provide truthful information about their qualifications, experience, and identity. Submitting false or misleading information may result in account suspension or removal.",
      "Parents are responsible for verifying that a tutor meets their specific requirements before engaging their services. While we display verification badges, we encourage parents to exercise their own judgment.",
      "You agree not to share your account access with others or create multiple accounts for the same individual.",
    ],
  },
  {
    title: "4. Teacher Verification",
    content: [
      "EduNova India offers a voluntary verification process for teachers. Verified teachers receive a trust badge on their profile after submitting valid identification and qualification documents.",
      "Verification indicates that the teacher's identity and credentials have been reviewed by our team. It does not constitute a guarantee of teaching quality, and parents should use their own discretion.",
    ],
  },
  {
    title: "5. Content & Conduct Rules",
    content: [
      "Users must not post, upload, or transmit any content that is offensive, defamatory, discriminatory, or infringes on the intellectual property rights of others.",
      "Teacher profiles, reviews, and any user-generated content must be respectful and professional. We reserve the right to remove content that violates these guidelines without notice.",
      "Harassment, spam, impersonation, or any behavior that disrupts the experience of other users is strictly prohibited.",
    ],
  },
  {
    title: "6. Payment & Refund Policy",
    content: [
      "Teacher subscription plans are processed through Razorpay. By purchasing a plan, you agree to Razorpay's terms of service in addition to ours.",
      "Please note that the platform may currently operate in Razorpay test mode during development. In test mode, no real charges are made. We will clearly indicate when the platform transitions to production payments.",
      "Subscription fees are non-refundable once a billing cycle has begun, except where required by applicable law or at our sole discretion.",
      "Tutoring session fees are arranged directly between parents and teachers. EduNova India is not a party to these transactions and does not guarantee refunds for individual sessions.",
    ],
  },
  {
    title: "7. Limitation of Liability",
    content: [
      "EduNova India acts as a platform connecting parents with teachers. We do not employ teachers and are not responsible for the quality, safety, or outcome of any tutoring sessions arranged through the platform.",
      "To the fullest extent permitted by law, EduNova India shall not be liable for any indirect, incidental, consequential, or punitive damages arising from your use of the platform.",
      "We make no warranties, express or implied, regarding the availability, accuracy, or reliability of the platform or its content.",
    ],
  },
  {
    title: "8. Intellectual Property",
    content: [
      "All content, trademarks, logos, and design elements on EduNova India are owned by or licensed to us and are protected by applicable intellectual property laws.",
      "You may not reproduce, distribute, or create derivative works from any part of the platform without our prior written consent.",
    ],
  },
  {
    title: "9. Termination",
    content: [
      "We reserve the right to suspend or terminate your account at any time if you violate these Terms of Use or engage in conduct that we deem harmful to the platform or its users.",
      "You may delete your account at any time through your profile settings. Upon deletion, your data will be handled in accordance with our Privacy Policy.",
    ],
  },
  {
    title: "10. Governing Law",
    content: [
      "These Terms of Use are governed by the laws of India. Any disputes arising from these terms shall be subject to the exclusive jurisdiction of the courts in Noida, Uttar Pradesh.",
    ],
  },
  {
    title: "11. Contact",
    content: [
      "If you have questions about these Terms of Use, please contact us:",
      "Email: support@edunovaindia.com",
      "Address: Sector 62, Noida, Uttar Pradesh 201301, India",
      "You may also reach us through our Contact page.",
    ],
  },
]

export default function TermsOfUsePage() {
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
              <FileText className="h-5 w-5 text-primary" />
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl text-balance">
              Terms of Use
            </h1>
          </div>
          <p className="text-base leading-relaxed text-muted-foreground text-pretty">
            Please read these terms carefully before using EduNova India. By
            creating an account or using our services, you agree to be bound by
            the following terms and conditions.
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
            By continuing to use EduNova India, you acknowledge that you have
            read and agree to these Terms of Use.
          </p>
        </footer>
      </article>
    </main>
  )
}
