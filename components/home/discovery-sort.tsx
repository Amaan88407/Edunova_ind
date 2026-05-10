"use client"

import { ArrowUpDown, Star, IndianRupee, Clock, Sparkles } from "lucide-react"

export type SortOption = 
  | "relevance"
  | "top-rated"
  | "price-low"
  | "price-high"
  | "most-experienced"
  | "newest"

interface DiscoverySortProps {
  value: SortOption
  onChange: (value: SortOption) => void
}

const SORT_OPTIONS: { value: SortOption; label: string; icon: React.ElementType }[] = [
  { value: "relevance", label: "Relevance", icon: Sparkles },
  { value: "top-rated", label: "Top Rated", icon: Star },
  { value: "price-low", label: "Lowest Price", icon: IndianRupee },
  { value: "price-high", label: "Highest Price", icon: IndianRupee },
  { value: "most-experienced", label: "Most Experienced", icon: Clock },
  { value: "newest", label: "Newest Profiles", icon: Sparkles },
]

export function DiscoverySort({ value, onChange }: DiscoverySortProps) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <ArrowUpDown className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Sort by:</span>
      </div>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as SortOption)}
        className="rounded-lg border border-input bg-background px-3 py-1.5 text-xs font-medium text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-ring/20"
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}
