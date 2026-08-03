import { describe, expect, it } from 'vitest'
import { getPreloadIndices } from './preloadWindow'

describe('getPreloadIndices', () => {
  it('현재 인덱스부터 windowSize만큼 다음 인덱스를 포함한다', () => {
    expect(getPreloadIndices(2, 10, 2, true)).toEqual([2, 3, 4])
  })

  it('loop=false면 끝을 넘어가는 인덱스는 자른다', () => {
    expect(getPreloadIndices(8, 10, 2, false)).toEqual([8, 9])
  })

  it('loop=true면 끝에서 처음으로 순환한다', () => {
    expect(getPreloadIndices(9, 10, 2, true)).toEqual([9, 0, 1])
  })

  it('길이가 0이면 빈 배열', () => {
    expect(getPreloadIndices(0, 0, 2, true)).toEqual([])
  })

  it('길이가 windowSize보다 작으면 중복 없이 반환한다', () => {
    expect(getPreloadIndices(0, 2, 3, true)).toEqual([0, 1])
  })
})
