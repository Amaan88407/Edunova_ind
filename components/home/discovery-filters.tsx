"use client"

import { useState } from "react"
import {
  ChevronDown,
  X,
  Star,
  MapPin,
  IndianRupee,
  Wifi,
  WifiOff,
  SlidersHorizontal,
} from "lucide-react"
import { CityDropdown } from "@/components/city-dropdown"

export interface FilterState {
  priceRange: [number, number]
  minRating: number
  city: string
  mode: "all" | "online" | "offline" | "both"
}

interface DiscoveryFiltersProps {
  filters: FilterState
  onChange: (filters: FilterState) => void
  onClear: () => void
}

const PRICE_OPTIONS = [
  { label: "Any Price", min: 0, max: Infinity },
  { label: "Under 500/hr", min: 0, max: 500 },
  { label: "500 - 800/hr", min: 500, max: 800 },
  { label: "800 - 1000/hr", min: 800, max: 1000 },
  { label: "1000 - 1500/hr", min: 1000, max: 1500 },
  { label: "Above 1500/hr", min: 1500, max: Infinity },
]

const RATING_OPTIONS = [
  { label: "Any Rating", value: 0 },
  { label: "4.5+", value: 4.5 },
  { label: "4.0+", value: 4.0 },
  { label: "3.5+", value: 3.5 },
]

const MODE_OPTIONS = [
  { label: "All Modes", value: "all" as const, icon: null },
  { label: "Online", value: "online" as const, icon: Wifi },
  { label: "Offline", value: "offline" as const, icon: WifiOff },
  { label: "Both", value: "both" as const, icon: null },
]

export function DiscoveryFilters({ filters, onChange, onClear }: DiscoveryFiltersProps) {
  // Auto-expand when there are active filters
  const hasActiveFilters =
    filters.priceRange[0] > 0 ||
    filters.priceRange[1] < Infinity ||
    filters.minRating > 0 ||
    filters.city !== "" ||
    filters.mode !== "all"
    
  const [isExpanded, setIsExpanded] = useState(hasActiveFilters)

  const activeFilterCount = [
    filters.priceRange[0] > 0 || filters.priceRange[1] < Infinity,
    filters.minRating > 0,
    filters.city !== "",
    filters.mode !== "all",
  ].filter(Boolean).length

  const handlePriceChange = (min: number, max: number) => {
    onChange({ ...filters, priceRange: [min, max] })
  }

  const handleRatingChange = (rating: number) => {
    onChange({ ...filters, minRating: rating })
  }

  const handleCityChange = (city: string) => {
    onChange({ ...filters, city })
  }

  const handleModeChange = (mode: FilterState["mode"]) => {
    onChange({ ...filters, mode })
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      {/* Filter Toggle Button */}
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex w-full items-center justify-between gap-2 text-sm font-medium text-foreground"
      >
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
              {activeFilterCount}
            </span>
          )}
        </div>
        <ChevronDown
          className={`h-4 w-4 text-muted-foreground transition-transform ${
            isExpanded ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* Expanded Filters */}
      {isExpanded && (
        <div className="mt-4 space-y-4 border-t border-border pt-4">
          {/* Price Range */}
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <IndianRupee className="h-3.5 w-3.5" />
              Price Range
            </label>
            <div className="flex flex-wrap gap-2">
              {PRICE_OPTIONS.map((option) => {
                // Handle Infinity comparison properly
                const isActive =
                  filters.priceRange[0] === option.min &&
                  (filters.priceRange[1] === option.max || 
                   (filters.priceRange[1] === Infinity && option.max === Infinity))
                return (
                  <button
                    key={option.label}
                    type="button"
                    onClick={() => handlePriceChange(option.min, option.max)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground hover:bg-muted/80"
                    }`}
                  >
                    {option.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Rating */}
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Star className="h-3.5 w-3.5" />
              Minimum Rating
            </label>
            <div className="flex flex-wrap gap-2">
              {RATING_OPTIONS.map((option) => {
                const isActive = filters.minRating === option.value
                return (
                  <button
                    key={option.label}
                    type="button"
                    onClick={() => handleRatingChange(option.value)}
                    className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground hover:bg-muted/80"
                    }`}
                  >
                    {option.value > 0 && (
                      <Star className="h-3 w-3 fill-current" />
                    )}
                    {option.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* City */}
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <MapPin className="h-3.5 w-3.5" />
              Location
            </label>
            <CityDropdown
              value={filters.city}
              onChange={handleCityChange}
              placeholder="All Cities"
            />
          </div>

          {/* Mode */}
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Wifi className="h-3.5 w-3.5" />
              Online / Offline
            </label>
            <div className="flex flex-wrap gap-2">
              {MODE_OPTIONS.map((option) => {
                const isActive = filters.mode === option.value
                const Icon = option.icon
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleModeChange(option.value)}
                    className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground hover:bg-muted/80"
                    }`}
                  >
                    {Icon && <Icon className="h-3 w-3" />}
                    {option.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Clear Filters */}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClear}
              className="flex items-center gap-1.5 text-xs font-medium text-destructive hover:underline"
            >
              <X className="h-3.5 w-3.5" />
              Clear all filters
            </button>
          )}
        </div>
      )}
    </div>
  )
}
