import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ImageItem, ImageSource } from '../sources/ImageSource'

const { pickLocalFolder } = vi.hoisted(() => ({ pickLocalFolder: vi.fn() }))
vi.mock('../sources/local/pickLocalFolder', () => ({ pickLocalFolder }))

const { isFileSystemAccessSupported, openRecentLocalFolder, pickLocalFolderFsa } = vi.hoisted(() => ({
  isFileSystemAccessSupported: vi.fn(() => false),
  openRecentLocalFolder: vi.fn(),
  pickLocalFolderFsa: vi.fn(),
}))
vi.mock('../sources/local/pickLocalFolderFsa', () => ({
  isFileSystemAccessSupported,
  openRecentLocalFolder,
  pickLocalFolderFsa,
}))

const { loadRecentDirectoryHandle, clearRecentDirectoryHandle } = vi.hoisted(() => ({
  loadRecentDirectoryHandle: vi.fn<() => Promise<FileSystemDirectoryHandle | null>>(() => Promise.resolve(null)),
  clearRecentDirectoryHandle: vi.fn(),
}))
vi.mock('../sources/local/directoryHandleStore', () => ({ loadRecentDirectoryHandle, clearRecentDirectoryHandle }))

const { signInWithGoogle } = vi.hoisted(() => ({ signInWithGoogle: vi.fn() }))
vi.mock('../sources/gdrive/googleAuth', () => ({ signInWithGoogle }))

const { loadRecentPublicFolderId, saveRecentPublicFolderId, clearRecentPublicFolderId } = vi.hoisted(() => ({
  loadRecentPublicFolderId: vi.fn<() => string | null>(() => null),
  saveRecentPublicFolderId: vi.fn(),
  clearRecentPublicFolderId: vi.fn(),
}))
vi.mock('../sources/gdrive/recentPublicLink', () => ({
  loadRecentPublicFolderId,
  saveRecentPublicFolderId,
  clearRecentPublicFolderId,
}))

const { GDriveSourceMock, gdriveList, gdriveConstructedIds } = vi.hoisted(() => {
  const gdriveList = vi.fn<() => Promise<ImageItem[]>>(() => Promise.resolve([]))
  const gdriveConstructedIds: string[] = []
  class GDriveSourceMock {
    readonly kind = 'gdrive'
    constructor(public folderId: string) {
      gdriveConstructedIds.push(folderId)
    }
    list = gdriveList
    getUrl = vi.fn()
  }
  return { GDriveSourceMock, gdriveList, gdriveConstructedIds }
})
vi.mock('../sources/gdrive/GDriveSource', async () => {
  const actual = await vi.importActual<typeof import('../sources/gdrive/GDriveSource')>('../sources/gdrive/GDriveSource')
  return { DriveAuthError: actual.DriveAuthError, GDriveSource: GDriveSourceMock }
})

const { PublicGDriveSourceMock, publicList, publicConstructedIds } = vi.hoisted(() => {
  const publicList = vi.fn<() => Promise<ImageItem[]>>(() => Promise.resolve([]))
  const publicConstructedIds: string[] = []
  class PublicGDriveSourceMock {
    readonly kind = 'gdrive'
    constructor(public folderId: string) {
      publicConstructedIds.push(folderId)
    }
    list = publicList
    getUrl = vi.fn()
  }
  return { PublicGDriveSourceMock, publicList, publicConstructedIds }
})
vi.mock('../sources/gdrive/PublicGDriveSource', async () => {
  const actual =
    await vi.importActual<typeof import('../sources/gdrive/PublicGDriveSource')>('../sources/gdrive/PublicGDriveSource')
  return { DriveAccessError: actual.DriveAccessError, PublicGDriveSource: PublicGDriveSourceMock }
})

const { StartScreen } = await import('./StartScreen')
const { DriveAuthError } = await import('../sources/gdrive/GDriveSource')
const { DriveAccessError } = await import('../sources/gdrive/PublicGDriveSource')
type SourceReadyDetail = { source: ImageSource; items: ImageItem[] }

function fakeSource(items: ImageItem[]): ImageSource {
  return {
    kind: 'local',
    list: () => Promise.resolve(items),
    getUrl: () => Promise.resolve('blob:mock'),
  }
}

