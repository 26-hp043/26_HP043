/**
 * 목업 데모 켜기 — `main.tsx`가 **가장 먼저** import한다.
 *
 * ES 모듈은 import 순서대로 평가되므로, 이 파일이 맨 앞이면 다른 모듈이 `fetch`를
 * 부르기 전에 어댑터가 자리를 잡는다.
 *
 * 프로덕션 빌드(`VITE_DEMO` 미설정)에서는 조건이 빌드 시점에 거짓으로 굳어 아래 본문과
 * `fixtures.json`이 번들에서 빠진다 — `frontend/README.md` 「목업 데모」 절의 확인 명령 참조.
 */
import { DEFAULT_API_BASE_URL } from '../api/base'
import { createDemoFetch, type DemoFixtures } from './demoFetch'
import fixtures from './fixtures.json'

/** 화면 위쪽 가운데의 작은 표식. CSS 파일을 두지 않는다 — 프로덕션 번들에 남지 않게. */
function mountDemoBadge(): void {
  const badge = document.createElement('div')
  badge.dataset.demoBadge = ''
  badge.setAttribute('role', 'note')
  badge.textContent = 'Demo (mock data)'
  badge.title =
    '백엔드 없이 예시 데이터로 동작하는 데모입니다. 저장·수정은 반영되지 않습니다.'
  Object.assign(badge.style, {
    position: 'fixed',
    top: 'var(--space-4)',
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: '2147483000',
    padding: '2px var(--space-8)',
    borderRadius: 'var(--radius-pill)',
    border: '1px solid var(--color-warning)',
    background: 'var(--color-surface)',
    color: 'var(--color-warning-text)',
    font: '500 12px/1.5 var(--font-sans)',
    pointerEvents: 'none',
  })
  document.body.appendChild(badge)
}

if (import.meta.env.VITE_DEMO === '1') {
  // 상태 변경 요청은 `csrf` 쿠키 값을 헤더로 옮긴다(`auth/session.ts`). 서버가 없으니
  // 쿠키도 여기서 심는다 — 어댑터는 값을 대조하지 않는다.
  document.cookie = 'csrf=demo; path=/; SameSite=Lax'
  const passThrough = globalThis.fetch.bind(globalThis)
  globalThis.fetch = createDemoFetch({
    fixtures: fixtures as DemoFixtures,
    passThrough,
    apiBase: DEFAULT_API_BASE_URL,
    origin: window.location.origin,
    storage: window.sessionStorage,
  })
  if (document.body) mountDemoBadge()
  else document.addEventListener('DOMContentLoaded', mountDemoBadge, { once: true })
}
