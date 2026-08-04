const RECENT_KEY = 'webgallery:recent-public-folder-id'

export function saveRecentPublicFolderId(folderId: string): void {
  localStorage.setItem(RECENT_KEY, folderId)
}

export function loadRecentPublicFolderId(): string | null {
  return localStorage.getItem(RECENT_KEY)
}

export function clearRecentPublicFolderId(): void {
  localStorage.removeItem(RECENT_KEY)
}
