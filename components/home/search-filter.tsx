// This component is deprecated and replaced by the new discovery system
// Keeping for backwards compatibility - see discovery-search.tsx, discovery-filters.tsx, explore-skills.tsx
"use client"

import { useState } from "react"
import { Search } from "lucide-react"
import { subjects, classes } from "@/lib/data"
import { CityDropdown } from "@/components/city-dropdown"

interface SearchFilterProps {
  onFilter: (filters: { subject: string; classLevel: string; city: string }) => void
}

/**
 * @deprecated Use the new discovery system components instead:
 * - ExploreSkills for dynamic skill browsing
 * - DiscoverySearch for search functionality
 * - DiscoveryFilters for filtering
 * - DiscoverySort for sorting
 */
export function SearchFilter({ onFilter }: SearchFilterProps) {
  const [subject, setSubject] = useState("")
  const [classLevel, setClassLevel] = useState("")
  const [city, setCity] = useState("")

  const handleSearch = () => {
    onFilter({ subject, classLevel, city })
  }

  return (
    <section className="bg-background px-4 py-12">
      <div className="mx-auto max-w-6xl">
        <h2 className="mb-8 text-center text-2xl font-bold text-foreground">
          Find Your Ideal Provider
        </h2>
        <div className="rounded-2xl border border-border bg-card p-6 shadow-md">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="subject"
                className="text-sm font-medium text-muted-foreground"
              >
                Subject
              </label>
              <select
                id="subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-ring/20"
              >
                <option value="">All Subjects</option>
                {subjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="classLevel"
                className="text-sm font-medium text-muted-foreground"
              >
                Class
              </label>
              <select
                id="classLevel"
                value={classLevel}
                onChange={(e) => setClassLevel(e.target.value)}
                className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-ring/20"
              >
                <option value="">All Classes</option>
                {classes.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="city-filter"
                className="text-sm font-medium text-muted-foreground"
              >
                City
              </label>
              <CityDropdown
                id="city-filter"
                value={city}
                onChange={setCity}
                placeholder="All Cities"
              />
            </div>

            <div className="flex flex-col justify-end">
              <button
                onClick={handleSearch}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-md active:scale-[0.98]"
              >
                <Search className="h-4 w-4" />
                Search
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
