"use client"

import { useEffect, useState } from "react"

export interface Stats {
  verifiedTutors: number
  totalParents: number
  citiesCovered: number
  bookingsCompleted: number
  source: string
}

export function useStats(pollIntervalMs: number = 60000) {
  const [stats, setStats] = useState<Stats | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    let intervalId: NodeJS.Timeout | null = null

    const fetchStats = async () => {
      try {
        const res = await fetch("/api/stats", { cache: "no-store" })
        if (!res.ok) {
          throw new Error(`Failed to load stats: ${res.status}`)
        }
        const json = await res.json()
        if (cancelled) return
        setStats({
          verifiedTutors: Number(json.verified_tutors ?? 0),
          totalParents: Number(json.total_parents ?? 0),
          citiesCovered: Number(json.cities_covered ?? 0),
          bookingsCompleted: Number(json.bookings_completed ?? 0),
          source: typeof json.source === "string" ? json.source : "unknown",
        })
        setError(null)
      } catch (err) {
        if (cancelled) return
        setError(err instanceof Error ? err.message : "Unknown error")
      }
    }

    fetchStats()

    if (pollIntervalMs > 0) {
      intervalId = setInterval(fetchStats, pollIntervalMs)
    }

    return () => {
      cancelled = true
      if (intervalId) clearInterval(intervalId)
    }
  }, [pollIntervalMs])

  return { stats, error }
}

