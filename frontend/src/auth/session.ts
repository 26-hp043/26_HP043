import { useSyncExternalStore } from 'react'
import { forgetSession } from '../features/assistant/sessionMemory'
import { clearStored } from '../layout/globalContext'
import { SCREEN_BY_ID } from '../screens'
import { safeNext } from './safeNext'
import { fallbackMessage } from '../api/base'
import { withBase, withoutBase } from '../basePath'

/**
 * 인증 세션 클라이언트 — `UIFLOW.md` §0 (#278).
 *
 * 백엔드 인증은 이메일·비밀번호 → 서버 세션 쿠키(`sid`)다(API_SPEC §1.2 · `#413`).
 * 이 모듈이 프론트엔드에서 아는 전부를 담는다:
 *
 * - **세션 확인** — `GET /auth/me` 프로브. 미들웨어가 401을 내면 비인증이다.
 * - **로그인 진입** — 세션이 없거나 만료되면 `/login?next=<원래 경로>`로 이동한다
 *   (:func:`redirectToLogin`). 로그인 뒤에는 `auth/safeNext.ts`의 `safeNext`가
 *   같은 사이트 안의 경로인지 확인해 그리로 돌려보낸다. 종전 설명(구글 OIDC ·
 *   `redirect_to` 서버 왕복)은 `#413`에서 사라진 흐름이었다(`#758`에서 정정).
 * - **CSRF** — 상태 변경 요청에 `csrf` 쿠키 값을 `X-CSRF-Token` 헤더로 옮긴다.
 *   쿠키는 자동 전송되므로 검증은 헤더로만 한다(API_SPEC §1.2).
 *
 * ## 가드는 항상 켜져 있다 (#542)
 *
 * 종전에는 `VITE_USE_API !== "true"`(demo provider)일 때 프로브·가드를 건너뛰었다.
 * 백엔드가 없는데 가드를 돌리면 화면이 로그인으로 막히기 때문이었다. 그 우회가
 * **데모 모드인 줄 모르고 쓰게 만든 직접 원인**이기도 하다(`#528`) — 로그인 없이
 * 화면이 열리니 실제 제품처럼 보였다.
 *
 * 데모 모드가 폐기되어 우회할 이유가 없어졌다. 개발 중 로그인을 건너뛰려면
 * `POST /api/v1/auth/dev-login`을 쓴다.
 *
 * ## 상태 전파
 *
 * 사용자 상태는 모듈 캐시 하나로 유지하고 `useSyncExternalStore`로 구독한다 —
 * 상태 라이브러리 없이(#133 제약) React 19 표준 수단만 쓴다.
 */

/**
 * 역할 3종 (`API_SPEC §1.2` · `#672` · `#1301`). 사무직(`OFFICE`)은 「정하고 낸다」, 현장직(`FIELD`)은
 * 「넣고 본다」. 서버가 `403 FORBIDDEN_ROLE`로 막는 것과 별개로, 화면은 이 값으로 사무직
 * 전용 화면·조작을 **안 되는 것으로 보이게** 한다.
 *
 * **관리자(`ADMIN`)는 사무직의 상위집합이다** (`#1301`). 업무 13경로(제원·연간
 * 시뮬레이션·리포트·함대 감축 계획 등)는 사무직과 똑같이 쓸 수 있고, 거기에
 * **계정 목록·역할 지정**(`GET /auth/users`·`PATCH /auth/users/{id}/role`)이 더해진다.
 * 그 권한은 이제 사무직에게는 없다 — 계정 관리를 업무 권한에서 떼어낸 것이 `#1301`의
 * 목적이다. `isOffice()`가 ADMIN도 참으로 보는 이유이자, `isAdmin()`을 따로 둔 이유다.
 */
export type UserRole = 'OFFICE' | 'FIELD' | 'ADMIN'

/** 인증된 사용자 — `GET /auth/me` 응답의 `data` 블록. */
export interface CurrentUser {
  id: string
  email: string
  displayName: string | null
  /** 사무직·현장직·관리자. 응답에 없거나 알 수 없는 값이면 **현장직으로 본다** — 넓게 틀리는 쪽보다 낫다. */
  role: UserRole
  /**
   * 이메일 인증 완료 시각. `null`이면 미인증.
   *
   * **미인증도 로그인은 허용한다**(`PRD §7.10`) — 인증을 강제하면 메일이 도착하지
   * 않을 때 사용자가 아무것도 하지 못한다. 대신 셸이 배너를 띄운다.
   */
  emailVerifiedAt: string | null
  /**
   * 프로필 이미지를 올렸는가 (`#2080`).
   *
   * **바이트가 아니라 있다/없다다.** 이미지는 `GET /auth/me/avatar`가 ETag로 끝내는
   * 경로로 따로 내보낸다. 이 깃발이 없으면 화면은 올렸는지 모른 채 그 경로를 찔러
   * 봐야 하고, **올리기 전이 기본 상태**이므로 대부분의 사용자가 화면마다 404를
   * 하나씩 만든다.
   */
  hasAvatar: boolean
  /**
   * 둘러보기 계정인가 (`#2203` · `API_SPEC §1.2.5a`).
   *
   * 둘러보기 계정은 `ADMIN`이라 `role`만 보면 「관리자」로 적힌다. 사이드바 계정 카드가
   * 이 값이 참이면 역할 자리에 「둘러보기」를 적는다. 판정은 서버가 고정 PK로 한다 —
   * 화면이 예약 이메일을 비교하지 않는다.
   *
   * 선택 필드다 — 없으면 **아닌 쪽**이다. 둘러보기를 사람 계정으로 잘못 보면 「관리자」가
   * 보일 뿐이고, 사람 계정을 둘러보기로 잘못 보는 쪽이 더 이상하다.
   */
  isTour?: boolean
}

/*
 * 인증 화면 경로는 **`screens.ts`에서 파생시킨다** (#831 ⑺).
 *
 * 종전에는 같은 경로가 두 곳에 문자열로 박혀 있었고, `screens.test.ts`가 둘을
 * 대조해 일치를 지켰다. 그 구조에서는 **한쪽만 고치면 라우트는 옛 경로에 남고
 * `findScreenByPath()`는 새 경로를 가리킨다** — 화면이 깨지지 않고 `AppShell`의
 * 폭 정책(`DESIGN_SYSTEM §7.1`)만 조용히 어긋나 발견이 늦다.
 *
 * 파생시키면 대조할 것이 없어진다. `LOGIN_FAILURE_PATH`는 참조가 없어 지웠다 —
 * `App.tsx`가 이미 `SCREEN_BY_ID.LOGIN_FAILURE.path`를 쓴다.
 */
export const LOGIN_PATH = SCREEN_BY_ID.LOGIN.path
export const SIGNUP_PATH = SCREEN_BY_ID.SIGNUP.path
export const PASSWORD_RESET_PATH = SCREEN_BY_ID.PASSWORD_RESET.path
export const VERIFY_EMAIL_PATH = SCREEN_BY_ID.VERIFY_EMAIL.path

