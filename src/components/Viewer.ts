import type { ImageItem, ImageSource } from '../sources/ImageSource'
import { SlideshowController, type SlideshowState } from '../lib/SlideshowController'
import { getPreloadIndices } from '../lib/preloadWindow'
import { acquireWakeLock, releaseWakeLock } from '../lib/wakeLock'
import { DEFAULT_PRELOAD_WINDOW, TRANSITION_MS } from '../lib/constants'
import { DEFAULT_SETTINGS, type SlideshowSettings } from '../lib/settings'
import { sortImageItems } from '../lib/sort'
import { attachViewerInput } from './viewerInput'
import { ViewerControls } from './ViewerControls'
import { SettingsPanel } from './SettingsPanel'

export class Viewer {
  readonly element: HTMLElement
  private readonly source: ImageSource
  private items: ImageItem[]
  private settings: SlideshowSettings
  private readonly controller: SlideshowController
  private readonly controls: ViewerControls
  private readonly settingsPanel: SettingsPanel
  private readonly imageLayers: [HTMLImageElement, HTMLImageElement]
  private readonly errorEl: HTMLParagraphElement
  private readonly urlCache = new Map<number, string>()
  private readonly disposeInput: () => void
  private activeLayer = 0
  private lastShownIndex = -1
  private wakeLockSentinel: WakeLockSentinel | null = null

  constructor(source: ImageSource, items: ImageItem[]) {
    this.source = source
    this.settings = { ...DEFAULT_SETTINGS }
    this.items = sortImageItems(items, this.settings.order)

    this.element = document.createElement('div')
    this.element.className = 'relative flex h-screen w-screen items-center justify-center overflow-hidden bg-black'

    const imgA = document.createElement('img')
    const imgB = document.createElement('img')
    for (const img of [imgA, imgB]) {
      img.className = 'absolute inset-0 h-full w-full opacity-0 transition-opacity'
      img.addEventListener('error', () => this.handleLoadFailure())
      this.element.appendChild(img)
    }
    this.imageLayers = [imgA, imgB]
    this.updateFit()
    this.updateTransition()

    this.errorEl = document.createElement('p')
    this.errorEl.className = 'absolute left-1/2 top-4 -translate-x-1/2 text-sm text-red-400'
    this.element.appendChild(this.errorEl)

    this.controller = new SlideshowController(this.items.length, {
      intervalMs: this.settings.intervalMs,
      loop: this.settings.loop,
    })
    this.controller.addEventListener('change', this.handleChange)

    this.controls = new ViewerControls(this.controller, this.items.length, {
      onToggleSettings: () => this.settingsPanel.toggle(),
    })
    this.element.appendChild(this.controls.element)

    this.settingsPanel = new SettingsPanel(this.settings)
    this.settingsPanel.addEventListener('change', (e) => {
      this.applySettings((e as CustomEvent<SlideshowSettings>).detail)
    })
    this.element.appendChild(this.settingsPanel.element)

    this.disposeInput = attachViewerInput(this.element, this.controller, {
      onToggleFullscreen: () => void this.toggleFullscreen(),
      onToggleSettings: () => this.settingsPanel.toggle(),
    })

    document.addEventListener('fullscreenchange', this.handleFullscreenChange)

    void this.start()
  }

  private readonly handleChange = (e: Event): void => {
    const { index } = (e as CustomEvent<SlideshowState>).detail
    if (index === this.lastShownIndex) return
    void this.showIndex(index)
  }

  private readonly handleFullscreenChange = (): void => {
    const isFullscreen = document.fullscreenElement === this.element
    if (isFullscreen) {
      void acquireWakeLock().then((sentinel) => {
        this.wakeLockSentinel = sentinel
      })
    } else if (this.wakeLockSentinel) {
      void releaseWakeLock(this.wakeLockSentinel)
      this.wakeLockSentinel = null
    }
  }

  private applySettings(next: SlideshowSettings): void {
    const orderChanged = next.order !== this.settings.order
    this.settings = next

    this.controller.setIntervalMs(next.intervalMs)
    this.controller.setLoop(next.loop)
    this.updateFit()
    this.updateTransition()

    if (orderChanged) this.reorderItems()
  }

