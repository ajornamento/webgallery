import type { ImageItem } from '../ImageSource'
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

  // Drive API의 alt=media는 반복 요청(슬라이드쇼 루프) 시 구글의 자동화된 요청 탐지에 걸려 403으로 막히는 걸 확인했다.
  // 공개 임베드용 미리보기 CDN URL은 이 탐지를 타지 않고 브라우저 캐시도 재사용되므로 이걸 직접 img src로 쓴다.
  // (반환값은 blob이 아닌 http URL이라 상속받은 revoke()는 자연히 아무 효과가 없다.)
  async getUrl(item: ImageItem): Promise<string> {
    return `https://lh3.googleusercontent.com/d/${encodeURIComponent(item.id)}=s0`
  }
}