/** API base URL — 개발은 vite 프록시, Cloudflare Pages는 VITE_API_BASE_URL로 주입. */
const AUTH_API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api/v1'
const ME_URL = `${AUTH_API_BASE}/auth/me`
//: 이미지 경로. 밖으로 내보내지 않는다 — 쓰는 쪽은 꼬리까지 붙은 `avatarSrc()`를
//: 써야 하고, 날것을 내보내면 꼬리를 빠뜨린 호출부가 생긴다.
const AVATAR_URL = `${ME_URL}/avatar`
const LOGIN_API_URL = `${AUTH_API_BASE}/auth/login`
const TOUR_LOGIN_API_URL = `${AUTH_API_BASE}/auth/tour-login`
const LOGOUT_API_URL = `${AUTH_API_BASE}/auth/logout`
const SIGNUP_API_URL = `${AUTH_API_BASE}/auth/signup`
const VERIFY_REQUEST_URL = `${AUTH_API_BASE}/auth/verify-email/request`
const VERIFY_CONFIRM_URL = `${AUTH_API_BASE}/auth/verify-email/confirm`
const RESET_REQUEST_URL = `${AUTH_API_BASE}/auth/password-reset/request`
const RESET_CONFIRM_URL = `${AUTH_API_BASE}/auth/password-reset/confirm`
const PASSWORD_CHANGE_URL = `${AUTH_API_BASE}/auth/password-change`
const USERS_URL = `${AUTH_API_BASE}/auth/users`

/** dev-login이 내려주는 CSRF 쿠키 이름(auth_dev.py와 계약). */
const CSRF_COOKIE_NAME = 'csrf'
const CSRF_HEADER_NAME = 'X-CSRF-Token'

type Listener = () => void

const listeners = new Set<Listener>()
let currentUser: CurrentUser | null = null
let probing: Promise<CurrentUser | null> | null = null
//: 세션을 한 번이라도 확인했는가 (`#825` ⑴). `isAuthResolved()` 주석 참조.
let authResolved = false

function notify(): void {
  for (const listener of listeners) listener()
}

/** `useSyncExternalStore` 구독 해제 함수를 반환한다. */
// 이 파일 안에서만 쓴다 — `export`를 붙이면 모듈 경계가 실제보다 넓어 보인다 (#594).
function subscribeAuth(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/**
 * 세션을 **세운다** — 로그인·가입·둘러보기가 성공한 자리 (`#2127`).
 *
 * ## 왜 한 함수인가
 *
 * 세션이 새로 서면 **앞 사람의 선택(선박·항차)을 물려받으면 안 된다.** 그 선택은
 * `sessionStorage`에 있고 `sessionStorage`는 「탭 수명」이라, 지우지 않으면 같은 탭에서
 * 다음 계정이 그대로 복원한다(`globalContext.clearStored` 주석).
 *
 * 종전에는 그 비우기가 `logout`과 `leaveAfterPasswordChange` 두 곳에만 있었고
 * 탈퇴·로그인·가입·둘러보기·비밀번호 재설정에는 없었다. 지점마다 따로 부르는 구조에서는
 * 다음에 생기는 지점이 또 빠지므로, **캐시를 채우거나 비우는 자리 자체**에 넣는다 —
 * 세션을 세우는 길은 이 함수, 내리는 길은 `endSession()` 하나씩이다.
 *
 * ## 세울 때도 비우는 이유
 *
 * 내릴 때만 비우면 **내리는 길을 지나지 않은 전환**이 남는다 — 세션이 만료돼 로그인
 * 화면으로 온 뒤 다른 계정으로 들어오는 경우, 다른 탭에서 로그아웃한 경우. 로그인 화면은
 * 셸 밖이라 이 시점에는 선택을 들고 있는 화면이 없고, 셸은 로그인 뒤에 마운트되며 저장값을
 * 읽는다 — 그래서 여기서 비우면 새 세션은 언제나 빈 선택에서 시작한다.
 *
 * 같은 계정으로 다시 들어와도 비워진다. `logout`이 이미 그렇게 동작하고, 복귀 경로
 * (`next`)는 주소로 따로 보존되므로 하던 화면으로는 돌아간다.
 *
 * ⚠️ `probeCurrentUser`는 이 함수를 지나지 않는다 — 새로고침은 **같은 세션을 다시 확인**하는
 * 것이지 세션이 바뀐 것이 아니다. 거기서 비우면 새로고침마다 선택이 사라진다.
 */
function startSession(user: CurrentUser): CurrentUser {
  clearStored()
  // #1981 — 챗봇 대화 번호도 같은 이유로 버린다. 서버가 남의 대화를 404로 끊지만 한 겹에만 기대지 않는다.
  forgetSession()
  currentUser = user
  authResolved = true
  notify()
  return user
}

/**
 * 세션을 **내린다** — 로그아웃·탈퇴·비밀번호 재설정·비밀번호 변경 뒤 이탈 (`#2127`).
 * `startSession()` 주석 참조.
 *
 * 세션 만료(`failExpiredSession`)는 이 함수를 지나지 않는다 — 그쪽은 「다시 로그인해 하던
 * 일로 돌아온다」이고, 다시 세워지는 순간 `startSession()`이 비운다.
 */
function endSession(): void {
  clearStored()
  forgetSession()
  currentUser = null
  authResolved = true
  notify()
}

/** 현재 캐시된 사용자. 없으면 `null`. */
export function getCachedUser(): CurrentUser | null {
  return currentUser
}

/**
 * 세션을 **한 번이라도 확인했는가** (`#825` ⑴).
 *
 * ## 왜 필요한가
 *
 * `currentUser`가 `null`인 데는 두 이유가 있다 — **아직 안 물어봤다**와 **비인증이다**.
 * 종전에는 둘을 구분하지 않아 `RequireAuth`가 **첫 렌더에서 무조건 로그인으로**
 * 보냈다. 프로브는 `useEffect`라 커밋 **이후**에 돌기 때문이다.
 *
 * 그래서 로그인 상태로 새로고침할 때마다 주소가 `/login?next=…`로 바뀌며 **로그인
 * 카드가 그려졌다가 되돌아왔다.** `RequireAuth`의 주석은 *「확인 중에는 자식을
 * 렌더하지 않되 레이아웃을 유지한다 — 깜빡임으로 로그인 화면을 잠깐 보여주는 것보다
 * 낫다」*를 이미 규정하고 있었다 — **문서화된 동작이 구현되지 않은 상태**였다.
 *
 * 실패(401·네트워크 모두)도 「확인됨」이다. fail-closed는 그대로다 — 확인 결과가
 * 「비인증」일 뿐이고, 그 판정을 **내렸다는 사실**이 여기 기록된다.
 */
// 이 파일 안에서만 쓴다 — 화면은 `useAuthResolved()`를 쓴다 (#594).
function isAuthResolved(): boolean {
  return authResolved
}

/**
 * 세션을 프로브해 사용자를 캐시한다.
 *
 * 동시 다발 호출은 하나로 합친다(가드·로그인 화면이 동시에 마운트돼도 요청 1회).
 * 실패(네트워크·401 모두)는 비인증으로 취급한다 — **확인 안 됨을 열어 두지
 * 않는다**(fail-closed, 서버 `require_csrf`와 같은 원칙).
 *
 * 종전에는 `env`를 받아 데모 모드에서 프로브를 건너뛰었다. `#542`가 그 갈래를
 * 없애면서 인자도 사라졌다.
 */
/**
 * 세션 확인을 기다리는 시한 (`#2127`).
 *
 * 로그인·가입 화면과 가드는 확인이 끝날 때까지 자리표시만 그린다. 서버가 연결은 받고
 * 응답을 주지 않으면 그 상태가 프록시 시한(`frontend/nginx.conf`의 `proxy_read_timeout`
 * 120초)까지 이어진다 — 그동안 로그인 폼조차 뜨지 않는다.
 *
 * 시한이 지나면 **「확인됨 · 비인증」**으로 끝낸다. 오류 응답·연결 실패와 같은 처리다
 * (fail-closed) — 로그인 화면은 폼을 보이고, 가드는 로그인 화면으로 보낸다.
 *
 * 값은 8초다. 이 앱에 요청 시한 관례가 없어 새로 정했다: `GET /auth/me`는 세션 한 건을
 * 읽는 요청이라 정상이면 1초 안에 끝나고, 느린 회선·서버 기동 직후를 넉넉히 덮으면서
 * 사람이 빈 화면을 고장으로 읽기 전에 폼이 나오는 길이다.
 */
const SESSION_PROBE_TIMEOUT_MS = 8_000

export async function probeCurrentUser(
  fetchImpl: typeof globalThis.fetch = globalThis.fetch,
): Promise<CurrentUser | null> {
  if (probing) return probing

  probing = (async () => {
    /*
     * 시한 (`#2127`). 요청을 끊고(`abort`), 끊기지 않는 경우에도 **기다리기를 그만둔다**
     * (`race`). 시한 뒤에 늦게 온 응답은 아래 `race`가 이미 끝났으므로 어디에도 쓰이지
     * 않는다 — 「비인증」으로 폼을 보인 뒤에 화면이 뒤집히지 않는다.
     */
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined
    const expired = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => {
        controller.abort()
        reject(new Error('세션 확인 시한 초과'))
      }, SESSION_PROBE_TIMEOUT_MS)
    })
    const ask = async (): Promise<CurrentUser | null> => {
      const response = await fetchImpl(ME_URL, {
        method: 'GET',
        credentials: 'include',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      })
      return response.ok ? toCurrentUser(await response.json()) : null
    }
    try {
      currentUser = await Promise.race([ask(), expired])
      return currentUser
    } catch {
      currentUser = null
      return null
    } finally {
      clearTimeout(timer)
      // 성공·실패 모두 **확인은 끝났다** (`#825` ⑴). `notify()`보다 먼저 세워야
      // 구독자가 깨어난 시점에 이미 확정된 값을 본다.
      authResolved = true
      probing = null
      notify()
    }
  })()
  return probing
}

