/**
 * 목업 데모의 API 어댑터 — 백엔드 없이 화면을 띄운다 (GitHub Pages 데모).
 *
 * ## 무엇을 하는가
 *
 * `VITE_DEMO=1` 빌드에서만 `globalThis.fetch`를 감싼다(`install.ts`). `/api/v1/…`로
 * 가는 요청은 **네트워크에 나가지 않고** `fixtures.json`의 응답으로 답한다. 그 밖의
 * 요청(지도 타일 · 글리프 · 항만 장면 JSON 등 정적 자산)은 원래 `fetch`로 넘긴다.
 *
 * 기능마다 있는 `fetch` 래퍼(`api/base.ts` 머리주석)는 전부 `globalThis.fetch`를
 * 기본값으로 받으므로, 한 자리에서 바꾸면 화면 쪽 코드는 손대지 않아도 된다.
 * 서비스 워커를 쓰지 않는 것은 하위 경로(`/26_HP043/demo/`) 서빙에서 등록 범위가
 * 어긋나기 쉽고, 첫 방문에서는 워커가 뜨기 전 요청이 그냥 나가기 때문이다.
 *
 * ## 응답 표본의 출처
 *
 * `fixtures.json`은 로컬 백엔드에 데모 시드(`python -m cii_platform.db.demo_seed`)를
 * 넣고 화면을 한 바퀴 돌며 받은 **실제 응답**이다 — 손으로 지은 모양이 아니라서
 * `API_SPEC`의 응답 꼴과 어긋나지 않는다. 키는 `메서드 경로?정렬된 쿼리`다.
 *
 * ## 상태를 바꾸는 요청
 *
 * - 인증(로그인 · 둘러보기 · 가입 · 로그아웃 · 내 정보 수정)은 **메모리 안에서 성공**한다.
 *   로그아웃 상태만 `sessionStorage`에 남긴다 — 로그아웃은 전체 재적재로 로그인 화면에
 *   가므로(`session.ts`), 메모리만 쓰면 재적재와 함께 다시 로그인된 상태가 된다.
 * - 계산 요청(항로 비교 · 연간 시뮬레이션 · 함대 감축 계산)은 **기록해 둔 표본 결과**를 낸다.
 * - 그 밖의 저장·수정·삭제는 **403 `DEMO_READ_ONLY`** 로 거절하고, 각 화면이 이미 갖고 있는
 *   오류 표시 자리에 「데모에서는 바꿀 수 없다」는 문구가 나온다.
 */

/** 표본 하나 — JSON 본문 또는 문서(HTML) 본문. */
interface DemoFixture {
  status: number
  body?: unknown
  text?: string
  contentType?: string
}

export type DemoFixtures = Readonly<Record<string, DemoFixture>>

/** 데모 계정. 사무직 — 관리자 전용 화면(팀 계정)만 빼고 전 기능을 지난다. */
export const DEMO_USER = {
  id: '00000000-0000-4000-8000-00000000de30',
  email: 'demo@bluelog.example',
  display_name: '데모 사용자',
  role: 'OFFICE',
  email_verified_at: '2026-08-13T00:00:00+00:00',
  last_login_at: '2026-12-06T00:00:00+00:00',
  has_avatar: false,
  is_tour: false,
}

/** 저장·수정·삭제를 거절할 때의 문구. 화면의 오류 자리에 그대로 나온다. */
export const DEMO_READ_ONLY_MESSAGE =
  '데모(목업 데이터)에서는 저장·수정·삭제를 할 수 없습니다. 보이는 값은 예시입니다.'

/** 표본에 없는 조회. */
const DEMO_NOT_FOUND_MESSAGE = '데모(목업 데이터)에 없는 항목입니다.'

/** 로그아웃 상태를 남기는 `sessionStorage` 키. */
const LOGGED_OUT_KEY = 'bluelog-demo-logged-out'

/** 계산만 하고 저장하지 않는(또는 저장 결과가 화면에 다시 쓰이지 않는) 요청 — 표본 결과를 낸다. */
const COMPUTE_ROUTES = new Set([
  'POST /scenarios/compare',
  'POST /annual-simulations',
  'POST /fleet/reduction-plans/evaluate',
])

/** 로그인과 같은 결과를 내는 인증 요청 — 세션을 연다. */
const SIGN_IN_ROUTES = new Set([
  'POST /auth/login',
  'POST /auth/tour-login',
  'POST /auth/dev-login',
  'POST /auth/signup',
])

/** 메일을 보내는 척만 하는 요청. */
const MAIL_ROUTES = new Set([
  'POST /auth/verify-email/request',
  'POST /auth/verify-email/confirm',
  'POST /auth/password-reset/request',
])

interface DemoFetchOptions {
  fixtures: DemoFixtures
  /** 정적 자산 요청을 넘길 원래 `fetch`. */
  passThrough: typeof globalThis.fetch
  /** 가로챌 API 기준 경로 — `/api/v1`. */
  apiBase: string
  /** 상대 URL을 풀 기준 오리진. */
  origin: string
  /** 로그아웃 상태 보관처. 없으면 메모리에만 둔다(검사). */
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null
}

