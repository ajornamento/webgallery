# WebGallery

로컬 폴더 또는 구글 드라이브 폴더의 이미지를 웹에서 연속 재생(슬라이드쇼)하는 클라이언트 전용 웹앱.

상세 요구사항은 `@docs/SPEC.md` 참조. 기술 선택의 배경은 `@docs/DECISIONS.md` 참조.

## 기술 스택

- Vite + 순수 TypeScript (strict) — React 등 UI 프레임워크 사용하지 않음
- Tailwind CSS
- 상태관리: 프레임워크 없이 순수 JS 모듈/클래스 + DOM API, 이벤트는 커스텀 이벤트(EventTarget)로 전달
- 백엔드 없음. 정적 호스팅으로 배포 가능해야 함

## 명령어

```bash
npm run dev        # 개발 서버
npm run build      # 프로덕션 빌드
npm run typecheck  # tsc --noEmit
npm run lint       # eslint
npm test           # vitest
```

## 프로젝트 구조

```
src/
  sources/       # 이미지 소스 추상화 (local, gdrive)
  components/    # UI 컴포넌트 (클래스 또는 DOM 생성 함수, React 아님)
  lib/           # 순수 유틸 (정렬, EXIF, 프리로드)
  main.ts
docs/
```

## 설계 원칙

1. **소스 추상화가 최우선.** 로컬과 구글 드라이브는 반드시 동일한 `ImageSource` 인터페이스 뒤에 둔다.
   뷰어 컴포넌트는 이미지가 어디서 왔는지 절대 알면 안 된다.
   ```ts
   interface ImageItem { id: string; name: string; createdAt?: Date; width?: number; height?: number }
   interface ImageSource {
     readonly kind: 'local' | 'gdrive'
     list(): Promise<ImageItem[]>
     getUrl(item: ImageItem): Promise<string>   // blob URL 또는 http URL
     revoke?(url: string): void
   }
   ```
2. **메모리 관리.** `URL.createObjectURL`로 만든 URL은 반드시 짝이 되는 `revokeObjectURL`을 호출한다.
   수천 장 폴더에서 메모리가 터지지 않도록 현재 인덱스 주변 N장만 유지한다.
3. 이미지 전체를 한 번에 메모리에 올리지 않는다. 목록(메타데이터)과 실제 이미지 로딩을 분리한다.
4. 시크릿(클라이언트 ID 등)은 `.env.local`에 두고 절대 커밋하지 않는다. `.env.example`만 커밋한다.

## 코딩 규칙

- 파일당 200줄을 넘으면 분리를 검토한다.
- `any` 금지. 불가피하면 `unknown` + 타입가드.
- 에러는 삼키지 말 것. 사용자에게 보여줄 메시지와 콘솔 로그를 구분한다.
- 주석은 "무엇"이 아니라 "왜"를 쓴다.
- 커밋 메시지는 한국어, Conventional Commits 형식 (`feat:`, `fix:`, `refactor:`).

## 하지 말 것

- 서버 코드 추가 (Express, Next.js API routes 등) — 정적 배포 원칙 위반
- React, Vue 등 UI 프레임워크 도입 — 논의 없이 추가 금지, 순수 JS/TS + DOM API 유지
- 상태관리 라이브러리 도입 (Redux, Zustand 등) — 논의 없이 추가 금지
- UI 라이브러리 대량 도입 — 아이콘은 lucide(SVG) 원본만 허용
- 구글 API 키/토큰을 코드에 하드코딩

## 작업 방식

- 새 기능은 먼저 계획을 제시하고 승인을 받은 뒤 구현한다.
- 한 번에 하나의 기능 단위로만 작업한다.
- 구현 후 반드시 `npm run typecheck`와 `npm run lint`를 통과시킨다.
