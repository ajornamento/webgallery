const FOLDER_PATH_PATTERN = /\/folders\/([a-zA-Z0-9_-]+)/
const ID_QUERY_PATTERN = /^[a-zA-Z0-9_-]{10,}$/

export function parseGoogleDriveFolderId(input: string): string | null {
  const trimmed = input.trim()
  if (!trimmed) return null

  const folderPathMatch = trimmed.match(FOLDER_PATH_PATTERN)
  if (folderPathMatch?.[1]) return folderPathMatch[1]

  try {
    const url = new URL(trimmed)
    const idParam = url.searchParams.get('id')
    if (idParam) return idParam
  } catch {
    // URL 형식이 아니면 순수 폴더 ID 입력으로 간주하고 아래에서 검사한다.
  }

  if (ID_QUERY_PATTERN.test(trimmed)) return trimmed

  return null
}
