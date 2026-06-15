import type { EarthquakeQuery, EarthquakeResult } from '../api/types'
import type { WorkerRequest, WorkerResponse } from './protocol'

export interface QueryOptions {
  forceRefresh?: boolean
}

interface Pending {
  resolve: (r: EarthquakeResult) => void
  reject: (e: Error) => void
}

let worker: Worker | null = null
let nextId = 1
const pending = new Map<number, Pending>()

function getWorker(): Worker {
  if (worker) return worker
  worker = new Worker(new URL('./earthquakes.worker.ts', import.meta.url), {
    type: 'module',
  })
  worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
    const msg = event.data
    const entry = pending.get(msg.id)
    if (!entry) return
    pending.delete(msg.id)
    if (msg.type === 'result') {
      entry.resolve(msg.result)
    } else {
      const error = new Error(msg.error.message)
      error.name = msg.error.kind
      entry.reject(error)
    }
  }
  worker.onerror = (event) => {
    // A fatal worker error rejects everything in flight.
    for (const [, entry] of pending) entry.reject(new Error(event.message))
    pending.clear()
  }
  return worker
}

/** Run an earthquake query in the worker and await the processed result. */
export function queryEarthquakes(
  query: EarthquakeQuery,
  options: QueryOptions = {},
): Promise<EarthquakeResult> {
  const id = nextId++
  const request: WorkerRequest = {
    id,
    type: 'query',
    query,
    forceRefresh: options.forceRefresh,
  }
  return new Promise<EarthquakeResult>((resolve, reject) => {
    pending.set(id, { resolve, reject })
    getWorker().postMessage(request)
  })
}
