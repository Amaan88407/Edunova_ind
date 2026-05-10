"use client"

import { useState, useEffect, useRef } from "react"
import { Search, X } from "lucide-react"

interface DiscoverySearchProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  tutors: any[]
}

export function DiscoverySearch({ value, onChange, placeholder = "Search skills, providers, or categories...", tutors = [] }: DiscoverySearchProps) {
  const [isFocused, setIsFocused] = useState(false)
  const [suggestions, setSuggestions] = useState<string[]>([])
  const inputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  // Generate suggestions based on input
  useEffect(() => {
    if (!value.trim() || !isFocused) {
      setSuggestions([])
      return
    }

    const searchLower = value.toLowerCase()
    const suggestionSet = new Set<string>()

    // Search through provider names
    tutors.forEach((tutor) => {
      if (tutor.name.toLowerCase().includes(searchLower)) {
        suggestionSet.add(tutor.name)
      }
    })

    // Search through skills/subjects
    tutors.forEach((tutor) => {
      (tutor.subjects || []).forEach((subject: string) => {
        if (subject.toLowerCase().includes(searchLower)) {
          suggestionSet.add(subject)
        }
      })
    })

    // Search through cities
    tutors.forEach((tutor) => {
      if (tutor.city.toLowerCase().includes(searchLower)) {
        suggestionSet.add(tutor.city)
      }
    })

    setSuggestions(Array.from(suggestionSet).slice(0, 6))
  }, [value, isFocused])

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsFocused(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const handleSuggestionClick = (suggestion: string) => {
    onChange(suggestion)
    setIsFocused(false)
    inputRef.current?.blur()
  }

  const handleClear = () => {
    onChange("")
    inputRef.current?.focus()
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <div className={`relative flex items-center rounded-xl border bg-background transition-all ${
        isFocused ? "border-primary ring-2 ring-ring/20" : "border-input"
      }`}>
        <Search className="ml-4 h-5 w-5 shrink-0 text-muted-foreground" />
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setIsFocused(true)}
          placeholder={placeholder}
          className="w-full bg-transparent px-3 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none"
        />
        {value && (
          <button
            type="button"
            onClick={handleClear}
            className="mr-3 flex h-6 w-6 items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors hover:bg-muted/80"
            aria-label="Clear search"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Suggestions dropdown */}
      {isFocused && suggestions.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-xl border border-border bg-card shadow-lg">
          <ul className="py-1">
            {suggestions.map((suggestion, index) => (
              <li key={`${suggestion}-${index}`}>
                <button
                  type="button"
                  onClick={() => handleSuggestionClick(suggestion)}
                  className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-foreground transition-colors hover:bg-muted"
                >
                  <Search className="h-4 w-4 text-muted-foreground" />
                  {suggestion}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
