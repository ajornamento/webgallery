import { describe, expect, it } from 'vitest'
import type { ImageItem } from '../sources/ImageSource'
import { sortImageItems } from './sort'

function item(name: string, createdAt?: Date): ImageItem {
  return { id: name, name, createdAt }
}

describe('sortImageItems', () => {
  it('name 정렬: 파일명 오름차순', () => {
    const items = [item('b.jpg'), item('a.jpg'), item('c.jpg')]
    expect(sortImageItems(items, 'name').map((i) => i.name)).toEqual(['a.jpg', 'b.jpg', 'c.jpg'])
  })

  it('name 정렬은 원본 배열을 변형하지 않는다', () => {
    const items = [item('b.jpg'), item('a.jpg')]
    sortImageItems(items, 'name')
    expect(items.map((i) => i.name)).toEqual(['b.jpg', 'a.jpg'])
  })

  it('date 정렬: 촬영일시 오름차순, 없는 항목은 뒤로', () => {
    const withDate1 = item('x.jpg', new Date(2000))
    const withDate2 = item('y.jpg', new Date(1000))
    const noDate = item('z.jpg')
    const result = sortImageItems([withDate1, noDate, withDate2], 'date')
    expect(result.map((i) => i.name)).toEqual(['y.jpg', 'x.jpg', 'z.jpg'])
  })

  it('random 정렬: 개수와 원소는 보존된다', () => {
    const items = [item('a.jpg'), item('b.jpg'), item('c.jpg'), item('d.jpg')]
    const result = sortImageItems(items, 'random')
    expect(result).toHaveLength(items.length)
    expect(new Set(result.map((i) => i.id))).toEqual(new Set(items.map((i) => i.id)))
  })
})
