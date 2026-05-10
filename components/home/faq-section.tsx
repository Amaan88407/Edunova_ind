"use client"

import { useState } from "react"
import { ChevronDown } from "lucide-react"

const faqs = [
  {
    question: "How are providers verified on EduNova?",
    answer:
      "Every provider on EduNova goes through a thorough verification process including ID verification, qualification checks, and background screening. Only providers who meet our quality standards are listed on the platform.",
  },
  {
    question: "How do I book a service?",
    answer:
      "Simply browse our provider listings, filter by skill, category, and city, then click 'View Profile' on a provider you like. You can reach out via WhatsApp or book directly through the platform.",
  },
  {
    question: "What skills and services are available?",
    answer:
      "We cover a wide range of skills and services including academics, music, sports, tech, languages, and more. Providers are available for all age groups and skill levels.",
  },
  {
    question: "Can I get a free trial session?",
    answer:
      "Many providers on EduNova offer a free or discounted trial session so you can evaluate before committing. Check individual provider profiles for trial availability.",
  },
  {
    question: "Is online service available?",
    answer:
      "Yes, many of our providers offer both online and offline sessions. You can filter providers by mode to find the option that works best for you.",
  },
]

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  return (
    <section id="faq" className="bg-background px-4 py-20">
      <div className="mx-auto max-w-3xl">
        <div className="mb-12 text-center">
          <h2 className="text-balance text-3xl font-bold text-foreground md:text-4xl animate-fade-in-up">
            Frequently Asked Questions
          </h2>
          <p className="mt-3 text-muted-foreground animate-fade-in-up animation-delay-100">
            Everything you need to know about EduNova
          </p>
        </div>

        <div className="flex flex-col gap-3">
          {faqs.map((faq, i) => {
            const isOpen = openIndex === i
            return (
              <div
                key={i}
                className="rounded-2xl border border-border bg-card shadow-sm transition-all hover:shadow-none"
              >
                <button
                  onClick={() => setOpenIndex(isOpen ? null : i)}
                  className="flex w-full items-center justify-between px-6 py-5 text-left"
                  aria-expanded={isOpen}
                >
                  <span className="pr-4 text-sm font-semibold text-foreground md:text-base">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                <div
                  className={`grid transition-all duration-200 ease-in-out ${
                    isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className="overflow-hidden">
                    <p className="px-6 pb-5 text-sm leading-relaxed text-muted-foreground">
                      {faq.answer}
                    </p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
