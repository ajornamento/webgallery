# WebGallery

로컬 폴더 또는 구글 드라이브 폴더의 이미지를 웹에서 연속 재생(슬라이드쇼)하는 클라이언트 전용 웹앱. 백엔드가 없는 정적 사이트로, 이미지는 브라우저에서 직접 불러온다.

## 로컬 개발

```bash
npm install
npm run dev
```

구글 드라이브 기능을 쓰려면 `.env.example`을 `.env.local`로 복사해 값을 채운다(아래 "구글 드라이브 설정" 참고). `.env.local`은 커밋되지 않는다.

## 배포 (GitHub Pages)

`main` 브랜치에 push하면 `.github/workflows/deploy.yml`이 자동으로 빌드 후 GitHub Pages에 배포한다. 저장소 설정에서 최초 1회 아래를 해줘야 한다.

1. **Settings → Pages → Source**를 "GitHub Actions"로 설정.
2. 구글 드라이브 기능을 쓴다면 **Settings → Secrets and variables → Actions**에 `VITE_GOOGLE_CLIENT_ID`, `VITE_GOOGLE_API_KEY`를 등록(값은 아래 "구글 드라이브 설정" 참고). 로컬 폴더 기능만 쓸 거면 생략 가능 — 다만 이 경우 구글 드라이브 화면 진입 시 에러가 표시된다.
3. 배포 URL은 `https://<계정>.github.io/webgallery/` 형태다. 리포지토리 이름을 바꾸면 `vite.config.ts`의 `base` 값도 함께 바꿔야 한다.

## 구글 드라이브 설정

이 앱은 두 가지 방식을 지원한다.

- **공개 공유 폴더 (API Key, 로그인 불필요)**: 구글 드라이브에서 "링크가 있는 모든 사용자"로 공유한 폴더만 열람 가능. 지인들에게 URL만 공유하는 배포 방식이라면 이 방식을 권장한다.
- **비공개 폴더 (OAuth 로그인)**: 각 사용자가 구글 계정으로 로그인해 본인 드라이브를 열람. Google OAuth 동의화면이 "테스트" 상태라면 **사전에 등록된 테스트 사용자 계정만 로그인 가능**하다 — 지인들에게 배포할 계획이라면 그들의 계정을 테스트 사용자로 추가하거나, 앱을 프로덕션으로 게시(구글 검증 절차 필요)해야 한다.

[Google Cloud Console](https://console.cloud.google.com/)에서:

1. OAuth 2.0 클라이언트 ID 생성 → "승인된 자바스크립트 원본"에 실제 배포 도메인(예: `https://<계정>.github.io`)을 등록.
2. API 키 생성 → HTTP 리퍼러 제한을 배포 도메인으로 설정하고, Drive API로만 제한.
3. 두 값을 로컬은 `.env.local`, 배포는 GitHub Actions Secrets에 넣는다.

## 브라우저 호환성

로컬 폴더 선택은 File System Access API(`showDirectoryPicker`)를 우선 사용하며, 폴더 재방문 시 자동 복원을 지원한다. 이 API는 Chromium 계열(Chrome, Edge)에서만 동작하며, Safari/Firefox에서는 매번 폴더를 다시 선택해야 하는 방식으로 대체된다.

## 명령어

```bash
npm run dev        # 개발 서버
npm run build      # 프로덕션 빌드
npm run typecheck  # tsc --noEmit
npm run lint       # eslint
npm test           # vitest
```

상세 요구사항은 [docs/SPEC.md](docs/SPEC.md) 참조.
