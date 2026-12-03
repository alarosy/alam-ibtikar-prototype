import { useSyncExternalStore } from 'react'
import { mockSource } from './mockSource'
import type { DataSource } from './source'

/**
 * Routes read data through this hook and pass it to pages as props.
 * Re-renders whenever an action changes the in-memory data.
 */
export function useData(): DataSource {
  useSyncExternalStore(mockSource.subscribe, mockSource.getVersion)
  return mockSource
}
