import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { DriveAccessError, PublicGDriveSource } = await import('./PublicGDriveSource')

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

beforeEach(() => {
  vi.stubEnv('VITE_GOOGLE_API_KEY', 'test-api-key')
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  Reflect.deleteProperty(URL, 'createObjectURL')
  Reflect.deleteProperty(URL, 'revokeObjectURL')
})

describe('PublicGDriveSource.list', () => {
  it('요청 URL에 API 키를 쿼리로 붙이고 페이지네이션을 따라간다', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({ nextPageToken: 'page2', files: [{ id: '1', name: 'a.jpg' }] }),
      )
      .mockResolvedValueOnce(jsonResponse({ files: [{ id: '2', name: 'b.jpg' }] }))
    vi.stubGlobal('fetch', fetchMock)

    const source = new PublicGDriveSource('folder-123')
    const items = await source.list()

    expect(items.map((i) => i.id)).toEqual(['1', '2'])

    const firstUrl = new URL(fetchMock.mock.calls[0]?.[0] as string)
    expect(firstUrl.searchParams.get('key')).toBe('test-api-key')
    expect(firstUrl.searchParams.get('q')).toBe(
      "'folder-123' in parents and mimeType contains 'image/' and trashed = false",
    )
    expect(fetchMock.mock.calls[0]?.[1]).toBeUndefined()

    const secondUrl = new URL(fetchMock.mock.calls[1]?.[0] as string)
    expect(secondUrl.searchParams.get('pageToken')).toBe('page2')
    expect(secondUrl.searchParams.get('key')).toBe('test-api-key')
  })

  it('403이면 DriveAccessError를 던진다', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 403 })))
    const source = new PublicGDriveSource('folder-123')

    await expect(source.list()).rejects.toBeInstanceOf(DriveAccessError)
  })

  it('404이면 DriveAccessError를 던진다', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 404 })))
    const source = new PublicGDriveSource('folder-123')

    await expect(source.list()).rejects.toBeInstanceOf(DriveAccessError)
  })

  it('그 외 실패 상태면 일반 에러를 던진다', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 500 })))
    const source = new PublicGDriveSource('folder-123')

    await expect(source.list()).rejects.toThrow('500')
  })

  it('API 키가 없으면 에러를 던진다', async () => {
    vi.stubEnv('VITE_GOOGLE_API_KEY', '')
    vi.stubGlobal('fetch', vi.fn())
    const source = new PublicGDriveSource('folder-123')

    await expect(source.list()).rejects.toThrow('VITE_GOOGLE_API_KEY')
  })
})

describe('PublicGDriveSource.getUrl / revoke', () => {
  it('Authorization 헤더 없이 요청해 objectURL을 만든다', async () => {
    const blob = new Blob(['x'])
    const fetchMock = vi.fn().mockResolvedValue(new Response(blob, { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    const createObjectURL = vi.fn().mockReturnValue('blob:mock-url')
    URL.createObjectURL = createObjectURL

    const source = new PublicGDriveSource('folder-123')
    const url = await source.getUrl({ id: 'file-1', name: 'a.jpg' })

    expect(url).toBe('blob:mock-url')
    const [calledUrl, options] = fetchMock.mock.calls[0] as [string, RequestInit | undefined]
    expect(calledUrl).toBe('https://www.googleapis.com/drive/v3/files/file-1?alt=media&key=test-api-key')
    expect(options).toBeUndefined()
  })

  it('revoke는 URL.revokeObjectURL을 호출한다', () => {
    const revokeObjectURL = vi.fn()
    URL.revokeObjectURL = revokeObjectURL
    const source = new PublicGDriveSource('folder-123')

    source.revoke('blob:mock-url')

    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url')
  })
})
