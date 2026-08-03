export interface ImageItem {
  id: string
  name: string
  createdAt?: Date
  width?: number
  height?: number
}

export interface ImageSource {
  readonly kind: 'local' | 'gdrive'
  list(): Promise<ImageItem[]>
  getUrl(item: ImageItem): Promise<string>
  revoke?(url: string): void
}
