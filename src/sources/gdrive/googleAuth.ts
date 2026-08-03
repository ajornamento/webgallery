const GIS_SCRIPT_URL = 'https://accounts.google.com/gsi/client'
const DRIVE_READONLY_SCOPE = 'https://www.googleapis.com/auth/drive.readonly'

let accessToken: string | null = null
let tokenClient: google.accounts.oauth2.TokenClient | null = null
let scriptLoadPromise: Promise<void> | null = null
let pendingResolve: ((token: string) => void) | null = null
let pendingReject: ((error: Error) => void) | null = null

function isGisLoaded(): boolean {
  return typeof google !== 'undefined' && typeof google.accounts?.oauth2?.initTokenClient === 'function'
}

function loadGisScript(): Promise<void> {
  if (isGisLoaded()) return Promise.resolve()

  scriptLoadPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = GIS_SCRIPT_URL
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Google Identity Services 스크립트를 불러오지 못했습니다.'))
    document.head.appendChild(script)
  })

  return scriptLoadPromise
}

function getClientId(): string {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
  if (!clientId) {
    throw new Error('VITE_GOOGLE_CLIENT_ID가 설정되지 않았습니다. .env.local을 확인하세요.')
  }
  return clientId
}

function settlePending(): { resolve: ((token: string) => void) | null; reject: ((error: Error) => void) | null } {
  const pending = { resolve: pendingResolve, reject: pendingReject }
  pendingResolve = null
  pendingReject = null
  return pending
}

function ensureTokenClient(): google.accounts.oauth2.TokenClient {
  if (tokenClient) return tokenClient

  tokenClient = google.accounts.oauth2.initTokenClient({
    client_id: getClientId(),
    scope: DRIVE_READONLY_SCOPE,
    callback: (response) => {
      const { resolve, reject } = settlePending()
      if (response.error) {
        reject?.(new Error(response.error_description ?? response.error))
        return
      }
      accessToken = response.access_token
      resolve?.(response.access_token)
    },
    error_callback: (error) => {
      const { reject } = settlePending()
      reject?.(new Error(error.message ?? error.type))
    },
  })

  return tokenClient
}

export function getAccessToken(): string | null {
  return accessToken
}

export async function signInWithGoogle(): Promise<string> {
  await loadGisScript()
  const client = ensureTokenClient()

  return new Promise((resolve, reject) => {
    pendingResolve = resolve
    pendingReject = reject
    client.requestAccessToken({ prompt: accessToken ? '' : 'consent' })
  })
}

export function signOutFromGoogle(): void {
  if (!accessToken) return
  const token = accessToken
  accessToken = null
  google.accounts.oauth2.revoke(token)
}
