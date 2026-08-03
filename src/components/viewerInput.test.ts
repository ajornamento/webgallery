import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SlideshowController } from '../lib/SlideshowController'
import { IDLE_HIDE_MS } from '../lib/constants'
import { attachViewerInput } from './viewerInput'

function setup() {
  const root = document.createElement('div')
  document.body.appendChild(root)
  const controller = new SlideshowController(3, { intervalMs: 1000, loop: true })
  const onToggleFullscreen = vi.fn()
  const onToggleSettings = vi.fn()
  const dispose = attachViewerInput(root, controller, { onToggleFullscreen, onToggleSettings })
  return { root, controller, onToggleFullscreen, onToggleSettings, dispose }
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})

describe('attachViewerInput', () => {
  it('Space는 재생/일시정지를 토글한다', () => {
    const { controller, dispose } = setup()
    const play = vi.spyOn(controller, 'play')
    const pause = vi.spyOn(controller, 'pause')

    window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }))
    expect(play).toHaveBeenCalledTimes(1)

    controller.play()
    play.mockClear()
    window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }))
    expect(pause).toHaveBeenCalledTimes(1)

    dispose()
  })

  it('화살표 키는 next/prev를 호출한다', () => {
    const { controller, dispose } = setup()
    const next = vi.spyOn(controller, 'next')
    const prev = vi.spyOn(controller, 'prev')

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }))

    expect(next).toHaveBeenCalledTimes(1)
    expect(prev).toHaveBeenCalledTimes(1)

    dispose()
  })

  it('F 키와 더블클릭은 전체화면 콜백을 호출한다', () => {
    const { root, onToggleFullscreen, dispose } = setup()

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'f' }))
    root.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))

    expect(onToggleFullscreen).toHaveBeenCalledTimes(2)

    dispose()
  })

  it('S 키는 설정 토글 콜백을 호출한다', () => {
    const { onToggleSettings, dispose } = setup()

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 's' }))

    expect(onToggleSettings).toHaveBeenCalledTimes(1)

    dispose()
  })

  it('충분히 좌우로 스와이프하면 next/prev가 호출된다', () => {
    const { root, controller, dispose } = setup()
    const next = vi.spyOn(controller, 'next')
    const prev = vi.spyOn(controller, 'prev')

    root.dispatchEvent(new MouseEvent('pointerdown', { clientX: 200 }))
    root.dispatchEvent(new MouseEvent('pointerup', { clientX: 100 }))
    expect(next).toHaveBeenCalledTimes(1)

    root.dispatchEvent(new MouseEvent('pointerdown', { clientX: 100 }))
    root.dispatchEvent(new MouseEvent('pointerup', { clientX: 200 }))
    expect(prev).toHaveBeenCalledTimes(1)

    dispose()
  })

  it('스와이프 거리가 짧으면 무시한다', () => {
    const { root, controller, dispose } = setup()
    const next = vi.spyOn(controller, 'next')

    root.dispatchEvent(new MouseEvent('pointerdown', { clientX: 100 }))
    root.dispatchEvent(new MouseEvent('pointerup', { clientX: 110 }))

    expect(next).not.toHaveBeenCalled()

    dispose()
  })

  it('마우스가 멈추면 controls-hidden 클래스가 붙고 움직이면 사라진다', () => {
    const { root, dispose } = setup()

    vi.advanceTimersByTime(IDLE_HIDE_MS)
    expect(root.classList.contains('controls-hidden')).toBe(true)

    root.dispatchEvent(new MouseEvent('mousemove'))
    expect(root.classList.contains('controls-hidden')).toBe(false)

    dispose()
  })

  it('dispose 이후에는 이벤트를 처리하지 않는다', () => {
    const { controller, dispose } = setup()
    const next = vi.spyOn(controller, 'next')

    dispose()
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))

    expect(next).not.toHaveBeenCalled()
  })
})
