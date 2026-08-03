export interface SlideshowState {
  index: number
  playing: boolean
}

export interface SlideshowControllerOptions {
  intervalMs: number
  loop: boolean
}

export class SlideshowController extends EventTarget {
  private index = 0
  private playing = false
  private timer: ReturnType<typeof setInterval> | undefined
  private readonly itemCount: number
  private readonly options: SlideshowControllerOptions

  constructor(itemCount: number, options: SlideshowControllerOptions) {
    super()
    this.itemCount = itemCount
    this.options = options
  }

  get state(): SlideshowState {
    return { index: this.index, playing: this.playing }
  }

  play(): void {
    if (this.itemCount === 0 || this.playing) return
    this.playing = true
    this.startTimer()
    this.emitChange()
  }

  pause(): void {
    if (!this.playing) return
    this.playing = false
    this.stopTimer()
    this.emitChange()
  }

  next(): void {
    this.goTo(this.index + 1)
  }

  prev(): void {
    this.goTo(this.index - 1)
  }

  goTo(index: number): void {
    if (this.itemCount === 0) return

    let target = index
    if (this.options.loop) {
      target = ((index % this.itemCount) + this.itemCount) % this.itemCount
    } else if (index < 0 || index >= this.itemCount) {
      // 반복이 꺼진 상태로 끝(또는 처음)에 도달하면 자동재생을 멈추고 더는 진행하지 않는다.
      this.pause()
      return
    }

    this.index = target
    this.emitChange()
  }

  setIntervalMs(ms: number): void {
    this.options.intervalMs = ms
    if (this.playing) this.startTimer()
  }

  setLoop(loop: boolean): void {
    this.options.loop = loop
  }

  dispose(): void {
    this.stopTimer()
  }

  private startTimer(): void {
    this.stopTimer()
    this.timer = setInterval(() => this.next(), this.options.intervalMs)
  }

  private stopTimer(): void {
    if (this.timer !== undefined) {
      clearInterval(this.timer)
      this.timer = undefined
    }
  }

  private emitChange(): void {
    this.dispatchEvent(new CustomEvent<SlideshowState>('change', { detail: this.state }))
  }
}
