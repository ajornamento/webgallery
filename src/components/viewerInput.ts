import type { SlideshowController } from '../lib/SlideshowController'
import { IDLE_HIDE_MS } from '../lib/constants'

export interface ViewerInputCallbacks {
  onToggleFullscreen: () => void
  onToggleSettings: () => void
}

const SWIPE_THRESHOLD_PX = 50

export function attachViewerInput(
  root: HTMLElement,
  controller: SlideshowController,
  callbacks: ViewerInputCallbacks,
): () => void {
  const handleKeydown = (e: KeyboardEvent): void => {
    switch (e.key) {
      case ' ':
      case 'Spacebar':
        e.preventDefault()
        if (controller.state.playing) controller.pause()
        else controller.play()
        break
      case 'ArrowRight':
        controller.next()
        break
      case 'ArrowLeft':
        controller.prev()
        break
      case 'f':
      case 'F':
        callbacks.onToggleFullscreen()
        break
      case 's':
      case 'S':
        callbacks.onToggleSettings()
        break
    }
  }

  const handleDblClick = (): void => {
    callbacks.onToggleFullscreen()
  }

  let pointerStartX: number | null = null
  const handlePointerDown = (e: PointerEvent): void => {
    pointerStartX = e.clientX
  }
  const handlePointerUp = (e: PointerEvent): void => {
    if (pointerStartX === null) return
    const delta = e.clientX - pointerStartX
    pointerStartX = null
    if (Math.abs(delta) < SWIPE_THRESHOLD_PX) return
    if (delta < 0) controller.next()
    else controller.prev()
  }

  let idleTimer: ReturnType<typeof setTimeout> | undefined
  const resetIdleTimer = (): void => {
    root.classList.remove('controls-hidden')
    if (idleTimer !== undefined) clearTimeout(idleTimer)
    idleTimer = setTimeout(() => {
      root.classList.add('controls-hidden')
    }, IDLE_HIDE_MS)
  }

  window.addEventListener('keydown', handleKeydown)
  root.addEventListener('dblclick', handleDblClick)
  root.addEventListener('pointerdown', handlePointerDown)
  root.addEventListener('pointerup', handlePointerUp)
  root.addEventListener('mousemove', resetIdleTimer)

  resetIdleTimer()

  return () => {
    window.removeEventListener('keydown', handleKeydown)
    root.removeEventListener('dblclick', handleDblClick)
    root.removeEventListener('pointerdown', handlePointerDown)
    root.removeEventListener('pointerup', handlePointerUp)
    root.removeEventListener('mousemove', resetIdleTimer)
    if (idleTimer !== undefined) clearTimeout(idleTimer)
  }
}
