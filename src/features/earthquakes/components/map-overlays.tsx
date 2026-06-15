import { AlertTriangle, Loader2, SearchX } from 'lucide-react'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

export function StatusPill({ label }: { label: string }) {
  return (
    <div className="pointer-events-none absolute left-1/2 top-4 z-10 -translate-x-1/2">
      <div className="flex items-center gap-2 rounded-full border border-border bg-card/95 px-4 py-2 text-sm font-medium shadow-md backdrop-blur-sm">
        <Loader2 className="size-4 animate-spin text-primary" aria-hidden />
        {label}
      </div>
    </div>
  )
}

export function EmptyState() {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center p-4">
      <Card className="pointer-events-auto flex max-w-sm flex-col items-center gap-2 p-6 text-center">
        <SearchX className="size-8 text-muted-foreground" aria-hidden />
        <h2 className="font-display text-xl">No earthquakes found</h2>
        <p className="text-sm text-muted-foreground">
          No events match these filters. Try widening the date range or lowering
          the minimum magnitude.
        </p>
      </Card>
    </div>
  )
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string
  onRetry: () => void
}) {
  return (
    <div className="absolute inset-0 z-10 grid place-items-center p-4">
      <Alert variant="destructive" className="max-w-md bg-card">
        <AlertTriangle className="size-4" aria-hidden />
        <AlertTitle>Couldn’t load earthquakes</AlertTitle>
        <AlertDescription className="flex flex-col items-start gap-3">
          <span>{message}</span>
          <Button size="sm" variant="outline" onClick={onRetry}>
            Try again
          </Button>
        </AlertDescription>
      </Alert>
    </div>
  )
}

export function TruncatedBanner() {
  return (
    <div className="absolute inset-x-0 top-0 z-10 flex justify-center p-3">
      <div className="flex items-center gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 shadow-sm">
        <AlertTriangle className="size-4 shrink-0" aria-hidden />
        Showing the 10,000 most recent events — narrow your filters to see them all.
      </div>
    </div>
  )
}
