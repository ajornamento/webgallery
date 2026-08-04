import type { ImageItem, ImageSource } from '../sources/ImageSource'
import { pickLocalFolder } from '../sources/local/pickLocalFolder'
import {
  isFileSystemAccessSupported,
  openRecentLocalFolder,
  pickLocalFolderFsa,
} from '../sources/local/pickLocalFolderFsa'
import { clearRecentDirectoryHandle, loadRecentDirectoryHandle } from '../sources/local/directoryHandleStore'
import { DriveAuthError, GDriveSource } from '../sources/gdrive/GDriveSource'
import { DriveAccessError, PublicGDriveSource } from '../sources/gdrive/PublicGDriveSource'
import { signInWithGoogle } from '../sources/gdrive/googleAuth'
import {
  clearRecentPublicFolderId,
  loadRecentPublicFolderId,
  saveRecentPublicFolderId,
} from '../sources/gdrive/recentPublicLink'
import { parseGoogleDriveFolderId } from '../lib/googleDriveLink'

export interface SourceReadyDetail {
  source: ImageSource
  items: ImageItem[]
}

export class StartScreen extends EventTarget {
  readonly element: HTMLElement
  private readonly messageEl: HTMLParagraphElement
  private readonly openButton: HTMLButtonElement
  private readonly gdriveSignInButton: HTMLButtonElement
  private readonly gdriveFolderForm: HTMLFormElement
  private readonly gdriveFolderInput: HTMLInputElement
  private readonly publicLinkForm: HTMLFormElement
  private readonly publicLinkInput: HTMLInputElement
  private recentButton: HTMLButtonElement | null = null
  private recentPublicLinkButton: HTMLButtonElement | null = null

  constructor() {
    super()
    this.element = document.createElement('div')
    this.element.className = 'flex h-screen flex-col items-center justify-center gap-4 bg-black text-white'

    const title = document.createElement('h1')
    title.className = 'text-2xl font-semibold'
    title.textContent = 'WebGallery'

    this.openButton = document.createElement('button')
    this.openButton.type = 'button'
    this.openButton.className = 'rounded bg-neutral-800 px-4 py-2 hover:bg-neutral-700'
    this.openButton.textContent = isFileSystemAccessSupported() ? '폴더에서 열기' : '로컬 폴더에서 열기'
    this.openButton.addEventListener('click', () => {
      void this.handlePick(isFileSystemAccessSupported() ? pickLocalFolderFsa : pickLocalFolder)
    })

    const gdriveWrap = document.createElement('div')
    gdriveWrap.className = 'flex flex-col items-center gap-2'

    this.gdriveSignInButton = document.createElement('button')
    this.gdriveSignInButton.type = 'button'
    this.gdriveSignInButton.className = 'rounded bg-neutral-800 px-4 py-2 hover:bg-neutral-700'
    this.gdriveSignInButton.textContent = 'Google Drive 로그인'
    this.gdriveSignInButton.addEventListener('click', () => {
      void this.handleGoogleSignIn()
    })

    this.gdriveFolderForm = document.createElement('form')
    this.gdriveFolderForm.className = 'hidden flex items-center gap-2'

    this.gdriveFolderInput = document.createElement('input')
    this.gdriveFolderInput.type = 'text'
    this.gdriveFolderInput.placeholder = '구글 드라이브 폴더 ID 또는 링크'
    this.gdriveFolderInput.className =
      'w-80 rounded bg-neutral-800 px-2 py-1 text-sm text-white placeholder:text-neutral-500'

    const gdriveOpenButton = document.createElement('button')
    gdriveOpenButton.type = 'submit'
    gdriveOpenButton.textContent = '열기'
    gdriveOpenButton.className = 'rounded bg-neutral-800 px-3 py-1 text-sm hover:bg-neutral-700'

    this.gdriveFolderForm.append(this.gdriveFolderInput, gdriveOpenButton)
    this.gdriveFolderForm.addEventListener('submit', (e) => {
      e.preventDefault()
      void this.handleOpenGDriveFolder(this.gdriveFolderInput.value.trim())
    })

    gdriveWrap.append(this.gdriveSignInButton, this.gdriveFolderForm)

    const publicWrap = document.createElement('div')
    publicWrap.className = 'flex flex-col items-center gap-1'

    const publicHint = document.createElement('p')
    publicHint.className = 'text-xs text-neutral-500'
    publicHint.textContent = '링크가 있는 모든 사용자로 공유된 폴더만 로그인 없이 열 수 있습니다.'

    this.publicLinkForm = document.createElement('form')
    this.publicLinkForm.className = 'flex items-center gap-2'

    this.publicLinkInput = document.createElement('input')
    this.publicLinkInput.type = 'text'
    this.publicLinkInput.placeholder = '구글 드라이브 공개 폴더 링크 또는 ID'
    this.publicLinkInput.className =
      'w-80 rounded bg-neutral-800 px-2 py-1 text-sm text-white placeholder:text-neutral-500'

    const publicOpenButton = document.createElement('button')
    publicOpenButton.type = 'submit'
    publicOpenButton.textContent = '링크로 열기'
    publicOpenButton.className = 'rounded bg-neutral-800 px-3 py-1 text-sm hover:bg-neutral-700'

    this.publicLinkForm.append(this.publicLinkInput, publicOpenButton)
    this.publicLinkForm.addEventListener('submit', (e) => {
      e.preventDefault()
      void this.handleOpenPublicLink(this.publicLinkInput.value.trim())
    })

    publicWrap.append(publicHint, this.publicLinkForm)

    this.messageEl = document.createElement('p')
    this.messageEl.className = 'text-sm text-neutral-400'

    this.element.append(title, this.openButton, gdriveWrap, publicWrap, this.messageEl)

    void this.checkRecentFolder()
    this.checkRecentPublicLink()
  }

