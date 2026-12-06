import { describe, expect, it, vi } from 'vitest'
import { createApiParametersProvider } from '../api/parameters'
import { createApiFleetProvider } from '../features/fleet/apiProvider'
import {
  DEMO_READ_ONLY_MESSAGE,
  DEMO_USER,
  createDemoFetch,
  findFixture,
  sortedQuery,
  type DemoFixtures,
} from './demoFetch'
import fixtures from './fixtures.json'

/**
 * 목업 데모 어댑터 (GitHub Pages 데모).
 *
 * 지키는 것은 넷이다.
 *
 * * **API 밖의 요청은 손대지 않는다** — 지도 타일·글리프는 원래 `fetch`로 가야 한다.
 * * **인증 흐름이 서버 없이 닫힌다** — 기본 로그인 → 로그아웃 → 재적재 후에도 로그아웃 → 다시 로그인.
 * * **상태 변경은 조용히 성공한 척하지 않는다** — 데모라는 문구로 거절한다.
 * * **표본이 실제 화면 provider가 읽는 모양이다** — provider를 그대로 물려 확인한다.
 */

const ORIGIN = 'https://26-hp043.github.io'
const ALL = fixtures as DemoFixtures

function memoryStorage() {
  const map = new Map<string, string>()
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  }
}

function demo(storage = memoryStorage(), passThrough = vi.fn(async () => new Response('asset'))) {
  const fetchImpl = createDemoFetch({ fixtures: ALL, passThrough, apiBase: '/api/v1', origin: ORIGIN, storage })
  return { fetchImpl, passThrough, storage }
}

describe('표본 찾기', () => {
  it('쿼리 순서가 달라도 같은 표본을 찾는다', () => {
    expect(sortedQuery('?b=2&a=1')).toBe('?a=1&b=2')
    expect(sortedQuery('')).toBe('')
    const table: DemoFixtures = { 'GET /x?a=1&b=2': { status: 200, body: { data: 1 } } }
    expect(findFixture(table, 'GET', '/x', '?b=2&a=1')?.body).toEqual({ data: 1 })
  })

  it('쿼리만 다른 요청은 같은 경로의 표본으로 받는다', () => {
    const table: DemoFixtures = { 'GET /x?limit=100': { status: 200, body: { data: 'page' } } }
    expect(findFixture(table, 'GET', '/x', '?limit=20')?.body).toEqual({ data: 'page' })
    expect(findFixture(table, 'GET', '/y', '')).toBeUndefined()
  })
})

describe('데모 fetch', () => {
  it('API 밖의 요청(정적 자산)은 원래 fetch로 넘긴다', async () => {
    const { fetchImpl, passThrough } = demo()
    await fetchImpl('/26_HP043/demo/basemap/bluelog.pmtiles', { headers: { Range: 'bytes=0-6' } })
    expect(passThrough).toHaveBeenCalledWith('/26_HP043/demo/basemap/bluelog.pmtiles', {
      headers: { Range: 'bytes=0-6' },
    })
  })

  it('API 요청은 네트워크에 나가지 않는다', async () => {
    const { fetchImpl, passThrough } = demo()
    const response = await fetchImpl('/api/v1/parameters/fuel-types')
    expect(response.status).toBe(200)
    expect(passThrough).not.toHaveBeenCalled()
  })

  it('처음부터 데모 계정으로 로그인돼 있다', async () => {
    const { fetchImpl } = demo()
    const body = await (await fetchImpl('/api/v1/auth/me')).json()
    expect(body.data.email).toBe(DEMO_USER.email)
  })

  it('로그아웃하면 401이고, 재적재(새 어댑터) 뒤에도 유지되며, 다시 로그인하면 풀린다', async () => {
    const first = demo()
    expect((await first.fetchImpl('/api/v1/auth/logout', { method: 'POST' })).ok).toBe(true)
    expect((await first.fetchImpl('/api/v1/auth/me')).status).toBe(401)
    expect((await first.fetchImpl('/api/v1/vessels')).status).toBe(401)

    const reloaded = demo(first.storage)
    expect((await reloaded.fetchImpl('/api/v1/auth/me')).status).toBe(401)

    const login = await reloaded.fetchImpl('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'anyone@example.com', password: 'x' }),
    })
    expect(login.status).toBe(200)
    expect((await reloaded.fetchImpl('/api/v1/auth/me')).status).toBe(200)
  })

  it('내 정보 수정은 메모리 안에서 반영된다', async () => {
    const { fetchImpl } = demo()
    await fetchImpl('/api/v1/auth/me', { method: 'PATCH', body: JSON.stringify({ display_name: '새 이름' }) })
    const body = await (await fetchImpl('/api/v1/auth/me')).json()
    expect(body.data.display_name).toBe('새 이름')
  })

  it('저장·수정·삭제는 데모 문구로 거절한다 — 성공한 척하지 않는다', async () => {
    const { fetchImpl } = demo()
    const response = await fetchImpl('/api/v1/vessels', { method: 'POST', body: '{}' })
    expect(response.status).toBe(403)
    const body = await response.json()
    expect(body.error.code).toBe('DEMO_READ_ONLY')
    expect(body.error.message).toBe(DEMO_READ_ONLY_MESSAGE)
  })

  it('계산 요청은 기록해 둔 표본 결과를 낸다', async () => {
    const { fetchImpl } = demo()
    const response = await fetchImpl('/api/v1/scenarios/compare', { method: 'POST', body: '{}' })
    expect(response.status).toBe(200)
    expect((await response.json()).data).toBeTruthy()
  })

  it('표본에 없는 조회는 API 오류 꼴(§1.3.2)의 404다', async () => {
    const { fetchImpl } = demo()
    const response = await fetchImpl('/api/v1/vessels/no-such-id')
    expect(response.status).toBe(404)
    expect((await response.json()).error.code).toBe('NOT_FOUND')
  })

  it('보고서 미리보기는 문서(HTML) 본문으로 낸다', async () => {
    const { fetchImpl } = demo()
    const key = Object.keys(ALL).find((k) => k.includes('/annual-report?'))
    expect(key).toBeDefined()
    const response = await fetchImpl(`/api/v1${(key as string).slice('GET '.length)}`)
    expect(response.headers.get('Content-Type')).toContain('text/html')
    expect(await response.text()).toContain('<')
  })
})

describe('표본이 화면 provider가 읽는 모양이다', () => {
  it('연료 목록', async () => {
    const { fetchImpl } = demo()
    const fuels = await createApiParametersProvider(fetchImpl, '/api/v1').listFuelTypes()
    expect(fuels.length).toBeGreaterThan(0)
  })

  it('대시보드 선대 요약', async () => {
    const { fetchImpl } = demo()
    const snapshot = await createApiFleetProvider(fetchImpl, '/api/v1').load()
    expect(snapshot.vessels.length).toBeGreaterThan(0)
  })

  it('JSON 표본은 전부 API 응답 봉투(`data`)를 갖는다 (`API_SPEC §1.3.1`)', () => {
    const broken = Object.entries(ALL)
      .filter(([, f]) => f.text === undefined)
      .filter(([, f]) => typeof f.body !== 'object' || f.body === null || !('data' in f.body))
      .map(([k]) => k)
    expect(broken).toEqual([])
  })

  it('표본에 실제 계정 정보가 없다 — 기록에 쓴 개발 계정이 남지 않았다', () => {
    const text = JSON.stringify(ALL)
    expect(text).not.toMatch(/dev@localhost|Dev Stub User/)
  })
})
