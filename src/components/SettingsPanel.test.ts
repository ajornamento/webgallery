import { describe, expect, it, vi } from 'vitest'
import { DEFAULT_SETTINGS, type SlideshowSettings } from '../lib/settings'
import { SettingsPanel } from './SettingsPanel'

function selects(panel: SettingsPanel): HTMLSelectElement[] {
  return Array.from(panel.element.querySelectorAll('select'))
}

describe('SettingsPanel', () => {
  it('기본적으로 숨김 상태이고 toggle로 보이게 할 수 있다', () => {
    const panel = new SettingsPanel(DEFAULT_SETTINGS)
    expect(panel.isOpen).toBe(false)

    panel.toggle()
    expect(panel.isOpen).toBe(true)

    panel.toggle()
    expect(panel.isOpen).toBe(false)
  })

  it('간격 슬라이더를 바꾸면 change 이벤트로 intervalMs가 전달된다', () => {
    const panel = new SettingsPanel(DEFAULT_SETTINGS)
    const handler = vi.fn()
    panel.addEventListener('change', handler)

    const range = panel.element.querySelector<HTMLInputElement>('input[type="range"]')
    if (!range) throw new Error('range input을 찾을 수 없습니다.')
    range.value = '10'
    range.dispatchEvent(new Event('input'))

    const detail = (handler.mock.calls[0]?.[0] as CustomEvent<SlideshowSettings>).detail
    expect(detail.intervalMs).toBe(10000)
  })

  it('정렬 select를 바꾸면 change 이벤트로 order가 전달된다', () => {
    const panel = new SettingsPanel(DEFAULT_SETTINGS)
    const handler = vi.fn()
    panel.addEventListener('change', handler)

    const [orderSelect] = selects(panel)
    if (!orderSelect) throw new Error('select를 찾을 수 없습니다.')
    orderSelect.value = 'random'
    orderSelect.dispatchEvent(new Event('change'))

    const detail = (handler.mock.calls[0]?.[0] as CustomEvent<SlideshowSettings>).detail
    expect(detail.order).toBe('random')
  })

  it('반복 체크박스를 바꾸면 change 이벤트로 loop가 전달된다', () => {
    const panel = new SettingsPanel(DEFAULT_SETTINGS)
    const handler = vi.fn()
    panel.addEventListener('change', handler)

    const checkbox = panel.element.querySelector<HTMLInputElement>('input[type="checkbox"]')
    if (!checkbox) throw new Error('checkbox를 찾을 수 없습니다.')
    checkbox.checked = false
    checkbox.dispatchEvent(new Event('change'))

    const detail = (handler.mock.calls[0]?.[0] as CustomEvent<SlideshowSettings>).detail
    expect(detail.loop).toBe(false)
  })

  it('화면맞춤/전환효과 select를 바꾸면 각각 반영된다', () => {
    const panel = new SettingsPanel(DEFAULT_SETTINGS)
    const handler = vi.fn()
    panel.addEventListener('change', handler)

    const [, fitSelect, transitionSelect] = selects(panel)
    if (!fitSelect || !transitionSelect) throw new Error('select를 찾을 수 없습니다.')

    fitSelect.value = 'cover'
    fitSelect.dispatchEvent(new Event('change'))
    transitionSelect.value = 'none'
    transitionSelect.dispatchEvent(new Event('change'))

    const last = (handler.mock.calls[1]?.[0] as CustomEvent<SlideshowSettings>).detail
    expect(last.fit).toBe('cover')
    expect(last.transition).toBe('none')
  })
})
