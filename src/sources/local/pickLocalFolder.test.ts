import { afterEach, describe, expect, it } from 'vitest'
import { pickLocalFolder } from './pickLocalFolder'
import { LocalFileInputSource } from './LocalFileInputSource'

function getInput(): HTMLInputElement {
  const input = document.querySelector<HTMLInputElement>('input[type="file"]')
  if (!input) throw new Error('input[type=file]를 찾을 수 없습니다.')
  return input
}

function setFiles(input: HTMLInputElement, files: File[]): void {
  Object.defineProperty(input, 'files', { value: files, configurable: true })
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('pickLocalFolder', () => {
  it('webkitdirectory/multiple 속성을 가진 input을 만들어 클릭한다', () => {
    void pickLocalFolder()
    const input = getInput()
    expect(input.multiple).toBe(true)
    expect(input.hasAttribute('webkitdirectory')).toBe(true)
  })

  it('파일 선택 시 LocalFileInputSource로 resolve되고 input을 제거한다', async () => {
    const promise = pickLocalFolder()
    const input = getInput()
    setFiles(input, [new File(['x'], 'a.jpg')])
    input.dispatchEvent(new Event('change'))

    const source = await promise

    expect(source).toBeInstanceOf(LocalFileInputSource)
    await expect(source?.list()).resolves.toEqual([expect.objectContaining({ name: 'a.jpg' })])
    expect(document.querySelector('input[type="file"]')).toBeNull()
  })

  it('선택된 파일이 없으면 null로 resolve된다', async () => {
    const promise = pickLocalFolder()
    const input = getInput()
    setFiles(input, [])
    input.dispatchEvent(new Event('change'))

    await expect(promise).resolves.toBeNull()
  })

  it('취소(cancel) 시 null로 resolve된다', async () => {
    const promise = pickLocalFolder()
    const input = getInput()
    input.dispatchEvent(new Event('cancel'))

    await expect(promise).resolves.toBeNull()
    expect(document.querySelector('input[type="file"]')).toBeNull()
  })
})
