/// <reference lib="webworker" />
import { handleQuery, toFailure } from './handlers'
import type { WorkerRequest, WorkerResponse } from './protocol'

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data
  if (msg.type !== 'query') return

  try {
    const result = await handleQuery(msg.query, { forceRefresh: msg.forceRefresh })
    const response: WorkerResponse = { id: msg.id, type: 'result', result }
    self.postMessage(response)
  } catch (err) {
    self.postMessage(toFailure(msg.id, err) satisfies WorkerResponse)
  }
}
