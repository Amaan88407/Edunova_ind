"use client"

import { useEffect, useRef, useState } from "react"

interface AnimatedCounterProps {
  value: number
  durationMs?: number
}

export function AnimatedCounter({ value, durationMs = 800 }: AnimatedCounterProps) {
  const [displayValue, setDisplayValue] = useState(0)
  const previousValueRef = useRef(0)

  useEffect(() => {
    const start = previousValueRef.current
    const end = value
    if (start === end) return

    const diff = end - start
    const startTime = performance.now()

    let frameId: number

    const tick = (now: number) => {
      const elapsed = now - startTime
      const progress = Math.min(1, elapsed / durationMs)
      const eased = 1 - Math.pow(1 - progress, 3)
      const current = Math.round(start + diff * eased)
      setDisplayValue(current)
      if (progress < 1) {
        frameId = requestAnimationFrame(tick)
      } else {
        previousValueRef.current = end
      }
    }

    frameId = requestAnimationFrame(tick)

    return () => cancelAnimationFrame(frameId)
  }, [value, durationMs])

  return <span>{displayValue.toLocaleString("en-IN")}</span>
}

