import React, { Component, ErrorInfo, ReactNode } from 'react'
import { RotateCw, TriangleAlert } from 'lucide-react'
import { Button } from '../ui/Button'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
  errorInfo: ErrorInfo | null
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null
  }

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error }
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('ErrorBoundary caught an error:', error, errorInfo)
    this.setState({ errorInfo })
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <main className="relative h-screen overflow-y-auto bg-surface-bg text-content-primary select-text" aria-labelledby="error-screen-title">
          <div
            aria-hidden="true"
            className="window-titlebar-drag absolute select-none"
            style={{
              left: 'env(titlebar-area-x, 0px)',
              top: 'env(titlebar-area-y, 0px)',
              width: 'env(titlebar-area-width, 0px)',
              height: 'env(titlebar-area-height, 0px)'
            }}
          />
          <div className="mx-auto flex min-h-full w-full max-w-[44rem] flex-col justify-center gap-6 px-6 py-12">
            <header role="alert" className="space-y-3">
              <TriangleAlert aria-hidden="true" className="h-6 w-6 text-accent" />
              <h1 id="error-screen-title" className="text-2xl font-semibold tracking-tight">
                Ocorreu um erro na interface
              </h1>
              <p className="text-sm leading-relaxed text-content-secondary">
                Recarregue o aplicativo para tentar novamente.
              </p>
            </header>
            <section aria-labelledby="error-screen-details" className="space-y-2">
              <h2 id="error-screen-details" className="text-sm font-medium text-content-secondary">
                Detalhes técnicos
              </h2>
              <pre
                tabIndex={0}
                aria-labelledby="error-screen-details"
                className="max-h-[min(16rem,40vh)] min-h-28 overflow-auto whitespace-pre-wrap break-words rounded-sm border border-surface-border bg-surface-secondary p-4 font-mono text-xs leading-relaxed text-content-secondary focus-visible:outline-accent"
              >
                {this.state.error?.toString()}
                {this.state.errorInfo?.componentStack}
              </pre>
            </section>
            <div className="flex justify-end">
              <Button
                variant="primary"
                size="md"
                leftIcon={<RotateCw aria-hidden="true" className="h-4 w-4" />}
                onClick={() => window.location.reload()}
              >
                Recarregar aplicativo
              </Button>
            </div>
          </div>
        </main>
      )
    }

    return this.props.children
  }
}
