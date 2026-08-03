import type { ImageItem, ImageSource } from '../ImageSource'

const DRIVE_FILES_ENDPOINT = 'https://www.googleapis.com/drive/v3/files'
const LIST_FIELDS = 'nextPageToken, files(id,name,createdTime,imageMediaMetadata(width,height))'
const PAGE_SIZE = 100

interface DriveFile {
  id: string
  name: string
  createdTime?: string
  imageMediaMetadata?: { width?: number; height?: number }
}

interface DriveFilesListResponse {
  nextPageToken?: string
  files?: DriveFile[]
}

export abstract class DriveSourceBase implements ImageSource {
  readonly kind = 'gdrive'

  constructor(protected readonly folderId: string) {}

  async list(): Promise<ImageItem[]> {
    const items: ImageItem[] = []
    let pageToken: string | undefined

    do {
      const params = new URLSearchParams({
        q: `'${this.folderId}' in parents and mimeType contains 'image/' and trashed = false`,
        fields: LIST_FIELDS,
        pageSize: String(PAGE_SIZE),
      })
      if (pageToken) params.set('pageToken', pageToken)

      const res = await this.request(`${DRIVE_FILES_ENDPOINT}?${params.toString()}`)
      const data = (await res.json()) as DriveFilesListResponse

      for (const file of data.files ?? []) {
        items.push({
          id: file.id,
          name: file.name,
          createdAt: file.createdTime ? new Date(file.createdTime) : undefined,
          width: file.imageMediaMetadata?.width,
          height: file.imageMediaMetadata?.height,
        })
      }

      pageToken = data.nextPageToken
    } while (pageToken)

    return items
  }

  async getUrl(item: ImageItem): Promise<string> {
    const res = await this.request(`${DRIVE_FILES_ENDPOINT}/${item.id}?alt=media`)
    const blob = await res.blob()
    return URL.createObjectURL(blob)
  }

  revoke(url: string): void {
    URL.revokeObjectURL(url)
  }

  protected abstract request(url: string): Promise<Response>
}
