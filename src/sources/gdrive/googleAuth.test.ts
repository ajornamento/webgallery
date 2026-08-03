import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const CLIENT_ID = 'test-client-id'
const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client'

function installFakeGoogle() {
  let capturedCallback: ((response: google.accounts.oauth2.TokenResponse) => void) | undefined
  let capturedErrorCallback: ((error: { type: string; message?: string }) => void) | undefined
  const requestAccessToken = vi.fn()
  const initTokenClient = vi.fn((config: google.accounts.oauth2.TokenClientConfig) => {
    capturedCallback = config.callback
    capturedErrorCallback = config.error_callback
    return { requestAccessToken }
  })
  const revoke = vi.fn()

  ;(window as unknown as { google: typeof google }).google = {
    accounts: { oauth2: { initTokenClient, revoke } },
  } as unknown as typeof google

  return {
    initTokenClient,
    revoke,
    requestAccessToken,
    triggerCallback: (response: Partial<google.accounts.oauth2.TokenResponse>) => {
      capturedCallback?.({
        access_token: '',
        expires_in: 0,
        scope: '',
        token_type: 'Bearer',
        ...response,
      })
    },
    triggerErrorCallback: (error: { type: string; message?: string }) => capturedErrorCallback?.(error),
  }
}

async function importFreshModule() {
  vi.resetModules()
  return import('./googleAuth')
}

// signInWithGoogle 내부의 `await loadGisScript()`가 지나갈 때까지 마이크로태스크를 흘려보낸다.
async function flushMicrotasks(): Promise<void> {
  await Promise.resolve()
  await Promise.resolve()
}

beforeEach(() => {
  vi.stubEnv('VITE_GOOGLE_CLIENT_ID', CLIENT_ID)
})

afterEach(() => {
  vi.unstubAllEnvs()
  Reflect.deleteProperty(window, 'google')
  document.head.querySelectorAll('script').forEach((el) => el.remove())
})

describe('signInWithGoogle', () => {
  it('google이 이미 로드돼 있으면 스크립트 없이 바로 로그인한다', async () => {
    const fake = installFakeGoogle()
    const { signInWithGoogle, getAccessToken } = await importFreshModule()

    const promise = signInWithGoogle()
    await flushMicrotasks()
    fake.triggerCallback({ access_token: 'token-abc' })
    const token = await promise

    expect(token).toBe('token-abc')
    expect(getAccessToken()).toBe('token-abc')
    expect(document.head.querySelector(`script[src="${GIS_SCRIPT_SRC}"]`)).toBeNull()
    expect(fake.initTokenClient).toHaveBeenCalledWith(
      expect.objectContaining({
        client_id: CLIENT_ID,
        scope: 'https://www.googleapis.com/auth/drive.readonly',
      }),
    )
    expect(fake.requestAccessToken).toHaveBeenCalledWith({ prompt: 'consent' })
  })

  it('google이 없으면 스크립트를 head에 추가하고 로드 완료 후 로그인한다', async () => {
    const { signInWithGoogle } = await importFreshModule()

    const promise = signInWithGoogle()
    const script = document.head.querySelector<HTMLScriptElement>(`script[src="${GIS_SCRIPT_SRC}"]`)
    expect(script).not.toBeNull()

    const fake = installFakeGoogle()
    script?.dispatchEvent(new Event('load'))
    await flushMicrotasks()
    fake.triggerCallback({ access_token: 'token-xyz' })

    await expect(promise).resolves.toBe('token-xyz')
  })

  it('토큰 응답에 error가 있으면 reject한다', async () => {
    const fake = installFakeGoogle()
    const { signInWithGoogle } = await importFreshModule()

    const promise = signInWithGoogle()
    await flushMicrotasks()
    fake.triggerCallback({ error: 'access_denied', error_description: '사용자가 거부함' })

    await expect(promise).rejects.toThrow('사용자가 거부함')
  })

  it('error_callback이 호출되면 reject한다', async () => {
    const fake = installFakeGoogle()
    const { signInWithGoogle } = await importFreshModule()

    const promise = signInWithGoogle()
    await flushMicrotasks()
    fake.triggerErrorCallback({ type: 'popup_closed' })

    await expect(promise).rejects.toThrow('popup_closed')
  })

  it('이미 토큰이 있으면 다시 로그인할 때 prompt 없이 요청하고 토큰 클라이언트를 재사용한다', async () => {
    const fake = installFakeGoogle()
    const { signInWithGoogle } = await importFreshModule()

    const first = signInWithGoogle()
    await flushMicrotasks()
    fake.triggerCallback({ access_token: 'token-1' })
    await first

    const second = signInWithGoogle()
    await flushMicrotasks()
    fake.triggerCallback({ access_token: 'token-2' })
    await second

    expect(fake.requestAccessToken).toHaveBeenNthCalledWith(2, { prompt: '' })
    expect(fake.initTokenClient).toHaveBeenCalledTimes(1)
  })

  it('클라이언트 ID가 없으면 에러를 던진다', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '')
    installFakeGoogle()
    const { signInWithGoogle } = await importFreshModule()

    await expect(signInWithGoogle()).rejects.toThrow('VITE_GOOGLE_CLIENT_ID')
  })
})

describe('signOutFromGoogle', () => {
  it('토큰을 revoke하고 메모리에서 지운다', async () => {
    const fake = installFakeGoogle()
    const { signInWithGoogle, signOutFromGoogle, getAccessToken } = await importFreshModule()

    const promise = signInWithGoogle()
    await flushMicrotasks()
    fake.triggerCallback({ access_token: 'token-abc' })
    await promise

    signOutFromGoogle()

    expect(fake.revoke).toHaveBeenCalledWith('token-abc')
    expect(getAccessToken()).toBeNull()
  })

  it('로그인하지 않은 상태에서 호출하면 아무 일도 하지 않는다', async () => {
    const fake = installFakeGoogle()
    const { signOutFromGoogle } = await importFreshModule()

    signOutFromGoogle()

    expect(fake.revoke).not.toHaveBeenCalled()
  })
})
