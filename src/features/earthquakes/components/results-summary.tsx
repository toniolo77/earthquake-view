import { Badge } from '@/components/ui/badge'
import { formatCount, formatDay, formatMagnitude } from '@/lib/format'
import type { EarthquakeQuery, EarthquakeResult } from '../api/types'

const SOURCE_LABEL: Record<EarthquakeResult['source'], string> = {
  network: 'live',
  cache: 'cached',
  'cache-derived': 'cached·derived',
}

interface ResultsSummaryProps {
  query: EarthquakeQuery
  result: EarthquakeResult
}

export function ResultsSummary({ query, result }: ResultsSummaryProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <p className="font-mono text-2xl font-semibold tabular-nums text-foreground">
          {formatCount(result.count)}
        </p>
        <Badge variant="secondary" className="font-mono text-[0.65rem]">
          {SOURCE_LABEL[result.source]}
        </Badge>
      </div>
      <p className="text-sm text-muted-foreground">
        earthquakes · M {formatMagnitude(query.minmagnitude)}+ ·{' '}
        {formatDay(query.starttime)} – {formatDay(query.endtime)}
      </p>
    </div>
  )
}
