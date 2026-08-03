import { MAX_INTERVAL_SECONDS, MIN_INTERVAL_SECONDS, type SlideshowSettings } from '../lib/settings'

export class SettingsPanel extends EventTarget {
  readonly element: HTMLElement
  private readonly settings: SlideshowSettings

  constructor(initial: SlideshowSettings) {
    super()
    this.settings = { ...initial }

    this.element = document.createElement('div')
    this.element.className =
      'absolute right-4 top-4 hidden w-64 space-y-3 rounded bg-neutral-900/90 p-4 text-sm text-white'

    this.element.append(
      this.buildIntervalField(),
      this.buildSelectField(
        '정렬',
        [
          ['name', '파일명'],
          ['date', '촬영일시'],
          ['random', '무작위'],
        ] as const,
        this.settings.order,
        (value) => {
          this.settings.order = value
        },
      ),
      this.buildLoopField(),
      this.buildSelectField(
        '화면 맞춤',
        [
          ['contain', '전체 보기'],
          ['cover', '꽉 채움'],
        ] as const,
        this.settings.fit,
        (value) => {
          this.settings.fit = value
        },
      ),
      this.buildSelectField(
        '전환 효과',
        [
          ['fade', '페이드'],
          ['none', '없음'],
        ] as const,
        this.settings.transition,
        (value) => {
          this.settings.transition = value
        },
      ),
    )
  }

  get isOpen(): boolean {
    return !this.element.classList.contains('hidden')
  }

  toggle(): void {
    this.element.classList.toggle('hidden')
  }

  private emitChange(): void {
    this.dispatchEvent(new CustomEvent<SlideshowSettings>('change', { detail: { ...this.settings } }))
  }

  private buildIntervalField(): HTMLElement {
    const wrap = document.createElement('label')
    wrap.className = 'block'

    const valueLabel = document.createElement('span')
    valueLabel.textContent = `재생 간격: ${this.settings.intervalMs / 1000}초`

    const input = document.createElement('input')
    input.type = 'range'
    input.min = String(MIN_INTERVAL_SECONDS)
    input.max = String(MAX_INTERVAL_SECONDS)
    input.value = String(this.settings.intervalMs / 1000)
    input.className = 'mt-1 block w-full'
    input.addEventListener('input', () => {
      const seconds = Number(input.value)
      this.settings.intervalMs = seconds * 1000
      valueLabel.textContent = `재생 간격: ${seconds}초`
      this.emitChange()
    })

    wrap.append(valueLabel, input)
    return wrap
  }

  private buildLoopField(): HTMLElement {
    const wrap = document.createElement('label')
    wrap.className = 'flex items-center gap-2'

    const input = document.createElement('input')
    input.type = 'checkbox'
    input.checked = this.settings.loop
    input.addEventListener('change', () => {
      this.settings.loop = input.checked
      this.emitChange()
    })

    const text = document.createElement('span')
    text.textContent = '반복 재생'

    wrap.append(input, text)
    return wrap
  }

  private buildSelectField<T extends string>(
    label: string,
    options: ReadonlyArray<readonly [T, string]>,
    value: T,
    onChange: (value: T) => void,
  ): HTMLElement {
    const wrap = document.createElement('label')
    wrap.className = 'block'
    wrap.textContent = label

    const select = document.createElement('select')
    select.className = 'mt-1 block w-full rounded bg-neutral-800 p-1'
    for (const [optValue, optLabel] of options) {
      const option = document.createElement('option')
      option.value = optValue
      option.textContent = optLabel
      select.appendChild(option)
    }
    select.value = value
    select.addEventListener('change', () => {
      onChange(select.value as T)
      this.emitChange()
    })

    wrap.appendChild(select)
    return wrap
  }
}
