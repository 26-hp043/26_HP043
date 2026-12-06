/**
 * 앱이 서빙되는 하위 경로 (GitHub Pages 데모).
 *
 * 프로덕션(Cloudflare Pages)은 오리진 루트(`/`)에 서빙되므로 `BASE_URL`이 `/`이고,
 * 아래 함수는 **받은 경로를 그대로 돌려준다** — 프로덕션 동작은 바뀌지 않는다.
 * 데모 빌드(`VITE_DEMO=1`)만 `/26_HP043/demo/` 같은 하위 경로에 올라간다
 * (`vite.config.ts` · `frontend/README.md` 「목업 데모」 절).
 *
 * 라우터 안의 이동은 `basename`이 맡는다. 여기 함수는 **라우터 밖**에서 쓰는 자리 —
 * `window.location.assign`(전체 재적재)과 `public/`의 정적 자산 경로 — 를 위한 것이다.
 */

/** `BrowserRouter`의 `basename`. 루트 서빙이면 `/`. */
export const ROUTER_BASENAME = basenameOf(import.meta.env.BASE_URL)

/** Vite `base`(`/26_HP043/demo/`)를 라우터 `basename`(`/26_HP043/demo`)으로. */
export function basenameOf(base: string): string {
  return base.replace(/\/+$/, '') || '/'
}

/** 앱 경로(`/login`)나 정적 자산 경로(`/brand/x.svg`) 앞에 서빙 하위 경로를 붙인다. */
export function withBase(path: string, basename: string = ROUTER_BASENAME): string {
  return basename === '/' ? path : `${basename}${path}`
}

/** `window.location.pathname`에서 서빙 하위 경로를 떼어 앱 경로로 돌린다. */
export function withoutBase(pathname: string, basename: string = ROUTER_BASENAME): string {
  if (basename === '/') return pathname
  if (pathname === basename) return '/'
  return pathname.startsWith(`${basename}/`) ? pathname.slice(basename.length) : pathname
}
