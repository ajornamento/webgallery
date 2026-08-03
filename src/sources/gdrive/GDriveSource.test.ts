import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { getAccessToken } = vi.hoisted(() => ({ getAccessToken: vi.fn() }))
vi.mock('./googleAuth', () => ({ getAccessToken }))

const { DriveAuthError, GDriveSource } = await import('./GDriveSource')

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

beforeEach(() => {
  getAccessToken.mockReturnValue('test-token')
})

afterEach(() => {
  vi.unstubAllGlobals()
  Reflect.deleteProperty(URL, 'createObjectURL')
  Reflect.deleteProperty(URL, 'revokeObjectURL')
})

describe('GDriveSource.list', () => {
  it('페이지네이션을 따라가며 이미지 파일을 ImageItem[]으로 변환한다', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          nextPageToken: 'page2',
          files: [
            {
              id: '1',
              name: 'a.jpg',
              createdTime: '2024-01-01T00:00:00.000Z',
              imageMediaMetadata: { width: 100, height: 200 },
            },
          ],
        }),
      )
      .mockResolvedValueOnce(jsonResponse({ files: [{ id: '2', name: 'b.jpg' }] }))
    vi.stubGlobal('fetch', fetchMock)

    const source = new GDriveSource('folder-123')
    const items = await source.list()

    expect(items).toEqual([
      { id: '1', name: 'a.jpg', createdAt: new Date('2024-01-01T00:00:00.000Z'), width: 100, height: 200 },
      { id: '2', name: 'b.jpg', createdAt: undefined, width: undefined, height: undefined },
    ])
    expect(fetchMock).toHaveBeenCalledTimes(2)

    const firstUrl = new URL(fetchMock.mock.calls[0]?.[0] as string)
    expect(firstUrl.searchParams.get('q')).toBe(
      "'folder-123' in parents and mimeType contains 'image/' and trashed = false",
    )
    expect(firstUrl.searchParams.get('pageSize')).toBe('100')
    expect(firstUrl.searchParams.has('pageToken')).toBe(false)

    const secondUrl = new URL(fetchMock.mock.calls[1]?.[0] as string)
    expect(secondUrl.searchParams.get('pageToken')).toBe('page2')

    const [, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect((options.headers as Record<string, string>).Authorization).toBe('Bearer test-token')
  })

  it('토큰이 없으면 DriveAuthError를 던지고 fetch를 호출하지 않는다', async () => {
    getAccessToken.mockReturnValue(null)
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    const source = new GDriveSource('folder-123')

    await expect(source.list()).rejects.toBeInstanceOf(DriveAuthError)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('401 응답이면 DriveAuthError를 던진다', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(null, { status: 401 })),
    )
    const source = new GDriveSource('folder-123')

    await expect(source.list()).rejects.toBeInstanceOf(DriveAuthError)
  })

  it('그 외 실패 상태면 일반 에러를 던진다', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(null, { status: 500 })),
    )
    const source = new GDriveSource('folder-123')

    await expect(source.list()).rejects.toThrow('500')
  })
})

describe('GDriveSource.getUrl / revoke', () => {
  it('올바른 URL과 헤더로 요청해 objectURL을 만든다', async () => {
    const blob = new Blob(['x'])
    const fetchMock = vi.fn().mockResolvedValue(new Response(blob, { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    const createObjectURL = vi.fn().mockReturnValue('blob:mock-url')
    URL.createObjectURL = createObjectURL

    const source = new GDriveSource('folder-123')
    const url = await source.getUrl({ id: 'file-1', name: 'a.jpg' })

    expect(url).toBe('blob:mock-url')
    const [calledUrl, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(calledUrl).toBe('https://www.googleapis.com/drive/v3/files/file-1?alt=media')
    expect((options.headers as Record<string, string>).Authorization).toBe('Bearer test-token')
  })

  it('revoke는 URL.revokeObjectURL을 호출한다', () => {
    const revokeObjectURL = vi.fn()
    URL.revokeObjectURL = revokeObjectURL
    const source = new GDriveSource('folder-123')

    source.revoke('blob:mock-url')

    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url')
  })
})
