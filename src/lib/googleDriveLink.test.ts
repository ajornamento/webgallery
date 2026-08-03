import { describe, expect, it } from 'vitest'
import { parseGoogleDriveFolderId } from './googleDriveLink'

describe('parseGoogleDriveFolderId', () => {
  it('/folders/<id> 경로가 있는 링크에서 ID를 추출한다', () => {
    expect(parseGoogleDriveFolderId('https://drive.google.com/drive/folders/1AbC-XyZ_2Q3?usp=sharing')).toBe(
      '1AbC-XyZ_2Q3',
    )
  })

  it('사용자별 경로(/drive/u/0/folders/<id>)도 인식한다', () => {
    expect(parseGoogleDriveFolderId('https://drive.google.com/drive/u/0/folders/1AbC-XyZ_2Q3')).toBe('1AbC-XyZ_2Q3')
  })

  it('?id=<id> 쿼리 형태의 링크에서 ID를 추출한다', () => {
    expect(parseGoogleDriveFolderId('https://drive.google.com/open?id=1AbC-XyZ_2Q3')).toBe('1AbC-XyZ_2Q3')
  })

  it('순수 폴더 ID를 그대로 반환한다', () => {
    expect(parseGoogleDriveFolderId('1AbC-XyZ_2Q3oLongEnoughId')).toBe('1AbC-XyZ_2Q3oLongEnoughId')
  })

  it('앞뒤 공백은 제거한다', () => {
    expect(parseGoogleDriveFolderId('  1AbC-XyZ_2Q3oLongEnoughId  ')).toBe('1AbC-XyZ_2Q3oLongEnoughId')
  })

  it('빈 문자열이나 알아볼 수 없는 입력은 null을 반환한다', () => {
    expect(parseGoogleDriveFolderId('')).toBeNull()
    expect(parseGoogleDriveFolderId('   ')).toBeNull()
    expect(parseGoogleDriveFolderId('short')).toBeNull()
    expect(parseGoogleDriveFolderId('https://example.com/no-id-here')).toBeNull()
  })
})
