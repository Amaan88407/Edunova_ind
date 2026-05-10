/**
 * Error handling utilities for consistent error management across the app.
 * 
 * Usage examples:
 * 
 * 1. In components fetching data:
 *    const { safeFetch } = useSafeFetch()
 *    const { data, error } = await safeFetch('/api/tutors')
 * 
 * 2. With try/catch:
 *    const { handleError } = useApiError()
 *    try {
 *      const res = await fetch('/api/tutors')
 *    } catch (err) {
 *      handleError(err, 'Failed to load tutors')
 *    }
 */

export function createErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (error instanceof Error) {
    return error.message
  }
  if (typeof error === 'string') {
    return error
  }
  if (typeof error === 'object' && error !== null && 'message' in error) {
    return String((error as any).message)
  }
  return fallback
}

/**
 * Logs errors without throwing (useful for non-critical failures)
 */
export function logErrorSilently(namespace: string, error: unknown) {
  const message = createErrorMessage(error)
  console.warn(`[${namespace}]`, message, error)
}

/**
 * Retry a failed request with exponential backoff
 */
export async function retryFetch<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  delayMs = 1000
): Promise<T> {
  let lastError: Error | null = null

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error))

      if (attempt < maxRetries) {
        const delay = delayMs * Math.pow(2, attempt - 1)
        await new Promise(resolve => setTimeout(resolve, delay))
      }
    }
  }

  throw lastError
}