afterEach(() => {
  vi.resetAllMocks()
  isFileSystemAccessSupported.mockReturnValue(false)
  loadRecentDirectoryHandle.mockResolvedValue(null)
  loadRecentPublicFolderId.mockReturnValue(null)
  gdriveList.mockResolvedValue([])
  publicList.mockResolvedValue([])
  gdriveConstructedIds.length = 0
  publicConstructedIds.length = 0
})

function buttons(screen: InstanceType<typeof StartScreen>): HTMLButtonElement[] {
  return Array.from(screen.element.querySelectorAll('button'))
}

function findButton(screen: InstanceType<typeof StartScreen>, text: string): HTMLButtonElement {
  const button = buttons(screen).find((b) => b.textContent === text)
  if (!button) throw new Error(`"${text}" 버튼을 찾을 수 없습니다.`)
  return button
}

describe('StartScreen (File System Access 미지원 환경)', () => {
  it('로컬 폴더에서 열기 버튼이 표시되고 취소 시 아무 일도 없다', async () => {
    pickLocalFolder.mockResolvedValue(null)
    const screen = new StartScreen()

    findButton(screen, '로컬 폴더에서 열기').click()
    await vi.waitFor(() => expect(pickLocalFolder).toHaveBeenCalled())
  })

  it('이미지가 없는 폴더면 안내 문구를 보여준다', async () => {
    pickLocalFolder.mockResolvedValue(fakeSource([]))
    const screen = new StartScreen()

    findButton(screen, '로컬 폴더에서 열기').click()

    await vi.waitFor(() => expect(screen.element.textContent).toContain('이미지가 없습니다'))
  })

  it('이미지가 있으면 source-ready 이벤트를 dispatch한다', async () => {
    const items: ImageItem[] = [{ id: '1', name: 'a.jpg' }]
    pickLocalFolder.mockResolvedValue(fakeSource(items))
    const screen = new StartScreen()
    const handler = vi.fn()
    screen.addEventListener('source-ready', handler)

    findButton(screen, '로컬 폴더에서 열기').click()

    await vi.waitFor(() => expect(handler).toHaveBeenCalledTimes(1))
    const detail = (handler.mock.calls[0]?.[0] as CustomEvent<SourceReadyDetail>).detail
    expect(detail.items).toEqual(items)
  })
})

describe('StartScreen (File System Access 지원 환경)', () => {
  it('저장된 핸들이 없으면 "최근 폴더" 버튼이 없다', async () => {
    isFileSystemAccessSupported.mockReturnValue(true)
    loadRecentDirectoryHandle.mockResolvedValue(null)
    const screen = new StartScreen()

    await vi.waitFor(() => expect(loadRecentDirectoryHandle).toHaveBeenCalled())
    expect(buttons(screen).some((b) => b.textContent?.startsWith('최근 폴더'))).toBe(false)
    expect(() => findButton(screen, '폴더에서 열기')).not.toThrow()
  })

  it('버튼 클릭 시 pickLocalFolderFsa를 사용한다', async () => {
    isFileSystemAccessSupported.mockReturnValue(true)
    pickLocalFolderFsa.mockResolvedValue(null)
    const screen = new StartScreen()

    findButton(screen, '폴더에서 열기').click()

    await vi.waitFor(() => expect(pickLocalFolderFsa).toHaveBeenCalled())
  })

  it('저장된 핸들이 있으면 "최근 폴더" 버튼을 추가로 보여준다', async () => {
    isFileSystemAccessSupported.mockReturnValue(true)
    const handle = { name: '사진폴더' } as unknown as FileSystemDirectoryHandle
    loadRecentDirectoryHandle.mockResolvedValue(handle)
    const screen = new StartScreen()

    await vi.waitFor(() => {
      expect(() => findButton(screen, '최근 폴더 다시 열기 (사진폴더)')).not.toThrow()
    })
  })

  it('최근 폴더 버튼 클릭이 성공하면 source-ready를 dispatch한다', async () => {
    isFileSystemAccessSupported.mockReturnValue(true)
    const handle = { name: '사진폴더' } as unknown as FileSystemDirectoryHandle
    loadRecentDirectoryHandle.mockResolvedValue(handle)
    const items: ImageItem[] = [{ id: '1', name: 'a.jpg' }]
    openRecentLocalFolder.mockResolvedValue(fakeSource(items))

    const screen = new StartScreen()
    const handler = vi.fn()
    screen.addEventListener('source-ready', handler)
    await vi.waitFor(() => expect(() => findButton(screen, '최근 폴더 다시 열기 (사진폴더)')).not.toThrow())

    findButton(screen, '최근 폴더 다시 열기 (사진폴더)').click()

    await vi.waitFor(() => expect(handler).toHaveBeenCalledTimes(1))
    expect(openRecentLocalFolder).toHaveBeenCalledWith(handle)
  })

  it('최근 폴더 접근이 거부되면 안내 문구를 보여주고 버튼을 없애며 핸들을 지운다', async () => {
    isFileSystemAccessSupported.mockReturnValue(true)
    const handle = { name: '사진폴더' } as unknown as FileSystemDirectoryHandle
    loadRecentDirectoryHandle.mockResolvedValue(handle)
    openRecentLocalFolder.mockResolvedValue(null)

    const screen = new StartScreen()
    await vi.waitFor(() => expect(() => findButton(screen, '최근 폴더 다시 열기 (사진폴더)')).not.toThrow())

    findButton(screen, '최근 폴더 다시 열기 (사진폴더)').click()

    await vi.waitFor(() => expect(screen.element.textContent).toContain('접근할 수 없습니다'))
    expect(clearRecentDirectoryHandle).toHaveBeenCalled()
    expect(buttons(screen).some((b) => b.textContent?.startsWith('최근 폴더'))).toBe(false)
  })
})

