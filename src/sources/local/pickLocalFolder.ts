import { LocalFileInputSource } from './LocalFileInputSource'

export function pickLocalFolder(): Promise<LocalFileInputSource | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.multiple = true
    input.setAttribute('webkitdirectory', '')
    input.style.display = 'none'

    const cleanup = () => input.remove()

    input.addEventListener('change', () => {
      const files = Array.from(input.files ?? [])
      cleanup()
      resolve(files.length > 0 ? new LocalFileInputSource(files) : null)
    })

    // 대부분의 최신 브라우저는 취소 시 'cancel' 이벤트를 지원한다.
    input.addEventListener('cancel', () => {
      cleanup()
      resolve(null)
    })

    document.body.appendChild(input)
    input.click()
  })
}
