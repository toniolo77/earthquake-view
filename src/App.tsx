import { useQueryClient } from '@tanstack/react-query'
import { SlidersHorizontal } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import type { EarthquakeQuery } from '@/features/earthquakes/api/types'
import { FilterPanel } from '@/features/earthquakes/components/filter-panel'
import {
  EmptyState,
  ErrorState,
  StatusPill,
  TruncatedBanner,
} from '@/features/earthquakes/components/map-overlays'
import { ResultsSummary } from '@/features/earthquakes/components/results-summary'
import { useEarthquakes } from '@/features/earthquakes/hooks/use-earthquakes'
import { cacheKey } from '@/features/earthquakes/lib/range'
import { defaultQuery } from '@/features/earthquakes/lib/validation'
import { queryEarthquakes } from '@/features/earthquakes/workers/worker-client'

const EarthquakeMap = lazy(() =>
  import('@/features/earthquakes/components/earthquake-map').then((m) => ({
    default: m.EarthquakeMap,
  })),
)

const EMPTY = { type: 'FeatureCollection' as const, features: [] }

export default function App() {
  const [query, setQuery] = useState<EarthquakeQuery>(() => defaultQuery())
  const [sheetOpen, setSheetOpen] = useState(false)
  const queryClient = useQueryClient()

  const { data, error, isFetching, isPending, refetch } = useEarthquakes(query)

  const handleSubmit = (next: EarthquakeQuery) => {
    setQuery(next)
    setSheetOpen(false)
  }

  // force refresh
  const handleRefresh = async () => {
    const fresh = await queryEarthquakes(query, { forceRefresh: true })
    queryClient.setQueryData(['earthquakes', cacheKey(query)], fresh)
  }

  const loading = isPending || isFetching
  const showEmpty = !!data && data.count === 0 && !loading
  const collection = data?.collection ?? EMPTY
  const bbox = data?.bbox ?? null

  const panel = (
    <FilterPanel
      query={query}
      result={data}
      pending={loading}
      onSubmit={handleSubmit}
      onRefresh={handleRefresh}
    />
  )

  return (
    <div className="h-dvh w-full lg:grid lg:grid-cols-[380px_1fr]">
      {/* Desktop sidebar */}
      <aside className="hidden border-r border-border bg-card lg:block lg:overflow-y-auto">
        {panel}
      </aside>

      {/* Map fills the rest (full screen on mobile) */}
      <main className="relative h-dvh lg:h-auto">
        <Suspense fallback={<div className="absolute inset-0 bg-secondary" />}>
          <EarthquakeMap collection={collection} bbox={bbox} />
        </Suspense>

        {data?.truncated && <TruncatedBanner />}

        {isPending && <StatusPill label="Loading earthquakes…" />}
        {!isPending && isFetching && <StatusPill label="Updating…" />}

        {error && !loading && (
          <ErrorState message={error.message} onRetry={() => void refetch()} />
        )}
        {showEmpty && <EmptyState />}

        {/* Mobile: results chip + filters trigger */}
        <div className="absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-3 p-4 lg:hidden">
          {data && data.count > 0 && (
            <div className="pointer-events-auto rounded-lg border border-border bg-card/95 px-3 py-2 shadow-md backdrop-blur-sm">
              <ResultsSummary query={query} result={data} />
            </div>
          )}
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <Button size="lg" className="ml-auto shadow-lg">
                <SlidersHorizontal className="size-4" aria-hidden />
                Filters
              </Button>
            </SheetTrigger>
            <SheetContent
              side="bottom"
              className="max-h-[85dvh] overflow-y-auto p-0"
            >
              <SheetHeader className="sr-only">
                <SheetTitle>Earthquake filters</SheetTitle>
                <SheetDescription>
                  Filter earthquakes by date range and minimum magnitude.
                </SheetDescription>
              </SheetHeader>
              {panel}
            </SheetContent>
          </Sheet>
        </div>
      </main>
    </div>
  )
}