describe('StartScreen (Google Drive)', () => {
  it('로그인 성공 시 폴더 ID 입력 폼이 나타난다', async () => {
    signInWithGoogle.mockResolvedValue('token')
    const screen = new StartScreen()

    findButton(screen, 'Google Drive 로그인').click()

    await vi.waitFor(() => {
      const form = screen.element.querySelector('form')
      expect(form?.classList.contains('hidden')).toBe(false)
    })
  })

  it('로그인 실패 시 안내 문구만 표시된다', async () => {
    signInWithGoogle.mockRejectedValue(new Error('거부됨'))
    const screen = new StartScreen()

    findButton(screen, 'Google Drive 로그인').click()

    await vi.waitFor(() => expect(screen.element.textContent).toContain('구글 로그인에 실패했습니다'))
    expect(screen.element.querySelector('form')?.classList.contains('hidden')).toBe(true)
  })

  it('폴더 ID를 제출하면 GDriveSource로 source-ready를 dispatch한다', async () => {
    signInWithGoogle.mockResolvedValue('token')
    const items: ImageItem[] = [{ id: 'g1', name: 'photo.jpg' }]
    gdriveList.mockResolvedValue(items)

    const screen = new StartScreen()
    findButton(screen, 'Google Drive 로그인').click()
    await vi.waitFor(() => expect(screen.element.querySelector('form')?.classList.contains('hidden')).toBe(false))

    const input = screen.element.querySelector<HTMLInputElement>('input[type="text"]')
    if (!input) throw new Error('폴더 ID input을 찾을 수 없습니다.')
    input.value = 'folder-abc'

    const handler = vi.fn()
    screen.addEventListener('source-ready', handler)
    screen.element.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }))

    await vi.waitFor(() => expect(handler).toHaveBeenCalledTimes(1))
    const detail = (handler.mock.calls[0]?.[0] as CustomEvent<SourceReadyDetail>).detail
    expect(detail.items).toEqual(items)
  })

  it('폴더 ID가 비어있으면 안내 문구를 보여준다', async () => {
    signInWithGoogle.mockResolvedValue('token')
    const screen = new StartScreen()
    findButton(screen, 'Google Drive 로그인').click()
    await vi.waitFor(() => expect(screen.element.querySelector('form')?.classList.contains('hidden')).toBe(false))

    screen.element.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }))

    await vi.waitFor(() => expect(screen.element.textContent).toContain('폴더 ID 또는 링크를 입력해주세요'))
  })

  it('폴더 링크를 붙여넣어도 ID를 추출해 연다', async () => {
    signInWithGoogle.mockResolvedValue('token')
    gdriveList.mockResolvedValue([{ id: 'g1', name: 'photo.jpg' }])

    const screen = new StartScreen()
    findButton(screen, 'Google Drive 로그인').click()
    await vi.waitFor(() => expect(screen.element.querySelector('form')?.classList.contains('hidden')).toBe(false))

    const input = screen.element.querySelector<HTMLInputElement>('input[type="text"]')
    if (!input) throw new Error('폴더 ID input을 찾을 수 없습니다.')
    input.value = 'https://drive.google.com/drive/folders/folder-abc?usp=sharing'
    screen.element.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }))

    await vi.waitFor(() => expect(gdriveConstructedIds).toEqual(['folder-abc']))
  })

  it('DriveAuthError가 발생하면 다시 로그인 버튼으로 돌아간다', async () => {
    signInWithGoogle.mockResolvedValue('token')
    gdriveList.mockRejectedValue(new DriveAuthError('만료됨'))

    const screen = new StartScreen()
    findButton(screen, 'Google Drive 로그인').click()
    await vi.waitFor(() => expect(screen.element.querySelector('form')?.classList.contains('hidden')).toBe(false))

    const input = screen.element.querySelector<HTMLInputElement>('input[type="text"]')
    if (!input) throw new Error('폴더 ID input을 찾을 수 없습니다.')
    input.value = 'folder-abc'
    screen.element.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }))

    await vi.waitFor(() => expect(screen.element.textContent).toContain('다시 로그인해주세요'))
    expect(screen.element.querySelector('form')?.classList.contains('hidden')).toBe(true)
    expect(() => findButton(screen, 'Google Drive 로그인')).not.toThrow()
  })

  it('DriveAuthError가 아닌 에러가 발생하면 구체적인 사유를 보여준다', async () => {
    signInWithGoogle.mockResolvedValue('token')
    gdriveList.mockRejectedValue(new Error('요청이 실패했습니다 (500).'))

    const screen = new StartScreen()
    findButton(screen, 'Google Drive 로그인').click()
    await vi.waitFor(() => expect(screen.element.querySelector('form')?.classList.contains('hidden')).toBe(false))

    const input = screen.element.querySelector<HTMLInputElement>('input[type="text"]')
    if (!input) throw new Error('폴더 ID input을 찾을 수 없습니다.')
    input.value = 'folder-abc'
    screen.element.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }))

    await vi.waitFor(() => expect(screen.element.textContent).toContain('요청이 실패했습니다 (500).'))
  })
})