  private async handleGoogleSignIn(): Promise<void> {
    this.messageEl.textContent = ''

    try {
      await signInWithGoogle()
    } catch (error) {
      console.error('구글 로그인에 실패했습니다.', error)
      this.messageEl.textContent = '구글 로그인에 실패했습니다.'
      return
    }

    this.gdriveSignInButton.classList.add('hidden')
    this.gdriveFolderForm.classList.remove('hidden')
  }

  private async handleOpenGDriveFolder(rawInput: string): Promise<void> {
    this.messageEl.textContent = ''

    if (!rawInput) {
      this.messageEl.textContent = '폴더 ID 또는 링크를 입력해주세요.'
      return
    }

    const folderId = parseGoogleDriveFolderId(rawInput)
    if (!folderId) {
      this.messageEl.textContent = '올바른 구글 드라이브 폴더 링크 또는 ID가 아닙니다.'
      return
    }

    try {
      await this.finishWithSource(new GDriveSource(folderId))
    } catch (error) {
      if (error instanceof DriveAuthError) {
        this.messageEl.textContent = '로그인이 만료되었습니다. 다시 로그인해주세요.'
        this.gdriveFolderForm.classList.add('hidden')
        this.gdriveSignInButton.classList.remove('hidden')
        return
      }
      console.error('구글 드라이브 폴더를 여는 중 오류가 발생했습니다.', error)
      this.messageEl.textContent =
        error instanceof Error ? `구글 드라이브 폴더를 여는 중 오류가 발생했습니다: ${error.message}` : '구글 드라이브 폴더를 여는 중 오류가 발생했습니다.'
    }
  }