/** `?b=2&a=1` → `?a=1&b=2`. 표본 키와 같은 모양으로 맞춘다. */
export function sortedQuery(search: string): string {
  const params = [...new URLSearchParams(search)].sort(([a, av], [b, bv]) =>
    a === b ? av.localeCompare(bv) : a.localeCompare(b),
  )
  return params.length === 0 ? '' : `?${new URLSearchParams(params).toString()}`
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function meta() {
  return { request_id: 'demo', timestamp: new Date().toISOString().replace(/\.\d+Z$/, 'Z') }
}

function error(status: number, code: string, message: string): Response {
  return json(status, { error: { code, message, details: [] }, meta: meta() })
}

function fromFixture(fixture: DemoFixture): Response {
  if (fixture.text !== undefined) {
    return new Response(fixture.text, {
      status: fixture.status,
      headers: { 'Content-Type': fixture.contentType ?? 'text/html; charset=utf-8' },
    })
  }
  return json(fixture.status, fixture.body ?? null)
}

/**
 * 조회 표본 찾기 — 정확히 같은 쿼리 → 쿼리 없는 같은 경로 → 쿼리만 다른 같은 경로.
 *
 * 뒤의 두 단계는 페이지 크기(`limit`)나 정렬 같은 쿼리만 다른 요청을 받기 위한 것이다.
 */
export function findFixture(
  fixtures: DemoFixtures,
  method: string,
  path: string,
  search: string,
): DemoFixture | undefined {
  const exact = fixtures[`${method} ${path}${sortedQuery(search)}`]
  if (exact) return exact
  const bare = fixtures[`${method} ${path}`]
  if (bare) return bare
  const prefix = `${method} ${path}?`
  const key = Object.keys(fixtures).find((k) => k.startsWith(prefix))
  return key === undefined ? undefined : fixtures[key]
}

function methodOf(input: RequestInfo | URL, init?: RequestInit): string {
  const method = init?.method ?? (input instanceof Request ? input.method : 'GET')
  return method.toUpperCase()
}

function urlOf(input: RequestInfo | URL, origin: string): URL {
  if (input instanceof URL) return input
  return new URL(typeof input === 'string' ? input : input.url, origin)
}

async function bodyOf(input: RequestInfo | URL, init?: RequestInit): Promise<Record<string, unknown>> {
  try {
    const raw = typeof init?.body === 'string' ? init.body : input instanceof Request ? await input.text() : ''
    const parsed: unknown = raw ? JSON.parse(raw) : {}
    return parsed !== null && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

/** 데모 `fetch`를 만든다. 순수하게 조립만 하므로 검사에서 그대로 쓴다. */
export function createDemoFetch(options: DemoFetchOptions): typeof globalThis.fetch {
  const { fixtures, passThrough, origin, storage = null } = options
  const apiPath = new URL(options.apiBase, origin).pathname.replace(/\/+$/, '')
  let loggedOut = storage?.getItem(LOGGED_OUT_KEY) === '1'
  let user: Record<string, unknown> = { ...DEMO_USER }

  const setLoggedOut = (value: boolean) => {
    loggedOut = value
    if (value) storage?.setItem(LOGGED_OUT_KEY, '1')
    else storage?.removeItem(LOGGED_OUT_KEY)
  }

  return async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = urlOf(input, origin)
    const inApi = url.origin === new URL(origin).origin && url.pathname.startsWith(`${apiPath}/`)
    if (!inApi) return passThrough(input, init)

    const method = methodOf(input, init)
    const path = url.pathname.slice(apiPath.length)
    const route = `${method} ${path}`

    // --- 인증 -------------------------------------------------------------------
    if (route === 'GET /auth/me') {
      return loggedOut
        ? error(401, 'UNAUTHORIZED', '로그인이 필요합니다.')
        : json(200, { data: user, meta: meta() })
    }
    if (SIGN_IN_ROUTES.has(route)) {
      const body = await bodyOf(input, init)
      if (typeof body.display_name === 'string' && body.display_name.trim() !== '') {
        user = { ...user, display_name: body.display_name.trim() }
      }
      setLoggedOut(false)
      return json(route === 'POST /auth/signup' ? 201 : 200, { data: user, meta: meta() })
    }
    if (route === 'POST /auth/logout') {
      setLoggedOut(true)
      return json(200, { data: { message: '로그아웃했습니다.' }, meta: meta() })
    }
    if (route === 'PATCH /auth/me') {
      const body = await bodyOf(input, init)
      if (typeof body.display_name === 'string') user = { ...user, display_name: body.display_name }
      return json(200, { data: user, meta: meta() })
    }
    if (MAIL_ROUTES.has(route)) {
      return json(200, {
        data: { message: '데모에서는 메일을 보내지 않습니다. 요청은 처리된 것으로 봅니다.' },
        meta: meta(),
      })
    }
    if (loggedOut) return error(401, 'UNAUTHORIZED', '로그인이 필요합니다.')

    // --- 조회 · 계산 ---------------------------------------------------------------
    if (method === 'GET' || method === 'HEAD') {
      const fixture = findFixture(fixtures, 'GET', path, url.search)
      return fixture ? fromFixture(fixture) : error(404, 'NOT_FOUND', DEMO_NOT_FOUND_MESSAGE)
    }
    if (COMPUTE_ROUTES.has(route)) {
      const fixture = fixtures[route]
      if (fixture) return fromFixture(fixture)
    }

    // --- 그 밖의 상태 변경 ---------------------------------------------------------
    return error(403, 'DEMO_READ_ONLY', DEMO_READ_ONLY_MESSAGE)
  }
}