describe('StartScreen (공개 링크로 열기)', () => {
  function publicForm(screen: InstanceType<typeof StartScreen>): HTMLFormElement {
    const form = Array.from(screen.element.querySelectorAll('form'))[1]
    if (!form) throw new Error('공개 링크 폼을 찾을 수 없습니다.')
    return form
  }

  function publicInput(screen: InstanceType<typeof StartScreen>): HTMLInputElement {
    const input = Array.from(screen.element.querySelectorAll<HTMLInputElement>('input[type="text"]'))[1]
    if (!input) throw new Error('공개 링크 input을 찾을 수 없습니다.')
    return input
  }

  it('로그인 없이도 항상 표시된다', () => {
    const screen = new StartScreen()
    expect(() => publicForm(screen)).not.toThrow()
  })

  it('링크를 제출하면 PublicGDriveSource로 source-ready를 dispatch한다', async () => {
    const items: ImageItem[] = [{ id: 'p1', name: 'public.jpg' }]
    publicList.mockResolvedValue(items)

    const screen = new StartScreen()
    const handler = vi.fn()
    screen.addEventListener('source-ready', handler)

    publicInput(screen).value = 'https://drive.google.com/drive/folders/public-folder'
    publicForm(screen).dispatchEvent(new Event('submit', { cancelable: true }))

    await vi.waitFor(() => expect(handler).toHaveBeenCalledTimes(1))
    expect(publicConstructedIds).toEqual(['public-folder'])
    const detail = (handler.mock.calls[0]?.[0] as CustomEvent<SourceReadyDetail>).detail
    expect(detail.items).toEqual(items)
    expect(saveRecentPublicFolderId).toHaveBeenCalledWith('public-folder')
  })

  it('입력이 비어있으면 안내 문구를 보여준다', async () => {
    const screen = new StartScreen()

    publicForm(screen).dispatchEvent(new Event('submit', { cancelable: true }))

    await vi.waitFor(() => expect(screen.element.textContent).toContain('폴더 링크 또는 ID를 입력해주세요'))
  })

  it('올바르지 않은 링크면 안내 문구를 보여준다', async () => {
    const screen = new StartScreen()

    publicInput(screen).value = 'not a link'
    publicForm(screen).dispatchEvent(new Event('submit', { cancelable: true }))

    await vi.waitFor(() =>
      expect(screen.element.textContent).toContain('올바른 구글 드라이브 폴더 링크 또는 ID가 아닙니다'),
    )
  })

  it('DriveAccessError가 발생하면 안내 문구를 보여준다', async () => {
    publicList.mockRejectedValue(new DriveAccessError('공개 폴더 아님'))
    const screen = new StartScreen()

    publicInput(screen).value = 'public-folder-id-long-enough'
    publicForm(screen).dispatchEvent(new Event('submit', { cancelable: true }))

    await vi.waitFor(() => expect(screen.element.textContent).toContain('공개 폴더 아님'))
  })

  it('DriveAccessError가 아닌 에러(예: API 키 미설정)가 발생하면 구체적인 사유를 보여준다', async () => {
    publicList.mockRejectedValue(new Error('VITE_GOOGLE_API_KEY가 설정되지 않았습니다. .env.local을 확인하세요.'))
    const screen = new StartScreen()

    publicInput(screen).value = 'public-folder-id-long-enough'
    publicForm(screen).dispatchEvent(new Event('submit', { cancelable: true }))

    await vi.waitFor(() =>
      expect(screen.element.textContent).toContain('VITE_GOOGLE_API_KEY가 설정되지 않았습니다'),
    )
  })
})

