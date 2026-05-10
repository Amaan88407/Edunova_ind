interface BookingLegendProps {
  className?: string
}

function Dot({ className = "" }: { className?: string }) {
  return <span className={`inline-block h-1.5 w-1.5 rounded-full ${className}`} />
}

export function BookingLegend({ className = "" }: BookingLegendProps) {
  const base = "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium"
  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`.trim()}>
      <span className={`${base} border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/40 dark:bg-sky-950/30 dark:text-sky-300`}><Dot className="bg-sky-500" />Online</span>
      <span className={`${base} border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-300`}><Dot className="bg-emerald-500" />Offline</span>
      <span className={`${base} border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-300`}><Dot className="bg-amber-500" />Pending</span>
      <span className={`${base} border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-300`}><Dot className="bg-emerald-500" />Accepted</span>
      <span className={`${base} border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/40 dark:bg-sky-950/30 dark:text-sky-300`}><Dot className="bg-sky-500" />Completed</span>
      <span className={`${base} border-border bg-muted/50 text-muted-foreground`}><Dot className="bg-zinc-400" />Cancelled / Rejected</span>
    </div>
  )
}

