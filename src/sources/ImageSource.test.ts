import { describe, expect, it } from 'vitest'
import type { ImageItem, ImageSource } from './ImageSource'

function createFakeSource(items: ImageItem[]): ImageSource {
  const urls = new Map<string, string>()
  return {
    kind: 'local',
    async list() {
      return items
    },
    async getUrl(item) {
      const url = `blob:${item.id}`
      urls.set(url, item.id)
      return url
    },
    revoke(url) {
      urls.delete(url)
    },
  }
}

describe('ImageSource', () => {
  it('lists items and resolves a url per item', async () => {
    const item: ImageItem = { id: '1', name: 'photo.jpg' }
    const source = createFakeSource([item])

    await expect(source.list()).resolves.toEqual([item])
    const url = await source.getUrl(item)
    expect(url).toBe('blob:1')
  })
})