describe('StartScreen (공개 링크 최근 사용)', () => {
  it('저장된 링크가 없으면 "최근 링크" 버튼이 없다', () => {
    loadRecentPublicFolderId.mockReturnValue(null)
    const screen = new StartScreen()

    expect(loadRecentPublicFolderId).toHaveBeenCalled()
    expect(buttons(screen).some((b) => b.textContent === '최근 링크 다시 열기')).toBe(false)
  })

  it('저장된 링크가 있으면 "최근 링크" 버튼을 보여준다', () => {
    loadRecentPublicFolderId.mockReturnValue('recent-folder-id')
    const screen = new StartScreen()

    expect(() => findButton(screen, '최근 링크 다시 열기')).not.toThrow()
  })

  it('최근 링크 버튼 클릭이 성공하면 저장된 폴더 ID로 source-ready를 dispatch한다', async () => {
    loadRecentPublicFolderId.mockReturnValue('recent-folder-id')
    const items: ImageItem[] = [{ id: 'p1', name: 'public.jpg' }]
    publicList.mockResolvedValue(items)

    const screen = new StartScreen()
    const handler = vi.fn()
    screen.addEventListener('source-ready', handler)

    findButton(screen, '최근 링크 다시 열기').click()

    await vi.waitFor(() => expect(handler).toHaveBeenCalledTimes(1))
    expect(publicConstructedIds).toEqual(['recent-folder-id'])
  })

  it('최근 링크 열기가 실패하면 안내 문구를 보여주고 버튼을 없애며 저장된 값을 지운다', async () => {
    loadRecentPublicFolderId.mockReturnValue('recent-folder-id')
    publicList.mockRejectedValue(new DriveAccessError('더 이상 공개되지 않음'))

    const screen = new StartScreen()
    findButton(screen, '최근 링크 다시 열기').click()

    await vi.waitFor(() => expect(screen.element.textContent).toContain('더 이상 공개되지 않음'))
    expect(clearRecentPublicFolderId).toHaveBeenCalled()
    expect(buttons(screen).some((b) => b.textContent === '최근 링크 다시 열기')).toBe(false)
  })
})