/**
 * 아직 확인하지 않았을 때만 세션을 확인한다 — 로그인·가입 화면용 (`#2127`).
 *
 * 가드(`RequireAuth`)가 비인증으로 판정해 로그인 화면으로 보낸 직후에는 **이미 답을
 * 알고 있다.** 그때 또 물으면 같은 질문이 두 번 나간다. 주소창으로 직접 연 경우에만
 * 확인이 안 된 상태이므로 그때만 묻는다.
 */
export function probeSessionOnce(): void {
  if (!authResolved) void probeCurrentUser()
}

/** `document.cookie` 원문에서 쿠키 하나를 꺼낸다 — 순수 함수(테스트 대상). */
export function readCookie(
  raw: string | null | undefined,
  name: string,
): string | null {
  if (!raw) return null
  for (const part of raw.split(';')) {
    const eq = part.indexOf('=')
    if (eq < 0) continue
    if (part.slice(0, eq).trim() === name) {
      const value = part.slice(eq + 1).trim()
      return value || null
    }
  }
  return null
}

/** CSRF 토큰 원문 — 노드 환경(테스트)에서는 쿠키가 없어 `null`. */
export function csrfToken(): string | null {
  if (typeof document === 'undefined') return null
  return readCookie(document.cookie, CSRF_COOKIE_NAME)
}

/** 상태 변경 요청에 붙일 CSRF 헤더. 토큰이 없으면 빈 객체(헤더 미첨부). */
export function csrfHeaders(): Record<string, string> {
  const token = csrfToken()
  return token ? { [CSRF_HEADER_NAME]: token } : {}
}

/** `GET /auth/me`·가입·로그인 응답을 화면 타입으로 옮긴다. */
// 이 파일 안에서만 쓴다 — `export`를 붙이면 모듈 경계가 실제보다 넓어 보인다 (#594).
function toCurrentUser(body: unknown): CurrentUser | null {
  const data = (body as { data?: Record<string, unknown> } | null)?.data
  if (!data || typeof data.id !== 'string' || typeof data.email !== 'string') return null
  return {
    id: data.id,
    email: data.email,
    displayName:
      typeof data.display_name === 'string' && data.display_name ? data.display_name : null,
    // ADMIN을 FIELD로 뭉개면 관리자가 계정 절을 못 보는 것으로 끝나지 않는다 —
    // 업무 13경로(사무직 몫)까지 막혀 계정 하나로 시연·운영이 안 된다 (#1301).
    role: data.role === 'OFFICE' || data.role === 'ADMIN' ? data.role : 'FIELD',
    emailVerifiedAt:
      typeof data.email_verified_at === 'string' ? data.email_verified_at : null,
    // 모르면 **없는 쪽**이다 — 없다고 보면 머리글자가 나오고, 있다고 잘못 보면
    // 깨진 이미지가 나온다.
    hasAvatar: data.has_avatar === true,
    isTour: data.is_tour === true,
  }
}

/**
 * 사무직 업무를 쓸 수 있는가. `null`(비인증)은 아니다 — 모르면 좁은 쪽이다.
 *
 * **관리자도 참이다** (`#1301`) — ADMIN은 OFFICE의 상위집합이라, 업무 13경로
 * (제원·연간 시뮬레이션·리포트·함대 감축 계획 등)를 사무직과 똑같이 쓴다. 계정
 * 관리처럼 관리자 **전용**인 권한은 이 함수가 아니라 `isAdmin()`으로 가른다.
 */
export function isOffice(user: CurrentUser | null): boolean {
  return user?.role === 'OFFICE' || user?.role === 'ADMIN'
}

