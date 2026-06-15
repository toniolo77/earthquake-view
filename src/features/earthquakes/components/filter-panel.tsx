import { RotateCw } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import type { EarthquakeQuery, EarthquakeResult } from '../api/types'
import { FilterForm } from './filter-form'
import { MapLegend } from './map-legend'
import { ResultsSummary } from './results-summary'

interface FilterPanelProps {
  query: EarthquakeQuery
  result?: EarthquakeResult
  pending: boolean
  onSubmit: (query: EarthquakeQuery) => void
  onRefresh: () => void
}

export function FilterPanel({
  query,
  result,
  pending,
  onSubmit,
  onRefresh,
}: FilterPanelProps) {
  return (
    <div className="flex h-full flex-col gap-5 p-5">
      <header>
        <h1 className="font-display text-3xl font-semibold leading-none tracking-tight text-foreground">
          Seismograph
        </h1>
      </header>

      <Separator />

      <FilterForm
        defaultValues={query}
        onSubmit={onSubmit}
        pending={pending}
      />

      {result && (
        <>
          <Separator />
          <div className="flex items-start justify-between gap-3">
            <ResultsSummary query={query} result={result} />
            <Button
              size="icon"
              variant="ghost"
              onClick={onRefresh}
              disabled={pending}
              title="Refresh from USGS (bypass cache)"
              aria-label="Refresh from USGS"
            >
              <RotateCw className="size-4" aria-hidden />
            </Button>
          </div>
        </>
      )}

      <div className="mt-auto space-y-4">
        <MapLegend />
      </div>
    </div>
  )
}
