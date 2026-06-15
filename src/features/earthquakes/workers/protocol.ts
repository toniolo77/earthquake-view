import type { EarthquakeQuery, EarthquakeResult } from '../api/types'

export interface QueryRequest {
  id: number
  type: 'query'
  query: EarthquakeQuery
  /** Skip the cache and force a fresh USGS fetch. */
  forceRefresh?: boolean
}

export type WorkerRequest = QueryRequest

export interface QuerySuccess {
  id: number
  type: 'result'
  result: EarthquakeResult
}

export interface QueryFailure {
  id: number
  type: 'error'
  error: {
    kind: 'usgs' | 'network' | 'internal'
    message: string
  }
}

export type WorkerResponse = QuerySuccess | QueryFailure