/**
 * 관리자인가 (`#1301`). `null`(비인증)은 아니다.
 *
 * 계정 목록·역할 지정(`GET /auth/users`·`PATCH /auth/users/{id}/role`)처럼
 * **사무직에게도 없는** 권한을 가르는 자리에서만 쓴다 — 업무 화면 판정에는
 * `isOffice()`를 쓴다(관리자도 그쪽으로 참이 된다).
 */
export function isAdmin(user: CurrentUser | null): boolean {
  return user?.role === 'ADMIN'
}

/**
 * 인증 요청 실패 — 화면이 사용자에게 그대로 보여 줄 문구를 담는다.
 *
 * **서버 문구를 그대로 쓴다.** 로그인 실패·재설정 요청 문구는 「계정 존재 여부를
 * 노출하지 않는다」는 규칙에 맞춰 정본이 확정한 것이라(`PRD §6.3`), 화면이 다시
 * 쓰면 그 규칙이 깨질 수 있다.
 */
export class AuthRequestError extends Error {
  readonly status: number
  /**
   * 서버가 `error.details[]`로 알려 준 **필드별 문구** — 키는 요청 본문 기준 경로다
   * (`display_name` · `new_password`). 화면이 이것을 해당 입력칸에 붙인다 (#877 ⑴).
   *
   * 종전에는 `error.message` 한 줄만 읽고 `details`를 버려, 어느 칸이 틀렸는지를 화면이
   * 알 수 없었다. 데이터 경계 아홉 곳(`features/<기능>/apiProvider.ts`)은 이미 읽는다.
   */
  readonly fieldErrors: Readonly<Record<string, string>>

  constructor(message: string, status: number, fieldErrors: Record<string, string> = {}) {
    super(message)
    this.name = 'AuthRequestError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

/** `API_SPEC §1.3.2` 오류 봉투에서 필드별 문구를 꺼낸다. 같은 필드는 **첫 문구**만 남긴다. */
function fieldErrorsOf(body: unknown): Record<string, string> {
  const details = (body as { error?: { details?: unknown } } | null)?.error?.details
  const found: Record<string, string> = {}
  if (!Array.isArray(details)) return found
  for (const detail of details as Array<{ field?: unknown; message?: unknown }>) {
    if (typeof detail?.field !== 'string' || !detail.field) continue
    if (typeof detail.message !== 'string' || !detail.message) continue
    if (!(detail.field in found)) found[detail.field] = detail.message
  }
  return found
}

/** 실패 응답 → `AuthRequestError`. 서버 문구가 없으면 `fallback`을 쓴다. */
function authErrorOf(body: unknown, status: number, fallback: string): AuthRequestError {
  const message = (body as { error?: { message?: unknown } } | null)?.error?.message
  return new AuthRequestError(
    typeof message === 'string' && message ? message : fallback,
    status,
    fieldErrorsOf(body),
  )
}

/**
 * 성공 응답에 사용자가 없을 때의 문구 (#877 ⑵).
 *
 * 종전에는 `toCurrentUser`가 `null`을 돌려주고 **그대로 성공으로** 끝났다 — 로그인
 * 버튼이 「로그인 중…」에서 「로그인」으로 돌아올 뿐 실패 문구도 이동도 없었다. 서버는
 * 요청을 처리했을 수 있으므로(가입이면 계정이 이미 만들어졌을 수 있다) 「다시 시도」가
 * 아니라 **새로 고침해 상태를 확인**하라고 말한다.
 */
const UNEXPECTED_RESPONSE_MESSAGE =
  '서버 응답을 확인하지 못했습니다. 새로 고침한 뒤 로그인 상태를 확인해 주세요.'

/** 성공 응답에서 사용자를 꺼낸다. **모양이 어긋나면 실패로 던진다** — 성공한 척하지 않는다. */
function requireUser(body: unknown, status: number): CurrentUser {
  const user = toCurrentUser(body)
  if (!user) throw new AuthRequestError(UNEXPECTED_RESPONSE_MESSAGE, status)
  return user
}

/**
 * 세션 만료 문구 (`#878`).
 *
 * 이 파일이 정본 자리다 — 종전에는 **같은 상태를 두 문구로** 말하고 있었다:
 * `features/<기능>/apiProvider.ts` 네 곳이 이 문구를, 나머지 열 곳이 「세션이
 * 만료되었습니다.」를 각자 리터럴로 들고 있다. 이번 작업은 **새 사본을 만들지 않는
 * 것**까지만 하고, 열네 곳의 통합은 `#901`로 갈랐다 — 13파일을 건드리는 것은 이
 * 이슈의 범위가 아니다(`AGENTS §7` 1 PR = 1 이슈).
 */
export const SESSION_EXPIRED_MESSAGE = '로그인이 만료되었습니다. 다시 로그인해 주세요.'

/**
 * 자격 증명이 틀렸다는 서버 코드 — 세션 문제(`UNAUTHORIZED`)와 다르다 (`API_SPEC §1.4` · #902).
 * 로그인 실패와 비밀번호 변경의 현재 비밀번호 오입력이 쓴다.
 */
const INVALID_CREDENTIALS_CODE = 'INVALID_CREDENTIALS'

/**
 * 세션이 만료된 요청을 끝낸다 — **캐시를 비우고 로그인 화면으로 보낸 뒤 던진다**
 * (`#878`).
 *
 * ## 왜 `postJson`에 넣지 않는가
 *
 * `postJson`을 쓰는 것은 로그인·가입·메일 인증·비밀번호 재설정이다. **그쪽의 401은
 * 세션 만료가 아니라 「자격 증명이 틀렸다」**이고, 거기서 로그인 화면으로 튕기면
 * 로그인 실패가 화면 이동으로 나타난다 — 사용자는 무엇이 틀렸는지 보지 못한다.
 *
 * 세션이 있어야만 부를 수 있는 요청(`PATCH`·`DELETE /auth/me`,
 * `POST /auth/password-change`)에서만 부른다.
 *
 * `redirectToLogin()`은 현재 경로를 `next`로 보존하므로, 다시 로그인하면 하던
 * 화면으로 돌아온다 — `logout`·탈퇴 성공이 쓰는 `LOGIN_PATH` 직행과 다른 점이고,
 * 그 차이가 「끝났다」와 「다시 하라」를 가른다.
 */
function failExpiredSession(): never {
  currentUser = null
  notify()
  redirectToLogin()
  throw new AuthRequestError(SESSION_EXPIRED_MESSAGE, 401)
}

async function postJson(
  url: string,
  payload: unknown,
  fetchImpl: typeof globalThis.fetch = globalThis.fetch,
): Promise<unknown> {
  return (await postJsonWithStatus(url, payload, fetchImpl)).body
}

async function postJsonWithStatus(
  url: string,
  payload: unknown,
  fetchImpl: typeof globalThis.fetch = globalThis.fetch,
): Promise<{ body: unknown; status: number }> {
  let response: Response
  try {
    response = await fetchImpl(url, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    })
  } catch {
    throw new AuthRequestError('서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.', 0)
  }

  const body = await response.json().catch(() => null)
  if (!response.ok) throw authErrorOf(body, response.status, '요청을 처리하지 못했습니다.')
  return { body, status: response.status }
}

/** 이메일·비밀번호로 로그인하고 사용자 상태를 갱신한다. */
export async function login(
  email: string,
  password: string,
  fetchImpl: typeof globalThis.fetch = globalThis.fetch,
): Promise<CurrentUser> {
  const { body, status } = await postJsonWithStatus(LOGIN_API_URL, { email, password }, fetchImpl)
  return startSession(requireUser(body, status))
}

/**
 * 둘러보기 링크 코드로 로그인한다 (`#1486`).
 *
 * `login()`과 **같은 계약**이다 — 성공하면 `ADMIN` 역할의 세션 쿠키가 발급되고,
 * 실패 문구는 서버가 준다(둘러보기 링크는 「꺼져 있음」과 「코드 불일치」를 같은
 * 문구로 낸다 — 계정 존재 여부를 숨기는 로그인 규칙과 같은 이유).
 */
export async function tourLogin(
  code: string | null,
  fetchImpl: typeof globalThis.fetch = globalThis.fetch,
): Promise<CurrentUser> {
  // 공개 둘러보기(`VITE_TOUR_PUBLIC`)에서는 코드가 없다 — 서버의 `TOUR_PUBLIC` 스위치가
  // 판정한다. 코드를 화면 번들에 심지 않는 것이 요점이라 빈 문자열을 그대로 보낸다.
  const { body, status } = await postJsonWithStatus(
    TOUR_LOGIN_API_URL,
    { code: code ?? '' },
    fetchImpl,
  )
  return startSession(requireUser(body, status))
}

/**
 * 회원가입 — 성공 시 **즉시 로그인 상태**가 된다(`API_SPEC §1.2`).
 *
 * `inviteCode`는 회사 메일이 아닌 사람이 가입할 때만 쓴다(#808 가입 게이트). 비었으면
 * 필드를 보내지 않는다 — 허용 도메인으로 가입하는 평상시 요청을 바꾸지 않기 위해서다.
 */
export async function signup(
  email: string,
  password: string,
  displayName: string | null,
  fetchImpl: typeof globalThis.fetch = globalThis.fetch,
  inviteCode: string | null = null,
): Promise<CurrentUser> {
  const code = inviteCode?.trim()
  const { body, status } = await postJsonWithStatus(
    SIGNUP_API_URL,
    {
      email,
      password,
      display_name: displayName || null,
      ...(code ? { invite_code: code } : {}),
    },
    fetchImpl,
  )
  return startSession(requireUser(body, status))
}

/** 인증 메일 재발송. 성공 문구는 서버가 준다. */
export async function requestEmailVerification(
  email: string,
  fetchImpl: typeof globalThis.fetch = globalThis.fetch,
): Promise<string> {
  const body = await postJson(VERIFY_REQUEST_URL, { email }, fetchImpl)
  return messageOf(body)
}

/**
 * 메일 링크의 토큰으로 이메일 인증을 완료한다.
 *
 * **그 계정으로 로그인한 세션에서만 받는다** (`#2327` · `API_SPEC §1.2`). 토큰만으로 받으면
 * 남의 주소로 먼저 가입한 사람의 계정이, 진짜 주인이 링크를 누르는 순간 「인증됨」이 된다.
 * 그래서 다른 로그인 요청처럼 CSRF 헤더를 싣고, 401이면 세션 만료와 같이 로그인으로 보낸다
 * — `next`에 지금 주소(토큰 포함)가 남으므로 로그인하면 같은 링크로 돌아와 이어 간다.
 * 서버는 세션이 없을 때 토큰을 소진하지 않는다.
 */
export async function confirmEmailVerification(
  token: string,
  fetchImpl: typeof globalThis.fetch = globalThis.fetch,
): Promise<string> {
  let response: Response
  try {
    response = await fetchImpl(VERIFY_CONFIRM_URL, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...csrfHeaders(),
      },
      body: JSON.stringify({ token }),
    })
  } catch {
    throw new AuthRequestError('서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.', 0)
  }

  const body = await response.json().catch(() => null)
  if (response.status === 401) failExpiredSession()
  if (!response.ok) throw authErrorOf(body, response.status, '인증을 처리하지 못했습니다.')
  return messageOf(body)
}

