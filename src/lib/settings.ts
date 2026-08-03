import type { SortOrder } from './sort'
import { DEFAULT_INTERVAL_MS } from './constants'

export type FitMode = 'contain' | 'cover'
export type TransitionMode = 'fade' | 'none'

export interface SlideshowSettings {
  intervalMs: number
  loop: boolean
  order: SortOrder
  fit: FitMode
  transition: TransitionMode
}

export const DEFAULT_SETTINGS: SlideshowSettings = {
  intervalMs: DEFAULT_INTERVAL_MS,
  loop: true,
  order: 'name',
  fit: 'contain',
  transition: 'fade',
}

export const MIN_INTERVAL_SECONDS = 1
export const MAX_INTERVAL_SECONDS = 60
