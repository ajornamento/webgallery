import type { SlideshowController, SlideshowState } from '../lib/SlideshowController'

export interface ViewerControlsCallbacks {
  onToggleSettings: () => void
}

export class ViewerControls {
  readonly element: HTMLElement
  private readonly playButton: HTMLButtonElement
  private readonly progressText: HTMLSpanElement
  private readonly progressFill: HTMLDivElement
  private readonly controller: SlideshowController
  private readonly total: number
  private readonly handleChange: (e: Event) => void

  constructor(controller: SlideshowController, total: number, callbacks: ViewerControlsCallbacks) {
    this.controller = controller
    this.total = total

    this.element = document.createElement('div')
    this.element.className =
      'absolute inset-x-0 bottom-0 flex items-center gap-3 bg-black/60 px-4 py-2 text-white transition-opacity'

    const prevButton = document.createElement('button')
    prevButton.type = 'button'
    prevButton.textContent = '이전'
    prevButton.addEventListener('click', () => controller.prev())

    this.playButton = document.createElement('button')
    this.playButton.type = 'button'
    this.playButton.addEventListener('click', () => {
      if (controller.state.playing) controller.pause()
      else controller.play()
    })

    const nextButton = document.createElement('button')
    nextButton.type = 'button'
    nextButton.textContent = '다음'
    nextButton.addEventListener('click', () => controller.next())

    const progressWrap = document.createElement('div')
    progressWrap.className = 'flex flex-1 items-center gap-2'

    const progressTrack = document.createElement('div')
    progressTrack.className = 'h-1 flex-1 rounded bg-neutral-700'
    this.progressFill = document.createElement('div')
    this.progressFill.className = 'h-1 rounded bg-white'
    progressTrack.appendChild(this.progressFill)

    this.progressText = document.createElement('span')
    this.progressText.className = 'text-xs tabular-nums text-neutral-300'

    progressWrap.append(progressTrack, this.progressText)

    const settingsButton = document.createElement('button')
    settingsButton.type = 'button'
    settingsButton.textContent = '설정'
    settingsButton.addEventListener('click', () => callbacks.onToggleSettings())

    this.element.append(prevButton, this.playButton, nextButton, progressWrap, settingsButton)

    this.handleChange = (e) => {
      this.render((e as CustomEvent<SlideshowState>).detail)
    }
    controller.addEventListener('change', this.handleChange)

    this.render(controller.state)
  }

  render(state: SlideshowState): void {
    this.playButton.textContent = state.playing ? '일시정지' : '재생'
    this.progressText.textContent = `${state.index + 1} / ${this.total}`
    this.progressFill.style.width = this.total > 0 ? `${((state.index + 1) / this.total) * 100}%` : '0%'
  }

  dispose(): void {
    this.controller.removeEventListener('change', this.handleChange)
  }
}