/** 비밀번호 재설정 메일 요청. **가입 여부와 무관하게 같은 응답이 온다.** */
export async function requestPasswordReset(
  email: string,
  fetchImpl: typeof globalThis.fetch = globalThis.fetch,
): Promise<string> {
  const body = await postJson(RESET_REQUEST_URL, { email }, fetchImpl)
  return messageOf(body)
}

/**
 * 새 비밀번호로 교체한다.
 *
 * 성공하면 **기존 세션이 전부 끊긴다**(`API_SPEC §1.2`). 화면은 로그인으로 보낸다.
 */
export async function confirmPasswordReset(
  token: string,
  password: string,
  fetchImpl: typeof globalThis.fetch = globalThis.fetch,
): Promise<string> {
  const body = await postJson(RESET_CONFIRM_URL, { token, password }, fetchImpl)
  endSession()
  return messageOf(body)
}

function messageOf(body: unknown): string {
  const message = (body as { data?: { message?: unknown } } | null)?.data?.message
  return typeof message === 'string' ? message : '요청이 처리되었습니다.'
}

/** 로그인 화면으로 이동한다. `next` 생략 시 현재 경로를 보존한다.
 *
 * 종전에는 백엔드 OIDC 진입점으로 **전체 페이지 이동**했으나, 자체 인증에서는
 * 로그인이 앱 안의 화면이므로 SPA 경로로 간다(#415).
 */
export function redirectToLogin(next?: string): void {
  if (typeof window === 'undefined') return
  const target = next ?? `${withoutBase(window.location.pathname)}${window.location.search}`
  window.location.assign(withBase(`${LOGIN_PATH}?next=${encodeURIComponent(safeNext(target))}`))
}

/**
 * 로그아웃 — 서버 세션 무효화 후 로그인 화면으로 이동한다.
 *
 * | 서버 응답 | 처리 |
 * |---|---|
 * | 2xx | 캐시와 저장된 선택을 비우고 로그인 화면으로 |
 * | **401** | **위와 같다** — 세션이 이미 끝나 있었다 (`#2127`) |
 * | 그 밖의 실패 · 통신 오류 | **비우지 않고 던진다** — 서버 세션이 살아 있을 수 있다 (`#825` ⑵ · `#1659`) |
 */
