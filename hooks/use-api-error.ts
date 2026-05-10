'use client'

import { useCallback } from 'react'
import { useToast } from '@/hooks/use-toast'

export type ApiErrorCode = 'network' | 'auth' | 'not_found' | 'validation' | 'server' | 'unknown'

export interface ApiError {
  code: ApiErrorCode
  message: string
  status?: number
  details?: unknown
}

export function useApiError() {
  const { toast } = useToast()

  const handleError = useCallback((error: unknown, defaultMessage = 'An error occurred'): ApiError => {
    let apiError: ApiError = {
      code: 'unknown',
      message: defaultMessage,
    }

    if (error instanceof Error) {
      // Network errors
      if (error.message.includes('fetch') || error.message.includes('network')) {
        apiError = {
          code: 'network',
          message: 'Network error. Please check your connection.',
          details: error.message,
        }
      } else {
        apiError = {
          code: 'unknown',
          message: error.message || defaultMessage,
          details: error,
        }
      }
    } else if (typeof error === 'object' && error !== null) {
      const err = error as Record<string, unknown>

      // HTTP Response errors
      if ('status' in err) {
        const status = err.status as number
        apiError.status = status

        switch (status) {
          case 401:
            apiError.code = 'auth'
            apiError.message = 'Session expired. Please log in again.'
            break
          case 403:
            apiError.code = 'auth'
            apiError.message = 'You do not have permission to perform this action.'
            break
          case 404:
            apiError.code = 'not_found'
            apiError.message = 'Resource not found.'
            break
          case 400:
            apiError.code = 'validation'
            const msg400 = typeof err.message === 'string' ? err.message : 'Invalid request. Please check your input.'
            apiError.message = msg400
            break
          case 429:
            apiError.code = 'server'
            apiError.message = 'Too many requests. Please try again later.'
            break
          case 500:
          case 502:
          case 503:
          case 504:
            apiError.code = 'server'
            apiError.message = 'Server error. Please try again later.'
            break
          default:
            apiError.code = 'unknown'
            const msgVal = typeof err.message === 'string' ? err.message : defaultMessage
            apiError.message = `Error (${status}): ${msgVal}`
        }
      }

      if ('message' in err && typeof err.message === 'string') {
        apiError.message = err.message
      }
      apiError.details = err
    }

    // Show toast notification
    const variant = apiError.code === 'auth' ? 'destructive' : 'default'
    toast({
      title: 'Error',
      description: apiError.message,
      variant,
    })

    console.error(`[API Error: ${apiError.code}]`, apiError)
    return apiError
  }, [toast])

  return { handleError }
}
