"use client"

import { Users, MapPin, Heart, ShieldCheck } from "lucide-react"
import { useStats } from "./use-stats"
import { AnimatedCounter } from "@/components/ui/animated-counter"

const items = [
  {
    icon: Users,
    label: "Verified Providers",
    key: "verifiedTutors" as const,
  },
  {
    icon: MapPin,
    label: "Cities Covered",
    key: "citiesCovered" as const,
  },
  {
    icon: Heart,
    label: "Happy Clients",
    key: "totalParents" as const,
  },
  {
    icon: ShieldCheck,
    label: "Bookings Completed",
    key: "bookingsCompleted" as const,
  },
]

export function StatsSection() {
  const { stats } = useStats()

  return (
    <section className="border-b border-border bg-card px-4 py-12 md:py-14">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 sm:grid-cols-4 md:gap-8">
        {items.map((item, i) => {
          const value =
            item.key === "verifiedTutors"
              ? stats?.verifiedTutors ?? 0
              : item.key === "citiesCovered"
                ? stats?.citiesCovered ?? 0
                : item.key === "totalParents"
                  ? stats?.totalParents ?? 0
                  : stats?.bookingsCompleted ?? 0

          return (
            <div
              key={item.label}
              className={`flex flex-col items-center gap-2 text-center md:gap-3 animate-fade-in-up animation-delay-${(i + 1) * 100}`}
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 md:h-12 md:w-12">
                <item.icon className="h-5 w-5 text-primary md:h-6 md:w-6" />
              </div>
              <div className="text-2xl font-bold text-foreground md:text-3xl">
                <AnimatedCounter value={value} />
              </div>
              <div className="text-xs font-medium text-muted-foreground md:text-sm">
                {item.label}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

