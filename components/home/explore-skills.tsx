"use client"

import { useMemo } from "react"
import { Tag } from "lucide-react"

interface TutorCategoriesProps {
  onCategorySelect: (category: string) => void
  selectedCategory?: string
  tutors: any[]
}

export function TutorCategories({ onCategorySelect, selectedCategory, tutors = [] }: TutorCategoriesProps) {
  // Dynamically extract all unique skills/categories from provider listings
  const dynamicCategories = useMemo(() => {
    const categoriesMap = new Map<string, number>()
    
    tutors.forEach((tutor) => {
      (tutor.subjects || []).forEach((subject: string) => {
        const normalized = subject.trim()
        categoriesMap.set(normalized, (categoriesMap.get(normalized) || 0) + 1)
      })
    })
    
    // Convert to array and sort by count (most popular first)
    return Array.from(categoriesMap.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([category, count]) => ({ category, count }))
  }, [])

  // Only show if there are categories
  if (dynamicCategories.length === 0) {
    return null
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Tag className="h-4 w-4" />
        <span>Popular Categories</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {/* All categories button */}
        <button
          type="button"
          onClick={() => onCategorySelect("")}
          className={`min-h-[44px] rounded-full px-4 py-2 text-sm font-medium transition-all hover:scale-105 active:scale-95 ${
            !selectedCategory
              ? "bg-primary text-primary-foreground shadow-md"
              : "bg-muted text-muted-foreground hover:bg-muted/80"
          }`}
        >
          All Tutors
        </button>
        {dynamicCategories.map(({ category, count }) => (
          <button
            key={category}
            type="button"
            onClick={() => onCategorySelect(category)}
            className={`min-h-[44px] rounded-full px-4 py-2 text-sm font-medium transition-all hover:scale-105 active:scale-95 ${
              selectedCategory === category
                ? "bg-primary text-primary-foreground shadow-md"
                : "bg-primary/10 text-primary hover:bg-primary/20"
            }`}
          >
            {category}
            <span className="ml-1.5 text-xs opacity-70">({count})</span>
          </button>
        ))}
      </div>
    </div>
  )
}

// Export with old name for backward compatibility
export { TutorCategories as ExploreSkills }