  private reorderItems(): void {
    const currentItem = this.items[this.controller.state.index]
    this.items = sortImageItems(this.items, this.settings.order)

    for (const [, url] of this.urlCache) {
      this.source.revoke?.(url)
    }
    this.urlCache.clear()

    const newIndex = currentItem ? this.items.findIndex((item) => item.id === currentItem.id) : 0
    this.lastShownIndex = -1
    this.controller.goTo(newIndex >= 0 ? newIndex : 0)
  }

  private updateFit(): void {
    for (const img of this.imageLayers) {
      img.classList.toggle('object-contain', this.settings.fit === 'contain')
      img.classList.toggle('object-cover', this.settings.fit === 'cover')
    }
  }

  private updateTransition(): void {
    const ms = this.settings.transition === 'fade' ? TRANSITION_MS : 0
    for (const img of this.imageLayers) {
      img.style.transitionDuration = `${ms}ms`
    }
  }

  private async start(): Promise<void> {
    if (this.items.length === 0) return
    await this.showIndex(0)
    void this.updatePreload(0)
    this.controller.play()
  }

  private async showIndex(index: number): Promise<void> {
    const item = this.items[index]
    if (!item) return
    this.lastShownIndex = index

    let url: string
    try {
      url = await this.loadUrl(index)
    } catch (error) {
      console.error(`이미지를 불러오지 못했습니다: ${item.name}`, error)
      this.errorEl.textContent = `${item.name} 불러오기 실패`
      this.controller.next()
      return
    }

    this.errorEl.textContent = ''
    this.crossfadeTo(url, item.name)
    void this.updatePreload(index)
  }

  private crossfadeTo(url: string, alt: string): void {
    const nextLayer = 1 - this.activeLayer
    const incoming = nextLayer === 0 ? this.imageLayers[0] : this.imageLayers[1]
    const outgoing = this.activeLayer === 0 ? this.imageLayers[0] : this.imageLayers[1]
    incoming.src = url
    incoming.alt = alt
    incoming.classList.remove('opacity-0')
    incoming.classList.add('opacity-100')
    outgoing.classList.remove('opacity-100')
    outgoing.classList.add('opacity-0')
    this.activeLayer = nextLayer
  }

  private async loadUrl(index: number): Promise<string> {
    const cached = this.urlCache.get(index)
    if (cached) return cached
    const item = this.items[index]
    if (!item) throw new Error('존재하지 않는 이미지 인덱스입니다.')
    const url = await this.source.getUrl(item)
    this.urlCache.set(index, url)
    return url
  }

  private async updatePreload(current: number): Promise<void> {
    const keep = new Set(getPreloadIndices(current, this.items.length, DEFAULT_PRELOAD_WINDOW, true))

    for (const [index, url] of this.urlCache) {
      if (!keep.has(index)) {
        this.source.revoke?.(url)
        this.urlCache.delete(index)
      }
    }

    for (const index of keep) {
      if (this.urlCache.has(index)) continue
      try {
        await this.loadUrl(index)
      } catch (error) {
        console.error('이미지 프리로드에 실패했습니다.', error)
      }
    }
  }

  private async toggleFullscreen(): Promise<void> {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else {
        await this.element.requestFullscreen()
      }
    } catch (error) {
      console.warn('전체화면 전환에 실패했습니다.', error)
    }
  }

  private handleLoadFailure(): void {
    const item = this.items[this.controller.state.index]
    console.error(`이미지를 표시하지 못했습니다: ${item?.name ?? '알 수 없음'}`)
    this.controller.next()
  }

  dispose(): void {
    this.controller.removeEventListener('change', this.handleChange)
    document.removeEventListener('fullscreenchange', this.handleFullscreenChange)
    this.disposeInput()
    this.controls.dispose()
    this.controller.dispose()
    for (const [, url] of this.urlCache) {
      this.source.revoke?.(url)
    }
    this.urlCache.clear()
  }
}
