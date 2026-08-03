import { DriveSourceBase } from './DriveSourceBase'
import { getAccessToken } from './googleAuth'

export class DriveAuthError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'DriveAuthError'
  }
}

export class GDriveSource extends DriveSourceBase {
  protected async request(url: string): Promise<Response> {
    const token = getAccessToken()
    if (!token) {
      throw new DriveAuthError('구글 드라이브 로그인이 필요합니다.')
    }

    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })

    if (res.status === 401) {
      throw new DriveAuthError('구글 드라이브 로그인이 만료되었습니다. 다시 로그인해주세요.')
    }
    if (!res.ok) {
      throw new Error(`구글 드라이브 요청이 실패했습니다 (${res.status}).`)
    }

    return res
  }
}
