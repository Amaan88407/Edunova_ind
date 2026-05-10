"use client"

export function ProfileSkeleton() {
  return (
    <div className="bg-background px-4 py-10">
      <div className="mx-auto max-w-3xl space-y-8">
        <div className="h-4 w-32 rounded-md bg-muted animate-pulse" />

        <div className="rounded-2xl border border-border bg-card p-6 shadow-md sm:p-8">
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
            <div className="h-24 w-24 rounded-full bg-muted animate-pulse" />
            <div className="flex flex-1 flex-col gap-3">
              <div className="h-6 w-40 rounded-md bg-muted animate-pulse" />
              <div className="flex flex-wrap items-center gap-3">
                <div className="h-6 w-20 rounded-full bg-muted animate-pulse" />
                <div className="h-6 w-24 rounded-full bg-muted animate-pulse" />
              </div>
              <div className="h-4 w-32 rounded-md bg-muted animate-pulse" />
            </div>
            <div className="h-9 w-32 rounded-xl bg-muted animate-pulse" />
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <div className="h-4 w-40 rounded-md bg-muted animate-pulse" />
            <div className="h-4 w-10 rounded-md bg-muted animate-pulse" />
          </div>
          <div className="h-2 w-full rounded-full bg-muted animate-pulse" />
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <div className="mb-4 h-5 w-40 rounded-md bg-muted animate-pulse" />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="space-y-2">
                <div className="h-4 w-24 rounded-md bg-muted animate-pulse" />
                <div className="h-9 w-full rounded-xl bg-muted animate-pulse" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

