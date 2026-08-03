import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ImageItem, ImageSource } from '../sources/ImageSource'
import { DEFAULT_INTERVAL_MS } from '../lib/constants'
import { Viewer } from './Viewer'

function makeItems(count: number): ImageItem[] {
  return Array.from({ length: count }, (_, i) => ({ id: String(i), name: `${i}.jpg` }))
}

function fakeSource(items: ImageItem[]) {
  const getUrl = vi.fn((item: ImageItem) => Promise.resolve(`blob:${item.id}`))
  const revoke = vi.fn()
  const source: ImageSource = { kind: 'local', list: () => Promise.resolve(items), getUrl, revoke }
  return { source, getUrl, revoke }
}

let viewer: Viewer | undefined

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  viewer?.dispose()
  viewer = undefined
  vi.useRealTimers()
  document.body.innerHTML = ''
})

describe('Viewer', () => {
  it('마운트 시 첫 이미지를 불러와 표시한다', async () => {
    const items = makeItems(5)
    const { source, getUrl } = fakeSource(items)
    viewer = new Viewer(source, items)

    await vi.advanceTimersByTimeAsync(0)

    expect(getUrl).toHaveBeenCalledWith(items[0])
    const shown = Array.from(viewer.element.querySelectorAll('img')).find((img) =>
      img.classList.contains('opacity-100'),
    )
    expect(shown?.alt).toBe('0.jpg')
  })

  it('프리로드 윈도우만큼 다음 이미지를 미리 불러온다', async () => {
    const items = makeItems(5)
    const { source, getUrl } = fakeSource(items)
    viewer = new Viewer(source, items)

    await vi.advanceTimersByTimeAsync(0)

    expect(getUrl).toHaveBeenCalledWith(items[0])
    expect(getUrl).toHaveBeenCalledWith(items[1])
    expect(getUrl).toHaveBeenCalledWith(items[2])
    expect(getUrl).not.toHaveBeenCalledWith(items[3])
  })

  it('재생 중 자동으로 다음 이미지로 전환되고 윈도우를 벗어난 URL은 revoke된다', async () => {
    const items = makeItems(5)
    const { source, getUrl, revoke } = fakeSource(items)
    viewer = new Viewer(source, items)
    await vi.advanceTimersByTimeAsync(0)

    await vi.advanceTimersByTimeAsync(DEFAULT_INTERVAL_MS)

    expect(getUrl).toHaveBeenCalledWith(items[3])
    expect(revoke).toHaveBeenCalledWith('blob:0')
  })

  it('이미지를 불러오지 못하면 다음 이미지로 건너뛴다', async () => {
    const items = makeItems(3)
    const getUrl = vi
      .fn<(item: ImageItem) => Promise<string>>()
      .mockRejectedValueOnce(new Error('fail'))
      .mockImplementation((item: ImageItem) => Promise.resolve(`blob:${item.id}`))
    const source: ImageSource = { kind: 'local', list: () => Promise.resolve(items), getUrl }
    viewer = new Viewer(source, items)

    await vi.advanceTimersByTimeAsync(0)

    expect(getUrl).toHaveBeenCalledWith(items[1])
  })

  it('dispose 시 캐시된 모든 URL을 revoke한다', async () => {
    const items = makeItems(3)
    const { source, revoke } = fakeSource(items)
    viewer = new Viewer(source, items)
    await vi.advanceTimersByTimeAsync(0)

    viewer.dispose()
    viewer = undefined

    expect(revoke).toHaveBeenCalledWith('blob:0')
    expect(revoke).toHaveBeenCalledWith('blob:1')
    expect(revoke).toHaveBeenCalledWith('blob:2')
  })

  it('전체화면 API가 없어도 F 키 입력이 에러 없이 처리된다', async () => {
    const items = makeItems(2)
    const { source } = fakeSource(items)
    viewer = new Viewer(source, items)
    await vi.advanceTimersByTimeAsync(0)

    expect(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'f' }))).not.toThrow()
    await vi.advanceTimersByTimeAsync(0)
  })

  it('S 키로 설정 패널을 열고 닫을 수 있다', async () => {
    const items = makeItems(2)
    const { source } = fakeSource(items)
    viewer = new Viewer(source, items)
    await vi.advanceTimersByTimeAsync(0)

    expect(viewer.element.querySelector('div.hidden')).not.toBeNull()

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 's' }))
    expect(viewer.element.querySelector('div.hidden')).toBeNull()
  })

  it('설정 패널에서 간격을 바꾸면 재생 타이머에 즉시 반영된다', async () => {
    const items = makeItems(3)
    const { source, getUrl } = fakeSource(items)
    viewer = new Viewer(source, items)
    await vi.advanceTimersByTimeAsync(0)

    const range = viewer.element.querySelector<HTMLInputElement>('input[type="range"]')
    if (!range) throw new Error('간격 슬라이더를 찾을 수 없습니다.')
    range.value = '1'
    range.dispatchEvent(new Event('input'))

    await vi.advanceTimersByTimeAsync(1000)

    expect(getUrl).toHaveBeenCalledWith(items[1])
  })

  it('화면 맞춤을 cover로 바꾸면 이미지 레이어 클래스가 바뀐다', async () => {
    const items = makeItems(2)
    const { source } = fakeSource(items)
    viewer = new Viewer(source, items)
    await vi.advanceTimersByTimeAsync(0)

    const [, fitSelect] = Array.from(viewer.element.querySelectorAll('select'))
    if (!fitSelect) throw new Error('화면 맞춤 select를 찾을 수 없습니다.')
    fitSelect.value = 'cover'
    fitSelect.dispatchEvent(new Event('change'))

    const imgs = Array.from(viewer.element.querySelectorAll('img'))
    expect(imgs.every((img) => img.classList.contains('object-cover'))).toBe(true)
    expect(imgs.every((img) => !img.classList.contains('object-contain'))).toBe(true)
  })

  it('전환 효과를 없음으로 바꾸면 transitionDuration이 0이 된다', async () => {
    const items = makeItems(2)
    const { source } = fakeSource(items)
    viewer = new Viewer(source, items)
    await vi.advanceTimersByTimeAsync(0)

    const [, , transitionSelect] = Array.from(viewer.element.querySelectorAll('select'))
    if (!transitionSelect) throw new Error('전환 효과 select를 찾을 수 없습니다.')
    transitionSelect.value = 'none'
    transitionSelect.dispatchEvent(new Event('change'))

    const imgs = Array.from(viewer.element.querySelectorAll('img'))
    expect(imgs.every((img) => img.style.transitionDuration === '0ms')).toBe(true)
  })

  it('정렬을 변경하면 같은 이미지를 유지하며 캐시를 다시 만든다', async () => {
    const items: ImageItem[] = [
      { id: '1', name: 'c.jpg', createdAt: new Date(1000) },
      { id: '2', name: 'b.jpg', createdAt: new Date(2000) },
      { id: '3', name: 'a.jpg', createdAt: new Date(3000) },
    ]
    const { source, revoke } = fakeSource(items)
    viewer = new Viewer(source, items)
    await vi.advanceTimersByTimeAsync(0)

    const shownBefore = Array.from(viewer.element.querySelectorAll('img')).find((img) =>
      img.classList.contains('opacity-100'),
    )
    expect(shownBefore?.alt).toBe('a.jpg')

    const [orderSelect] = Array.from(viewer.element.querySelectorAll('select'))
    if (!orderSelect) throw new Error('정렬 select를 찾을 수 없습니다.')
    orderSelect.value = 'date'
    orderSelect.dispatchEvent(new Event('change'))
    await vi.advanceTimersByTimeAsync(0)

    expect(revoke).toHaveBeenCalledWith('blob:3')
    const shownAfter = Array.from(viewer.element.querySelectorAll('img')).find((img) =>
      img.classList.contains('opacity-100'),
    )
    expect(shownAfter?.alt).toBe('a.jpg')
  })
})
