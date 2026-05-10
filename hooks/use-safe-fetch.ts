import { useToast } from '@/hooks/use-toast'
import { useCallback } from 'react'

/**
 * Wraps a fetch call with automatic error handling and toast notifications.
 * 
 * Usage:
 * const { safeFetch } = useSafeFetch()
 * const data = await safeFetch('/api/tutors')
 */
export function useSafeFetch() {
  const { toast } = useToast()

  const safeFetch = useCallback(
    async <T,>(
      input: string | Request,
      init?: RequestInit,
      options?: {
        successMessage?: string
        errorMessage?: string
        showSuccess?: boolean
      }
    ): Promise<{ data: T | null; error: string | null; status?: number }> => {
      try {
        const response = await fetch(input, init)

        if (!response.ok) {
          let errorMsg = options?.errorMessage || `Request failed with status ${response.status}`

          try {
            const errorBody = await response.json()
            errorMsg = errorBody.error || errorBody.message || errorMsg
          } catch {
            // Response wasn't JSON, use default message
          }

          toast({
            title: 'Error',
            description: errorMsg,
            variant: response.status === 401 || response.status === 403 ? 'destructive' : 'default',
          })

          return { data: null, error: errorMsg, status: response.status }
        }

        const data = await response.json()

        if (options?.showSuccess && options?.successMessage) {
          toast({
            title: 'Success',
            description: options.successMessage,
            variant: 'default',
          })
        }

        return { data, error: null, status: response.status }
      } catch (error) {
        const errorMsg =
          error instanceof Error ? error.message : options?.errorMessage || 'Network error occurred'

        toast({
          title: 'Error',
          description: errorMsg,
          variant: 'destructive',
        })

        console.error('[SafeFetch Error]', error)
        return { data: null, error: errorMsg }
      }
    },
    [toast]
  )

  return { safeFetch }
}
