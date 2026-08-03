import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SlideshowController, type SlideshowState } from './SlideshowController'

function collectChanges(controller: SlideshowController): SlideshowState[] {
  const changes: SlideshowState[] = []
  controller.addEventListener('change', (e) => {
    changes.push((e as CustomEvent<SlideshowState>).detail)
  })
  return changes
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('SlideshowController', () => {
  it('next/prev로 인덱스가 이동하고 change 이벤트가 발생한다', () => {
    const controller = new SlideshowController(3, { intervalMs: 1000, loop: true })
    const changes = collectChanges(controller)

    controller.next()
    controller.next()
    controller.prev()

    expect(changes.map((c) => c.index)).toEqual([1, 2, 1])
  })

  it('loop=true면 끝에서 처음으로 순환한다', () => {
    const controller = new SlideshowController(3, { intervalMs: 1000, loop: true })
    const changes = collectChanges(controller)

    controller.goTo(2)
    controller.next()

    expect(changes.map((c) => c.index)).toEqual([2, 0])
  })

  it('loop=false면 끝에서 멈추고 재생 중이었다면 일시정지한다', () => {
    const controller = new SlideshowController(3, { intervalMs: 1000, loop: false })
    controller.goTo(2)
    controller.play()
    const changes = collectChanges(controller)

    controller.next()

    expect(changes).toEqual([{ index: 2, playing: false }])
  })

  it('재생 중에는 intervalMs마다 자동으로 next가 호출된다', () => {
    const controller = new SlideshowController(3, { intervalMs: 1000, loop: true })
    controller.play()
    const changes = collectChanges(controller)

    vi.advanceTimersByTime(3000)

    expect(changes.map((c) => c.index)).toEqual([1, 2, 0])
  })

  it('dispose 이후에는 더 이상 자동 전환되지 않는다', () => {
    const controller = new SlideshowController(3, { intervalMs: 1000, loop: true })
    controller.play()
    const changes = collectChanges(controller)

    controller.dispose()
    vi.advanceTimersByTime(5000)

    expect(changes).toEqual([])
  })

  it('setIntervalMs는 재생 중이면 새 간격으로 타이머를 즉시 재시작한다', () => {
    const controller = new SlideshowController(3, { intervalMs: 1000, loop: true })
    controller.play()
    const changes = collectChanges(controller)

    vi.advanceTimersByTime(500)
    controller.setIntervalMs(2000)
    vi.advanceTimersByTime(1999)
    expect(changes).toEqual([])

    vi.advanceTimersByTime(1)
    expect(changes.map((c) => c.index)).toEqual([1])
  })

  it('setIntervalMs는 정지 상태면 타이머를 시작하지 않는다', () => {
    const controller = new SlideshowController(3, { intervalMs: 1000, loop: true })
    const changes = collectChanges(controller)

    controller.setIntervalMs(2000)
    vi.advanceTimersByTime(2000)

    expect(changes).toEqual([])
  })

  it('setLoop(false)로 바꾸면 끝에서 멈추고 재생 중이었다면 일시정지한다', () => {
    const controller = new SlideshowController(3, { intervalMs: 1000, loop: true })
    controller.goTo(2)
    controller.play()
    controller.setLoop(false)
    const changes = collectChanges(controller)

    controller.next()

    expect(changes).toEqual([{ index: 2, playing: false }])
  })

  it('아이템이 0개면 play/goTo가 아무 효과가 없다', () => {
    const controller = new SlideshowController(0, { intervalMs: 1000, loop: true })
    const changes = collectChanges(controller)

    controller.play()
    controller.next()

    expect(changes).toEqual([])
    expect(controller.state).toEqual({ index: 0, playing: false })
  })
})
