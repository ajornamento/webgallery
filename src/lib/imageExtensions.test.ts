import { describe, expect, it } from 'vitest'
import { isSupportedImageFile } from './imageExtensions'

function fakeFile(name: string): File {
  return new File(['x'], name)
}

describe('isSupportedImageFile', () => {
  it.each(['photo.jpg', 'photo.JPEG', 'photo.png', 'photo.gif', 'photo.webp', 'photo.avif', 'photo.bmp'])(
    '%s 는 지원 확장자다',
    (name) => {
      expect(isSupportedImageFile(fakeFile(name))).toBe(true)
    },
  )

  it.each(['photo.heic', 'notes.txt', 'archive.zip', 'noextension'])('%s 는 지원하지 않는다', (name) => {
    expect(isSupportedImageFile(fakeFile(name))).toBe(false)
  })
})
