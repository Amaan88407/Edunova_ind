'use client'

import { Component, ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background p-4">
          <div className="max-w-md w-full">
            <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg p-6">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-6 w-6 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h2 className="text-lg font-semibold text-red-900 dark:text-red-100">
                    Something went wrong
                  </h2>
                  <p className="text-sm text-red-700 dark:text-red-300 mt-2">
                    {this.state.error?.message || 'An unexpected error occurred'}
                  </p>
                  <details className="mt-3 text-xs text-red-600 dark:text-red-400 cursor-pointer">
                    <summary className="font-mono hover:underline">Details</summary>
                    <pre className="mt-2 overflow-auto bg-red-100 dark:bg-red-900 p-2 rounded text-xs whitespace-pre-wrap">
                      {this.state.error?.stack}
                    </pre>
                  </details>
                  <div className="flex gap-2 mt-4">
                    <Button
                      onClick={() => window.location.reload()}
                      variant="default"
                      size="sm"
                      className="bg-red-600 hover:bg-red-700"
                    >
                      Reload Page
                    </Button>
                    <Button
                      onClick={() => window.history.back()}
                      variant="outline"
                      size="sm"
                    >
                      Go Back
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