export async function logout(
  fetchImpl: typeof globalThis.fetch = globalThis.fetch,
): Promise<void> {
  /*
   * **HTTP 상태를 본다** (`#825` ⑵).
   *
   * `fetch`는 **네트워크 실패에서만 reject**한다. 종전에는 `try/catch`만 있어
   * **403(CSRF 불일치)·500에도 로그아웃한 척**했다 — 화면은 로그인으로 가는데
   * `sid`는 살아 있고 `user_session.revoked_at`도 `NULL`이라, 백엔드가 돌아온 뒤
   * `/dashboard`로 들어가면 **재로그인 없이 진입**된다. 공용 PC에서 문제가 된다.
   *
   * **같은 파일이 정답을 갖고 있었다** — `postJson`이 `if (!response.ok) throw`를 한다.
   */
  let failure: string | null = null
  try {
    const response = await fetchImpl(LOGOUT_API_URL, {
      method: 'POST',
      credentials: 'include',
      headers: { ...csrfHeaders() },
    })
    /*
     * **401은 실패가 아니다** (`#2127`).
     *
     * `POST /auth/logout`은 세션이 없으면 401이다(`API_SPEC §1.2`). 만료된 화면에서
     * 로그아웃을 누른 경우가 그것인데, 종전에는 실패 문구를 띄우고 로그인 상태를 유지했다 —
     * **이미 끝난 세션에서 나갈 수 없는** 화면이 됐다(다시 눌러도 401이다).
     *
     * 아래 「실패하면 비우지 않는다」의 근거는 *서버 세션이 살아 있을 수 있다*인데,
     * 401은 서버가 **세션이 없다고 답한 것**이라 그 근거가 성립하지 않는다.
     *
     * `failExpiredSession()`을 쓰지 않는다. 그쪽은 「만료됐으니 다시 로그인해 하던 일로
     * 돌아오라」(만료 문구를 던지고 `next`를 붙인다)인데, 여기 사람은 **스스로 나가는
     * 중**이다 — 평소 로그아웃과 같은 자리(복귀 경로 없는 로그인 화면)에 조용히 닿는다.
     */
    if (!response.ok && response.status !== 401) {
      const body = (await response.json().catch(() => null)) as {
        error?: { message?: string }
      } | null
      failure = body?.error?.message ?? fallbackMessage('로그아웃하지 못했습니다.', response.status)
    }
  } catch {
    failure = '서버에 연결하지 못했습니다.'
  }

  /*
   * ⑵ 실패했으면 **알리고 멈춘다.** 종전처럼 이동하면 사용자는 로그아웃됐다고 믿는데
   * 서버 세션이 살아 있다 — 그것이 `#825` ⑵가 고친 결함이다.
   *
   * ⚠️ **실패 경로에서는 로그인 상태를 비우지 않는다** (`#1659`). 종전에는 비우고 알렸는데,
   * 그 순간 `RequireAuth`가 `/login`으로 **먼저 이동해** 셸이 사라졌다 — 실패 안내와 다시
   * 누를 버튼이 화면에서 없어졌다(실측: 500 응답 뒤 경고가 사라지고 주소만 바뀜). 서버 세션이
   * 살아 있으므로 **로그인 상태를 유지하는 쪽이 사실과도 맞는다.** 전역 컨텍스트(선박 선택)도
   * 그대로 둔다 — 사용자는 아직 그 화면에서 일하는 중이다.
   *
   * 던지는 이유는 `AuthRequestError`가 이미 「화면이 그대로 보여 줄 문구」를 담는
   * 계약이기 때문이다. 호출부가 그것을 띄운다.
   */
  if (failure !== null) {
    throw new AuthRequestError(failure, 0)
  }

  // ⑶ 세션이 끝났다(성공 또는 401) — 캐시와 저장된 선택을 함께 비운다(`endSession`).
  endSession()

  if (typeof window !== 'undefined') {
    window.location.assign(withBase(LOGIN_PATH))
  }
}

/**
 * 표시 이름을 바꾼다 — `PATCH /auth/me` (`#506`).
 *
 * **`email`을 보내지 않는다.** 서버가 `extra="forbid"`로 422를 낸다(`API_SPEC §1.2`).
 * 이메일은 로그인 ID이자 `idx_app_user_email`의 키라, 잘못 바꾸면 계정에 접근할 수
 * 없다 — 재설정 메일도 그 주소로 간다.
 *
 * 성공하면 캐시를 갱신한다. 상단바가 같은 사용자를 보고 있으므로 여기서 갱신하지
 * 않으면 화면마다 다른 이름이 보인다.
 */
export async function updateDisplayName(
  displayName: string | null,
  fetchImpl: typeof globalThis.fetch = globalThis.fetch,
): Promise<CurrentUser> {
  let response: Response
  try {
    response = await fetchImpl(ME_URL, {
      method: 'PATCH',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...csrfHeaders(),
      },
      body: JSON.stringify({ display_name: displayName }),
    })
  } catch {
    throw new AuthRequestError('서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.', 0)
  }

  // `PATCH /auth/me`의 401은 세션 문제뿐이다 — 이 라우트에 다른 401 원인이 없다.
  if (response.status === 401) failExpiredSession()

  const body = await response.json().catch(() => null)
  if (!response.ok) throw authErrorOf(body, response.status, '표시 이름을 바꾸지 못했습니다.')

  currentUser = requireUser(body, response.status)
  notify()
  return currentUser
}

/**
 * 프로필 이미지를 바꾼 횟수 (`#2080`).
 *
 * ## 왜 필요한가
 *
 * 올린 직후 화면의 `<img>`는 **주소가 그대로**다. React는 바뀐 것이 없다고 보고
 * 다시 그리지 않으므로, 사용자는 방금 올린 사진 대신 **옛 사진을 계속 본다.**
 *
 * 서버의 `Cache-Control: private, max-age=0, must-revalidate`는 **새로 부를 때**를
 * 다룬다 — 부르지 않는 것은 다루지 못한다. 그래서 주소 끝에 이 수를 붙여 올리거나
 * 지울 때마다 **다른 주소**로 만든다.
 *
 * 새로고침하면 0으로 돌아간다. 그때는 브라우저가 어차피 재검증하므로(`max-age=0`)
 * 옛 바이트가 나오지 않는다.
 */
let avatarVersion = 0

/** 지금 쓸 이미지 주소. 아직 바꾼 적이 없으면 꼬리를 붙이지 않는다. */
export function avatarSrc(): string {
  return avatarVersion === 0 ? AVATAR_URL : `${AVATAR_URL}?v=${avatarVersion}`
}

async function sendAvatar(
  request: Promise<Response>,
  failure: string,
  uploaded: boolean,
): Promise<CurrentUser> {
  let response: Response
  try {
    response = await request
  } catch {
    throw new AuthRequestError('서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.', 0)
  }

  if (response.status === 401) failExpiredSession()
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw authErrorOf(body, response.status, failure)
  }

  avatarVersion += 1
  // `has_avatar`가 바뀌었으므로 **사용자를 다시 읽는다.** 응답이 204라 여기서 받을
  // 몸이 없고, 상단바의 계정 메뉴가 같은 값을 보고 있어 갱신하지 않으면 화면마다
  // 다른 상태가 보인다 — `updateDisplayName`이 같은 이유로 캐시를 갱신한다.
  const next = currentUser
  if (next === null) throw new AuthRequestError(UNEXPECTED_RESPONSE_MESSAGE, response.status)
  currentUser = { ...next, hasAvatar: uploaded }
  notify()
  return currentUser
}

