"use client"

import { useState, useRef, useEffect } from "react"
import { ChevronDown } from "lucide-react"
import indianCities from "@/data/indianCities.json"

interface CityDropdownProps {
  value: string
  onChange: (city: string) => void
  id?: string
  placeholder?: string
  hasError?: boolean
}

export function CityDropdown({
  value,
  onChange,
  id,
  placeholder = "Select a city",
  hasError = false,
}: CityDropdownProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const ref = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const filtered = indianCities.filter((c: string) =>
    c.toLowerCase().includes(search.toLowerCase())
  )

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
        setSearch("")
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        id={id}
        onClick={() => {
          setOpen(!open)
          if (!open) {
            setTimeout(() => inputRef.current?.focus(), 50)
          }
        }}
        className={`flex w-full items-center justify-between rounded-xl border bg-background px-4 py-2.5 text-sm outline-none transition-colors ${hasError
            ? "border-destructive focus:border-destructive focus:ring-2 focus:ring-destructive/20"
            : "border-input focus:border-primary focus:ring-2 focus:ring-ring/20"
          } ${value ? "text-foreground" : "text-muted-foreground"}`}
      >
        <span className="truncate">{value || placeholder}</span>
        <ChevronDown
          className={`ml-2 h-4 w-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""
            }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 rounded-xl border border-border bg-card shadow-lg">
          <div className="p-2">
            <input
              ref={inputRef}
              type="text"
              placeholder="Type to search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-1 focus:ring-ring/20"
            />
          </div>
          <ul className="max-h-48 overflow-y-auto px-1 pb-1" role="listbox">
            {/* Clear option */}
            {!search && value && (
              <li>
                <button
                  type="button"
                  role="option"
                  onClick={() => {
                    onChange("")
                    setOpen(false)
                    setSearch("")
                  }}
                  className="flex w-full items-center rounded-lg px-3 py-2 text-left text-sm text-muted-foreground transition-colors hover:bg-accent"
                >
                  {placeholder}
                </button>
              </li>
            )}
            {filtered.length === 0 ? (
              <li className="px-3 py-2 text-sm text-muted-foreground">
                No cities found
              </li>
            ) : (
              filtered.map((c: string) => (
                <li key={c}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={value === c}
                    onClick={() => {
                      onChange(c)
                      setOpen(false)
                      setSearch("")
                    }}
                    className={`flex w-full items-center rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-accent ${value === c
                        ? "bg-primary/10 font-medium text-primary"
                        : "text-foreground"
                      }`}
                  >
                    {c}
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  )
}
