import { afterEach, describe, expect, it, vi } from 'vitest'
import { LocalFileInputSource } from './LocalFileInputSource'

function fakeFile(name: string, opts: { relativePath?: string; lastModified?: number } = {}): File {
  const file = new File(['x'], name, { lastModified: opts.lastModified })
  if (opts.relativePath) {
    Object.defineProperty(file, 'webkitRelativePath', { value: opts.relativePath })
  }
  return file
}

afterEach(() => {
  vi.restoreAllMocks()
  // jsdom은 URL.createObjectURL/revokeObjectURL을 구현하지 않아 테스트에서 직접 부여했다가 정리한다.
  Reflect.deleteProperty(URL, 'createObjectURL')
  Reflect.deleteProperty(URL, 'revokeObjectURL')
})

describe('LocalFileInputSource', () => {
  it('지원하는 이미지 파일만 목록에 포함한다', async () => {
    const files = [
      fakeFile('a.jpg', { relativePath: 'album/a.jpg', lastModified: 1700000000000 }),
      fakeFile('readme.txt', { relativePath: 'album/readme.txt' }),
    ]
    const source = new LocalFileInputSource(files)

    const items = await source.list()

    expect(items).toEqual([{ id: 'album/a.jpg', name: 'a.jpg', createdAt: new Date(1700000000000) }])
  })

  it('webkitRelativePath가 없으면 파일명을 id로 사용한다', async () => {
    const source = new LocalFileInputSource([fakeFile('b.png')])
    const items = await source.list()
    expect(items[0]?.id).toBe('b.png')
  })

  it('getUrl은 대응하는 File로 objectURL을 생성한다', async () => {
    const file = fakeFile('a.jpg', { relativePath: 'album/a.jpg' })
    const createObjectURL = vi.fn().mockReturnValue('blob:mock-url')
    URL.createObjectURL = createObjectURL
    const source = new LocalFileInputSource([file])
    const [item] = await source.list()

    const url = await source.getUrl(item!)

    expect(url).toBe('blob:mock-url')
    expect(createObjectURL).toHaveBeenCalledWith(file)
  })

  it('getUrl은 존재하지 않는 항목에 대해 에러를 던진다', async () => {
    const source = new LocalFileInputSource([])
    await expect(source.getUrl({ id: 'missing', name: 'missing.jpg' })).rejects.toThrow()
  })

  it('revoke는 URL.revokeObjectURL을 호출한다', () => {
    const revokeObjectURL = vi.fn()
    URL.revokeObjectURL = revokeObjectURL
    const source = new LocalFileInputSource([])

    source.revoke('blob:mock-url')

    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url')
  })
})