/**
 * 프로필 이미지를 올린다 — `POST /auth/me/avatar` (`#2080` · `API_SPEC §1.2.5a`).
 *
 * `Content-Type`을 **적지 않는다.** `FormData`를 주면 브라우저가 경계 문자열까지
 * 넣어 붙이는데, 손으로 적으면 그 경계가 빠져 서버가 본문을 파싱하지 못한다.
 */
export async function uploadAvatar(
  file: File,
  fetchImpl: typeof globalThis.fetch = globalThis.fetch,
): Promise<CurrentUser> {
  const form = new FormData()
  form.append('file', file)
  return await sendAvatar(
    fetchImpl(AVATAR_URL, {
      method: 'POST',
      credentials: 'include',
      headers: { Accept: 'application/json', ...csrfHeaders() },
      body: form,
    }),
    '프로필 이미지를 올리지 못했습니다.',
    true,
  )
}

/** 프로필 이미지를 지운다 — `DELETE /auth/me/avatar`. 없어도 성공이다(멱등). */
export async function deleteAvatar(
  fetchImpl: typeof globalThis.fetch = globalThis.fetch,
): Promise<CurrentUser> {
  return await sendAvatar(
    fetchImpl(AVATAR_URL, {
      method: 'DELETE',
      credentials: 'include',
      headers: { Accept: 'application/json', ...csrfHeaders() },
    }),
    '프로필 이미지를 지우지 못했습니다.',
    false,
  )
}

/**
 * 비밀번호를 바꾼다 — `POST /auth/password-change` (`#506`).
 *
 * ## 캐시를 비우지 않는다
 *
 * 서버가 **기존 세션을 전량 무효화**하므로 이 기기의 쿠키도 이미 죽어 있다
 * (`API_SPEC §1.2`). 여기서 `currentUser`를 비우면 라우트 가드가 **즉시** 로그인
 * 화면으로 밀어내고, 그러면 「모든 기기에서 로그아웃됐다」는 안내를 볼 틈이 없다.
 *
 * 캐시를 그대로 두면 다음 요청이 401을 받아 `redirectToLogin()`으로 간다. 그 사이에
 * 화면이 사유를 설명한다 — 사용자가 「왜 튕겼지」로 받지 않게 하는 것이 목적이다.
 *
 * ⚠️ **그 「다음 요청」이 이 모듈 안에는 없었다** (`#878`). `redirectToLogin()`의
 * 소비처는 `features/<기능>/apiProvider.ts` 열세 곳뿐이고, 설정 화면에 머무는 동안에는
 * 그중 아무것도 불리지 않는다 — 이름 변경·비밀번호 변경·탈퇴가 전부 이 파일의
 * 요청이기 때문이다. 이제 이 파일의 세 요청도 401에서 `failExpiredSession()`을 지난다.
 *
 * @returns 서버가 준 안내 문구. 무효화된 기기 수를 담고 있다.
 */
export async function changePassword(
  currentPassword: string,
  newPassword: string,
  fetchImpl: typeof globalThis.fetch = globalThis.fetch,
): Promise<string> {
  let response: Response
  try {
    response = await fetchImpl(PASSWORD_CHANGE_URL, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...csrfHeaders(),
      },
      body: JSON.stringify({
        current_password: currentPassword,
        new_password: newPassword,
      }),
    })
  } catch {
    throw new AuthRequestError('서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.', 0)
  }

  const body = (await response.json().catch(() => null)) as {
    data?: { message?: string }
    error?: { code?: string; message?: string }
  } | null

  /*
   * 401의 두 사유를 **코드로** 가른다 (`#902`).
   *
   * 서버는 현재 비밀번호 오입력에 `INVALID_CREDENTIALS`를, 세션 문제에 `UNAUTHORIZED`를
   * 쓴다(`API_SPEC §1.4`). 종전에는 둘 다 `UNAUTHORIZED`라 `#878`이 `GET /auth/me`로 세션을
   * 한 번 더 확인해 갈랐다 — 서버가 코드를 가르면서 그 요청이 사라졌다.
   *
   * **모르는 코드·코드 없는 401은 만료로 본다.** 폼에 머무는 쪽으로 틀리면 사용자가 갇히고
   * (어떤 동작도 401), 로그인 화면으로 틀리면 다시 로그인하면 된다. 문구로 가르지 않는다 —
   * 서버가 한 글자만 고쳐도 조용히 깨진다.
   */
  if (response.status === 401 && body?.error?.code !== INVALID_CREDENTIALS_CODE) {
    failExpiredSession()
  }

  if (!response.ok) {
    /*
     * 현재 비밀번호가 틀렸다는 것도 서버 문구를 그대로 쓴다. 화면이 다시 쓰면
     * 「계정 존재 여부를 숨기는」 규칙(`API_SPEC §1.2`)과 문구가 갈라진다.
     */
    throw authErrorOf(body, response.status, '비밀번호를 바꾸지 못했습니다.')
  }

  /*
   * ⑷ 여기서 캐시를 **비우지 않는다** (`#1099` — `#825` ⑷의 회귀 정정).
   *
   * `#825` ⑷는 성공 뒤 캐시를 비웠다. 그러면 `useAuthUser()`가 `null`이 되어 `RequireAuth`가
   * **즉시** 로그인으로 보내고 `AccountPanel`도 `null`을 그린다 — 「모든 기기에서 로그아웃됐다」는
   * 안내가 **한 번도 보이지 않았다.** 그때 주석은 「문구는 이미 화면에 있다」고 적었지만 패널
   * 자체가 사용자 없이는 그려지지 않는다.
   *
   * 지금은 캐시를 두고 화면이 안내를 보인다. 서버 세션은 이미 죽어 있으므로 다음 요청은 401이고,
   * 안내를 읽은 사용자가 「로그인 화면으로」를 누르면 `leaveAfterPasswordChange()`가 캐시를 비우고
   * **전체 페이지 이동**으로 로그인 폼에 간다 — `#825`가 겪은 `/login → next → 401` 왕복이 없다.
   * `confirmPasswordReset`(셸 밖 화면)과의 대칭은 「안내를 본 뒤 로그인으로 간다」로 유지된다.
   */
  return body?.data?.message ?? '비밀번호를 변경했습니다.'
}

/**
 * 계정 목록 — `GET /auth/users` (`API_SPEC §1.2` · `#672` · `#1301`). **관리자 전용** —
 * 계정 관리가 업무 권한에서 떨어져 나오며 사무직은 이 경로를 더는 못 부른다.
 *
 * 응답은 `/auth/me`와 같은 사용자 객체의 배열이라 `toCurrentUser`를 그대로 쓴다 — 모양이
 * 어긋난 원소는 버리지 않고 실패로 던진다(`requireUser`와 같은 판단: 성공한 척하지 않는다).
 */
