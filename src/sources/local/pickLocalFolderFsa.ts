import { LocalFsaSource } from './LocalFsaSource'
import { saveRecentDirectoryHandle } from './directoryHandleStore'

export function isFileSystemAccessSupported(): boolean {
  return typeof window !== 'undefined' && 'showDirectoryPicker' in window
}

export async function pickLocalFolderFsa(): Promise<LocalFsaSource | null> {
  let handle: FileSystemDirectoryHandle
  try {
    handle = await window.showDirectoryPicker()
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return null
    throw error
  }

  await saveRecentDirectoryHandle(handle)
  return LocalFsaSource.create(handle)
}

export async function openRecentLocalFolder(handle: FileSystemDirectoryHandle): Promise<LocalFsaSource | null> {
  const permission = await handle.requestPermission({ mode: 'read' })
  if (permission !== 'granted') return null
  return LocalFsaSource.create(handle)
}
