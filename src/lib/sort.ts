import type { ImageItem } from '../sources/ImageSource'

export type SortOrder = 'name' | 'date' | 'random'

export function sortImageItems(items: ImageItem[], order: SortOrder): ImageItem[] {
  switch (order) {
    case 'name':
      return [...items].sort((a, b) => a.name.localeCompare(b.name))
    case 'date':
      return [...items].sort((a, b) => {
        if (!a.createdAt && !b.createdAt) return 0
        if (!a.createdAt) return 1
        if (!b.createdAt) return -1
        return a.createdAt.getTime() - b.createdAt.getTime()
      })
    case 'random':
      return shuffle(items)
  }
}

function shuffle<T>(items: T[]): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j]!, result[i]!]
  }
  return result
}
