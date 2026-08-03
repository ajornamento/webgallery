import { DriveSourceBase } from './DriveSourceBase'
import { getDriveApiKey } from './driveApiKey'

export class DriveAccessError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'DriveAccessError'
  }
}

export class PublicGDriveSource extends DriveSourceBase {
  protected async request(url: string): Promise<Response> {
    const apiKey = getDriveApiKey()
    const withKey = `${url}${url.includes('?') ? '&' : '?'}key=${encodeURIComponent(apiKey)}`

    const res = await fetch(withKey)

    if (res.status === 403 || res.status === 404) {
      throw new DriveAccessError('링크가 있는 모든 사용자로 공유된 폴더가 아니거나 찾을 수 없습니다.')
    }
    if (!res.ok) {
      throw new Error(`구글 드라이브 요청이 실패했습니다 (${res.status}).`)
    }

    return res
  }
}