  private async handleOpenPublicLink(rawInput: string): Promise<void> {
    this.messageEl.textContent = ''

    if (!rawInput) {
      this.messageEl.textContent = '폴더 링크 또는 ID를 입력해주세요.'
      return
    }

    const folderId = parseGoogleDriveFolderId(rawInput)
    if (!folderId) {
      this.messageEl.textContent = '올바른 구글 드라이브 폴더 링크 또는 ID가 아닙니다.'
      return
    }

    try {
      const opened = await this.finishWithSource(new PublicGDriveSource(folderId))
      if (opened) saveRecentPublicFolderId(folderId)
    } catch (error) {
      if (error instanceof DriveAccessError) {
        this.messageEl.textContent = error.message
        return
      }
      console.error('공개 폴더를 여는 중 오류가 발생했습니다.', error)
      this.messageEl.textContent =
        error instanceof Error ? `공개 폴더를 여는 중 오류가 발생했습니다: ${error.message}` : '공개 폴더를 여는 중 오류가 발생했습니다.'
    }
  }

  private checkRecentPublicLink(): void {
    const folderId = loadRecentPublicFolderId()
    if (!folderId) return

    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'rounded bg-neutral-800 px-3 py-1 text-sm hover:bg-neutral-700'
    button.textContent = '최근 링크 다시 열기'
    button.addEventListener('click', () => {
      void this.handleOpenRecentPublicLink(folderId)
    })
    this.recentPublicLinkButton = button
    this.publicLinkForm.after(button)
  }

  private async handleOpenRecentPublicLink(folderId: string): Promise<void> {
    this.messageEl.textContent = ''

    try {
      await this.finishWithSource(new PublicGDriveSource(folderId))
    } catch (error) {
      if (error instanceof DriveAccessError) {
        this.messageEl.textContent = error.message
      } else {
        console.error('최근 링크를 여는 중 오류가 발생했습니다.', error)
        this.messageEl.textContent = '최근 링크를 여는 중 오류가 발생했습니다.'
      }
      this.recentPublicLinkButton?.remove()
      this.recentPublicLinkButton = null
      clearRecentPublicFolderId()
    }
  }

  private async checkRecentFolder(): Promise<void> {
    if (!isFileSystemAccessSupported()) return

    let handle: FileSystemDirectoryHandle | null
    try {
      handle = await loadRecentDirectoryHandle()
    } catch (error) {
      console.error('최근 폴더 정보를 불러오지 못했습니다.', error)
      return
    }
    if (!handle) return

    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'rounded bg-neutral-800 px-4 py-2 hover:bg-neutral-700'
    button.textContent = `최근 폴더 다시 열기 (${handle.name})`
    button.addEventListener('click', () => {
      void this.handleOpenRecent(handle)
    })
    this.recentButton = button
    this.openButton.after(button)
  }

  private async handleOpenRecent(handle: FileSystemDirectoryHandle): Promise<void> {
    this.messageEl.textContent = ''

    let source: ImageSource | null
    try {
      source = await openRecentLocalFolder(handle)
    } catch (error) {
      console.error('최근 폴더를 여는 중 오류가 발생했습니다.', error)
      source = null
    }

    if (!source) {
      this.messageEl.textContent = '최근 폴더에 접근할 수 없습니다. 다시 선택해주세요.'
      this.recentButton?.remove()
      this.recentButton = null
      void clearRecentDirectoryHandle()
      return
    }

    await this.finishWithSource(source)
  }

  private async handlePick(picker: () => Promise<ImageSource | null>): Promise<void> {
    this.messageEl.textContent = ''

    let source: ImageSource | null
    try {
      source = await picker()
    } catch (error) {
      console.error('폴더를 여는 중 오류가 발생했습니다.', error)
      this.messageEl.textContent = '폴더를 여는 중 오류가 발생했습니다.'
      return
    }

    if (!source) return // 사용자가 선택을 취소함

    await this.finishWithSource(source)
  }

  private async finishWithSource(source: ImageSource): Promise<boolean> {
    const items = await source.list()
    if (items.length === 0) {
      this.messageEl.textContent = '폴더에 이미지가 없습니다.'
      return false
    }

    this.dispatchEvent(new CustomEvent<SourceReadyDetail>('source-ready', { detail: { source, items } }))
    return true
  }
}
