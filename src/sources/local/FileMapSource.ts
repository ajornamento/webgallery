import type { ImageItem, ImageSource } from '../ImageSource'

export abstract class FileMapSource implements ImageSource {
  readonly kind = 'local'
  protected readonly filesById = new Map<string, File>()

  async list(): Promise<ImageItem[]> {
    return Array.from(this.filesById.entries()).map(([id, file]) => ({
      id,
      name: file.name,
      createdAt: new Date(file.lastModified),
    }))
  }

  async getUrl(item: ImageItem): Promise<string> {
    const file = this.filesById.get(item.id)
    if (!file) {
      throw new Error(`파일을 찾을 수 없습니다: ${item.name}`)
    }
    return URL.createObjectURL(file)
  }

  revoke(url: string): void {
    URL.revokeObjectURL(url)
  }
}
