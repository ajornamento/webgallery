import { describe, expect, it, vi } from 'vitest'
import { SlideshowController } from '../lib/SlideshowController'
import { ViewerControls } from './ViewerControls'

function buttons(controls: ViewerControls): HTMLButtonElement[] {
  return Array.from(controls.element.querySelectorAll('button'))
}

function makeControls(controller: SlideshowController, total: number, onToggleSettings = vi.fn()) {
  return new ViewerControls(controller, total, { onToggleSettings })
}

describe('ViewerControls', () => {
  it('초기 진행률과 재생 버튼 라벨을 표시한다', () => {
    const controller = new SlideshowController(3, { intervalMs: 1000, loop: true })
    const controls = makeControls(controller, 3)

    expect(controls.element.textContent).toContain('1 / 3')
    const [, playButton] = buttons(controls)
    expect(playButton?.textContent).toBe('재생')
  })

  it('재생 버튼 클릭 시 controller.play가 호출되고 라벨이 바뀐다', () => {
    const controller = new SlideshowController(3, { intervalMs: 1000, loop: true })
    const controls = makeControls(controller, 3)
    const [, playButton] = buttons(controls)

    playButton?.click()

    expect(controller.state.playing).toBe(true)
    expect(playButton?.textContent).toBe('일시정지')
  })

  it('다음 버튼 클릭 시 진행률이 갱신된다', () => {
    const controller = new SlideshowController(3, { intervalMs: 1000, loop: true })
    const controls = makeControls(controller, 3)
    const [, , nextButton] = buttons(controls)

    nextButton?.click()

    expect(controls.element.textContent).toContain('2 / 3')
  })

  it('설정 버튼 클릭 시 onToggleSettings 콜백이 호출된다', () => {
    const controller = new SlideshowController(3, { intervalMs: 1000, loop: true })
    const onToggleSettings = vi.fn()
    const controls = makeControls(controller, 3, onToggleSettings)
    const [, , , settingsButton] = buttons(controls)

    settingsButton?.click()

    expect(onToggleSettings).toHaveBeenCalledTimes(1)
  })

  it('dispose 이후에는 controller 변경에 반응하지 않는다', () => {
    const controller = new SlideshowController(3, { intervalMs: 1000, loop: true })
    const controls = makeControls(controller, 3)
    controls.dispose()

    controller.next()

    expect(controls.element.textContent).toContain('1 / 3')
  })
})
