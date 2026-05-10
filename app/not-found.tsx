import Link from "next/link"
import { Home, ArrowLeft } from "lucide-react"

export default function NotFound() {
  return (
    <div className="flex min-h-[calc(100vh-60px)] items-center justify-center bg-background px-4 py-12">
      <div className="mx-auto max-w-md text-center animate-fade-in-up">
        <div className="text-8xl font-extrabold text-primary/20 md:text-9xl">404</div>
        <h1 className="mt-4 text-2xl font-bold text-foreground md:text-3xl">
          Page Not Found
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground md:text-base">
          The page you are looking for does not exist or has been moved. Let us help you find your way back.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-md active:scale-[0.98] sm:w-auto"
          >
            <Home className="h-4 w-4" />
            Go Home
          </Link>
          <Link
            href="/#tutors"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border px-6 py-3 text-sm font-semibold text-foreground transition-all hover:bg-accent active:scale-[0.98] sm:w-auto"
          >
            <ArrowLeft className="h-4 w-4" />
            Find Tutors
          </Link>
        </div>
      </div>
    </div>
  )
}
