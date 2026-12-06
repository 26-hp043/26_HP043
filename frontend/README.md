# frontend — CII 플랫폼 웹 UI

> **▶ [Live demo (mock data)](https://26-hp043.github.io/26_HP043/demo/)** — 이 화면을 백엔드 없이 예시 데이터로 띄운 데모입니다. 아래 「목업 데모」 절 참조.

React · Vite · TypeScript로 만든 프론트엔드입니다. 백엔드(`src/cii_platform/**`)와 같은
저장소에 두어 이슈·PR·CI를 한곳에서 관리합니다(#133).

## 요구 환경

| 항목 | 최소 버전 |
|---|---|
| Node.js | **22.22.0** |
| React | **19.2.8** |

설치는 `package-lock.json` 기준 `npm ci`로 합니다.

## 실행

```bash
cd frontend
npm ci          # 최초 1회 (package-lock.json 기준 재현 설치)
npm run dev     # 개발 서버
npm run build   # 타입 검사(tsc -b) + 프로덕션 빌드
npm run lint    # oxlint
```

기본 진입 경로는 대시보드(선대 계층)입니다. `/`로 들어오면 `/dashboard`로 이동합니다(#348).

## 목업 데모 (GitHub Pages)

`VITE_DEMO=1`로 빌드하면 **백엔드 없이** 도는 화면이 나옵니다. `https://26-hp043.github.io/26_HP043/demo/`에
올라가 있는 것이 이 빌드입니다(소개 페이지 `site/` 아래 `/demo/`).

```bash
cd frontend
VITE_DEMO=1 npm run build                 # base = /26_HP043/demo/
VITE_DEMO=1 npm run preview               # http://localhost:4173/26_HP043/demo/
VITE_DEMO=1 VITE_DEMO_BASE=/ npm run dev  # 하위 경로 없이 개발 서버로 볼 때
```

| 항목 | 동작 |
|---|---|
| API (`/api/v1/…`) | `src/demo/install.ts`가 `fetch`를 감싸 `src/demo/fixtures.json`의 표본 응답으로 답한다. 네트워크에 나가지 않는다 |
| 로그인 · CSRF | 처음부터 데모 계정(사무직)으로 로그인돼 있다. 로그아웃 → 로그인(아무 이메일·비밀번호)이 서버 없이 돈다 |
| 계산 (항로 비교 · 연간 시뮬레이션 · 함대 감축 계산) | **입력과 무관한 표본 결과**를 낸다 |
| 저장 · 수정 · 삭제 | 403 `DEMO_READ_ONLY` — 화면의 오류 자리에 「데모에서는 저장·수정·삭제를 할 수 없습니다」가 나온다 |
| 지도 (PMTiles 15 MB · 글리프) | `public/basemap/`을 그대로 올린다. GitHub Pages는 파일당 100 MB까지 받고 Range 요청을 지원한다 |
| 표식 | 화면 위쪽 가운데에 `Demo (mock data)` |

- **프로덕션 빌드는 바뀌지 않는다.** `VITE_DEMO`가 없으면 `base`가 `/`이고, 어댑터와 표본은 번들에서 빠진다 —
  `npm run build` 뒤 `grep -c DEMO_READ_ONLY dist/assets/*.js`가 전부 `0`이면 맞다.
- **명령의 환경변수로만 켠다.** `.env.local` 등에 `VITE_DEMO=1`을 적어도 켜지지 않는다(`vite.config.ts`의 `define`) —
  옛 데모 모드가 `.env.local` 한 줄로 켜져 아무도 몰랐던 일(`#528` · `#542`)을 되풀이하지 않기 위해서다.
- 하위 경로 서빙 때문에 `public/` 자산과 전체 재적재 이동은 `src/basePath.ts`의 `withBase()`를 거친다.
  루트 서빙(`/`)에서는 받은 경로를 그대로 돌려준다.
- **표본을 다시 받는 법** — 로컬에 DB·마이그레이션·`scripts/seed.py`·`python -m cii_platform.db.demo_seed`를
  올리고(`scripts/demo_up.sh`), `POST /auth/dev-login` 세션으로 화면을 한 바퀴 돌며 `/api/v1` 응답을
  `메서드 경로?정렬된 쿼리` 키로 모은다. 계정 정보는 `DEMO_USER`(`src/demo/demoFetch.ts`)만 남긴다 —
  `src/demo/demoFetch.test.ts`가 개발 계정이 남지 않았는지 본다. 지금 표본은 2026-12-06 기준이다.

## 디렉터리

```
frontend/
├── index.html
├── src/
│   ├── main.tsx            ← 진입점. 토큰·전역 CSS 로드
│   ├── App.tsx             ← 라우트 정의 (UIFLOW §1·§2 화면)
│   ├── screens.ts          ← 화면 메타 (ID → 메타 · 사이드바 순서 · 폭 정책)
│   ├── api/                ← API 기준 주소·응답 필드 처리
│   ├── auth/               ← 세션·라우트 가드
│   ├── demo/               ← 목업 데모 어댑터·표본 응답 (`VITE_DEMO=1`에서만)
│   ├── layout/             ← 공통 셸 (좌측 사이드바 + 상단바)
│   ├── components/         ← 공통 컴포넌트 (면책 배너, 준비 중, 등급 패턴 defs)
│   ├── design/tokens/      ← Figma 내보내기 토큰(JSON) — `npm run build:tokens`의 입력
│   ├── display/            ← DESIGN_SYSTEM §4 구현 (자릿수 · 구분자 · 단위) [#392]
│   ├── download/           ← 파일 내려받기
│   ├── features/           ← 기능 단위 (fleet · vessel-detail · voyage-cii · scenario-comparison · annual-simulation 등)
│   ├── i18n/               ← 한국어·영어 문구와 언어 전환
│   ├── pages/              ← 화면별 컴포넌트
│   ├── theme/              ← 라이트·다크 모드 상태와 전환 토글
│   ├── test/               ← 테스트 공용 도구
│   └── styles/
│       ├── tokens.css          ← DESIGN_SYSTEM.md §15 토큰 (별칭)
│       ├── tokens.generated.css ← `design/tokens/*.json`에서 생성한 토큰
│       └── global.css          ← reset · 타이포그래피 기본
├── e2e/ · functions/ · scripts/   ← Playwright 검사 · Pages Function · 빌드·검사 스크립트
└── public/
```

## 기준 문서

**프론트엔드의 화면 구조와 시각 표현은 디자인 문서가 소유합니다.**

| 영역 | 기준 |
|---|---|
| 화면 목록·계층·흐름·진입 조건 | `UIFLOW.md` §1 · §2 |
| 색·타이포·간격·컴포넌트·레이아웃·접근성 | `DESIGN_SYSTEM.md` |
| 면책·경고 문구 원문 | `PRD.md` §6.3 (DESIGN_SYSTEM §13이 문구 정의를 PRD로 넘김) |
| 계산·검증 규칙·API 요청/응답 계약 | `PRD.md` · `TECH_SPEC.md` · `API_SPEC.md` |

> `PRD v4.0`(#343)·`UIFLOW v2.0`(#344)가 같은 3계층 구조로 확정되면서 종전의
> PRD ↔ UIFLOW 화면 정의 불일치는 해소됐습니다. 화면 구조는 `UIFLOW.md`를 따릅니다.

## 구현 제약 (8/8까지)

`#133` 본문의 제약을 따릅니다. 벗어나야 할 이유가 생기면 이슈에 근거를 남기고 판단을 받습니다.

- **상태 관리·폼 라이브러리를 설치하지 않습니다** — Redux · Zustand · react-hook-form · zod 등.
  React 기본 상태(`useState`)와 자바스크립트 내장 메서드로 구현합니다.
- **스타일링은 순수 CSS 파일만 사용합니다** — Tailwind · styled-components 등을 도입하지 않습니다.
- **색·간격·반경 값은 `styles/tokens.css`의 커스텀 프로퍼티로만 참조합니다.**
  하드코딩 hex는 금지입니다(`DESIGN_SYSTEM.md` §15).
- 라이트·다크 두 모드를 모두 지원합니다. 색 토큰은 두 값을 함께 정의하고(`DESIGN_SYSTEM.md` §0.2 · §2.2),
  모드 전환은 `src/theme/`가 맡습니다. 레이아웃은 1920 프레임 기준이며, 주·부 영역이 좁은 폭에서
  스스로 한 단으로 접는 화면이 있습니다(`DESIGN_SYSTEM.md` §7.1).

## 참조 문서

- `PRD.md` §6.1(네비게이션) · §6.2(화면 목록) · §6.3(공통 UX 문구)
- `DESIGN_SYSTEM.md` §3(타이포) · §5~§8(형태·간격·레이아웃·컴포넌트) · §13(면책) · §14(접근성) · §15(토큰)
- `TECH_SPEC.md` §16.2(디렉터리 구조)
