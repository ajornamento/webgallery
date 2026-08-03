import { afterEach, describe, expect, it, vi } from 'vitest'
import { LocalFsaSource } from './LocalFsaSource'

interface FakeFileHandle {
  kind: 'file'
  name: string
  getFile(): Promise<File>
}
interface FakeDirHandle {
  kind: 'directory'
  name: string
  values(): AsyncGenerator<FakeFileHandle | FakeDirHandle>
}
type FakeHandle = FakeFileHandle | FakeDirHandle

function fileHandle(name: string, content: File): FakeFileHandle {
  return { kind: 'file', name, getFile: () => Promise.resolve(content) }
}

function dirHandle(name: string, children: FakeHandle[]): FakeDirHandle {
  return {
    kind: 'directory',
    name,
    values: async function* () {
      for (const child of children) yield child
    },
  }
}

function asRoot(handle: FakeDirHandle): FileSystemDirectoryHandle {
  return handle as unknown as FileSystemDirectoryHandle
}

afterEach(() => {
  Reflect.deleteProperty(URL, 'createObjectURL')
  Reflect.deleteProperty(URL, 'revokeObjectURL')
})

describe('LocalFsaSource', () => {
  it('하위 폴더까지 재귀 탐색하며 지원 확장자만 상대 경로 id로 수집한다', async () => {
    const root = dirHandle('root', [
      fileHandle('a.jpg', new File(['x'], 'a.jpg')),
      fileHandle('readme.txt', new File(['x'], 'readme.txt')),
      dirHandle('sub', [fileHandle('b.png', new File(['x'], 'b.png'))]),
    ])

    const source = await LocalFsaSource.create(asRoot(root))
    const items = await source.list()

    expect(items.map((i) => i.id).sort()).toEqual(['a.jpg', 'sub/b.png'])
  })

  it('getUrl/revoke는 수집된 File로 objectURL을 생성/해제한다', async () => {
    const file = new File(['x'], 'a.jpg')
    const root = dirHandle('root', [fileHandle('a.jpg', file)])
    const createObjectURL = vi.fn().mockReturnValue('blob:mock-url')
    const revokeObjectURL = vi.fn()
    URL.createObjectURL = createObjectURL
    URL.revokeObjectURL = revokeObjectURL

    const source = await LocalFsaSource.create(asRoot(root))
    const [item] = await source.list()
    const url = await source.getUrl(item!)
    source.revoke(url)

    expect(createObjectURL).toHaveBeenCalledWith(file)
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url')
  })

  it('빈 폴더면 빈 목록을 반환한다', async () => {
    const source = await LocalFsaSource.create(asRoot(dirHandle('root', [])))
    expect(await source.list()).toEqual([])
  })
})
