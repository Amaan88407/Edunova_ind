"use client"

import { useState, useEffect } from "react"
import { Star, Quote, ChevronLeft, ChevronRight, Loader2, MessageSquare } from "lucide-react"
import { supabase } from "@/lib/supabase"

interface Testimonial {
  name: string
  role: string
  quote: string
  rating: number
}

export function TestimonialsSection() {
  const [activeIndex, setActiveIndex] = useState(0)
  const [testimonials, setTestimonials] = useState<Testimonial[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchReviews = async () => {
      setIsLoading(true)
      // fetch reviews + parent profile (to get name and city)
      const { data, error } = await supabase
        .from("reviews")
        .select(`
          rating,
          comment,
          profiles:parent_id(name, city)
        `)
        .not("comment", "is", null)
        .order("created_at", { ascending: false })
        .limit(10) // get latest 10 review testimonials

      if (data && !error) {
        const parsed = data.map((r: any) => ({
          name: r.profiles?.name || "Student / Learner",
          role: `Student / Learner${r.profiles?.city ? `, ${r.profiles.city}` : ""}`,
          quote: r.comment || "",
          rating: r.rating || 5,
        }))
        // Filter out empty quotes
        setTestimonials(parsed.filter(r => r.quote.trim().length > 0))
      }
      setIsLoading(false)
    }

    fetchReviews()
  }, [])

  // Show 3 cards at a time on desktop, 1 on mobile
  const visibleCount = 3
  const maxIndex = Math.max(0, testimonials.length - 1)

  const goNext = () => {
    if (testimonials.length === 0) return
    setActiveIndex((prev) => (prev >= maxIndex ? 0 : prev + 1))
  }

  const goPrev = () => {
    if (testimonials.length === 0) return
    setActiveIndex((prev) => (prev <= 0 ? maxIndex : prev - 1))
  }

  // Get visible testimonials (wrapping around)
  const getVisible = () => {
    if (testimonials.length === 0) return []
    const items = []
    for (let i = 0; i < visibleCount; i++) {
      if (testimonials.length > 0) {
         items.push(testimonials[(activeIndex + i) % testimonials.length])
      }
    }
    return items
  }

  const visible = getVisible()

  return (
    <section id="testimonials" className="bg-card px-4 py-20">
      <div className="mx-auto max-w-6xl">
        <div className="mb-12 text-center">
          <h2 className="text-balance text-3xl font-bold text-foreground md:text-4xl animate-fade-in-up">
            Trusted by Thousands of Clients
          </h2>
          <p className="mt-3 text-muted-foreground animate-fade-in-up animation-delay-100">
            See what clients across India are saying about EduNova
          </p>
        </div>

        {isLoading ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground opacity-50" />
          </div>
        ) : testimonials.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl border border-border bg-background shadow-sm">
            <MessageSquare className="h-10 w-10 text-muted-foreground mb-4 opacity-50" />
            <p className="text-lg font-medium text-foreground">Real reviews from parents will appear here</p>
            <p className="text-sm text-muted-foreground mt-2 max-w-sm">
              Once tutoring sessions begin and parents leave feedback on their experiences, genuine testimonials will populate this section.
            </p>
          </div>
        ) : (
          <>
            {/* Carousel Controls */}
            <div className="mb-6 flex items-center justify-end gap-2">
              <button
                onClick={goPrev}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-background text-muted-foreground shadow-sm transition-all hover:bg-accent hover:text-foreground active:scale-95"
                aria-label="Previous testimonials"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                onClick={goNext}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-background text-muted-foreground shadow-sm transition-all hover:bg-accent hover:text-foreground active:scale-95"
                aria-label="Next testimonials"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>

            {/* Desktop: 3 cards */}
            <div className="hidden gap-6 md:grid md:grid-cols-3">
              {visible.map((t, idx) => (
                <TestimonialCard key={`${t.name}-${idx}`} testimonial={t} />
              ))}
            </div>

            {/* Mobile: Single card with swipe dots */}
            <div className="md:hidden">
              <TestimonialCard testimonial={testimonials[activeIndex]} />
              <div className="mt-6 flex items-center justify-center gap-2">
                {testimonials.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveIndex(i)}
                    className={`h-2 rounded-full transition-all ${
                      i === activeIndex
                        ? "w-6 bg-primary"
                        : "w-2 bg-muted-foreground/30 hover:bg-muted-foreground/50"
                    }`}
                    aria-label={`Go to testimonial ${i + 1}`}
                  />
                ))}
              </div>
            </div>

            {/* Dot Indicators (Desktop) */}
            <div className="mt-8 hidden items-center justify-center gap-2 md:flex">
              {testimonials.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setActiveIndex(i)}
                  className={`h-2 rounded-full transition-all ${
                    i === activeIndex
                      ? "w-6 bg-primary"
                      : "w-2 bg-muted-foreground/30 hover:bg-muted-foreground/50"
                  }`}
                  aria-label={`Go to testimonial group starting at ${i + 1}`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  )
}

function TestimonialCard({
  testimonial,
}: {
  testimonial: Testimonial
}) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border bg-background p-6 shadow-sm transition-all hover:shadow-md">
      <Quote className="h-8 w-8 text-primary/20" />
      <p className="flex-1 text-sm leading-relaxed text-muted-foreground">
        {`"${testimonial.quote}"`}
      </p>
      <div className="flex items-center gap-1">
        {Array.from({ length: testimonial.rating }).map((_, j) => (
          <Star
            key={j}
            className="h-4 w-4 fill-yellow-400 text-yellow-400"
          />
        ))}
      </div>
      <div className="border-t border-border pt-4">
        <p className="text-sm font-semibold text-foreground">
          {testimonial.name}
        </p>
        <p className="text-xs text-muted-foreground">{testimonial.role}</p>
      </div>
    </div>
  )
}
