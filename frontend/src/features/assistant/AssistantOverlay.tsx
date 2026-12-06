import { ArrowUp, Star, X } from 'lucide-react'
import { Fragment, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import './AssistantOverlay.css'
import { createApiAssistantProvider, AssistantError } from './apiProvider'
import { currentScreenResult } from './screenResult'
import { forgetSession, recallSession, rememberSession } from './sessionMemory'
import { CITE_LABEL, citeLabels } from './toolLabels'
import { needsVesselNote } from './vesselNote'
import type { AssistantProvider, ChatFavorite, ChatTurn } from './types'
import { avatarMood, turnMood, type AvatarMood } from './avatarMood'
import { stripMarkdown } from './plainText'
import { closeIntroHint, dismissIntroHint, shouldShowIntroHint } from './introHint'
import { Field } from '../../components/Field'
import { withBase } from '../../basePath'
import { Icon } from '../../components/Icon'
import { NO_TIMESTAMP_TEXT, formatTimestamp } from '../../display/format'

/**
 * AI 어시스턴트 오버레이 (`UIFLOW 2-7` · `#121`).
 *
 * ## ⚠️ 화면 규격이 확정되지 않았다 — **임시안**이다
 *
 * `UIFLOW 2-7`은 **행동**을 규정한다(오버레이로 열린다 · 라우트 전환이 없다 ·
 * 3대 봉쇄 · 장애 격리). **생김새는 정하지 않았다** — `DESIGN_SYSTEM`에 챗봇 항목이
 * 없다.
 *
 * 그래서 여기서는 **정해진 것만 구현하고, 나머지는 기존 토큰을 그대로 쓴다.**
 * 새 색·새 반경·새 그림자를 만들지 않았다 — 만들면 확정이 온 뒤 두 벌이 남는다.
 *
 * ## 격리가 화면에서도 성립해야 한다
 *
 * `PRD §16.2`는 서버 이야기로 읽히기 쉽지만, **챗봇 호출이 실패했을 때 대시보드가
 * 흔들리면** 화면 쪽 격리가 없는 것이다. 그래서 이 컴포넌트는 실패를 자기 안에서
 * 말풍선으로 만들고, 바깥으로 던지지 않는다.
 *
 * ## 버린 답을 **다르게 보인다**
 *
 * 서버가 답을 폐기하면 `discarded`가 참이다(`API_SPEC §15.2`). 같은 모양으로 두면
 * 사용자는 「답을 받았다」고 읽는다 — 받은 것은 답이 아니라 「못 드린 이유」다.
 */

/** 접근성 라벨 — 화면에 보이지 않고 스크린리더가 읽는다. */
const PANEL_LABEL = 'AI 어시스턴트'

/** 열기 버튼 문구. 실험 기능임을 **버튼에서부터** 밝힌다. */
const OPEN_LABEL = 'AI 어시스턴트 열기 (실험)'

/*
 * 첫 방문 안내 (#2205). 범이는 패널을 열어야만 무엇을 하는지 보였다.
 *
 * **기능만 안내한다** — `UIFLOW 2-7` No-Advice(행동 제안 금지)는 답변의 규칙이지만,
 * 그 입구에서 「감속하세요」 같은 말을 하면 같은 규칙을 어기는 셈이다. 무엇을 물을 수
 * 있는지만 말한다(패널 첫 화면의 예시 질문 셋 — 연말 예상 · 속도 시나리오 · 용어).
 */
const INTRO_HINT_TEXT = 'CII가 처음이라면 범이에게 물어보세요. 화면의 숫자와 용어를 풀어 드려요.'
const INTRO_HINT_CLOSE = '닫기'
const INTRO_HINT_DISMISS = '다시 보지 않기'

/*
 * 범이 에셋 (`#2008` · `frontend/public/brand/beomi/`).
 *
 * 확장자까지 붙인 온전한 경로를 쓴다 — 템플릿으로 조립하면 어느 파일이 실제로
 * 필요한지 `grep`으로 찾을 수 없고, 빌드가 없는 자리를 조용히 404로 넘긴다.
 *
 * `@2x`는 `srcSet`의 밀도 서술자로만 고른다. 표시 크기는 CSS
 * (`--assistant-launcher-size` · `--assistant-intro-art-height`)가 갖는다.
 */
const LAUNCHER_FACE_1X = withBase('/brand/beomi/beomi-3d-default-56@1x.webp')
const LAUNCHER_FACE_2X = withBase('/brand/beomi/beomi-3d-default-56@2x.webp')
const INTRO_ART_1X = withBase('/brand/beomi/beomi-3d-intro-160@1x.webp')
const INTRO_ART_2X = withBase('/brand/beomi/beomi-3d-intro-160@2x.webp')

/*
 * 표정별 아바타 (`#2009`). 머리는 3D 얼굴 40, 말풍선 옆은 2D 얼굴 28 —
 * **32px 이하에서 3D는 표정이 뭉개진다**는 시안 결정(`beomi-icon-compare.png`)이다.
 *
 * 경로를 표로 적는다. 템플릿으로 조립하면 어느 파일이 실제로 필요한지 `grep`으로
 * 찾을 수 없고, 빌드가 없는 자리를 조용히 404로 넘긴다 — 얼굴은 장식이라
 * 화면이 깨지지도 않는다.
 */
const HEAD_FACE: Readonly<Record<AvatarMood, readonly [string, string]>> = {
  default: [withBase('/brand/beomi/beomi-3d-default-40@1x.webp'), withBase('/brand/beomi/beomi-3d-default-40@2x.webp')],
  guide: [withBase('/brand/beomi/beomi-3d-guide-40@1x.webp'), withBase('/brand/beomi/beomi-3d-guide-40@2x.webp')],
  warning: [withBase('/brand/beomi/beomi-3d-warning-40@1x.webp'), withBase('/brand/beomi/beomi-3d-warning-40@2x.webp')],
}
const TURN_FACE: Readonly<Record<AvatarMood, string>> = {
  default: withBase('/brand/beomi/beomi-2d-default.svg'),
  guide: withBase('/brand/beomi/beomi-2d-guide.svg'),
  warning: withBase('/brand/beomi/beomi-2d-warning.svg'),
}

const PLACEHOLDER = '계산 결과에 대해 물어보세요'

/**
 * 첫 화면 안내.
 *
 * **할 수 없는 것을 먼저 적는다.** 챗봇은 「무엇이든 물어보세요」로 열면 규제 판단을
 * 묻게 되고, 그 질문에는 답하지 않는 것이 맞는 동작이라 사용자가 고장으로 읽는다.
 */
/** 그림 아래 한 줄 (10/7) — 긴 설명은 「범이가 하는 일」 접기에 둔다. */
const INTRO_SHORT = '계산 결과와 규제 기준값을 쉽게 풀어 드려요. 규제 판단이나 권고는 하지 않아요.'
const INTRO =
  '이 화면에서 방금 낸 계산 결과를 읽어 설명하고, 고른 선박으로 항차 CII · 속도 시나리오 · 연말 예상을 계산해 답합니다. 규제 기준값(등급 경계 · 기준선 · 감축률 · 연료 CF)은 앱이 보관한 표에서 찾아 그대로 인용합니다. 규제 판단이나 권고는 하지 않으며, 수치는 계산 엔진이 낸 값과 그 표에서만 옵니다.'
/*
 * #1613 — 종전 문구 「화면에 나온 계산 결과를 풀어 설명합니다」는 사실이 아니었다.
 * 챗봇은 화면의 값을 받지 않고 도구로 **새로 계산했다**.
 *
 * #1533 — 이제 화면이 방금 낸 결과의 실행 id를 넘기고(`screenResult.ts`) 서버 도구
 * `explain_screen_result`가 그 **저장된 결과**를 읽는다. 그래서 첫 절을 되살렸다.
 *
 * #1993 — **안내문과 면책이 다른 출처를 말하고 있었다.** `PRD §6.3` 면책은 `#1986`에서
 * 「BlueLog의 계산 결과**와 규제 기준값 표**를 풀어 쓴 것」으로 개정됐는데, 이 안내문은
 * 「수치는 **계산 엔진이 낸 값만** 인용합니다」로 앞의 것만 말했다 — 같은 패널의 위와
 * 아래가 어긋났고, 규제값 조회(`lookup_regulation` · `#1703`)가 할 수 있는 일도 빠져
 * 있었다. 출처 둘을 같은 문장에 적는다. 표시 문구라(`AGENTS §4.6`) 정본 개정은 필요
 * 없고, **면책이 정본**이므로 이 문구가 그쪽을 따라간다.
 */

/**
 * 첫 화면 예시 질문 (#1613) — **서버 도구가 실제로 답할 수 있는 것만** 둔다.
 *
 * 연말 예상(`project_year_end`) · 속도 시나리오(`compare_scenarios`) · 용어 풀이(프롬프트의
 * 풀이집). 「어느 쪽이 나은가」처럼 도구가 답하지 않도록 막힌 질문은 넣지 않는다.
 * 누르면 **입력칸에만** 채운다 — 사용자가 고쳐서 보낼 수 있고, 한 번 누름이 비용이 드는
 * 호출이 되지 않는다.
 */
const EXAMPLES = [
  '올해 연말 예상 등급은 어떻게 되나요?',
  '지금 14노트 · 중유(HFO)로 가고 있어요. 속도 시나리오 셋의 CII를 보여 주세요.',
  'attained CII와 required CII는 무엇인가요?',
] as const

/**
 * 문의 유형별 예시 (10/7 디자인 결정) — 질문 셋을 나열하면 「무엇을 물을 수 있나」가 넓게
 * 읽히지 않았다. 유형을 먼저 고르고 그 아래 질문을 펼친다. 위 규칙 그대로 **도구가 답할 수
 * 있는 것만** — 연말 예상 · 속도 시나리오 · 항차 CII · 규제 기준값 표 · 용어 풀이.
 */
const EXAMPLE_GROUPS: readonly { title: string; hint: string; questions: readonly string[] }[] = [
  {
    title: '내 배 등급',
    hint: '올해 누적 · 연말 예상',
    questions: [EXAMPLES[0], '연말 예상 값은 기준 CII 대비 몇 %인가요?'],
  },
  {
    title: '속도 · 항차 계산',
    hint: '속도 시나리오 · 항차 CII',
    questions: [EXAMPLES[1], '부산에서 싱가포르까지 2,300해리를 12노트로 가면 항차 CII는 얼마인가요?'],
  },
  {
    title: '규제 기준값',
    hint: '감축률 · 등급 경계 · 탄소계수',
    questions: [
      '2026년 감축률은 몇 %인가요?',
      '벌크선의 등급 경계는 어떻게 되나요?',
      '중유(HFO)의 탄소계수(CF)는 얼마인가요?',
    ],
  },
  {
    title: '용어 풀이',
    hint: 'CII · DWT · GT',
    questions: [EXAMPLES[2], 'DWT와 GT는 무엇이 다른가요?'],
  },
]

/*
 * 계산 대상 선박 (#1613). 선박명은 **화면에만** 보인다 — 외부 LLM으로 보내지 않는다
 * (`PRD §16.3.1` · 요청에는 `vesselId`만 간다). 그래서 답에는 이름이 나오지 않으므로,
 * 어느 배의 숫자인지는 이 줄이 말한다.
 */
const TARGET_HINT = '상단에서 바꿉니다'
const TARGET_NONE = '선택한 선박 없음 — 계산 질문은 상단에서 선박을 고른 뒤 답합니다'

/**
 * #1535 — 패널을 열 때 서버가 「쓸 수 없음」이라고 답하면 입력 대신 보이는 안내.
 * 종전에는 질문을 다 쓰고 보낸 뒤에야 503으로 알았다.
 */
/**
 * #2289 — 「쓸 수 없음」으로 런처를 숨긴 동안 상태를 다시 묻는 간격.
 *
 * 런처가 없으면 사용자가 다시 시도할 길이 없다 — 서버가 차단을 풀었는지는 화면이 물어야
 * 안다(`API_SPEC §15.7`). 조회는 기본 한도 버킷이고 공급자를 부르지 않는다.
 */
export const STATUS_RECHECK_MS = 60_000

const STATUS_UNAVAILABLE = '지금은 AI 어시스턴트를 사용할 수 없습니다. 관리자에게 문의해 주세요.'

/**
 * #2110 — 둘러보기 세션에서 입력 대신 보이는 안내. 둘러보기에서는 어시스턴트를 막는다
 * (`UIFLOW 2-7` 진입 조건 · `docs/OPERATIONS.md §3.7`).
 *
 * 위 「쓸 수 없음」과 **다른 문구**다 — 그쪽은 운영 설정 탓이라 「관리자에게 문의」가 맞지만,
 * 둘러보기는 설정이 아니라 세션의 성격 때문이고 사용자가 할 수 있는 일(계정 만들기)이 있다.
 * 서버가 같은 뜻의 거절 문구를 따로 갖는다(`auth/tour_policy.py` `CHAT_BLOCKED_MESSAGE`) —
 * 이 문구는 표시 문구라(`AGENTS §4.6`) 서버 문구에 묶지 않는다.
 */
const TOUR_UNAVAILABLE =
  '둘러보기에서는 AI 어시스턴트를 쓸 수 없습니다. 계정을 만들면 선박 자료를 두고 질문할 수 있습니다.'

/**
 * 빈 로그의 한 줄 (#1818).
 *
 * 종전에는 예시 질문과 입력칸 사이가 **아무 표시 없는 120px 공백**이었다. 무엇이
 * 들어올 자리인지 화면이 말하지 않으면 빈 면은 고장으로도 읽힌다.
 */
const EMPTY_LOG = '예시를 누르거나 직접 물어보세요. 답과 그 근거가 여기에 쌓입니다.'

/** 보내는 중 표시 (`Q10` ⓑ — 스트리밍 대신 로딩 표시). */
const PENDING_TEXT = '답변을 준비하고 있습니다…'

/**
 * #1981 — 탭이 기억한 대화를 서버에서 다시 불러오는 동안. 빈 로그 문구를 그대로 두면
 * 「아직 아무것도 없다」로 읽히는데, 잠시 뒤 말풍선이 채워진다.
 */
const RESTORING_TEXT = '이전 대화를 불러오고 있습니다…'

/**
 * 「대화 지우기」(#1981 · `API_SPEC §15.6`). 서버의 대화를 지우고 탭의 기억도 함께 지운다 —
 * 기억만 지우면 서버에 남고, 서버만 지우면 다음 새로고침이 404를 만난다.
 * 대화가 있을 때만 보인다. 모양은 개발 임시안이다(`UIFLOW 2-7` 주요 UI 각주).
 */
const CLEAR_LABEL = '대화 지우기'

/**
 * 버린 답의 접두 문구 — 2026-09-17 확정 ⓐ (`#1051` 3절).
 *
 * `§14`가 **색 단독 구분을 금지**하는데, 종전에는 줄무늬 하나로 나누려 했고
 * 그마저 면책과 겹쳤다 — **배경·줄무늬·글자색 셋이 모두 같았다.** 문구를 앞에
 * 붙이면 낭독에 그대로 실리고 색각 이상·저시력에서도 작동한다.
 *
 * ⚠️ **서버가 준 사유를 대체하지 않는다.** 폐기 사유의 원문은 서버 소관이며
 * (`API_SPEC §15.2`) 이 접두는 그 **앞에** 붙는다.
 *
 * 문구를 이 파일이 들고 있는 것은 `#1051` 5절(문구 소유)이 미정이기 때문이다 —
 * 위 네 상수와 같은 자리이며, 5절이 정해지면 **함께** 옮긴다.
 */
const DISCARDED_PREFIX = '답을 드리지 못했습니다 — '
/*
 * #1243 — 선박이 정해지지 않은 턴의 안내. 계산은 선박 없이 못 돌았다는 사실을
 * 말풍선 스스로 알린다(도구 오류 봉투가 모델의 말로만 전해지면 흩어진다).
 */
const VESSEL_UNRESOLVED_NOTE = '선박을 먼저 골라 주세요 — 계산은 선택한 선박으로 돕니다. '

/*
 * #2405 — 즐겨찾기. 별 버튼 · 목록 버튼의 자리와 모양, 열람 중 강조는 **개발 임시안**이다
 * (`UIFLOW 2-7` 주요 UI 각주와 같은 처지 — 디자인 검토 대상).
 *
 * 별 버튼의 이름은 **고정**이고 상태는 `aria-pressed`가 말한다. 이름과 상태를 함께 바꾸면
 * 낭독이 한 번 누를 때 두 번 바뀐다(#2323).
 */
const FAVORITE_LABEL = '즐겨찾기'
const FAVORITES_OPEN_LABEL = '즐겨찾기 목록'
const FAVORITES_TITLE = '즐겨찾기한 답'
const FAVORITES_LOADING = '즐겨찾기를 불러오고 있습니다…'
const FAVORITES_EMPTY = '아직 즐겨찾기한 답이 없습니다. 답 옆의 별을 누르면 여기에 모입니다.'
/*
 * 목록 조회 실패 — 대화 화면에도 한 줄로 알린다. 별이 사라진 이유를 화면이 말하지 않으면
 * 사용자는 「즐겨찾기가 지워졌다」로 읽는다. 다시 시도는 목록을 다시 받는다.
 */
const FAVORITES_LOAD_FAILED = '즐겨찾기를 불러오지 못했습니다.'
const FAVORITES_RETRY = '다시 시도'
/** 목록에서 연 대화가 서버에 없다(404) — 만료로 지워졌거나 다른 탭에서 지웠다. */
const FAVORITES_GONE = '그 대화는 이미 지워져 열 수 없습니다.'
const FAVORITE_RECEIVED = '받은 날'
const FAVORITE_EXPIRES = '지워지는 날'
const VIEWING_LOADING = '대화를 불러오고 있습니다…'
/*
 * 열람 중임을 글자로 말한다 — 입력칸이 사라진 이유를 화면이 말하지 않으면 고장으로 읽힌다.
 * 열람은 탭이 기억한 대화를 바꾸지 않는다(`sessionMemory.ts`) — 돌아가면 하던 대화가 그대로다.
 */
const VIEWING_NOTE = '즐겨찾기한 답이 있는 대화를 보고 있습니다. 여기서는 질문을 보낼 수 없습니다.'
const VIEWING_TARGET_TAG = '즐겨찾기한 답'
const BACK_LABEL = '지금 대화로 돌아가기'

/** 패널 본문이 무엇을 그리는가 (#2405). 목록과 열람은 패널 **안**에서 바뀐다 — 오버레이를 떠나지 않는다. */
type PanelView = 'chat' | 'favorites' | 'viewing'

/** 목록에서 연 대화 (#2405). 이 탭의 대화(`turns` · `sessionId`)와 **따로** 둔다. */
interface Viewing {
  readonly turns: readonly ChatTurn[]
  readonly disclaimer: string
  /** 목록에서 누른 답 — 이 답으로 옮겨 가 강조한다. */
  readonly targetId: string
}

let turnSeq = 0
function nextId(): string {
  turnSeq += 1
  return `turn-${turnSeq}`
}

export interface AssistantOverlayProps {
  /** 검사가 갈아 끼운다. */
  readonly provider?: AssistantProvider
  /** 화면이 보고 있는 선박. 계산 도구가 이 선박으로 돈다. */
  readonly vesselId?: string
  /** 그 선박의 이름 — 화면 표시에만 쓴다(#1613 · `PRD §16.3.1`). 목록이 아직 없으면 비어 있다. */
  readonly vesselName?: string
  /**
   * 패널이 열리고 닫힐 때 셸에 알린다 (#1613). 넓은 화면에서 셸이 본문 오른쪽에 패널 폭만큼
   * 비워 패널이 본문을 덮지 않게 한다.
   */
  readonly onOpenChange?: (open: boolean) => void
  /**
   * 둘러보기 세션인가 (#2110). 판정은 서버의 `is_tour`(`API_SPEC §1.2.5a`) 하나다 — 셸이
   * `CurrentUser.isTour`를 그대로 넘긴다. 참이면 입력을 닫고 전용 안내를 낸다.
   */
  readonly tour?: boolean
}

export function AssistantOverlay({
  provider,
  vesselId,
  vesselName,
  onOpenChange,
  tour = false,
}: AssistantOverlayProps) {
  const [open, setOpen] = useState(false)
  /** 첫 방문 안내 (#2205) — 첫 렌더에 한 번 읽는다. */
  const [introHint, setIntroHint] = useState(shouldShowIntroHint)
  const [turns, setTurns] = useState<readonly ChatTurn[]>([])
  const [draft, setDraft] = useState('')
  const [pending, setPending] = useState(false)
  const [disclaimer, setDisclaimer] = useState<string | null>(null)
  /** 서버가 「쓸 수 없음」이라고 했다 — 상태 조회(#1535) 또는 질문 뒤 503. */
  const [unavailableStopped, setStopped] = useState(false)
  /*
   * #2110 — 둘러보기면 처음부터 닫는다. 상태로 두지 않고 **매 렌더 계산한다** — 세션 확인이
   * 늦어 `tour`가 첫 렌더 뒤에 참이 되어도 따라간다. 「쓸 수 없음」과 같은 값으로 묶으므로
   * 입력 · 예시 · 보내기가 함께 닫히고, 초점은 패널이 받는다(#2128).
   */
  const stopped = unavailableStopped || tour
  /** #1535 — 패널을 열 때 받은 상태가 「쓸 수 없음」이었다. 질문 뒤 503과 구분해 안내를 그린다. */
  const [statusOff, setStatusOff] = useState(false)
  /*
   * 머리 표정 (`#2009`). `pending`을 보지 않는다 — 「작성 중」에 아바타는 바뀌지
   * 않는 것이 규정이다(`avatarMood.ts` 머리주석).
   */
  const headMood: AvatarMood = avatarMood(turns, { stopped })
  /**
   * 이 탭의 대화 번호 (#1981). 상태로 두는 이유는 「대화 지우기」 버튼이 **대화가 있을 때만**
   * 보여야 하기 때문이다 — ref면 번호가 생겨도 다시 그리지 않는다. 값은 `sessionStorage`에도
   * 같이 둔다(`sessionMemory.ts`) — 새로고침 뒤 그 번호로 서버의 대화를 되살린다.
   */
  const [sessionId, setSessionId] = useState<string | undefined>(undefined)
  /** #1981 — 기억한 번호로 서버의 대화를 불러오는 중이다. */
  const [restoring, setRestoring] = useState(false)
  /** 복원은 **한 번만** 시도한다 — 실패했으면 번호를 지웠으니 다시 열어도 할 일이 없다. */
  const restoreTriedRef = useRef(false)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)
  const logRef = useRef<HTMLDivElement | null>(null)
  const launcherRef = useRef<HTMLButtonElement | null>(null)
  const panelRef = useRef<HTMLElement | null>(null)
  /** 한 번이라도 열렸는지. 첫 렌더에서 초점을 빼앗지 않기 위한 표시다. */
  const openedOnceRef = useRef(false)
  const panelId = useId()
  /** #2405 — 패널 본문이 대화 · 즐겨찾기 목록 · 열람 가운데 무엇인가. */
  const [view, setView] = useState<PanelView>('chat')
  /** 별 단 답의 번호. `null`이면 **아직 모른다** — 모르는 동안은 별을 그리지 않는다(빈 별은 「없다」로 읽힌다). */
  const [favoriteIds, setFavoriteIds] = useState<ReadonlySet<string> | null>(null)
  /** 목록. `null`이면 불러오는 중이거나 실패했다(`favoritesError`). */
  const [favoriteList, setFavoriteList] = useState<readonly ChatFavorite[] | null>(null)
  const [favoritesError, setFavoritesError] = useState<string | null>(null)
  /** 목록 위의 안내 — 연 대화가 서버에 없었을 때. */
  const [favoritesNotice, setFavoritesNotice] = useState<string | null>(null)
  /** 별 달기·떼기 실패. */
  const [favoriteError, setFavoriteError] = useState<string | null>(null)
  const [viewing, setViewing] = useState<Viewing | null>(null)
  /** 같은 답의 별을 두 번 눌러 요청이 엇갈리지 않게 한다. */
  const favoriteBusyRef = useRef(new Set<string>())
  /** 가장 나중에 보낸 목록 조회 · 열람 조회만 화면에 옮긴다(`statusSeq`와 같은 이유). */
  const favoritesSeqRef = useRef(0)
  const viewSeqRef = useRef(0)
  /** 열람 중 강조할 답의 줄. 도착하면 그리로 옮기고 초점을 준다. */
  const viewTargetRef = useRef<HTMLDivElement | null>(null)
  const prevViewRef = useRef<PanelView>('chat')

  /*
   * 렌더마다 새로 만들면 아래 상태 조회 효과가 렌더마다 다시 돈다(#1535) — provider가
   * 바뀔 때만 만든다.
   */
  const client = useMemo(() => provider ?? createApiAssistantProvider(), [provider])
  /*
   * #2405 — 둘러보기 계정은 즐겨찾기를 쓰지 않는다(서버가 쓰기를 막는다). provider가 넷 중
   * 하나라도 갖지 않으면 그리지 않는다 — 별만 있고 목록이 없거나, 목록은 있는데 열 수 없는
   * 반쪽 기능을 만들지 않는다.
   */
  const canFavorite =
    !tour && Boolean(client.favorites && client.favorite && client.unfavorite && client.history)

  /*
   * 상태 조회의 답을 화면에 옮기는 **한 자리**다. 조회는 세 곳(들어올 때 · 열 때 · 숨긴 동안의
   * 재조회)에서 하지만 `statusOff`와 `stopped`는 여기서만 같은 값으로 나란히 켠다 —
   * `avatarMood.test.ts`가 이 짝을 잠근다(#2009 · #1535).
   */
  const applyStatus = useCallback(({ available }: { readonly available: boolean }) => {
    setStatusOff(!available)
    setStopped(!available)
  }, [])
  /*
   * 조회의 순번이다. **가장 나중에 보낸 조회의 답만** 옮긴다 — 느리게 돌아온 옛 답이 그 뒤에
   * 확인된 상태(더 새 조회의 답 · 질문 뒤 503)를 덮으면, 서버가 막아 둔 동안 런처와 입력이
   * 되살아난다.
   */
  const statusSeq = useRef(0)
  const askStatus = useCallback(
    (isCancelled: () => boolean) => {
      const seq = ++statusSeq.current
      client.status?.().then(
        (result) => {
          if (!isCancelled() && seq === statusSeq.current) applyStatus(result)
        },
        () => {},
      )
    },
    [client, applyStatus],
  )

  useEffect(() => {
    /*
     * #2289 — 화면에 들어올 때도 한 번 묻는다. 「쓸 수 없음」이면 런처를 숨기는데, 열 때만
     * 물으면 눌러 본 뒤에야 숨길 수 있다. 조회 실패는 아래와 같이 아무것도 바꾸지 않는다.
     */
    if (!client.status || tour) return
    let cancelled = false
    askStatus(() => cancelled)
    return () => {
      cancelled = true
    }
  }, [client, tour, askStatus])

  useEffect(() => {
    /*
     * #2289 — 「쓸 수 없음」인 동안 주기적으로 다시 묻는다. 서버가 공급자 차단을 풀거나
     * 운영자가 키를 넣으면 런처와 입력이 사용자의 새로고침 없이 돌아온다.
     */
    if (!unavailableStopped || !client.status || tour) return
    let cancelled = false
    const timer = window.setInterval(() => askStatus(() => cancelled), STATUS_RECHECK_MS)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [unavailableStopped, client, tour, askStatus])

  useEffect(() => {
    /*
     * #1535 — 열 때마다 한 번 묻는다. 닫았다 여는 사이 운영자가 키를 넣거나 뺄 수 있다.
     * 조회가 실패하면 **아무것도 바꾸지 않는다** — 모르는 상태를 「쓸 수 없음」으로 그리지
     * 않는다. 그때는 질문 뒤 503으로 아는 종전 경로가 남는다(`API_SPEC §15.7`).
     */
    if (!open || !client.status) return
    // #2110 — 둘러보기는 설정과 무관하게 닫혀 있다. 물어볼 필요가 없고, 「쓸 수 없음」
    // 안내가 둘러보기 안내와 겹쳐 뜨지 않게 한다.
    if (tour) return
    let cancelled = false
    askStatus(() => cancelled)
    return () => {
      cancelled = true
    }
  }, [open, client, tour, askStatus])

  const restore = useCallback(() => {
    /*
     * #1981 — 패널을 처음 열 때 탭이 기억한 대화를 되살린다. 결정(2026-09-28)은 **탭마다**다 —
     * 같은 탭의 새로고침은 이어지고, 새 탭·닫았다 켠 브라우저는 새 대화다.
     *
     * 서버가 모르는 번호(404 → `null`)든 조회 실패든 **새 대화로 시작하고 번호를 지운다** —
     * 남의 것·만료된 것·사라진 것을 화면이 가를 수 없고, 가른다 해도 할 일이 같다. 조회 실패로
     * 잃는 것은 이전 말풍선뿐이고 서버의 대화는 그대로다.
     *
     * 여는 버튼의 이벤트에서 부른다 — 효과 안에서 동기로 상태를 바꾸면 렌더가 한 번 더 돈다
     * (lint `set-state-in-effect`). 닫았다 다시 열어도 결과를 버리지 않는다 — 패널을 닫는 것은
     * 이 컴포넌트를 내리는 것이 아니라 여는 버튼으로 바꿔 그리는 것이라, 도착한 대화는 다음에
     * 열 때 그대로 보인다.
     */
    if (restoreTriedRef.current || !client.history || tour) return
    restoreTriedRef.current = true
    const remembered = recallSession()
    if (!remembered) return
    setRestoring(true)
    client.history(remembered).then(
      (history) => {
        setRestoring(false)
        if (history === null) {
          forgetSession()
          return
        }
        setSessionId(history.sessionId)
        setDisclaimer(history.turns.some((turn) => turn.role === 'assistant') ? history.disclaimer : null)
        setTurns(history.turns.map((turn) => ({ ...turn, id: nextId() })))
      },
      () => {
        setRestoring(false)
        forgetSession()
      },
    )
  }, [client, tour])

  const loadFavorites = useCallback(() => {
    /*
     * #2405 — 별을 칠할 번호 집합과 목록을 함께 받는다. 메시지 응답에는 별 상태가 없다(서버
     * 계약 — 메시지 키는 다섯으로 고정) — 이 목록이 별의 유일한 출처다. 실패하면 별을 그리지
     * 않는다 — 모르는 것을 빈 별로 그리면 「별이 없다」로 읽힌다.
     */
    if (!canFavorite || !client.favorites) return
    const seq = ++favoritesSeqRef.current
    setFavoriteList(null)
    setFavoritesError(null)
    client.favorites().then(
      (list) => {
        if (seq !== favoritesSeqRef.current) return
        setFavoriteList(list)
        setFavoriteIds(new Set(list.map((item) => item.messageId)))
      },
      (error: unknown) => {
        if (seq !== favoritesSeqRef.current) return
        setFavoritesError(error instanceof Error ? error.message : FAVORITES_LOAD_FAILED)
      },
    )
  }, [canFavorite, client])

  const toggleFavorite = useCallback(
    async (messageId: string) => {
      if (!client.favorite || !client.unfavorite || favoriteIds === null) return
      if (favoriteBusyRef.current.has(messageId)) return
      favoriteBusyRef.current.add(messageId)
      const on = favoriteIds.has(messageId)
      setFavoriteError(null)
      try {
        if (on) await client.unfavorite(messageId)
        else await client.favorite(messageId)
        setFavoriteIds((prev) => {
          if (prev === null) return prev
          const next = new Set(prev)
          if (on) next.delete(messageId)
          else next.add(messageId)
          return next
        })
      } catch (error) {
        if (error instanceof AssistantError && error.messageGone) {
          /*
           * 답이 서버에 없다(404) — 만료됐거나 다른 탭에서 대화를 지웠다. 별 집합·목록을 다시
           * 받는다. 열람 중이면 그 대화가 통째로 사라진 것이라 「대화가 없다」와 같은 흐름으로
           * 목록에 돌아가 알린다.
           */
          loadFavorites()
          if (view === 'viewing') {
            viewSeqRef.current += 1
            setViewing(null)
            setView('favorites')
            setFavoritesNotice(FAVORITES_GONE)
            return
          }
        }
        setFavoriteError(error instanceof Error ? error.message : '즐겨찾기를 바꾸지 못했습니다.')
      } finally {
        favoriteBusyRef.current.delete(messageId)
      }
    },
    [client, favoriteIds, loadFavorites, view],
  )

  const openFavorites = useCallback(() => {
    viewSeqRef.current += 1
    setViewing(null)
    setFavoritesNotice(null)
    setFavoriteError(null)
    setView('favorites')
    loadFavorites()
  }, [loadFavorites])

  const openViewing = useCallback(
    (favorite: ChatFavorite) => {
      /*
       * #2405 — 목록에서 누른 대화를 **열람 전용**으로 연다. 탭이 기억한 대화 번호
       * (`rememberSession`)도, 이 탭의 대화(`turns` · `sessionId`)도 건드리지 않는다 —
       * 돌아가면 하던 대화가 그대로 있어야 한다(2026-10-16 결정).
       */
      if (!client.history) return
      const seq = ++viewSeqRef.current
      setFavoritesNotice(null)
      setFavoriteError(null)
      setViewing(null)
      setView('viewing')
      client.history(favorite.sessionId).then(
        (history) => {
          if (seq !== viewSeqRef.current) return
          if (history === null) {
            // 만료·삭제 — 목록으로 돌아가 알리고, 지워진 줄이 빠진 목록을 다시 받는다.
            setView('favorites')
            setFavoritesNotice(FAVORITES_GONE)
            loadFavorites()
            return
          }
          setViewing({
            turns: history.turns.map((turn) => ({ ...turn, id: nextId() })),
            disclaimer: history.disclaimer,
            targetId: favorite.messageId,
          })
        },
        (error: unknown) => {
          if (seq !== viewSeqRef.current) return
          setView('favorites')
          setFavoritesNotice(error instanceof Error ? error.message : '대화를 불러오지 못했습니다.')
        },
      )
    },
    [client, loadFavorites],
  )

  const backToChat = useCallback(() => {
    viewSeqRef.current += 1
    setViewing(null)
    setFavoritesNotice(null)
    setFavoriteError(null)
    setView('chat')
  }, [])

  useEffect(() => {
    onOpenChange?.(open)
  }, [open, onOpenChange])

  useEffect(() => {
    /*
     * #2405 — 본문이 바뀌면 초점을 잃지 않게 한다. 대화로 돌아오면 입력칸이(닫혀 있으면
     * 패널이) 받는다. 목록·열람으로 갈 때는 누른 줄이 사라져 초점이 `body`로 떨어지는 경우만
     * 패널이 받는다 — 떨어지면 패널의 Escape가 닿지 않는다(#2128과 같은 이유).
     */
    if (prevViewRef.current === view) return
    prevViewRef.current = view
    if (view === 'chat') {
      ;(stopped ? panelRef.current : inputRef.current)?.focus()
      return
    }
    const active = document.activeElement
    if (active === null || active === document.body) panelRef.current?.focus()
  }, [view, stopped])

  useEffect(() => {
    /*
     * #2405 — 열람한 대화가 도착하면 즐겨찾기한 답으로 옮기고 초점을 준다(낭독이 그 답에서 시작한다).
     * 초점은 **패널 안에 있거나 떨어졌을 때만** 옮긴다 — 기다리는 동안 본문으로 나간 사람의
     * 자리를 빼앗지 않는다(#2128과 같은 규칙). 스크롤은 늘 한다.
     */
    const target = viewTargetRef.current
    if (!viewing || !target) return
    target.scrollIntoView?.({ block: 'center' })
    const active = document.activeElement
    if (active === null || active === document.body || panelRef.current?.contains(active)) target.focus()
  }, [viewing])

  useEffect(() => {
    if (open) {
      openedOnceRef.current = true
      inputRef.current?.focus()
      return
    }
    /*
     * 닫으면 **여는 버튼으로 초점을 돌려준다** (WCAG 2.4.3 · `#1101`).
     * 돌려주지 않으면 초점이 `body`로 떨어져, 키보드 사용자는 방금 있던 자리를
     * 잃고 문서 처음부터 다시 Tab을 눌러야 한다.
     *
     * 첫 렌더에서는 돌려주지 않는다 — 열어 본 적이 없는데 초점을 가져오면
     * 화면에 들어오자마자 초점이 이 버튼으로 끌려간다.
     */
    if (openedOnceRef.current) {
      openedOnceRef.current = false
      launcherRef.current?.focus()
    }
  }, [open])

  useEffect(() => {
    /*
     * 입력이 닫혀 있으면 **패널이 초점을 받는다** (#2128). 「쓸 수 없음」에서 입력은
     * `disabled`라 초점을 받지 못하고, 이미 받은 뒤 닫히면 잃는다 — 어느 쪽이든 초점이
     * `body`에 남아 패널의 Escape가 닿지 않았다. 패널은 `tabindex="-1"`인 프로그램적
     * 초점 대상이다(`DESIGN_SYSTEM §14` — 링을 그리지 않는다).
     *
     * 초점이 **떨어진 경우에만** 옮긴다 — `body`에 있거나, 패널 안의 닫힌 입력에 남아 있을
     * 때다. 패널 안의 살아 있는 요소(닫기 버튼)나 패널 밖 본문을 조작하는 사람의 자리는
     * 빼앗지 않는다. 패널은 모달이 아니라서, 질문을 보내고 본문으로 나간 뒤에 응답이
     * 「쓸 수 없음」으로 돌아올 수 있다.
     */
    if (!open || !stopped) return
    const panel = panelRef.current
    const active = document.activeElement
    if (!panel) return
    const dropped =
      active === null ||
      active === document.body ||
      (panel.contains(active) && active.matches(':disabled'))
    if (dropped) panel.focus()
  }, [open, stopped])

  useEffect(() => {
    // 새 말풍선이 생기면 아래로 붙인다 — 사용자가 스크롤을 찾아 내려가지 않게.
    // #2405 — 열람 중에는 건너뛴다(즐겨찾기한 답으로 옮겨 간 자리를 빼앗지 않는다). 대화로
    // 돌아오면 다시 맨 아래다.
    if (view !== 'chat') return
    const log = logRef.current
    if (log) log.scrollTop = log.scrollHeight
  }, [turns, pending, view])

  const send = useCallback(async () => {
    const message = draft.trim()
    // #1981 — 복원이 끝나기 전에 보내면 도착한 이전 대화가 새 말풍선을 덮어쓴다. 그동안은 받지 않는다.
    if (!message || pending || stopped || restoring) return

    setTurns((prev) => [...prev, { id: nextId(), role: 'user', text: message }])
    setDraft('')
    setPending(true)
    try {
      const answer = await client.ask({
        message,
        sessionId,
        vesselId,
        // #1533 — 보내는 순간 **지금 화면**의 결과만 싣는다(다른 화면의 결과는 넘기지 않는다).
        calculationRunId: currentScreenResult(),
      })
      setSessionId(answer.sessionId)
      // #1981 — 새로고침이 이 번호로 대화를 되살린다. 저장 실패는 조용히 지나간다.
      rememberSession(answer.sessionId)
      setDisclaimer(answer.disclaimer)
      setTurns((prev) => [
        ...prev,
        {
          id: nextId(),
          role: 'assistant',
          text: answer.answer,
          discarded: answer.discarded,
          // #1818 — 버린 답에는 싣지 않는다. 답이 아닌 것에 근거를 달면 답으로 읽힌다.
          toolCalls: answer.discarded ? undefined : answer.toolCalls,
          vesselUnresolved: needsVesselNote(answer),
          // #2405 — 별이 이 번호로 간다. 버린 답에는 싣지 않는다(답이 아닌 것에 별을 달 수 없다).
          messageId: answer.discarded ? undefined : answer.messageId,
        },
      ])
    } catch (error) {
      /*
       * 실패를 **말풍선으로** 만든다 — 던지면 화면 단위 에러 경계가 잡아
       * 대시보드가 오류 화면이 된다. 그것이 곧 격리 실패다.
       */
      const unavailable = error instanceof AssistantError && error.unavailable
      /*
       * 이어 가던 대화가 서버에 없으면 번호를 버린다 (#1981 후속). 들고 있으면 이 탭의 다음
       * 질문이 전부 같은 404가 된다 — 복제한 탭에서 「대화 지우기」를 눌렀을 때가 그 경우다.
       * 말풍선은 남긴다. 다음 질문은 새 대화로 간다.
       */
      if (error instanceof AssistantError && error.sessionGone) {
        forgetSession()
        setSessionId(undefined)
      }
      setTurns((prev) => [
        ...prev,
        {
          id: nextId(),
          role: 'assistant',
          text: error instanceof Error ? error.message : '답변을 받지 못했습니다.',
          failed: true,
        },
      ])
      // 설정이 없는 상태면 다시 눌러도 소용없다 — 입력을 닫는다. 이 503이 지금의 상태다 —
      // 아직 돌아오지 않은 옛 조회가 덮지 못하게 순번을 넘긴다(#2289).
      if (unavailable) {
        statusSeq.current += 1
        setStopped(true)
      }
    } finally {
      setPending(false)
    }
  }, [client, draft, pending, restoring, sessionId, stopped, vesselId])

  const clear = useCallback(async () => {
    /*
     * #1981 — 「대화 지우기」. 서버의 대화(`DELETE` · `API_SPEC §15.6`)와 탭의 기억을 **함께**
     * 지운다. 실패하면 말풍선으로 알리고 대화는 그대로 둔다 — 지워지지 않은 것을 지운 것처럼
     * 비우면 다음 새로고침이 그것을 되살려 사용자가 「안 지워졌다」로 읽는다.
     */
    if (!sessionId || pending || !client.forget) return
    setPending(true)
    try {
      await client.forget(sessionId)
      forgetSession()
      setSessionId(undefined)
      setTurns([])
      setDisclaimer(null)
    } catch (error) {
      setTurns((prev) => [
        ...prev,
        {
          id: nextId(),
          role: 'assistant',
          text: error instanceof Error ? error.message : '대화를 지우지 못했습니다.',
          failed: true,
        },
      ])
    } finally {
      setPending(false)
    }
  }, [client, pending, sessionId])

  if (!open) {
    /*
     * #2289 — 서버가 「쓸 수 없음」이라고 한 동안은 런처를 그리지 않는다(`UIFLOW 2-7`).
     * 눌러도 답을 받을 수 없는 버튼을 두면 사용자가 눌러 보고 실패를 겪는다. 첫 방문 안내도
     * 가리킬 런처가 없으니 함께 걷는다. 둘러보기는 런처가 남는다 — 세션 확인이 늦어 `tour`가
     * 「쓸 수 없음」 뒤에 참이 되어도 그렇다.
     */
    if (unavailableStopped && !tour) return null
    return (
      <>
        {/*
          첫 방문 안내 (#2205) — 런처 바로 위의 말풍선. **비모달이고 초점을 가져가지
          않는다.** `role="status"`라 낭독은 한 번이며 하던 일을 끊지 않는다.
        */}
        {introHint ? (
          <div className="assistant__hint" role="status">
            <p className="assistant__hint-text">{INTRO_HINT_TEXT}</p>
            <div className="assistant__hint-actions">
              <button
                type="button"
                className="assistant__hint-button"
                onClick={() => {
                  dismissIntroHint()
                  setIntroHint(false)
                }}
              >
                {INTRO_HINT_DISMISS}
              </button>
              <button
                type="button"
                className="assistant__hint-button"
                onClick={() => {
                  closeIntroHint()
                  setIntroHint(false)
                }}
              >
                {INTRO_HINT_CLOSE}
              </button>
            </div>
          </div>
        ) : null}
        <button
          type="button"
          className="assistant__launcher"
          ref={launcherRef}
          /*
           * 이름을 `aria-label`로 옮긴다 — 라벨이 그림으로 바뀌어 글자가 남지 않는다.
           * 값은 **그대로**여야 한다: `AssistantOverlay.test.tsx`가 `/AI 어시스턴트 열기/`로
           * 이 버튼을 찾는 자리가 다섯 군데다(초점 복귀 · `aria-controls` 검사 포함).
           */
          aria-label={OPEN_LABEL}
          aria-expanded={false}
          onClick={() => {
            // 패널을 한 번 열었으면 범이를 찾은 것이다 — 안내를 다시 띄우지 않는다 (#2205).
            dismissIntroHint()
            setIntroHint(false)
            setOpen(true)
            restore()
            // #2405 — 열 때마다 대화 화면으로 시작하고, 별을 칠할 번호를 새로 받는다.
            backToChat()
            loadFavorites()
          }}
        >
          {/* 장식 — 버튼의 이름은 위 `aria-label`이 갖는다. */}
          <img
            className="assistant__launcher-img"
            src={LAUNCHER_FACE_1X}
            srcSet={`${LAUNCHER_FACE_1X} 1x, ${LAUNCHER_FACE_2X} 2x`}
            alt=""
          />
        </button>
      </>
    )
  }

  /*
   * 문의 유형별 예시 질문 (#2322). 처음에는 첫 묶음을 펼쳐 두고, 답을 받은 뒤 다시 보일 때는
   * 전부 접어 둔다 — 대화가 자리를 써야 한다 (#2344).
   */
  const exampleGroups = (openFirst: boolean) => (
      <div className="assistant__groups" role="group" aria-label="예시 질문">
        {EXAMPLE_GROUPS.map((group, index) => (
          <details key={group.title} className="assistant__group" open={openFirst && index === 0}>
            <summary className="assistant__group-head">
              <span className="assistant__group-title">{group.title}</span>
              <span className="assistant__group-hint">{group.hint}</span>
            </summary>
            <ul className="assistant__examples" role="list">
              {group.questions.map((example) => (
                <li key={example}>
                  <button
                    type="button"
                    className="assistant__example"
                    disabled={stopped}
                    onClick={() => {
                      setDraft(example)
                      inputRef.current?.focus()
                    }}
                  >
                    {example}
                    <span className="assistant__example-arrow" aria-hidden="true">→</span>
                  </button>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
  )

  /** 말풍선 한 개. `target`은 열람 중 즐겨찾기한 답이다 (#2405). */
  const renderTurn = (turn: ChatTurn, target: boolean) => {
    const cites = citeLabels(turn.toolCalls)
    const bubble = (
      <p
        className={[
          'assistant__turn',
          `assistant__turn--${turn.role}`,
          turn.discarded || turn.failed ? 'assistant__turn--discarded' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {/*
          #1818 — 접두에 **굵기**를 준다. 「답을 드리지 못했습니다」가 그 말풍선에서
          가장 알려야 할 문장인데 가장 약한 회색이었다. `§8.5`가 *「색 이름을 이 절에
          적지 않는다 … Figma가 소유한다」*고 적었으므로 **색은 건드리지 않는다** —
          굵기는 `§14`가 요구하는 색 밖 채널이기도 하다.
        */}
        {turn.discarded ? <strong className="assistant__prefix">{DISCARDED_PREFIX}</strong> : null}
        {turn.vesselUnresolved ? VESSEL_UNRESOLVED_NOTE : null}
        {/*
          #2064 — 모델 답에 샌 마크다운 기호를 **그리기 직전에** 걷는다.
          사용자가 친 글자는 그대로 둔다 — 사용자가 별표를 쳤다면 그것은
          서식이 아니라 그가 친 글자다. 저장된 원문(감사 기록)도 그대로다.
        */}
        {turn.role === 'assistant' ? stripMarkdown(turn.text) : turn.text}
      </p>
    )
    /*
      #1818 — 이 답의 값을 낸 도구를 적는다. 서버가 `tool_calls`로 보내 주고
      provider가 파싱해 두었는데 화면이 읽지 않고 있었다(`#1783`의 `search`와
      같은 자리). 버린 답·실패에는 붙지 않는다 — 위 `send()`에서 싣지 않는다.
    */
    const cite =
      cites.length > 0 ? (
        <p className="assistant__cite">
          <span className="assistant__cite-label">{CITE_LABEL}</span> {cites.join(' · ')}
        </p>
      ) : null

    /*
      사용자 턴에는 아바타를 붙이지 않는다 (`#2009`) — 말하는 쪽이 누구인지는
      좌우 정렬과 면 색이 이미 말하고, 양쪽에 얼굴을 두면 누구의 얼굴인지가
      오히려 흐려진다.
    */
    if (turn.role !== 'assistant') {
      return (
        <Fragment key={turn.id}>
          {bubble}
          {cite}
        </Fragment>
      )
    }

    /*
      #2405 — 별은 **저장된 답에만** 단다. 버린 답 · 호출 실패는 답이 아니고, 번호가 없는 답은
      서버가 저장하지 않은 것이다. 별 상태를 아직 모르면(`favoriteIds === null`) 그리지 않는다.

      별 자리(`aria-live="off"`)는 상태를 알기 전부터 둔다 — 로그는 `aria-live="polite"`라,
      목록이 나중에 도착해 버튼이 끼어들면 답마다 「즐겨찾기 버튼」이 낭독된다. 이 자리 안의
      변화는 알리지 않고, 말풍선 글자는 자리 밖이라 그대로 낭독된다.
    */
    const messageId = turn.messageId
    const starSlot = canFavorite && messageId && !turn.discarded && !turn.failed
    const star =
      starSlot && favoriteIds !== null ? (
        <button
          type="button"
          className="assistant__star"
          aria-label={FAVORITE_LABEL}
          aria-pressed={favoriteIds.has(messageId)}
          onClick={() => {
            void toggleFavorite(messageId)
          }}
        >
          <Icon glyph={Star} size="inline" />
        </button>
      ) : null

    return (
      <div
        className={target ? 'assistant__turn-row assistant__turn-row--target' : 'assistant__turn-row'}
        key={turn.id}
        ref={target ? viewTargetRef : undefined}
        // 열람 대상은 프로그램적 초점 대상이다 — 도착하면 낭독이 이 답에서 시작한다.
        tabIndex={target ? -1 : undefined}
      >
        <img
          className="assistant__avatar"
          src={TURN_FACE[turnMood(turn)]}
          alt=""
          aria-hidden="true"
        />
        <div className="assistant__turn-body">
          {/* 강조는 색만으로 말하지 않는다(`§14`) — 글자 표식과 두꺼운 테두리를 함께 쓴다. */}
          {target ? <p className="assistant__target-tag">{VIEWING_TARGET_TAG}</p> : null}
          {bubble}
          {cite}
        </div>
        {starSlot ? (
          <span className="assistant__star-slot" aria-live="off">
            {star}
          </span>
        ) : null}
      </div>
    )
  }

  return (
    <section
      className="assistant"
      id={panelId}
      aria-label={PANEL_LABEL}
      /*
       * Escape를 **패널 안에서만** 받는다 (`#1101`). 종전에는 `window`에 걸어
       * 두어, 본문 다른 입력에서 Escape를 눌러도(조합 취소·검색어 지우기 같은
       * 보통의 동작이다) 이 패널이 함께 닫혔다.
       */
      onKeyDown={(event) => {
        if (event.key === 'Escape') setOpen(false)
      }}
      /*
       * 로그 같은 초점을 받지 못하는 자리를 눌러도 초점이 패널 안에 머물게 한다 —
       * `body`로 떨어지면 위의 Escape가 닿지 않는다.
       */
      tabIndex={-1}
      ref={panelRef}
    >
      <header className="assistant__head">
        {/*
          장식이다 (`§14`) — 상태의 뜻은 기존 채널이 전한다. 아래 `PENDING_TEXT` ·
          접두 문구 · 줄무늬 · 「쓸 수 없음」 안내가 그것이고, 이 얼굴은 거들지 않는다.
        */}
        <img
          className="assistant__head-avatar"
          src={HEAD_FACE[headMood][0]}
          srcSet={`${HEAD_FACE[headMood][0]} 1x, ${HEAD_FACE[headMood][1]} 2x`}
          alt=""
          aria-hidden="true"
        />
        {/* 머리 한 덩어리 (10/7) — 이름 · 실험 표시 아래에 무엇을 보고 답하는지 한 줄 */}
        <div className="assistant__head-text">
          <h2 className="assistant__title">
            범이
            <span className="assistant__title-sub">{PANEL_LABEL}</span>
            <span className="assistant__tag">실험</span>
          </h2>
          <p className="assistant__target">
            {vesselId ? (
              <>
                <strong>{vesselName || '선택한 선박'}</strong> 기준으로 답합니다
                <span className="assistant__target-hint"> · {TARGET_HINT}</span>
              </>
            ) : (
              TARGET_NONE
            )}
          </p>
        </div>
        <span className="assistant__actions">
          {canFavorite ? (
            <button
              type="button"
              className="assistant__favorites-toggle"
              /*
               * 눌림은 **목록 화면일 때만**이다. 열람 중에 누르면 목록으로 돌아간다 — 대화로
               * 돌아가는 길은 아래 「지금 대화로 돌아가기」가 따로 갖는다.
               */
              aria-pressed={view === 'favorites'}
              onClick={() => (view === 'favorites' ? backToChat() : openFavorites())}
            >
              {FAVORITES_OPEN_LABEL}
            </button>
          ) : null}
          {/* #2405 — 열람·목록 중에는 숨긴다. 지워지는 것은 보고 있는 대화가 아니라 이 탭의 대화다. */}
          {view === 'chat' && sessionId && client.forget ? (
            <button
              type="button"
              className="assistant__clear"
              disabled={pending}
              onClick={() => {
                void clear()
              }}
            >
              {CLEAR_LABEL}
            </button>
          ) : null}
          <button
            type="button"
            className="assistant__close"
            aria-label="AI 어시스턴트 닫기"
            onClick={() => setOpen(false)}
          >
            <Icon glyph={X} size="inline" />
          </button>
        </span>
      </header>

      {/*
        #2158 — 머리줄과 입력 줄 **사이**를 한 스크롤 영역으로 묶는다. 화면이 낮아
        내용물이 패널에 다 들어가지 않아도 넘친 만큼은 이 안에서 스크롤되고, 입력 줄은
        제자리에 남는다. 대화가 시작되면 로그가 이 높이를 다 받아 종전처럼 로그가 스크롤된다.
      */}
      <div className="assistant__body">
      {favoriteError ? (
        <p className="assistant__notice" role="alert">
          {favoriteError}
        </p>
      ) : null}
      {view === 'favorites' ? (
        <div className="assistant__favorites" aria-live="polite">
          <h3 className="assistant__favorites-title">{FAVORITES_TITLE}</h3>
          {favoritesNotice ? <p className="assistant__notice">{favoritesNotice}</p> : null}
          {favoritesError ? (
            <p className="assistant__notice">{favoritesError}</p>
          ) : favoriteList === null ? (
            <p className="assistant__empty">{FAVORITES_LOADING}</p>
          ) : favoriteList.length === 0 ? (
            <p className="assistant__empty">{FAVORITES_EMPTY}</p>
          ) : (
            <ul className="assistant__favorites-list" role="list">
              {favoriteList.map((item) => (
                <li key={item.messageId}>
                  <button
                    type="button"
                    className="assistant__favorite-row"
                    onClick={() => openViewing(item)}
                  >
                    {/* 「질문 — 답」 한 덩어리. 길면 CSS가 두 줄에서 말줄임한다. */}
                    <span className="assistant__favorite-text">
                      {item.question ? (
                        <strong className="assistant__favorite-question">{item.question} — </strong>
                      ) : null}
                      {stripMarkdown(item.answer)}
                    </span>
                    <span className="assistant__favorite-meta">
                      {FAVORITE_RECEIVED} {formatTimestamp(item.answeredAt) ?? NO_TIMESTAMP_TEXT} ·{' '}
                      {FAVORITE_EXPIRES} {formatTimestamp(item.expiresAt) ?? NO_TIMESTAMP_TEXT}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : view === 'viewing' ? (
        <>
          <p className="assistant__notice">{VIEWING_NOTE}</p>
          {/*
            열람 로그는 알리지 않는다(`role="log"`의 암시적 polite를 끈다) — 대화가 통째로 도착하므로
            알리면 전부 낭독된다. 낭독은 즐겨찾기한 답으로 옮겨 가는 초점이 맡는다.
          */}
          <div className="assistant__log" role="log" aria-live="off" aria-label={FAVORITES_TITLE}>
            {viewing === null ? (
              <p className="assistant__turn assistant__turn--pending" role="status">
                {VIEWING_LOADING}
              </p>
            ) : (
              viewing.turns.map((turn) =>
                renderTurn(turn, turn.messageId !== undefined && turn.messageId === viewing.targetId),
              )
            )}
          </div>
        </>
      ) : (
      <>
      {/*
        #1818 — 안내문도 예시 질문처럼 **대화를 시작하면 걷는다.** 「무엇을 물어볼 수
        있나」를 말하는 문장이라 아직 물어본 것이 없을 때가 그 말이 쓰일 때다.
        50px을 돌려받아 대화 로그가 그만큼 넓어진다.
      */}
      {turns.length === 0 ? (
        <img
          className="assistant__intro-art"
          src={INTRO_ART_1X}
          srcSet={`${INTRO_ART_1X} 1x, ${INTRO_ART_2X} 2x`}
          alt=""
          aria-hidden="true"
        />
      ) : null}

      {turns.length === 0 ? (
        <div className="assistant__intro-wrap">
          <p className="assistant__intro">{INTRO_SHORT}</p>
          <details className="assistant__intro-more">
            <summary>범이가 하는 일</summary>
            <p>{INTRO}</p>
          </details>
        </div>
      ) : null}

      {/* #2405 — 목록 조회가 실패하면 별을 그리지 않는다. 왜 없는지를 여기서 말한다. */}
      {canFavorite && favoritesError ? (
        <p className="assistant__notice" role="status">
          {FAVORITES_LOAD_FAILED}{' '}
          <button type="button" className="assistant__retry" onClick={loadFavorites}>
            {FAVORITES_RETRY}
          </button>
        </p>
      ) : null}

      {tour ? (
        <p className="assistant__notice" role="status">
          {TOUR_UNAVAILABLE}
        </p>
      ) : statusOff ? (
        <p className="assistant__notice" role="status">
          {STATUS_UNAVAILABLE}
        </p>
      ) : null}

      {/* 대화를 시작하면 걷는다 — 그 뒤에는 로그가 자리를 쓴다. */}
      {turns.length === 0 ? (
        <>
        <p className="assistant__examples-label">무엇이 궁금하세요?</p>
        {exampleGroups(true)}
        </>
      ) : null}

      {/*
        `aria-live="polite"` — 답이 도착한 것을 스크린리더가 알린다. `assertive`를
        쓰지 않는 이유는 사용자가 읽던 것을 끊기 때문이다.
      */}
      <div className="assistant__log" ref={logRef} aria-live="polite" role="log">
        {restoring ? <p className="assistant__turn assistant__turn--pending">{RESTORING_TEXT}</p> : null}
        {turns.length === 0 && !pending && !restoring ? (
          <p className="assistant__empty">{EMPTY_LOG}</p>
        ) : null}
        {turns.map((turn) => renderTurn(turn, false))}
        {pending ? (
          <p className="assistant__turn assistant__turn--pending">{PENDING_TEXT}</p>
        ) : null}
      </div>
      {/*
        #2344 — 답을 받은 뒤에도 예시 질문을 다시 꺼낼 수 있게 한다. 종전에는 첫 질문을 보내면
        예시가 사라져 두 번째부터는 빈 입력칸만 남았다. 로그(`role="log"` · `aria-live`) **밖**에
        두는 것은 답이 올 때마다 예시 목록까지 낭독되지 않게 하기 위해서이고, 한 줄 접힘으로 두는
        것은 대화 영역(`min-height` 120px · `§16` 항목 16)을 늘 차지하지 않게 하기 위해서다.
      */}
      {turns.length > 0 && !pending && !stopped ? (
        <details className="assistant__followup">
          <summary className="assistant__followup-head">이어서 물어보기</summary>
          {exampleGroups(false)}
        </details>
      ) : null}
      </>
      )}
      </div>

      {/*
        면책은 **답이 있을 때만** 보인다. 대화가 비어 있을 때 띄우면 무엇에 대한
        면책인지가 없다.
      */}
      {view === 'chat' && disclaimer ? <p className="assistant__disclaimer">{disclaimer}</p> : null}
      {view === 'viewing' && viewing ? <p className="assistant__disclaimer">{viewing.disclaimer}</p> : null}

      {/*
        #2405 — 목록·열람 중에는 입력 대신 돌아가는 버튼이다. 열람한 대화에 이어 묻게 하면
        탭이 기억한 대화가 바뀌어야 하는데, 결정은 「바꾸지 않는다」다.
      */}
      {view !== 'chat' ? (
        <div className="assistant__back-row">
          <button type="button" className="assistant__back" onClick={backToChat}>
            {BACK_LABEL}
          </button>
        </div>
      ) : (
      <form
        className="assistant__form"
        onSubmit={(event) => {
          event.preventDefault()
          void send()
        }}
      >
        <Field id={`${panelId}-input`} label="질문" labelHidden>
          {(control) => (
            <textarea
              {...control}
              ref={inputRef}
              className="assistant__input"
              /*
               * #1818 — **한 줄로 시작한다.** 종전 `rows={2}`는 보내기 줄과 합쳐 늘 92px을
               * 썼는데, 그 자리는 대화 로그에서 나온 것이다. 늘리는 것은 사용자가 잡아
               * 끌 수 있고(`resize: vertical`), 긴 질문은 칸 안에서 스크롤된다.
               */
              rows={1}
              maxLength={2000}
              placeholder={PLACEHOLDER}
              value={draft}
              disabled={stopped || restoring}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                /*
                 * 한글 IME는 **조합 중에도 Enter를 보낸다**. 그 Enter는 조합을
                 * 확정하는 키이지 전송이 아니다 — 여기서 보내면 마지막 음절이
                 * 깨진 채 나간다(`#1101`).
                 *
                 * `keyCode === 229`도 함께 본다. `isComposing`을 채우지 않는 조합
                 * 경로가 남아 있고, 그 값은 이 한 자리에서만 읽는다.
                 */
                if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return
                // Enter로 보내고 Shift+Enter로 줄을 바꾼다 — 채팅의 관례다.
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  void send()
                }
              }}
            />
          )}
        </Field>
        <button
          type="submit"
          className="assistant__send"
          aria-label="보내기"
          disabled={pending || stopped || restoring || draft.trim().length === 0}
        >
          <Icon glyph={ArrowUp} size="inline" />
        </button>
      </form>
      )}
    </section>
  )
}
