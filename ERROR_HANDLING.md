# Error Handling System

This app now has a comprehensive error handling system with automatic error boundaries, toast notifications, and API error wrapping.

## Components

### 1. ErrorBoundary Component
Catches React rendering errors and displays a user-friendly fallback UI.

**Where it's used:**
- Wraps the entire app in `components/client-layout.tsx`

**Features:**
- Displays error message and stack trace (dev-friendly)
- Provides "Reload Page" and "Go Back" buttons
- Dark mode support
- Styled with Tailwind CSS

**Example:**
```tsx
// Already wrapped in <ClientLayout>, so all routes protected
export function SomeFeature() {
  const [data, setData] = useState(null)
  // If this throws, ErrorBoundary will catch it
  return <div>{data.property}</div>
}
```

### 2. useSafeFetch Hook
Wraps fetch calls with automatic error handling and toast notifications.

**Features:**
- Automatic response validation
- JSON parsing with fallback
- Toast notifications on error
- Type-safe responses
- Handles different HTTP status codes

**Usage:**
```tsx
'use client'
import { useSafeFetch } from '@/hooks/use-safe-fetch'

export function MyComponent() {
  const { safeFetch } = useSafeFetch()
  
  async function loadTutors() {
    const { data, error } = await safeFetch<Tutor[]>(
      '/api/tutors',
      undefined,
      { errorMessage: 'Failed to load tutors' }
    )
    
    if (error) {
      // Error toast already shown automatically
      return
    }
    
    console.log('Tutors:', data)
  }
}
```

### 3. useApiError Hook
Lower-level error handler for manual try/catch blocks.

**Features:**
- Detailed error classification (network, auth, validation, server, etc.)
- HTTP status code handling
- Automatic toast notifications
- Returns structured error object

**Usage:**
```tsx
'use client'
import { useApiError } from '@/hooks/use-api-error'

export function MyComponent() {
  const { handleError } = useApiError()
  
  async function submitForm() {
    try {
      const response = await fetch('/api/submit', { method: 'POST' })
      if (!response.ok) {
        throw new Error(`Error: ${response.status}`)
      }
    } catch (error) {
      const apiError = handleError(error, 'Failed to submit form')
      // Toast notification already shown
      // apiError contains: { code, message, status, details }
    }
  }
}
```

### 4. Error Utilities
Helper functions for error handling in non-component contexts.

**Available functions:**
- `createErrorMessage(error, fallback?)` - Extract readable message from error
- `logErrorSilently(namespace, error)` - Log without throwing
- `retryFetch(fn, maxRetries, delayMs)` - Retry with exponential backoff

**Usage:**
```tsx
import { createErrorMessage, retryFetch } from '@/lib/error-utils'

// Extract message
const msg = createErrorMessage(error)

// Retry failed request
const result = await retryFetch(
  () => fetch('/api/data'),
  3,  // max retries
  1000  // initial delay ms
)
```

## Error Handling Patterns

### Pattern 1: Simple Component with useSafeFetch
```tsx
'use client'
import { useEffect, useState } from 'react'
import { useSafeFetch } from '@/hooks/use-safe-fetch'

export function TutorList() {
  const [tutors, setTutors] = useState([])
  const [loading, setLoading] = useState(true)
  const { safeFetch } = useSafeFetch()

  useEffect(() => {
    loadTutors()
  }, [])

  async function loadTutors() {
    setLoading(true)
    const { data, error } = await safeFetch<Tutor[]>('/api/tutors')
    
    if (!error) {
      setTutors(data || [])
    }
    setLoading(false)
  }

  if (loading) return <div>Loading...</div>
  if (!tutors.length) return <div>No tutors found</div>
  
  return (
    <ul>
      {tutors.map(t => <li key={t.id}>{t.name}</li>)}
    </ul>
  )
}
```

### Pattern 2: Form with useApiError
```tsx
'use client'
import { useState } from 'react'
import { useApiError } from '@/hooks/use-api-error'

export function VerifyForm() {
  const [email, setEmail] = useState('')
  const { handleError } = useApiError()

  async function handleSubmit() {
    try {
      const res = await fetch('/api/verify', {
        method: 'POST',
        body: JSON.stringify({ email })
      })
      
      if (!res.ok) throw new Error('Verification failed')
      const result = await res.json()
      // Success! User gets implicit success feedback
      
    } catch (error) {
      handleError(error, 'Failed to verify email')
      // Toast shown automatically
    }
  }

  return (
    <form onSubmit={e => { e.preventDefault(); handleSubmit() }}>
      <input value={email} onChange={e => setEmail(e.target.value)} />
      <button type="submit">Verify</button>
    </form>
  )
}
```

## Status Codes

The error handling automatically categorizes HTTP status codes:

- **401/403** - Auth errors → Marked as `destructive` toast
- **404** - Not found → Friendly "Resource not found" message
- **400** - Validation → Says "Check your input"
- **429** - Rate limited → "Try again later"
- **5xx** - Server errors → "Server error, try again later"

## Best Practices

1. **Use useSafeFetch for data fetching** - Most common pattern, least boilerplate
2. **Use useApiError for complex logic** - When you need error details/retry logic
3. **Let ErrorBoundary catch bugs** - Don't try to handle React render errors manually
4. **Show success toasts sparingly** - Use `showSuccess: true` for important operations only
5. **Add context to error messages** - "Failed to book session" better than "Request failed"

## Migration Guide

To add error handling to existing components:

### Before:
```tsx
const res = await fetch('/api/tutors')
const data = await res.json()
setTutors(data)  // Silent failure if error
```

### After:
```tsx
const { safeFetch } = useSafeFetch()
const { data, error } = await safeFetch('/api/tutors')
if (!error) setTutors(data || [])
```

That's it! User gets automatic error feedback.
