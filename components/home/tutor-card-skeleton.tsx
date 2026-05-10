"use client"

export function TutorCardSkeleton() {
  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-[0_8px_24px_rgba(0,0,0,0.08)]">
      {/* Image skeleton */}
      <div className="relative flex h-44 w-full items-center justify-center overflow-hidden bg-muted sm:h-52">
        <div className="h-24 w-24 rounded-2xl bg-background/40 animate-pulse" />
        <div className="absolute right-3 top-3 h-6 w-14 rounded-lg bg-card/80 shadow-sm animate-pulse" />
        <div className="absolute left-3 top-3 h-6 w-20 rounded-lg bg-primary/40 shadow-sm animate-pulse" />
        <div className="absolute bottom-3 right-3 h-8 w-8 rounded-full bg-card/80 shadow-sm animate-pulse" />
      </div>

      {/* Content skeleton */}
      <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <div className="h-4 w-32 rounded-md bg-muted animate-pulse" />
          <div className="h-4 w-4 rounded-full bg-muted animate-pulse" />
        </div>

        {/* Subject tags */}
        <div className="flex flex-wrap gap-1.5">
          <div className="h-6 w-16 rounded-lg bg-muted animate-pulse" />
          <div className="h-6 w-20 rounded-lg bg-muted animate-pulse" />
          <div className="h-6 w-14 rounded-lg bg-muted animate-pulse" />
        </div>

        {/* Details */}
        <div className="flex flex-col gap-1.5 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <div className="h-3.5 w-3.5 rounded-full bg-muted animate-pulse" />
            <div className="h-3 w-28 rounded-md bg-muted animate-pulse" />
          </div>
          <div className="flex items-center gap-2">
            <div className="h-3.5 w-3.5 rounded-full bg-muted animate-pulse" />
            <div className="h-3 w-20 rounded-md bg-muted animate-pulse" />
          </div>
          <div className="flex items-center gap-2">
            <div className="h-3.5 w-3.5 rounded-full bg-muted animate-pulse" />
            <div className="h-3 w-24 rounded-md bg-muted animate-pulse" />
          </div>
        </div>

        {/* Actions */}
        <div className="mt-auto pt-3">
          <div className="flex gap-2">
            <div className="h-10 flex-1 rounded-[10px] bg-muted animate-pulse" />
            <div className="h-10 w-10 rounded-[10px] bg-muted animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  )
}

