import { MAG_COLORS, MAG_STOPS } from '../lib/magnitude'

const SAMPLE_SIZES: Record<(typeof MAG_STOPS)[number], number> = {
  2: 10,
  4: 16,
  5.5: 24,
  7: 34,
}

export function MapLegend() {
  return (
    <div className="rounded-lg border border-border bg-card/90 px-3 py-2.5 shadow-sm backdrop-blur-sm">
      <p className="font-mono text-[0.65rem] uppercase tracking-widest text-muted-foreground">
        Magnitude
      </p>
      <div className="mt-2 flex items-end gap-3">
        {MAG_STOPS.map((mag) => (
          <div key={mag} className="flex flex-col items-center gap-1.5">
            <span
              className="block rounded-full"
              style={{
                width: SAMPLE_SIZES[mag],
                height: SAMPLE_SIZES[mag],
                backgroundColor: MAG_COLORS[mag],
                opacity: 0.8,
                border: '1px solid #fffdf9',
              }}
              aria-hidden
            />
            <span className="font-mono text-xs tabular-nums text-foreground">
              {mag}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