export async function listUsers(
  fetchImpl: typeof globalThis.fetch = globalThis.fetch,
): Promise<CurrentUser[]> {
  let response: Response
  try {
    response = await fetchImpl(USERS_URL, {
      method: 'GET',
      credentials: 'include',
      headers: { Accept: 'application/json' },
    })
  } catch {
    throw new AuthRequestError('서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.', 0)
  }
  if (response.status === 401) failExpiredSession()
  const body = await response.json().catch(() => null)
  if (!response.ok) throw authErrorOf(body, response.status, '계정 목록을 불러오지 못했습니다.')
  const rows = (body as { data?: unknown } | null)?.data
  if (!Array.isArray(rows)) throw new AuthRequestError(UNEXPECTED_RESPONSE_MESSAGE, response.status)
  return rows.map((row) => {
    const user = toCurrentUser({ data: row })
    if (!user) throw new AuthRequestError(UNEXPECTED_RESPONSE_MESSAGE, response.status)
    return user
  })
}

/**
 * 역할 지정 — `PATCH /auth/users/{id}/role` (`API_SPEC §1.2` · `#672` · `#1301`).
 * **관리자 전용.**
 *
 * 마지막 관리자 강등은 서버가 `409`로 거절하고 문구를 준다 — 화면은 그 문구를 그대로
 * 보인다(옛 「마지막 사무직」 규칙의 대상이 ADMIN으로 바뀌었을 뿐 판정 방식은 같다).
 * **자기 자신을 바꿨으면 캐시도 갱신한다** — 상단바와 사이드바가 같은 사용자를 보고 있다.
 */
export async function updateUserRole(
  userId: string,
  role: UserRole,
  fetchImpl: typeof globalThis.fetch = globalThis.fetch,
): Promise<CurrentUser> {
  let response: Response
  try {
    response = await fetchImpl(`${USERS_URL}/${encodeURIComponent(userId)}/role`, {
      method: 'PATCH',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...csrfHeaders(),
      },
      body: JSON.stringify({ role }),
    })
  } catch {
    throw new AuthRequestError('서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.', 0)
  }
  if (response.status === 401) failExpiredSession()
  const body = await response.json().catch(() => null)
  if (!response.ok) throw authErrorOf(body, response.status, '역할을 바꾸지 못했습니다.')
  const changed = requireUser(body, response.status)
  if (currentUser !== null && currentUser.id === changed.id) {
    currentUser = changed
    notify()
  }
  return changed
}

/**
 * 비밀번호 변경 안내를 읽은 뒤 로그인 화면으로 (`#1099`).
 *
 * 서버 세션은 이미 전량 무효화됐다. 캐시를 비우고 **전체 페이지 이동**으로 로그인 폼에 간다 —
 * `logout` 성공 경로와 같은 방식이다. 라우터 이동(`<Link>`)을 쓰면 캐시가 살아 있는 동안
 * `/login`이 `next`로 되돌려 보내고 다음 요청의 401에서야 로그인 폼이 나온다(`#825` ⑷).
 */
export function leaveAfterPasswordChange(): void {
  endSession()
  if (typeof window !== 'undefined') {
    window.location.assign(withBase(LOGIN_PATH))
  }
}

/**
 * 탈퇴 — `DELETE /auth/me` (`API_SPEC §1.2`, `#754`).
 *
 * ## 서버가 하는 일
 *
 * `app_user.is_deleted`를 세우는 **soft delete**이고 행을 지우지 않는다. 그 사용자가
 * 남긴 `calculation_run`(immutable)·`audit_log`(보존 대상)는 **그대로 남는다** —
 * 규제 대응의 근거가 되는 기록이기 때문이다. 세션은 전량 무효화되고 쿠키 2종이
 * 지워지며 응답은 **204**(돌려줄 사용자 정보가 없다)다.
 *
 * ## 실패하면 이동하지 않는다
 *
 * 실패한 채 로그인 화면으로 보내면 사용자는 **탈퇴됐다고 믿는데 계정이 살아 있다.**
 * 그래서 실패를 그대로 던지고 화면이 사유를 보여 준다(`logout`도 401 밖의 실패에서는
 * 이동하지 않는다 — `#825` ⑵).
 *
 * ## 성공하면 캐시를 비우고 로그인 화면으로
 *
 * 서버가 세션을 무효화했으므로 어느 화면에 남아 있어도 다음 요청이 401이다.
 * 화면이 아니라 여기서 이동시키는 것은 `logout`과 같은 이유 — 상태 초기화와 이동이
 * 갈리면 「로그아웃된 화면에 옛 사용자 이름이 남는」 상태가 생긴다.
 */
export async function deleteAccount(
  fetchImpl: typeof globalThis.fetch = globalThis.fetch,
): Promise<void> {
  let response: Response
  try {
    response = await fetchImpl(ME_URL, {
      method: 'DELETE',
      credentials: 'include',
      headers: { Accept: 'application/json', ...csrfHeaders() },
    })
  } catch {
    throw new AuthRequestError('서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.', 0)
  }

  /*
   * 401은 **탈퇴 실패가 아니라 세션 만료**다 — 이 라우트에 다른 401 원인이 없다
   * (`#878`). 종전에는 「탈퇴하지 못했습니다」류의 서버 문구가 폼 아래 붙을 뿐
   * 화면이 설정에 갇혔고, 그 상태에서는 **어떤 동작도 401이라 빠져나갈 길이 없었다.**
   *
   * 위 「실패해도 이동하지 않는다」와 어긋나지 않는다: 그 규칙은 **탈퇴가 거부된**
   * 경우(사용자가 계정이 지워졌다고 오해하면 안 된다)를 말하고, 여기는 요청이 아예
   * 접수되지 않은 경우다. `next`가 붙은 로그인 이동이라 다시 로그인하면 설정 화면으로
   * 돌아와 탈퇴를 다시 시도할 수 있다 — 성공 경로의 `LOGIN_PATH` 직행과 다르다.
   */
  if (response.status === 401) failExpiredSession()

  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw authErrorOf(body, response.status, '탈퇴하지 못했습니다.')
  }

  endSession()
  if (typeof window !== 'undefined') {
    window.location.assign(withBase(LOGIN_PATH))
  }
}

/** 현재 사용자를 구독한다 — 가드·상단바가 함께 쓴다. */
export function useAuthUser(): CurrentUser | null {
  return useSyncExternalStore(subscribeAuth, getCachedUser, getCachedUser)
}

/**
 * 세션 확인이 끝났는지 구독한다 (`#825` ⑴).
 *
 * `useAuthUser`와 **같은 구독**을 쓴다 — 확인이 끝나는 순간 `notify()`가 돌므로
 * 두 훅이 같은 프레임에서 함께 갱신된다. 별도 구독을 두면 둘이 한 프레임 어긋나
 * 「확인은 끝났는데 사용자는 아직 `null`」인 순간이 생긴다.
 */
export function useAuthResolved(): boolean {
  return useSyncExternalStore(subscribeAuth, isAuthResolved, isAuthResolved)
}
