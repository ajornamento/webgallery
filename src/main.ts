import './style.css'
import { StartScreen, type SourceReadyDetail } from './components/StartScreen'
import { Viewer } from './components/Viewer'
import type { ImageItem, ImageSource } from './sources/ImageSource'

function requireAppElement(): HTMLDivElement {
  const el = document.querySelector<HTMLDivElement>('#app')
  if (!el) throw new Error('#app 엘리먼트를 찾을 수 없습니다.')
  return el
}

const appEl = requireAppElement()

let currentViewer: Viewer | undefined

function showViewer(source: ImageSource, items: ImageItem[]): void {
  currentViewer?.dispose()
  appEl.replaceChildren()
  currentViewer = new Viewer(source, items)
  appEl.appendChild(currentViewer.element)
}

function showStartScreen(): void {
  currentViewer?.dispose()
  currentViewer = undefined
  appEl.replaceChildren()

  const startScreen = new StartScreen()
  startScreen.addEventListener('source-ready', (e) => {
    const { source, items } = (e as CustomEvent<SourceReadyDetail>).detail
    showViewer(source, items)
  })
  appEl.appendChild(startScreen.element)
}

showStartScreen()
