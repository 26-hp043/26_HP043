import { describe, expect, it } from 'vitest'
import { ROUTER_BASENAME, basenameOf, withBase, withoutBase } from './basePath'

describe('서빙 하위 경로 (GitHub Pages 데모)', () => {
  it('루트 서빙(프로덕션)에서는 경로를 바꾸지 않는다', () => {
    // 검사 환경의 `BASE_URL`은 프로덕션과 같은 `/`다.
    expect(ROUTER_BASENAME).toBe('/')
    expect(withBase('/login')).toBe('/login')
    expect(withoutBase('/vessels/1')).toBe('/vessels/1')
  })

  it('하위 경로 서빙에서는 붙이고 뗀다', () => {
    const basename = basenameOf('/26_HP043/demo/')
    expect(basename).toBe('/26_HP043/demo')
    expect(withBase('/login', basename)).toBe('/26_HP043/demo/login')
    expect(withBase('/brand/x.svg', basename)).toBe('/26_HP043/demo/brand/x.svg')
    expect(withoutBase('/26_HP043/demo/vessels/1', basename)).toBe('/vessels/1')
    expect(withoutBase('/26_HP043/demo', basename)).toBe('/')
  })

  it('하위 경로로 시작하지 않는 경로는 떼지 않는다 — 이름이 겹치는 형제 경로 포함', () => {
    const basename = basenameOf('/26_HP043/demo/')
    expect(withoutBase('/26_HP043/demo-old/x', basename)).toBe('/26_HP043/demo-old/x')
    expect(withoutBase('/other', basename)).toBe('/other')
  })
})
