import { afterEach, describe, expect, it, vi } from 'vitest'

const { saveRecentDirectoryHandle } = vi.hoisted(() => ({ saveRecentDirectoryHandle: vi.fn() }))
vi.mock('./directoryHandleStore', () => ({ saveRecentDirectoryHandle }))

const { create } = vi.hoisted(() => ({ create: vi.fn() }))
vi.mock('./LocalFsaSource', () => ({ LocalFsaSource: { create } }))

const { isFileSystemAccessSupported, pickLocalFolderFsa, openRecentLocalFolder } = await import('./pickLocalFolderFsa')

function fakeHandle(requestPermission: () => Promise<PermissionState> = () => Promise.resolve('granted')) {
  return { requestPermission } as unknown as FileSystemDirectoryHandle
}

afterEach(() => {
  vi.resetAllMocks()
  Reflect.deleteProperty(window, 'showDirectoryPicker')
})

describe('isFileSystemAccessSupported', () => {
  it('showDirectoryPicker가 있으면 true', () => {
    window.showDirectoryPicker = vi.fn()
    expect(isFileSystemAccessSupported()).toBe(true)
  })

  it('없으면 false', () => {
    expect(isFileSystemAccessSupported()).toBe(false)
  })
})

describe('pickLocalFolderFsa', () => {
  it('사용자가 취소(AbortError)하면 null을 반환하고 저장하지 않는다', async () => {
    window.showDirectoryPicker = vi.fn().mockRejectedValue(new DOMException('취소됨', 'AbortError'))

    const result = await pickLocalFolderFsa()

    expect(result).toBeNull()
    expect(saveRecentDirectoryHandle).not.toHaveBeenCalled()
  })

  it('성공하면 핸들을 저장하고 소스를 생성한다', async () => {
    const handle = fakeHandle()
    window.showDirectoryPicker = vi.fn().mockResolvedValue(handle)
    const fakeSource = {}
    create.mockResolvedValue(fakeSource)

    const result = await pickLocalFolderFsa()

    expect(saveRecentDirectoryHandle).toHaveBeenCalledWith(handle)
    expect(create).toHaveBeenCalledWith(handle)
    expect(result).toBe(fakeSource)
  })

  it('AbortError가 아닌 에러는 그대로 던진다', async () => {
    window.showDirectoryPicker = vi.fn().mockRejectedValue(new Error('디스크 오류'))

    await expect(pickLocalFolderFsa()).rejects.toThrow('디스크 오류')
  })
})

describe('openRecentLocalFolder', () => {
  it('권한이 승인되면 소스를 생성한다', async () => {
    const handle = fakeHandle(() => Promise.resolve('granted'))
    const fakeSource = {}
    create.mockResolvedValue(fakeSource)

    const result = await openRecentLocalFolder(handle)

    expect(result).toBe(fakeSource)
  })

  it('권한이 거부되면 null을 반환한다', async () => {
    const handle = fakeHandle(() => Promise.resolve('denied'))

    const result = await openRecentLocalFolder(handle)

    expect(result).toBeNull()
    expect(create).not.toHaveBeenCalled()
  })
})
