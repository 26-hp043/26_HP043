# BlueLog

> 중소선사를 위한 CII 예측 및 운항 의사결정 보조 플랫폼

> **▶ [Live demo (mock data)](https://26-hp043.github.io/26_HP043/demo/)** — 백엔드 없이 예시 데이터(선박 5척)로 도는 웹 화면 데모입니다. 저장·수정은 반영되지 않고 계산 결과는 미리 받아 둔 표본입니다. 소개 페이지는 [26-hp043.github.io/26_HP043](https://26-hp043.github.io/26_HP043/), 로컬 빌드 방법은 `frontend/README.md` 「목업 데모」 절에 있습니다.

| 항목 | 내용 |
|---|---|
| 문서명 | README.md |
| 버전 | v1.0 |
| 상태 | 운영 중 — 저장소 진입점 |
| 최종 수정일 | 2026-12-06 |
| 하위 문서 | `PRD.md`, `TECH_SPEC.md`, `API_SPEC.md`, `DB_SCHEMA.md`, `TEST_PLAN.md`, `AGENTS.md`, `DESIGN_SYSTEM.md`, `UIFLOW.md` |
| 문서 목적 | 프로젝트 개요·문서 구조·MVP 범위를 안내한다. 규범적 내용은 각 정본이 소유하며 본 문서는 요약만 담는다 |

중소선사가 **보유 선박 전체의 IMO 탄소집약도(CII) 등급을 상시 관리**할 수 있도록 지원하는 웹 기반 플랫폼입니다. 정보 구조는 **선대 → 선박 → 항차** 3계층이며, 각 계층의 결과를 조합해 보고서로 산출합니다.

> **면책 조항**: 본 플랫폼은 운항 의사결정을 보조하는 예측·시뮬레이션 도구입니다. 규제 제출용 공식 CII 계산 시스템이 아니며, 최종 운항 판단은 사용자에게 있습니다.

> **단일 조직 배포 전제** — 한 선사(조직)가 자기 인스턴스를 쓰는 것을 전제로 합니다. 데이터 격리는 범위 밖이므로(`DB_SCHEMA §9.2` · #808) 여러 선사의 공동 사용은 **인스턴스 분리**로 대응합니다.

---

## 핵심 기능

| 계층 | 기능 | 설명 |
|---|---|---|
| **선대** | **대시보드** | 보유 선박 전체의 현 등급·운항 상태·위치를 한 화면에서 조망하고 위험 선박을 식별 — **선박 위치 지도**(PMTiles 로컬 자산, 없으면 개략도 폴백 #763) |
| **선대** | 함대 감축 계획 | 선박별 감속으로 목표 등급 달성 여부·추가 항해일·비용을 함께 보고 계획안 저장 (`UIFLOW 2-10` · `PRD §12.3.2` · #513) |
| **선대** | 데이터 점검 | 실측이 아닌 값이 쓰인 항차를 선대 단위로 — 대체 계산 · 계산 불가 · 이상치 · 실적 확정 전 · 완결성 (`UIFLOW 2-11` · `PRD §17.4` · #513) |
| **선박** | **선박 상세** | 연도별 CII 이력, 올해 누적(YTD) 등급, 현재 위치·상태 |
| **선박** | 연간 CII 시뮬레이터 | 누적 실적 + 잔여 계획 기반 연말 예상 등급, 목표 달성 확률(Monte Carlo), 민감도 분석, **실적 보정계수 옵션**(`PRD §12.2.1` · #363) |
| **항차** | **실시간 CII** | 항해 중 누적값 변화, 남은 거리 기반 연말 예상 등급, 정박 지속 시 등급 하락 반영 |
| **항차** | 항차 CII 추정 | 출항 전 항차 조건 입력 → CII 추정값, CO₂ 배출량, 예상 등급, 위험도 (실시간 산출의 계획 단계) |
| **항차** | 운항 시나리오 비교 | 직항·우회·감속 시나리오별 연료·CII·소요시간 중립 비교 (보고서의 사후 설명 근거) |
| **산출물** | **보고서** | 항차 완료 리포트 · 연간 실적 리포트 (PDF · CSV) |
| 공통(실험) | AI 어시스턴트 | 자연어 질의 → 선박·계산 데이터 조회와 결과 설명 — 핵심 경로 제외 실험 기능(`UIFLOW 2-7` · `PRD §5.1` MAY · #120) |

---

## 문서 구조

| 문서 | 내용 | 상태 |
|---|---|---|
| [`PRD.md`](./PRD.md) | 제품 요구사항 정의서 (**v4.20**, **§17.4.4 공적 기록과 다름 #1197** + 자체 ID/PW 인증 전환 #413 + **역할 2종(사무직·현장직) #672** + **관리자 분리 — 역할 3종 #1301** + 관리 중심 전환 #343 + 보고서 절 #360 + 계산식 스코프·실시간 CII #358 + **§12.3.1 필요 감축량(목표 역산) #433** + **§8.4 선종 변경 재계산 #944** + **§3.3.8 진행분 유종별 배분 #885** + **§6.4 상태 문구 #931** + **§12.2.1 실적 보정계수 #363** + **§6.4 「선행 선택 필요」 패턴 #1171** + **§5.1 화면 언어 전환(실험) #1215** + **§6.4 파일 선택 컨트롤 문구 #2073** + **§5.1 프로필 이미지(SHOULD) #2080**) — 이중 capacity 규칙(G1/G2 분리), 상태 모델, 값 우선순위(§8.3), 등급 하락 귀결(§3.3.7), 보고서 정의(§25) | ✅ 완료 |
| [`TECH_SPEC.md`](./TECH_SPEC.md) | 기술 명세서 (**v1.17**, 서비스 레이어 아키텍처 #100 + 공용 검증·DB 예외 경계 #2101 + 재현성 계약 #102 + Layer 1 계산 규칙 #166 + 시뮬레이션 분포 프로파일 #434 + 메일·리포트 절 신설 #446 + **§10.3 NumPy 업그레이드·재현성 한계 #833·#106** + **§16.2 디렉터리 트리 실측 갱신 #1081** + **§5.2.1.2 기능③ parameters_used v1·v2 #1306** + **§19.2 CSV 수치 열 선언 #1247** + **§7.1·§7.3 기상 조회 계층 실측 정합 #968** + **§1.2.1 응답 직렬화의 절사 #1349**) — 이중 정밀도 엔진, PCG64DXSM RNG, capacity 분리(transport/reference), canonical hashing, 스냅샷 격리(§11), 서비스 레이어(§16), 메일 발송(§18), 리포트 렌더링(§19), 보안 응답 헤더(§20) | ✅ 완료 |
| [`API_SPEC.md`](./API_SPEC.md) | REST API 명세서 (**v1.57**, **선체 상태 보정 % §2.3·§5.1 #2561** + **챗봇 답 즐겨찾기 §15.9 #2405** + **확정 항차의 연간 반영 여부 §3.13 #2420** + **저장된 대화 다시 불러오기 §15.8 #1981** + **공적 기록으로 채우기 §3.12 #1923** + 인증 재작성 #414 + **역할 2종·사무직 전용 경로 #672** + **관리자 전용 경로 #1301** + **호출부호 call_sign #1197** + **CSV 수치 열 선언 #1247** + **계획 거리 출처 planned_distance_source #1256** + **등급 경계 CII rating_boundary_cii #1371** + not under way CRUD #370 + 실시간 CII 3종 #354 + 리포트 #361 + 연간 시뮬레이션 #64 + 선대 요약 사유 구분 #419 + 대체 내역 기록 #449 + 항차 실적 입력 #440 + CII 적용 대상 표시 #653 + CSV 내보내기 컬럼 확정 #59 + 샘플 선박 목록 #982 + 챗봇 API #121 + **파라미터 Import CSV #673** + **vessel.block_coefficient #966** + **선박별 연간 실행 목록 §6.5 #1805** + **올해 누적 CII 추이 §2.18 #1671** + **해상 경로망 §3.11 #1300**) — 수치 문자열 직렬화(§1.7), `as_of` 공통 계약, field_label 오류 체계, CSV escape 보안 | ✅ 완료 |
| [`DB_SCHEMA.md`](./DB_SCHEMA.md) | 데이터베이스 스키마 (**v1.40**, **선체 상태 보정 071 #2561** + **실제 시각 출처 열 넷 064 #1923** + **공적 재항 기록 063 #1197** + **활성 키 열·유니크 인덱스 061 #1631** + not under way 스키마 #345 + **app_user.role #672** + **role 3종·값 트리거 057 #1301** + **vessel.call_sign 058 #1197** + **voyage.planned_distance_source 059 #1256** + 운항 상태 2축 #346 + CF 스냅샷 #378 + 인증 전환 #414 + simulation_parameter #434 + 데모 seed 분리 #451 + **CUBRID 제약 전면 갱신 #1058** + **chat_session·chat_message 등재 #1080** + **활성-유니크 트리거 #673** + **block_coefficient #966** + **head 059 대조 #1342** + **스냅샷 정박 몫 060 #1803**) — **26개 테이블**, **CUBRID 11.4.6**, FK ON DELETE 정책, immutable 트리거, 마이그레이션 전략 | ✅ 완료 |
| [`TEST_PLAN.md`](./TEST_PLAN.md) | 테스트 계획서 (**v1.33**, **§3.29 공적 기록으로 채우기 #1923** + §5.10 격리 수준 전제 가드 · 활성 키 유니크 #1631 + §3.28 해상 경로망 #1300 + §4.11 올해 누적 CII 추이 API #1671 + §1.6 픽스처·테스트 격리 재작성 #1583 + Layer 1 픽스처 정본값 규칙 #166 + §14 파일 인벤토리 #394 + 방향 전환 반영 #398 + 배포 배선 고정 #508 + 테스트 격리 #507 + 계정 관리 #506 + **§3.25~3.27 신설 · §10 실CI 재작성 · §14.3~14.5 갱신 #1104·#1081** + **IT-IMPORT CSV 계약 #673**) — 파일·함수·수집 수는 `TEST_PLAN §14.2` 합계 문장이 정본(CI가 실측과 대조), Fixture 1~4, 정본값 생성기 계약(§1.7), 이중 capacity 검증 | ✅ 완료 |
| [`AGENTS.md`](./AGENTS.md) | AI 에이전트 작업 규칙 (**v1.10**) — 문서 우선순위(§3.1)·소관 한정 정본(§3.2), Oracle 교차 검증, 규제값 권위 소스, 이슈 유예 처리(§6.1), 1 PR = 1 이슈·PR 제목 형식(§7), 「상위 문서」 의미(§4.4), 제품명(§4.5), 화면 문구 소관(§4.6), 절·화면 참조 표기(§4.7) | ✅ 완료 |
| [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md) | 디자인 토큰 계약서 (**v2.42**, 등급 3색 체계 · 다크 모드 · 토큰 접두어 `--cii-*` #463 + `UIFLOW` 참조 정리·신뢰도 배지 표시 임계 #583 + §4.2 일수·속력 자릿수 #592 + §8.2 CII 적용 대상 배지 #653 + §4.2 용량 자릿수 #633 + **rlatnals4114 확정 12건 반영** — §16 미확정 6항목 종결·§0.2 제약 6·§5 〔확정〕/〔제안〕 표기·§12 아이콘 세트·§15 `--brand-*` #747 · #694 + **§8 BrandLogo·§7.2 브랜드 판 반응형 #934** + **rlatnals4114 2026-09-11 확정 반영** — §5 확정/제안 정의·오버레이 규정·§8 슬라이더·§8.3 등급 전이 #930 · #932 · #933 + **§8.4 폼 필드·필드 오류 #936** + **§8.5 어시스턴트 오버레이 「답이 아닌 것」의 표시 #1051** + **§16 항목 4 self-host 마감 #1171** + **§14 비활성 컨트롤의 사유 표기 확정·§16 항목 20 #1170** + **§12 아이콘 규격값의 출처를 Figma로 일원화·§15 `--icon-*` #1174** + **§14 경계와 장식을 가르는 1.4.11 적용 기준 #1202** + **§14 누르면 사유를 내는 버튼 #1415** + **§7.1 외곽 여백 24·산술 정정 · §7.2 사이드바 아이콘 허용 #1450** + **§3 영문 약어 병기의 범위와 예외 #1452** + **§2.5 (b) 위험도 단계별 색·아이콘 색 확정 #1674** + **§14 채움 Primary의 경계를 테두리가 맡는다 #1296** + **§8 텍스트 버튼 높이 확정 #1297** + **§4.4 기준 시각 형식 #1527** + **§8.6 결론 띠 · §8.7 입력-결과 2단 · §5 카드 예산 · §2.3 경고색 한 번 #1690** + **§8.6 위험도 pill의 조건 #1728** + **§14 문서 언어 경계 — 루트는 `ko`, 영문 자리에만 `lang="en"` #1652** + **§7.1 분할하지 않는 화면 · §8.6 감축 계획 보조 하나 #1756** + **§3 `page`(28) 신설 · 본문 15 #1763** + **§8 탭 신설 #1772** + **§9.5 본문 전체 지도 · 마커 방향 · 팝오버 #1821** + **§9.5 겹친 배를 묶지 않는다 · 닫는 길 둘 · [실시간 CII] 정정 #1831** + **§7.2 좁은 창에서 사이드바 축소(64) · 상단바 유틸리티 폭 #1885** + **§2.3 Success 문자 별칭 `#2b7b50` #1653** + **§9.1 차트는 배율을 타지 않는다 · §9.2 선 1.5px #2038** + **§15 토큰 선언 블록 제거 · 값의 소유를 생성 파일로 · §2.2 중립 표 실제 이름·값 #2149** + **10/7 화면 개편 — §7.1 셸 산술 · §7.2 계정 카드 맨 아래 · §2.6 보조 토큰 · §9.5 대시보드 지도 카드 #2324** + **§3 서체 Pretendard #2382** + **§2.2.1 중립 단계 체계 · §16 항목 11 닫힘 #2383** + **§7.1 본문 최대 폭 1920 하나 #2401**) — 컬러·타이포그래피·숫자 포맷·차트 규약·접근성 | ✅ 완료 + **§4.5 항구 이름 표시 규정** 신설(저장은 원문 · 표시는 `name_ko` · 목록 밖은 저장값 #2434) + **§4.1 경계값을 값 옆에 적지 않는다** 확정(가늠은 여유율·스케일 바가 맡는다 #2427) |
| [`UIFLOW.md`](./UIFLOW.md) | UI Flow 명세서 (**v2.17**, 선대 계층에 함대 감축 계획·데이터 점검 신설 #505 + 하위 절 번호 부여 #583 + 두 화면을 1차 심사 범위 밖으로 판정 #513 + §2.2.1 사이드바 순서 신설 #712 + 2-7 AI 어시스턴트 주요 UI #121 + **§2.2 역할 열 #672** + **§2.2 관리자 열·2-6 계정 관리 관리자 전용 #1301** + **임계값 문구 정정 #1081** + **2-6 「규제 기준값」 절 신설·SCR-006 범위 안 #1239·#1516** + **09-12~13 신설 화면 임시안 확정 #1052** + **`2-8` 선박 상세 탭 넷 #1772**) — 화면 목록·계층·흐름·진입 조건 | 🟡 초안 |

---

## MVP 범위

### 포함

- **선대 대시보드 및 위험 선박 경고 배너** — 선박 위치 지도 포함(PMTiles 로컬 자산, 없으면 개략도 폴백 #763)
- **함대 감축 계획 · 데이터 점검** (`UIFLOW 2-10`·`2-11` · #513)
- **선박 상세 — 연도별 CII 이력 · 올해 누적(YTD) 등급 · 현재 위치·운항 상태**
- **실시간 CII 산출 — 항해 중 누적값 · 연말 예상 등급 · 정박 반영**
- **보고서 — 항차 완료 리포트 · 연간 실적 리포트 (PDF · CSV)**
- 연도별 운항 기록 관리 (CSV 가져오기/내보내기)
- 항차 CII 추정 (기능①) · 운항 시나리오 비교 (기능②) · 연간 CII 등급 시뮬레이터 (기능③, 실적 보정계수 옵션 포함 #363)
- 선박 등록·관리 및 샘플 선박 제공
- 규정 파라미터 관리 (Z-factor, 선종별 reference line, d-vector, 연료 CF)
- 기상 데이터 연동 (Open-Meteo API, 실패 시 fallback)
- 사용자 인증 (이메일·비밀번호 · 이메일 인증 · 비밀번호 재설정)

### 제외

- 규제 제출용 공식 CII 보고서 생성 (내부 보고용 리포트는 포함)
- 자동 최적항로 추천
- AIS/IoT **자동** 위치 수집 — 위치·운항 상태 데이터 자체는 포함
- 사용자 권한·조직 관리 고도화

---

## 계산 규제 기준

- IMO CII (Carbon Intensity Indicator) 체계 기반
- MARPOL Annex VI Regulation 28 (5,000 GT 이상 선박)
- Z-factor: MEPC.400(83) 기준값 (2023–2030)
- 선종별 reference line: MEPC.353(78) (G2 Guidelines)
- 등급 경계 d-vector: MEPC.354(78) (G4 Guidelines)

> 본 플랫폼의 계산 결과는 공식 규제 제출용이 아닙니다. 참고용 예측값으로만 사용하세요.

---

## 작업 조직 축 — 레이어

**마일스톤 체제를 폐지했습니다.** 기능①②③ 축으로 짠 시간 버킷이 관리 중심 전환 뒤에는 성립하지 않아, **레이어**를 1차 조직 축으로 씁니다. 순서는 이슈 간 선후 관계로 관리합니다.

**계층 스택** — 정보 구조(선대 → 선박 → 항차)를 그대로 따릅니다.

| 라벨 | 레이어 | 범위 |
|---|---|---|
| `layer:base` | L0 기반 | 데이터 · 스키마 · 시드 · 수집 경로 — 전 계층의 토대 |
| `layer:calc` | LC 계산 | CII 산식 · 규제값 · 재현성 · 시뮬레이션 엔진 |
| `layer:fleet` | L1 선대 | 대시보드 · 경고 배너 · 함대 계획 |
| `layer:vessel` | L2 선박 | 상세 · 연도별 이력 · YTD · 연간 시뮬 |
| `layer:voyage` | L3 항차 | 실시간 CII · 시나리오 · 운항 기록 |
| `layer:report` | L4 산출물 | 리포트 · 내보내기 · 통계 |

**계층을 가로지르는 축** — 어느 한 계층에 속하지 않는 관심사입니다.

| 라벨 | 레이어 | 범위 |
|---|---|---|
| `layer:account` | LU 계정 | 인증 · 세션 · 계정 관리 · 권한 |
| `layer:assistant` | LA 어시스턴트 | 챗봇 · 자연어 인터페이스 (`UIFLOW 2-7`) |
| `layer:ui` | LD 화면 규격 | 디자인 시스템 · 공통 컴포넌트 · 접근성 |
| `layer:platform` | LP 플랫폼 | 배포 · 인프라 · 운영 환경 |
| `layer:assurance` | LV 검증 | 테스트 가드 · 정본 정합 · 성능 · 추적 |

**별도 트랙** — 기존 계층에 섞으면 그 계층이 밀려 보이는 묶음입니다.

| 라벨 | 레이어 | 범위 |
|---|---|---|
| `layer:2.5d` | L2.5 2.5D 시각화 | 연간 시뮬 결과의 2.5D 장면(지도 · 선박 · 재생) — 38건 · 담당 미정 · 결정요청 제외 (`#1548`) |

**이 축은 「어느 계층인가」에만 답한다.** 「할 것인가」는 `PRD §5`가, 「지금 시작할 수 있는가」는 `blocked` 라벨이 답한다.
**한 이슈에 계층 라벨은 하나만 붙인다** — 둘 이상이면 `layer_of()`가 위 표 순서로 앞엣것을 쓰고, 그 귀속이 조용히 정해진다.

> **폐지 라벨** — `layer:backlog`(`#777`)와 `layer:cross`(`#794`)는 **비웠지만 지우지 않았다.** 닫힌 이슈가 그 라벨을 달고 있어 삭제하면 이력이 사라진다.
>
> `layer:cross`는 `LAYERS` **맨 뒤에 남긴다.** `#777`이 `layer:backlog`를 목록에서 아예 뺐는데, 그러면 그 라벨만 달린 open 이슈가 `(미부착)`으로 떨어져 **`#93`이 08-22에 겪은 「표에서 사라져 없는 것이 되는」 상태**가 재현된다. 0건 행이 폐지 사실 자체를 보이게 한다.

> **왜 갈랐나** (`#794`) — `layer:cross`(「횡단 — 품질·운영·추적」)는 **계층의 이름이 아니었고**, 열린 이슈 58건 중 **31건(53%)** 이 거기 몰려 있었다. 그 안에는 배포 인프라 8건 · 디자인 시스템 8건 · 테스트 가드와 문서 정합 8건 · 계정 2건 · 계산 엔진 4건이 섞여 있었다. **증상은 「분류가 거칠다」가 아니라 「보이지 않는다」이다** — 31건이 한 줄로 접히면 어느 축이 밀려 있는지 판단할 수 없다.
>
> `layer:calc`와 `layer:account`는 **원래 있어야 했는데 없던 계층**이다. CII 산식은 이 제품의 심장인데 자기 자리가 없었고(`#37`~`#44`·`#63`·`#166`), 인증·세션·권한은 선대·선박·항차 어디에도 속하지 않는다(`#413`~`#415`·`#408`·`#506`).
>
> `layer:assurance`가 문서 정합과 테스트 가드를 함께 담는 것은 **이 저장소에서 둘이 같은 메커니즘**이기 때문이다 — `#583`·`#591`·`#652`·`#758`은 전부 문서↔코드 드리프트를 CI가 잡는 검사다.

전체 의존 관계와 이슈 매트릭스는 **[#93](https://github.com/26-hp043/26_HP043/issues/93)** 에 있습니다.

> 완료된 `2026.07` 마일스톤(closed 35건)만 기록으로 남아 있습니다.

---

## 배포

> 🔴 **실제 운영 배포의 정본은 [`docs/OPERATIONS.md`](./docs/OPERATIONS.md) **v1.1**이다** (`#1339`).
> 운영은 **OCI 2-VM 분리 토폴로지 + Cloudflare Pages**이고, 그 절차·시크릿·롤백은 전부
> 그쪽에 있다. 아래는 **단일 호스트 compose 경로**이며 **로컬 검증용**이다.
> **두 경로는 토폴로지가 다르다** — 아래 절차를 운영에 그대로 적용하지 않는다.
>
> **(정황)** 인터넷 없는 폴백 시연(`#791`)도 이 경로를 쓸 것으로 보이나, `#791`이
> compose 파일을 지정하지는 않았다.

| 경로 | 무엇으로 뜨나 | 오리진 | 쓰는 자리 |
|---|---|---|---|
| **운영** | `docker-compose.prod.app.yml`(app-01) + `docker-compose.prod.db.yml`(db-01) + Cloudflare Pages | **크로스 오리진** — `CORS_ALLOW_ORIGINS`가 **필수**다 | `docs/OPERATIONS.md` |
| 단일 호스트 | `docker-compose.prod.yml` 하나 | 같은 오리진 (nginx 리버스 프록시) | 아래 절차 · 로컬 검증 |

**단일 호스트 경로**는 nginx가 정적 자산을 서빙하고 `/api`를 백엔드로 리버스 프록시하므로 화면과 API가 같은 오리진이 된다 — 그 구성에서는 CORS가 필요 없다.

```
브라우저 ──→ nginx(:80) ──┬──→ /            정적 자산 (SPA fallback)
                          └──→ /api/…       app(:8000)
```

> ⚠️ **「백엔드에 CORS 설정이 없다」는 사실이 아니다** (`#1339`). 이 문장이 여기 적혀
> 있었는데, `api/main.py`가 `CORS_ALLOW_ORIGINS`를 읽어 `CORSMiddleware`를
> 붙인다 — **미설정일 때만** 붙이지 않는다. 화면을 Cloudflare Pages에 두는 운영
> 토폴로지에서는 그 값이 **없으면 화면이 API를 부르지 못한다.**

### 기동 순서

DB → 마이그레이션 → 앱·화면 순서다. **앱을 마지막에 올리는 것이 요점**이다 — 스키마가 없는 상태로 앱이 먼저 뜨면 그동안 API가 500을 낸다.

```bash
# 1) credential 주입 — CUBRID로 바뀌었다 (#1058). 종전 POSTGRES_* 는 쓰이지 않는다.
#    ⚠️ CUBRID_PASSWORD는 **여기서 넣지 않는다** (#2115). cubrid/cubrid:11.4 이미지는 첫
#    부트에 이 값을 적용하지 않고 dba를 빈 비밀번호로 만든다 — 값을 넣으면 앱과 healthcheck만
#    그 비밀번호로 묻고 DB는 모르는 상태가 되어 `Incorrect or missing password (errno=-171)`로
#    DB가 unhealthy에 머문다. 비밀번호를 걸려면 아래 3-1)을 밟는다.
export CUBRID_DB=cii
#    가입 게이트는 .env에 둔다 — SIGNUP_ALLOWED_DOMAINS 또는 SIGNUP_INVITE_CODE.
#    둘 다 없으면 앱이 기동하지 않는다 (사내 도구 · #808 · .env.example 참조)
#    최초 관리자도 .env에 둔다 — INITIAL_ADMIN_EMAILS=팀장@회사.kr,운항관리자@회사.kr
#    (이메일 인증을 마친 뒤에 관리자가 된다 — 인증 메일을 받을 수 있는 주소로 · #2108)
#    비어 있으면 앱이 기동하지 않는다 (역할 3종 · #1301 · API_SPEC §1.2 「최초 관리자」)
#    ⚠️ staging에는 이 가드가 없다 — 비어 있어도 조용히 뜬다, 값을 직접 채운다 (#1290)
#    ⚠️ 옛 이름 INITIAL_OFFICE_EMAILS는 읽히지 않는다 — 남아 있으면 기동 실패 (#1301)

# 2) 이미지를 먼저 굽는다 ⚠️ 건너뛰지 말 것 (아래 주의 참조)
docker compose -f docker-compose.prod.yml build

# 3) DB만 먼저 올린다 (healthcheck 통과까지 기다린다)
docker compose -f docker-compose.prod.yml up -d db

# 3-1) (선택) dba 비밀번호를 건다 — DB가 뜬 **뒤에** 걸고, 같은 값을 환경에 넣어 db를 다시 올린다.
#      다시 올려야 healthcheck가 새 비밀번호로 묻는다. 데이터는 볼륨에 남는다.
#      건너뛰면 dba는 빈 비밀번호다 — 이 스택은 DB 포트를 호스트에 열지 않는다.
# docker compose -f docker-compose.prod.yml exec -T db \
#   csql -u dba cii -c "ALTER USER dba PASSWORD '바꿀-비밀번호'"
# export CUBRID_PASSWORD='바꿀-비밀번호'
# docker compose -f docker-compose.prod.yml up -d db

# 4) 마이그레이션 — 스키마 + 규제 파라미터 seed가 함께 들어간다
docker compose -f docker-compose.prod.yml run --rm app alembic upgrade head

# 5) 앱 + 화면 기동
docker compose -f docker-compose.prod.yml up -d
```

4단계가 `exec`가 아니라 `run --rm`인 이유는 이 시점에 `app` 컨테이너가 아직 떠 있지 않기 때문이다. `run`은 같은 이미지로 일회성 컨테이너를 띄우고, 명령이 끝나면 `--rm`이 그 컨테이너를 지운다.

> **시연용 데모 데이터는 별도 명령이다** (`#451`). `alembic upgrade head`는 **규제 파라미터만** 넣는다. 데모 선박·항차가 필요하면 `docker compose -f docker-compose.prod.yml run --rm app python -m cii_platform.db.demo_seed`를 실행한다 — 멱등이라 여러 번 돌려도 행이 늘지 않는다.
>
> 종전에는 마이그레이션 018·027이 이 데이터를 넣었는데, **데모 선박으로 계산을 한 번 돌리면 롤백이 FK에 막혔다.** 계산 이력은 `§7.3` immutable 가드가 걸린 보존 대상이라 지울 수 없으므로, 마이그레이션이 지울 것 자체를 없앴다(`DB_SCHEMA §8.1.1`).

> **이 로컬 절차에는 별도 seed 단계가 필요 없다.** 규제 파라미터(Z-factor 8행 · reference line 20행 · d-vector 14행)와 연료 CF 8행은 전부 data migration에 들어 있어 `alembic upgrade head`가 함께 적재한다(`DB_SCHEMA §8.1.1` · #127). 운영 배포 워크플로는 이와 별개로 매 배포 `python -m cii_platform.db.seed`를 실행한다. 이 로컬 절차에서 규제가 개정되어 **재적재**가 필요할 때만 `docker compose -f docker-compose.prod.yml run --rm app python -m cii_platform.db.seed`를 쓴다 — 이쪽은 upsert지만 **시드 판본(`1.0`) 행만 갱신한다.** 화면의 개정 적재(`import.<UTC>` 판본)가 들어간 선종·연도·연료는 건너뛰고 그 건수를 로그에 남긴다(`DB_SCHEMA §7.2` · #2086).

> ⚠️ **2단계(`build`)를 생략하면 안 된다.** `docker compose run`은 해당 이름의 이미지가 **이미 있으면 그것을 그대로 쓰고 다시 굽지 않는다.** 소스를 고친 뒤 `build` 없이 4단계로 가면 낡은 이미지로 마이그레이션이 돌고, 그 사실이 로그에 드러나지 않는다. (실제로 이 절차를 검증할 때 5주 전 이미지가 조용히 재사용되어 `No 'script_location' key found`로 실패했다.)

> **프로덕션 이미지에 PDF 렌더링 의존성이 들어 있다** (`#361`). `libpango-1.0-0`·`libpangoft2-1.0-0`(텍스트 셰이핑)과 `fonts-nanum`(한국어 폰트, SIL OFL 1.1 — 임베딩·재배포 허용)이며, 이미지가 **약 195MB 커졌다**(504MB → 699MB). 빌드 시간과 레지스트리 전송량이 그만큼 늘어나므로 배포 창을 잡을 때 감안한다. 폰트를 빼면 **PDF 요청이 500으로 거부된다**(`#689` — 메시지가 CSV를 안내한다). 종전에는 한글이 tofu(□)로 조용히 나갔다. 선택 의존성이 아니다.

> `alembic`이 컨테이너 안에서 도는 것은 prod 이미지가 `alembic.ini`·`alembic/`을 포함하기 때문이다(루트 `Dockerfile`). 재적재 진입점이 `scripts/seed.py`가 아니라 `python -m cii_platform.db.seed`인 것도 같은 이유다 — 프로덕션 이미지는 wheel만 설치하므로 `scripts/`가 들어 있지 않다.

### 배포 전 점검 — 계정 (`#808`)

**가입 게이트는 앞으로의 가입만 막는다.** 게이트를 켜기 전에 만들어진 계정은 그대로 남아 있고, 그 계정은 로그인해 남의 선박까지 고칠 수 있다(`#808` 실측 — 데이터 격리가 `PRD §5.2` OUT OF SCOPE다). 그래서 **올리기 전에 계정 목록을 눈으로 확인한다.**

```bash
docker compose -f docker-compose.prod.yml exec -T db \
  csql -t -N -u dba -p "$CUBRID_PASSWORD" "$CUBRID_DB" \
  -c "SELECT email, created_at, email_verified_at FROM app_user ORDER BY created_at"
```

- **팀 계정과 시연용 계정만 있어야 한다.** 데모 시드를 넣었다면 `demo@bluelog.local`이 함께 보인다(`#692`).
- 모르는 주소가 있으면 **배포를 멈춘다.** 지우는 것은 사람의 데이터를 지우는 일이라 담당이 판단한다 — 그 계정이 만든 항차·계산 이력이 함께 걸려 있을 수 있고, 계산 이력은 `DB_SCHEMA §7.3` immutable 가드가 삭제를 막는다.
- 게이트 자체가 켜져 있는지는 기동이 말해 준다 — 프로덕션에서 `SIGNUP_ALLOWED_DOMAINS`·`SIGNUP_INVITE_CODE`가 둘 다 없으면 앱이 뜨지 않는다(`#808`).
- **관리자가 누구인지도 확인한다** — `SELECT email, [role] FROM app_user WHERE is_deleted = false` (CUBRID에서 `role`은 예약어라 대괄호가 필요하다). 마이그레이션 044 이전부터 있던 계정은 전부 `OFFICE`이고, 새 가입은 `FIELD`로 시작한다. `INITIAL_ADMIN_EMAILS`에 든 이메일은 **이메일 인증을 마친 뒤** 인증 확인 직후와 로그인할 때 `ADMIN`으로 맞춰진다 — 인증 전에는 `FIELD`다(`#672` · `#1301` · `#2108` · `API_SPEC §1.2`). **`staging`에는 이 값이 비어 있어도 기동을 막는 가드가 없다** — `production`과 달리 조용히 통과하므로, `staging` 배포에서는 관리자 0명이 이 조회로만 드러난다(`#1290`). 관리자가 0명이면 **역할을 올려 줄 사람이 없어 화면으로는 풀 수 없다**(`#1301`).

### 백업·복구 (`#827`)

**만들기만 하고 복구해 보지 않은 백업은 백업이 아니다.** 스크립트 하나가 셋을 한다 — 호스트에 `python3`만 있으면 되고(표준 라이브러리만 쓴다), `cubrid`·`csql`은 **db 컨테이너 안의 것**을 부른다.

```bash
# 백업 — cubrid unloaddb → tar로 읽히는지 확인 → 매니페스트(.json) → 감사 기록(DB_BACKUP) → 최근 14개만 남긴다
python3 scripts/db_backup.py backup

# 복구 리허설 — 새 DB(<DB앞4자>_chk)에 복구해 리비전·테이블·행 수·트리거를 대조하고 지운다
python3 scripts/db_backup.py rehearse backups/<파일>.dump

# 복구 — 운영 DB를 덤프로 교체한다. 대조에 실패하면 앱을 멈추기 전에 끝나고,
#        성공하면 이전 DB는 지우지 않고 <DB앞4자>_b<MMDDHHMMSS>로 남긴다
python3 scripts/db_backup.py restore backups/<파일>.dump --confirm "$CUBRID_DB"
```

- 🔴 **덤프는 `pg_dump` 아카이브가 아니다** (`#1058`). CUBRID에는 단일 아카이브가 없어 `cubrid unloaddb`가 내는 **네 파일**(`db_schema`·`db_indexes`·`db_objects`·`db_trigger`)을 `tar` 하나로 묶는다. 확장자는 `.dump` 그대로이고 매니페스트의 `format`이 `cubrid-unloaddb-tar-v1`로 그 사실을 밝힌다. 안을 보려면 `tar -tf backups/<파일>.dump`. PostgreSQL 시절 덤프는 **복구를 거부한다** — `loaddb`에 넘겨도 읽히지 않으므로 거절하는 쪽이 맞다
- 🔴 **CUBRID의 DB 이름은 17자를 넘을 수 없다**(실측: 17자 OK · 18자부터 `createdb`가 FATAL로 죽는다). 그래서 파생 DB 이름이 `cii_b0916041522`처럼 짧다 — 종전 `<DB>_before_restore_<시각>`(35자)은 CUBRID에서 서지 않는다
- **트리거 수가 매니페스트에 실리고 리허설이 대조한다.** 이 배포에서 트리거는 **제약 그 자체**다(`DB_SCHEMA §7.4` — CHECK 60개가 트리거로 강제된다). 트리거가 빠진 복구는 제약이 없는 DB다
- **교체는 `cubrid renamedb`이고, 그 전에 `cubrid server stop`이 필요하다.** 순서 — 앱 중지 → 서버 중지 → 이름 변경 2회 → 서버 기동 → 앱 기동. **중간에 실패하면 되돌리거나 멈추고, 운영 DB가 제자리에 떠 있을 때만 앱을 켠다**(`#1635` · 단계별 상태와 수동 복구는 `docs/OPERATIONS.md` §3.6.6). 분리 배포(db-01에는 앱이 없다)는 `APP_SERVICE=none`으로 두고 app-01에서 앱을 먼저 멈춘 뒤 `--app-stopped`를 붙인다 새 DB는 `databases.txt`가 가리키는 **운영 DB와 같은 디렉터리**에 만든다(`renamedb`는 볼륨을 제자리에서 이름만 바꾸므로, 다른 곳에 만들면 교체 뒤 운영 DB의 볼륨을 찾을 수 없다)

- **주기 실행은 두지 않는다 — 운영 워크플로 `ops.yml`의 `backup`·`rehearse`를 손으로 돌린다** (`#788` 결정 — 2026-09-17 「10/10까지 수동 + 시연 전날 1회」 · 2026-09-26 실행 경로는 `ops.yml`). 사람이 서버에 들어가 명령을 치는 경로가 없어 호스트 crontab으로 걸 수도 없다(`ops.yml` 머리주석 · `docs/OPERATIONS.md` §3.8). 그래서 **되돌릴 수 없는 downgrade와 만료 행 정리(`purge`) 앞에는 그때마다 `backup`을 먼저 돌린다.** 보존 개수는 `BACKUP_KEEP`, 위치는 `BACKUP_DIR`(기본 `backups/` · `.gitignore`·`.dockerignore`)로 바꾼다
- **덤프는 같은 호스트에 쌓인다.** 호스트 자체를 잃는 사고에는 쓸 수 없다 — 호스트 밖으로 옮기는 것은 DB를 어디에 둘지(`#788`)와 함께 정한다
- **되돌릴 수 없는 downgrade 전에는 반드시 한 번 더 뜬다.** 프로덕션 가드가 24시간 안의 `DB_BACKUP` 기록을 요구하며, 없으면 `ALLOW_IRREVERSIBLE_DOWNGRADE`로 명시해도 막힌다(`DB_SCHEMA §8.1.2`)
- CI의 docker 잡이 프로덕션 스택에서 **백업 → 리허설 → 교체**를 매 실행 돌린다 — 절차가 낡으면 거기서 드러난다(실제로 CUBRID 전환 뒤 이 단계가 `sh: psql: command not found`로 그 잡을 혼자 빨갛게 만들고 있었다)
- 개발 스택에 쓰려면 `COMPOSE="docker compose" python3 scripts/db_backup.py …`

### 만료 행 정리 (`#827` ⑶)

`user_session`·`user_token`·`chat_session`은 **단조 증가한다.** 만료된 행을 지우는 작업이 없으면 쌓이기만 한다 — 느려지는 것보다 **남아 있으면 안 되는 것이 남는** 쪽이 문제다(90일 지난 대화는 `PRD §16.3`이 지우라고 정한다).

```bash
# 셀 뿐, 지우지 않는다
python3 scripts/purge_expired.py --dry-run

# 지운다 (감사 로그에 EXPIRED_PURGE 한 줄이 남는다)
python3 scripts/purge_expired.py
```

- **만료가 이미 지난 행만** 지운다. 「오래된 것」이 아니라 「기한이 끝난 것」이 기준이다 — 살아 있는 세션을 끊으면 사용자가 작업 중에 튕긴다
- **세션·토큰에는 유예 7일이 붙는다**(`--grace-days`). 만료 직후의 행은 장애 조사에 쓰인다 — 「어제 로그인이 안 됐다」는 신고를 받았을 때 그 행이 이미 없으면 확인할 것이 줄어든다. ⚠️ **이 값은 정본에 근거가 없다**(세션 보존 기간을 정한 문서가 없다). 정책이 정해지면 정본에 적고 기본값을 맞춘다
- **채팅에는 유예를 붙이지 않는다** — `expires_at`이 이미 `PRD §16.3`의 90일이라, 유예를 더하면 「90일 보존」이 사실과 달라진다
- **백업 뒤에 둔다** — 지운 것이 그 덤프에 남아 있어 잘못 지웠을 때 되돌릴 수 있다. 운영에서는 **Actions → Ops → `purge`**로 돌린다(`#2116`) — 기본이 `--dry-run`(세기만)이고 `confirm`에 `cii`를 적어야 지운다. 백업(`backup`)에 이어 붙지 않으므로 **지우기 전에 `backup`을 한 번 돌린다**. 주기 실행(cron)은 두지 않는다 — 백업이 수동이라 자동으로 지우면 백업 없는 삭제가 생긴다. 마지막으로 지운 기록은 `inspect`가 `audit_log`의 `EXPIRED_PURGE` 행으로 보여 준다(`docs/OPERATIONS.md` §3.8)
- ⚠️ **한 표가 실패해도 나머지는 돈다.** 배포 순서상 코드가 먼저 가고 마이그레이션이 뒤따르는 순간이 있어, 그 틈에서도 세션 정리는 돌아야 한다. 실패가 있으면 **종료 코드가 1**이다
- 개발 스택에 쓰려면 `COMPOSE="docker compose" python3 scripts/purge_expired.py …`
- ⚠️ **OCI 배포는 `DB_SERVICE=cubrid`를 함께 준다** (`#1330`). `docker-compose.prod.yml`은 서비스가 `db`지만 OCI가 쓰는 `docker-compose.prod.db.yml`은 **`cubrid`**다 — 이름이 박혀 있던 동안 그쪽에서 **어느 명령도 돌지 않았다**. `db_backup.py`도 같다
  ```bash
  COMPOSE="docker compose -f docker-compose.prod.db.yml" DB_SERVICE=cubrid \
    python3 scripts/purge_expired.py --dry-run
  ```
- ⚠️ **이 스크립트는 `#1330` 이전에 배포 DB에서 한 번도 성공하지 못했다.** `csql`에 `-p "$CUBRID_PASSWORD"`를 넘기지 않아 **세 표 모두 인증에서 실패**했고(감사 INSERT까지), README가 그때 적어 두었던 crontab에 걸려 있었다면 매일 실패했을 것이고(걸려 있었는지는 확인하지 못했다) 이 스크립트로는 `PRD §16.3`의 90일 삭제가 **한 번도 성공하지 못했다.** 스크립트는 실패를 종료 코드 1로 알리므로 **그 결과를 보는 경로가 있어야 한다** — `ops.yml purge`는 종료 코드 1을 Actions 실행 실패로 보인다

### 지도 자산 (`#763` · `#985`) — 평소엔 손댈 일 없음

선대 대시보드의 지도는 **우리 오리진의 파일 하나**(PMTiles)를 읽는다. 키도 런타임 외부 요청도 없고 오프라인에서 그대로 뜬다.

**산출물은 저장소에 커밋돼 있다**(`frontend/public/basemap/`) — clone하면 바로 뜨고 따로 받을 것이 없다. 저장소 루트의 `.gitignore` `/basemap/` 패턴은 경로가 달라 이 폴더를 막지 않는다(`.gitignore` 자체 주석 참고). 아래 스크립트는 타일을 갱신하거나 담는 범위를 바꿀 때만 돌린다.

```bash
# pmtiles CLI가 필요하다 — https://github.com/protomaps/go-pmtiles/releases
scripts/fetch_basemap.sh                # 정확한 범위·용량·소요 시간은 스크립트 머리말이 정본이다
```

기본 출력은 `frontend/public/basemap`이고, **개발과 배포가 같은 자리를 쓴다** — Vite가
`public/`을 오리진 루트로 서빙하고, `npm run build`가 그대로 `dist/`로 옮기며, 프론트
이미지가 그 `dist`를 nginx 문서 루트로 COPY 한다.

확대 상한은 `frontend/src/features/fleet/basemap.ts`의 `MAX_ZOOM`이 정본이다 — 스크립트의 줌 범위와 짝을 이루므로 한쪽만 바꾸면 overzoom으로 화면이 뭉툭해진다.

**자산이 없어도 화면은 뜬다.** 없으면 화면이 **개략도로 떨어지고**, 지도 라이브러리(gzip 약 294 KB)도 내려받지 않는다.

### 해상 경로망 — 항로선의 출처 (`#1300`)

지도의 항로선은 **공개 해상 경로망 위의 바닷길**이다. 서버의 [`searoute`](https://github.com/genthalili/searoute-py) 패키지(Apache-2.0 · `pyproject.toml` 런타임 의존성 · PyPI sdist 약 10.6 MB · 설치 실측 `searoute` 4.0 MB + `networkx` 7.2 MB + `geojson` 0.04 MB, `__pycache__` 제외)가 [Eurostat SeaRoute](https://github.com/eurostat/searoute)의 해상 경로망 데이터(EUPL-1.2 · ORNL *Global Shipping Lane Network 2000* 기반)를 번들하고, `GET /api/v1/ports/sea-route`(`API_SPEC §3.11`)가 두 점 사이의 선을 낸다. **오프라인·결정론**이다 — 외부 호출이 없고 같은 입력은 같은 선이다. 첫 호출에 경로망 그래프를 올린다 — 리눅스 파일시스템 실측(2026-09-24 · WSL2 · `/tmp`) `import 1.39s + 그래프 0.57s`, 그 뒤는 같은 실측에서 2ms다(워커 스레드에서 돌고 첫 적재는 락으로 직렬화된다). 앱 기동 직후 백그라운드로 미리 올리므로(`api/main.py` lifespan · 실패해도 기동은 계속) 첫 사용자가 그 비용을 치르지 않는다. 경로망이 두 점을 잇지 못하면(통과 제한으로 막힌 바다) 라이브러리의 직선 대체를 내보내지 않고 404다.

**표시용이다.** CII 계산 거리는 사용자 입력 또는 대권거리이고(`PRD §15.2`) 이 선의 길이는 표에 들어가지 않는다. 실제 항해 계획도 아니다 — 화면 캡션이 그 사실을 말한다.

라이선스 고지는 세 곳에 있다 — 이 절 · 저장소 루트의 [`NOTICE`](./NOTICE) · 지도 오른쪽 아래 접힌 출처 컨트롤(「© OpenStreetMap」 옆).

> 정적 서버가 `/basemap/`을 서빙하고 **HTTP Range 요청을 지원**해야 한다(PMTiles가 파일 일부만 읽는다). Vite와 nginx 모두 지원한다.

**자산이 있는데 지도가 회색 사각형이면** `#1146`을 먼저 본다 — 개발 서버에서 maplibre의
Web Worker가 404이면 타일을 한 장도 요청하지 못한다. `vite.config.ts`의
`optimizeDeps.exclude`에 `maplibre-gl`이 들어 있어야 한다.

### ⚠️ Vite 환경변수는 빌드 시점에 굳는다

`VITE_API_BASE_URL`은 **런타임 환경변수로 바뀌지 않는다.** Vite가 빌드할 때 값을 코드에 인라인하기 때문이다. 그래서 compose가 이 값을 `build.args`로 넘긴다.

```bash
# 값을 바꾸려면 이미지를 다시 굽는다
VITE_API_BASE_URL=/api/v1 docker compose -f docker-compose.prod.yml build frontend
```

기본값은 `VITE_API_BASE_URL=/api/v1`이다. 상대 경로를 기본으로 두는 것이 위 「같은 오리진」 구성과 맞는다.

### 확인

| 대상 | 명령 |
|---|---|
| **`APP_ENV`** | `docker compose -f docker-compose.prod.yml run --rm app python -c "from cii_platform.config import _ENV; print(_ENV)"` → **`production`** |
| 화면 | `curl -I http://localhost/` → `200` |
| API (프록시 경유) | `curl http://localhost/api/v1/health` → `200` |
| SPA fallback | `curl -I http://localhost/vessels/x` → `200` (404가 아님) |
| 기능① | 브라우저에서 계산 실행 → 네트워크 탭에 `/api/v1/calculations/voyage-cii` |

> **`APP_ENV` 확인을 맨 위에 둔 이유 (`#810` · `#1058`).** 아래 네 줄은 전부 「프로덕션 가드가 닫힌 상태」를 전제하는데, `APP_ENV`가 `development`·`test`로 떨어져도 **네 줄이 모두 통과한다.** 앱은 정상 기동하고 `/health`도 200이기 때문이다. 그 상태에서 함께 열리는 것은 다섯이다 — `POST /auth/dev-login`(미인증 세션 발급) · `/docs`·`/redoc`·`/openapi.json` · **데모 계정 시드**(비밀번호가 이 문서 아래에 공개돼 있다) · DB URL 개발 기본값 폴백 · `console` 메일 백엔드(재설정 메일이 로그로만 나간다).
>
> **앞의 셋은 `staging`에서도 닫힌다 (`#1058`).** 종전에는 판정이 `not is_production()`이라 `staging`도 여는 쪽이었다. `#524`가 `APP_ENV=production` + `MAIL_BACKEND=console`을 기동 실패로 막아 **SMTP가 준비되기 전 배포는 `staging`을 고르는 것이 정상 경로**이므로(`docs/OPERATIONS.md §4.5`), 그 조합은 예외가 아니라 자주 오는 상태다 — 2026-09-15 OCI 배포에서 실제로 `dev-login`과 `/docs`가 200을 냈다. 지금은 **여는 목록**(`config._DEV_SURFACE_ENVS` = `development`·`test`)으로 판정한다. 뒤의 둘(DB URL 폴백 · `console` 메일)은 그대로 프로덕션 전용 가드다 — `staging`이 존재하는 이유가 그 둘이기 때문이다.
>
> 허용값은 `development`·`test`·`staging`·`production` 넷뿐이고, **그 밖의 값이면 앱이 뜨지 않는다.** 대소문자와 앞뒤 공백은 정규화한다(`Production`·`"production "` → `production`, 경고 로그를 남긴다). 이 확인은 CI의 `docker` 잡에도 같은 형태로 들어 있다.

> **`app`은 호스트 포트를 열지 않는다 (`#811`).** 프로덕션 스택에서 외부로 열리는 포트는 nginx의 `:80` 하나뿐이며, 백엔드는 compose 네트워크 안에서 `http://app:8000`으로만 닿는다. 종전에는 `app`이 `8000:8000`을 열어 두어 **nginx가 제공하는 보호가 전부 우회 가능**했다 — `X-Forwarded-For` 덮어쓰기(`frontend/nginx.conf:24`) · 본문 상한(`client_max_body_size 6m` — CSV 5MB에 multipart 여유를 더한 값 · `#2115`) · TLS 종단 · `Host` 검사. 디버깅으로 백엔드에 직접 붙어야 하면 `docker compose -f docker-compose.prod.yml exec app …`을 쓰거나 그때만 `--publish 8000:8000`을 붙인다.

### ⚠️ 배포 환경에서는 스텁 인증이 등록되지 않는다

`APP_ENV`가 `production`·`staging`이면 **스텁 인증(`/api/v1/auth/dev-login`) 라우트가 등록되지 않는다** — 런타임 분기가 아니라 기동 시점에 갈린다(`main.py`의 `should_register_dev_auth()`, #276). 따라서 위 절차만 밟으면 화면은 뜨지만 **계산 API는 401을 낸다.** 실제 사용에는 회원가입(`POST /auth/signup`)으로 계정을 만들어야 하며, 가입 확인 메일 발송을 위해 **SMTP 설정(#407)** 이 함께 필요하다 — 클라우드 배포는 2026-09-21부터 설정돼 있다(`staging` + `MAIL_BACKEND=smtp` · `#787` · `docs/OPERATIONS.md §4.5`).

> ### 시연 경로도 `.env`를 읽는다 (`#693`)
>
> `scripts/demo_up.sh`는 `uvicorn --env-file .env`로 백엔드를 띄운다. **종전에는 `DATABASE_URL` 하나만 넘겨** `.env`의 `MAIL_BACKEND=smtp`·`APP_PUBLIC_URL`·`SMTP_*`가 서버에 닿지 않았고, **회원가입은 201로 성공하는데 인증 메일이 오지 않았다** — 메일은 로그에만 찍혔다.
>
> | 기동 경로 | `.env` |
> |---|---|
> | `docker compose` | ✅ `env_file: [.env]` |
> | `uvicorn --env-file .env` | ✅ |
> | `scripts/demo_up.sh` | ✅ (`#693` 이전에는 ❌) |
>
> - **`.env`가 없어도 기동한다.** 파일이 있을 때만 인자를 붙인다 — 없는 파일을 가리키면 uvicorn이 그 자리에서 실패해, 메일 설정 하나 때문에 시연 전체가 선다.
> - **`DATABASE_URL`은 스크립트 값이 이긴다.** uvicorn은 `load_dotenv(override=False)`라 이미 있는 환경변수가 우선한다.
> - **셸이 `.env`를 `source`하지 않는다.** `MAIL_FROM=BlueLog <...>`의 `<`·`>`를 셸이 리다이렉션으로 해석해 구문 오류가 난다. 읽는 주체는 uvicorn이다.
> - `bash scripts/demo_up.sh --check`의 **5b 단계**가 현재 메일 백엔드와 인증 링크 주소를 알려 준다. 판정 근거는 **서버가 남긴 로그**다 — `.env` 파일을 읽으면 「파일에 뭐라고 적혀 있나」만 알 뿐 그 값이 서버에 닿았는지는 모른다.

배포 배선 자체(정적 자산 · `/api` 프록시 · DB · 계산 엔진)만 확인하려면 인증 스텁이 열리는 개발 모드로 같은 스택을 띄운다.

**OpenAPI 문서도 함께 닫힌다 (`#593` · `#1058`).** `APP_ENV`가 `production`·`staging`이면 `/docs`·`/redoc`·`/openapi.json`이 **401**을 낸다 — 라우트를 등록하지 않고 공개 경로 목록에서도 빼기 때문이다. 404가 아니라 401인 것은 의도한 것이다: 다른 미등록 경로와 응답이 같아야 「여기에 무언가 있다」는 신호가 남지 않는다. **스펙의 정본은 저장소의 [`API_SPEC.md`](./API_SPEC.md)**이므로 운영 중 조회가 필요하지 않다.


```bash
APP_ENV=development docker compose -f docker-compose.prod.yml up -d --force-recreate app
```

---

## 개발 스택

```bash
docker compose up -d --wait db
docker compose up -d app          # http://127.0.0.1:8000
```

### ⚠️ 의존성이 바뀌면 dev 이미지를 다시 구워야 한다

`docker-compose.yml`이 마운트하는 것은 **소스**(`src/` · `alembic/`)뿐이다. **설치된
패키지는 이미지 안에 굳어 있다.** 그래서 `pyproject.toml`에 런타임 의존성이 추가된
커밋을 `git pull`로 받아도 이미지는 그대로다.

```bash
docker compose build app          # 의존성이 바뀐 커밋을 받은 뒤
docker compose up -d app
```

실제로 `#60`(항차 CSV 가져오기)이 `python-multipart`를 추가한 뒤, 재빌드하지 않은
환경에서 **앱이 기동조차 하지 못했다**(`#523`). 그때 나온 오류는
`pip install python-multipart`를 안내했는데, **컨테이너 안에서 그 해법은 틀렸다** —
다음 `up`에서 사라진다.

> 지금은 기동 전에 `depcheck`가 호스트의 `pyproject.toml`과 이미지에 설치된 것을
> 대조한다. 어긋나면 **기동을 멈추고 위 두 명령을 로그에 찍는다.** 조용히 실패하지
> 않으므로 이 경고를 놓쳐도 화면에 드러난다.

**이 경고는 dev 전용이다.** prod는 이미지에 의존성을 넣으므로(`pip install`) 배포
절차의 `build` 단계가 같은 역할을 한다 — 「배포 > 기동 순서」의 경고를 참조한다.

### 시간대 데이터 — `tzdata` (`#1664`)

보고서·내보내기가 `Asia/Seoul`을 쓴다. **Linux 이미지는 OS의 시간대 데이터**(`/usr/share/zoneinfo`)로 풀고, **Windows에는 그것이 없어** `pyproject.toml`의 설치 의존성 `tzdata`가 대신한다. 파이썬 `zoneinfo`는 OS 데이터가 없을 때만 이 패키지를 보므로 운영 이미지의 동작은 바뀌지 않는다. 새 가상환경에서 `ZoneInfoNotFoundError`가 나면 의존성을 다시 설치한다(`uv sync`).

## 화면 개발 서버

백엔드를 띄운 뒤 별도 터미널에서 실행한다.

```bash
cd frontend && npm install     # 최초 1회
npm run dev                    # http://localhost:5173
```

Vite dev 서버가 `/api`를 `http://127.0.0.1:8000`으로 프록시하므로 **백엔드가 떠 있어야 화면이 실제 데이터로 돈다.**

### 화면은 항상 실 API로 돈다

**백엔드 없이 화면만 보는 경로는 없다** (`#542`). 종전에는 `VITE_USE_API`로 고정 데이터 경로(데모 모드)를 켤 수 있었으나 폐기했다.

폐기한 이유는 두 가지다.

- **경계가 새는 사고가 반복됐다.** `#511`(항로 비교가 데모 선박에서 실패) · `#526`(고정표와 시드가 어긋나도 잡히지 않음) · `#534`(벌크선 외 3척에서 규제연도 조회 불가)가 모두 「실 API 모드인데 화면이 고정표를 읽는다」였다. `#528`에서는 저장소를 새로 clone한 환경이 데모 모드로 떠, **데모인 줄 모른 채 화면 검토가 진행됐다.**
- **데모가 덮는 범위가 이미 좁았다.** demo provider가 있는 기능은 `CII 예측`·`항로 비교`·`연간 등급 관리` 셋뿐이어서 대시보드·보고서·선박 상세·선박 관리는 아예 돌지 않았다. 「백엔드 없이 화면 검토」라는 원래 목적이 성립하지 않는 상태였다.

백엔드를 띄우는 절차는 위 「배포」 절에 있다.

### 시연 계정으로 로그인한다 (`#692`)

`bash scripts/demo_up.sh`가 만드는 계정이다. **로그인 화면을 그대로 통과한다.**

| | |
|---|---|
| 이메일 | `demo@bluelog.local` |
| 비밀번호 | `bluelog-demo-2026` |

- 데모 시드(`python -m cii_platform.db.demo_seed`)가 넣으며 **멱등**이다 — 여러 번 돌려도 늘지 않고, **사람이 고친 값을 덮지 않는다.**
- **`APP_ENV=production`에서는 만들어지지 않는다.** 고정 비밀번호를 가진 계정이 프로덕션에 있으면 그 값이 알려진 순간 누구나 들어온다.
- 도메인이 `.local`인 것은 의도다 — 실존 도메인이면 가입 확인·재설정 메일이 **남의 주소로** 나간다.
- 계정이 사라지면 `bash scripts/demo_up.sh --check`의 **4d 단계가 알려 준다.** 시연 도중에 처음 알지 않게 하는 것이 목적이다.

> **왜 이 계정이 필요한가.** 종전에는 시드가 계정을 만들지 않아 DB를 다시 만들 때마다 사람이 직접 가입해야 했다. 유일한 계정 `dev@localhost`는 **비밀번호 로그인이 의도적으로 막혀 있어**(`auth_dev.py`) 로그인 화면으로 들어갈 수 없다. 그 설계는 옳다 — 알려진 이메일로 아무나 들어오는 것을 막는다. 문제는 **그 대신 쓸 계정이 없었다**는 것이다.

로그인 화면 자체를 건너뛰려면 종전대로 브라우저 콘솔에서 아래를 실행한다. 이 길은 **로그인 화면을 통과하지 않으므로** 화면 자체를 시연할 수는 없다.

```js
await fetch('/api/v1/auth/dev-login', { method: 'POST' }); location.href = '/'
```

> `frontend/.env.local`은 gitignore 대상이다. **API 키 같은 값은 그쪽에 둔다** — `VITE_` 접두가 붙은 값은 빌드 시 번들에 그대로 인라인된다.

---

## ⚠️ 전체 테스트는 대상 DB를 파괴한다

`pytest`는 `DATABASE_URL`이 가리키는 데이터베이스에서 돈다. 그중 `tests/test_zz_roundtrip.py`가 **`alembic downgrade base`로 스키마를 통째로 드롭**한다(`DB_SCHEMA §8.1` 롤백 안전성 검증).

다시 올릴 때 되살아나는 것과 아닌 것이 갈린다.

| 데이터 | 복원 |
|---|---|
| 규정 파라미터 (Z계수·기준선·d-vector·연료 CF) | ✅ 마이그레이션이 다시 넣는다 |
| 데모 선박·항차 | ✅ 테스트가 다시 넣는다 |
| **`app_user`·`user_session`·`user_token`** | ❌ **아무도 되살리지 않는다** |
| `calculation_run`·`audit_log` 등 쌓인 것 | ❌ |

**실제로 가입 계정이 이렇게 사라졌다**(`#507` · `#689` 처리 중 `#691`로 재발). 백업이 없어 복구되지 않는다.

> ### 스키마 드롭만이 아니다 (`#691`)
>
> `#507`은 위 판정을 만들고 **`test_zz_roundtrip.py` 한 파일에만** 걸었다. 그 사이 계정·세션·토큰을 지우는 **다른 12개 파일**은 아무 제약 없이 개발 DB에 붙었고, 2026-08-23에 가입 계정이 **예고된 그대로** 사라졌다.
>
> **테스트가 뒷정리하는 것 자체는 정상이다.** 조건 없는 삭제는 한 곳도 없고, 지우는 대상은 테스트가 스스로 만든 계정뿐이다. 결함은 「지운다」가 아니라 **「어디에 붙느냐」**였다.
>
> 그래서 판정을 `conftest.py`의 DB fixture로 올렸다. **DB를 건드리는 모든 테스트**가 같은 규칙을 받으며, 앞으로 추가되는 테스트도 자동으로 보호된다.

## 로컬에서 테스트를 돌리는 법

**`cii_test`를 한 번 만들면 끝난다.** 그 뒤로는 신경 쓸 것이 없다.

```bash
# 1) 한 번만 — 테스트 전용 DB를 만들고 서버를 올린다
docker compose exec -T db sh -c 'cubrid createdb --db-volume-size=64M \
    --log-volume-size=64M -F "$CUBRID/databases" cii_test en_US.iso88591 &&
  cubrid server start cii_test'

# 2) 이후로는 이렇게 돌린다
DATABASE_URL=cubrid+pycubrid://dba:@localhost:33100/cii_test uv run --extra dev pytest
```

세 가지가 PostgreSQL 시절과 다르다 (`#1058` · `#1207`).

| | 왜 |
|---|---|
| `createdb`가 아니라 **`cubrid createdb`** | CUBRID에 `createdb`·`dropdb`·`psql`은 없다. 로케일 인자(`en_US.iso88591`)는 **필수**이며 운영 DB `cii`와 같아야 한다 |
| 포트가 5432가 아니라 **33100** | `docker-compose.yml`이 브로커를 `33100:33000`으로 낸다. 컨테이너 **안**에서는 `db:33000`이다 |
| **`--extra dev`** | `pytest`는 `pyproject.toml`의 `[dev]` extra에 있고 **`uv`는 extra를 기본으로 설치하지 않는다.** 빼면 `pytest`를 찾지 못한다 — 전환과 무관하게 원래 틀렸던 줄이다 |

> 🔴 **`docker compose down -v`는 쓰지 않는다 — 데이터가 통째로 사라진다.** CUBRID 데이터는
> 이미지의 데이터 경로에 붙은 명명 볼륨 `cubrid-data`에 있어 `down`(`-v` 없이)·재생성 뒤에도
> 남는다(#1867). ⚠️ **그 전에 만든 로컬 스택**은 데이터가 옛 익명 볼륨에 있어, 마운트가 바뀐
> 뒤 처음 `up`하면 `cii`·`cii_test`가 빈 채로 보인다 — 한 번 옮기거나(`docs/OPERATIONS.md`
> §9.2.1) **`cubrid createdb`부터 다시** 한다(위 1번). 컨테이너를 다시 올리면(`docker compose
> up -d` · `start`) — 이때도 컨테이너 진입점이 기동하는 것은
> `$CUBRID_DB`(`cii`) 하나뿐이라 `cii_test`의 서버는 내려간 채로 남으므로 아래
> 명령으로 다시 올린다.
>
> ```bash
> docker compose exec -T db cubrid server start cii_test
> ```

> 볼륨을 64M로 잡는 것은 **DB를 두 개 만들기 때문**이다. CUBRID는 공간이 모자라면 볼륨을 자동 확장하므로 작게 시작해도 된다 — `scripts/db_backup.py`의 복구본이 같은 값을 쓴다.

대상을 주지 않고 `uv run --extra dev pytest`를 치면 **DB를 쓰는 테스트가 전부 실패한다.** skip이 아니라 실패다 — skip은 조용해서 **돌지 않은 것을 돌았다고 착각할 여지**를 남기고, 이 사고의 본체가 바로 「아무 신호 없이 지나갔다」였다.

```
대상 DB 'cii'은(는) 테스트 대상이 아닙니다 (#691).
…
    docker compose exec -T db sh -c 'cubrid createdb --db-volume-size=64M \
      --log-volume-size=64M -F "$CUBRID/databases" cii_test en_US.iso88591 &&
      cubrid server start cii_test'
    DATABASE_URL=cubrid+pycubrid://dba:@localhost:33100/cii_test uv run --extra dev pytest
```

> 이 문구는 `tests/db_target.py`가 만든다. **README와 갈라지지 않게** `tests/test_db_target_guard.py`가 양쪽에서 PostgreSQL 명령·URL을 찾아 막는다 (`#1207`).

**DB를 쓰지 않는 테스트는 그대로 돈다.** 막는 것은 「DB에 쓰는 것」이지 「테스트를 돌리는 것」이 아니다. 문서 가드처럼 DB를 보지 않는 검사는 대상 지정 없이 바로 돈다.

```bash
uv run --extra dev pytest tests/test_doc_cross_refs.py
```

`cii_test`로 돌리면 종전에 skip되던 **롤백 왕복 테스트가 로컬에서도 실행된다.** 그 전까지 그 검사는 CI에서만 돌았다.

CI는 이미 `cii_test`를 쓰므로 **모든 검사가 그대로 돈다**(`.github/workflows/ci.yml`의 `cubrid` 서비스). CI의 DB 이름이 바뀌어 롤백 검사가 조용히 사라지는 것은 `tests/test_db_target_guard.py`가 막는다.

### 스위트를 겹쳐 돌리지 못한다 (`#894`)

두 실행이 같은 `cii_test`를 동시에 쓰면 서로의 행을 지우고 스키마까지 내린다. 그래서 **DB를 여는 첫 순간 실행 잠금을 잡고**, 이미 다른 실행이 쥐고 있으면 곧바로 멈춘다.

```
다른 pytest 실행이 이 테스트 DB를 쓰고 있습니다 (cii_test). 두 실행이 겹치면 …
```

**앞 실행이 끝난 뒤 다시 돌리면 된다.** 잠금은 **대상 DB마다 하나인 파일**에 `flock`으로 걸린다(`/tmp/cii-pytest-suite-<해시>.lock`) — **프로세스가 죽으면 OS가 푸므로** 강제 종료돼도 남지 않는다. DB를 쓰지 않는 검사는 겹쳐 돌려도 된다.

> ⚠️ **같은 파일 시스템의 실행끼리만 막는다.** 호스트의 pytest와 컨테이너 안의 pytest가 같은 DB를 쓰는 겹침은 잡지 못한다. 이 저장소의 로컬 실행은 호스트(WSL)에서 돌리고 CI는 잡마다 새 DB에서 한 번 도므로, 겪은 사고(`#894`)는 이 범위 안이다.

### 테스트 DB 복구

`test_zz_roundtrip.py`가 `downgrade base`와 `upgrade head` 사이에서 끊기면 DB가 **중간 리비전에 남는다.** 다음 실행은 「`alembic upgrade head` 실패 — 테스트 DB가 리비전 ○○○에 남아 있습니다」로 알린다. 테스트 DB는 버려도 되는 곳이므로 **다시 만든다.**

```bash
# 지운다 — `deletedb`는 서버가 떠 있으면 거부하므로 먼저 멈춘다
docker compose exec -T db sh -c 'cubrid server stop cii_test; cubrid deletedb cii_test'
```

그런 뒤 위 1)을 그대로 다시 실행하고 테스트를 돌린다. 첫 fixture가 `upgrade head`를 한다.

**같은 이름의 트리거가 둘 이상 생긴 경우도 같은 절차다** (`#1373` · `DB_SCHEMA §7.4` 10항). CUBRID는 중복 생성을 막지 않고, 중복이 생기면 `DROP TRIGGER`가 「없다」(-503)로 답해 **이름으로는 어느 쪽도 지울 수 없다** — `test_zz_roundtrip.py`의 중복 단언이나 마이그레이션 `upgrade`의 「지우지 못했습니다」 오류가 이 절을 가리키면 DB를 다시 만든다.

---

## 참고 문헌

- [IMO EEXI and CII FAQ](https://www.imo.org/en/mediacentre/hottopics/pages/eexi-cii-faq.aspx)
- [MEPC.352(78) — CII Guidelines (G1)](https://wwwcdn.imo.org/localresources/en/KnowledgeCentre/IndexofIMOResolutions/MEPCDocuments/MEPC.352%2878%29.pdf)
- [MEPC.353(78) — CII Reference Lines (G2)](https://wwwcdn.imo.org/localresources/en/KnowledgeCentre/IndexofIMOResolutions/MEPCDocuments/MEPC.353%2878%29.pdf)
- [MEPC.354(78) — CII Rating Guidelines (G4)](https://wwwcdn.imo.org/localresources/en/KnowledgeCentre/IndexofIMOResolutions/MEPCDocuments/MEPC.354%2878%29.pdf)
- [MEPC.400(83) — CII Reduction Factors (G3)](https://wwwcdn.imo.org/localresources/en/KnowledgeCentre/IndexofIMOResolutions/MEPCDocuments/MEPC.400%2883%29.pdf)
- [Open-Meteo Marine Weather API](https://open-meteo.com/en/docs/marine-weather-api)
- [searoute-py](https://github.com/genthalili/searoute-py) — 해상 경로망 위의 최단 경로 (Apache-2.0) · [PyPI](https://pypi.org/project/searoute/)
- [Eurostat SeaRoute](https://github.com/eurostat/searoute) — 해상 경로망 데이터의 출처 (EUPL-1.2)

---

## 변경 이력

> git 커밋 기록에서 복원했다(날짜는 커밋 기준).
>
> **2026-07-23까지가 사후 복원분이다.** 이후 항목은 변경 시점에 직접 기록하며, squash merge로 브랜치 커밋 해시가 재작성되므로 커밋 열에는 **PR 번호**를 적는다.

| 날짜 | 커밋 | 변경 요약 |
|---|---|---|
| 2026-06-13 | `c496fa6` | 저장소 최초 생성 |
| 2026-07-03 | `060beb5` | TECH_SPEC v1.1 추가에 따른 갱신 |
| 2026-07-03 | `eba6cb8` | API_SPEC v1.1 추가에 따른 갱신 |
| 2026-07-03 | `9f8a7eb` | 외부 리뷰 반영 (P0-1 capacity 규칙 분리, P0-2~5, P1) |
| 2026-07-03 | `8d48ba8` | DB_SCHEMA 완료 + 외부 리뷰 상태 반영 |
| 2026-07-03 | `efdcdbf` | TEST_PLAN v1.0 초안 추가에 따른 갱신 |
| 2026-07-03 | `f065755` | TEST_PLAN v1.1 (Oracle 리뷰 21건) 반영 |
| 2026-07-04 | `0f59999` | 외부 리뷰 P0/P1/P2 전체 반영 + AGENTS.md 추가 |
| 2026-07-04 | `bee61e9` | 문서 마감: canonical vector 고정 + 포맷 정리 |
| 2026-07-23 | `9febca6` | 서비스 레이어 아키텍처·모듈 구조 확정 (#100) |
| 2026-07-23 | `3a38d0c` | 재현성 계약 명문화 + weather 추적 컬럼 스펙 (#102) |
| 2026-07-29 | `#142` | 헤더·변경이력 표 신설 + 문서 구조 표에 DESIGN_SYSTEM·UIFLOW 2행 추가 |
| 2026-08-06 | `#180` | 문서 구조 표의 `TEST_PLAN.md` 행을 v1.3으로, `TECH_SPEC.md` 행을 v1.4로 갱신 — §1.7 정본값 생성기 계약·§1.2.1 계산 규칙 신설 반영 (#166) |
| 2026-08-07 | `#196` | 문서 구조 표 갱신 — `PRD` v3.2 · `DESIGN_SYSTEM` v1.1 (#163) |
| 2026-08-07 | `#195` | 문서 구조 표의 `TEST_PLAN.md` 행을 v1.4로 갱신 — §1.3 케이스 스키마 기호 표기 전환 반영 (#46) |
| 2026-08-07 | `#204` | 문서 구조 표에 `docs/DEMO_CHECKLIST.md` 행 추가 후 철회 — 시연 확인용 개인 문서라 저장소 밖으로 옮김. 기대값은 `demoPath.test.ts`가 고정했고, 데모 폐기(`#542`) 후에는 `apiPath.test.ts`가 같은 자리를 맡는다 |
| 2026-08-16 | `#416` | 자체 ID/PW 인증 전환 반영 — MVP 포함 목록의 「구글 OIDC」를 이메일·비밀번호로 교체 · 「배포」 절의 프로덕션 로그인 안내를 회원가입·SMTP 기준으로 정정 (#413) |
| 2026-08-15 | `#366` | **관리 중심 전환 반영.** 소개 문장·핵심 기능 표를 3계층 기준으로 교체 · MVP 포함 목록에 대시보드·선박 상세·실시간 CII·보고서 추가 · 제외 목록에서 「선대 통합 모니터링」 삭제하고 AIS 항목을 「자동 수집」으로 한정 · **마일스톤 표를 레이어 축 설명으로 교체**(마일스톤 체제 폐지) · 문서 구조 표 `PRD v4.0`·`UIFLOW v2.0` 갱신 (#349) |
| 2026-08-15 | `#374` | 문서 구조 표의 `DB_SCHEMA.md` 행을 v1.6으로 갱신 — not under way 스키마(#345) 반영, 14→16개 테이블 |
| 2026-08-15 | `#375` | 문서 구조 표의 `DB_SCHEMA.md` 행을 v1.7으로 갱신 — 운항 상태 2축·현재 위치 컬럼(#346) 반영 |
| 2026-08-15 | `#388` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 v1.2로 갱신 — §4.2 물리량 단위 표기 확정(#164) 반영 |
| 2026-08-15 | `#389` | 문서 구조 표의 `DB_SCHEMA.md` 행을 v1.11로 갱신 — §8.3.1 content_hash 산출 규칙(#154) 반영. v1.8~v1.10(#377·#376·#378) 동기화가 누락돼 있어 함께 따라잡았다 |
| 2026-08-15 | `#390` | 「배포」 절 기동 순서에서 seed 단계 삭제 — 규제 파라미터가 data migration(032)에 편입되어 `alembic upgrade head` 하나로 적재된다. 문서 구조 표 `DB_SCHEMA.md` v1.12 갱신 (#127) |
| 2026-08-15 | `#398` | 문서 구조 표의 `TEST_PLAN.md` 행을 v1.6으로 갱신 — 「181개 테스트 케이스」를 실측치로 정정. 종전 수치는 TEST_PLAN §11.1(181)과 §11.3(168)이 서로 다른 상태에서 앞엣것을 인용한 것이었다 (#394) |
| 2026-08-15 | `#406` | 문서 구조 표의 `PRD.md` 행을 v4.1로 갱신 — 보고서 절 신설(§25) 반영 (#360) |
| 2026-08-15 | `#380` | 문서 구조 표의 `PRD.md` 행을 v4.2로 갱신 — 계산식 스코프 4종·§3.3.8 실시간 CII 반영 (#358) |
| 2026-08-17 | `#453` | **문서 구조 표를 실제 버전으로 일괄 갱신** — `API_SPEC` v1.7→v1.16(9판) · `UIFLOW` v2.0→v2.3 · `TECH_SPEC` v1.4→v1.6 · `DB_SCHEMA` v1.12→v1.14 · `PRD` v4.2→v4.3 · `TEST_PLAN` v1.6→v1.7(수치도 실측 73파일·970함수·1217수집). 「배포」 절에 `#361`의 PDF 렌더링 의존성과 이미지 +195MB를 명시. **같은 드리프트가 재발하면 `tests/test_doc_version_sync.py`가 CI에서 막는다** (#445) |
| 2026-08-17 | `#455` | 문서 구조 표의 `TECH_SPEC.md` 행을 v1.7로 갱신 — §18 메일 발송 · §19 리포트 렌더링 신설 반영 (#446) |
| 2026-08-17 | `#456` | 문서 구조 표의 `API_SPEC.md` 행을 v1.17로 갱신 — `ytd.substitutions` 신설 반영 (#449) |
| 2026-08-17 | `#457` | 문서 구조 표의 `API_SPEC.md` 행을 v1.18로 갱신 — §3.6 항차 실적 입력 구현 확정 반영 (#440) |
| 2026-08-17 | `#459` | 문서 구조 표의 `DB_SCHEMA.md` 행을 v1.15로 갱신 · 「배포」 절에 데모 데이터 적재 명령 추가 — `alembic upgrade head`가 더 이상 데모 선박을 넣지 않는다 (#451) |
| 2026-08-20 | `#570` | 「실 API ↔ 데모 모드」 절을 「화면은 항상 실 API로 돈다」로 교체 · Vite 빌드 인자에서 `VITE_USE_API` 제거 — 데모 모드 폐기 |
| 2026-08-20 | `#573` | 문서 구조 표의 `AGENTS.md` 행을 v1.8로 갱신 — §6.1 이슈 유예 처리 신설 |
| 2026-08-17 | `#461` | 제목을 **BlueLog**로 바꾸고 기존 표기를 부제로 내림 · 문서 구조 표의 `PRD` v4.4 · `AGENTS` v1.6 갱신 (#460) |
| 2026-08-17 | `#469` | 문서 구조 표의 `AGENTS.md` 행을 v1.7로 갱신 — §4.6 화면 문구의 소관 신설 반영 (#468) |
| 2026-08-18 | `#505` | 문서 구조 표의 `UIFLOW.md` 행을 v2.4로 갱신 — 선대 계층 2화면 신설 반영 (#505) |
| 2026-08-18 | `#463` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 v2.1로 갱신 — 등급 3색 체계·다크 모드·토큰 접두어 변경 반영 (#463) |
| 2026-08-19 | `#549` | 「개발 스택」 절 신설 — 의존성이 바뀌면 dev 이미지를 다시 구워야 한다는 경고 추가. 종전에는 prod에만 같은 경고가 있었다 (#523) |
| 2026-08-21 | `#601` | 문서 구조 표의 `AGENTS.md` 행을 v1.9로 갱신 — §7 PR 제목 형식 조항 신설 반영 (#600) |
| 2026-08-21 | `#604` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 v2.2로 · `UIFLOW.md` 행을 v2.5로 갱신 — 존재한 적 없는 `UIFLOW` 절 참조 7종 정리 · `UIFLOW` 하위 절 번호 부여 · `DESIGN_SYSTEM §8.1` 신뢰도 배지 표시 임계 신설 (#583) |
| 2026-08-21 | `#606` | 문서 구조 표의 `AGENTS.md` 행을 v1.10으로 갱신 — §4.7 절·화면 참조 표기 신설 반영 (#602) |
| 2026-08-21 | `#621` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 v2.3으로 갱신 — §4.2 자릿수 표에 일수(0자리)·평균 속력(1자리) 신설 (#592) |
| 2026-08-22 | `#643` | 문서 구조 표의 `TEST_PLAN` 수치를 실측으로 갱신 — **89파일·1172함수·1443수집(08-19)** 이 사흘 낡아 있었다. `TEST_PLAN` 자신은 갱신됐는데 이 표만 뒤처졌고, `test_doc_version_sync`는 **버전만 보고 수치는 보지 않는다.** 헤더 최종 수정일도 `2026-08-15` → **`2026-08-22`** 로 맞췄다 (#641) |
| 2026-08-22 | `#644` | 문서 구조 표의 `TEST_PLAN` 수치를 갱신 — **1230함수·1509수집 → 1236함수·1515수집**. 리포트 표시 문구 동기화 테스트 6종을 더한 분이다. 파일 수는 그대로다(기존 `test_reports.py`에 넣었다) (#631) |
| 2026-08-22 | `#647` | 문서 구조 표의 `TEST_PLAN` 수치를 갱신 — **97파일·1236함수·1515수집 → 98파일·1245함수·1524수집**. `test_docs_exposure.py` 신설분이다 (#593) |
| 2026-08-22 | `#654` | 문서 구조 표의 `TEST_PLAN` 수치를 갱신 — **1245함수·1524수집 → 1253함수·1532수집**. 항차 커서 페이지네이션 테스트 3종 신설분이며, 기재가 5 낮아 있던 것도 함께 맞췄다 (#627) |
| 2026-08-22 | `#655` | 문서 구조 표의 `TEST_PLAN` 수치를 갱신 — **1253함수·1532수집 → 1258함수·1537수집**. 공개 경로 불변식 테스트 5종 신설분이다 (#648) |
| 2026-08-22 | `#656` | 문서 구조 표의 `TEST_PLAN` 수치를 갱신 — **1258함수·1537수집 → 1261함수·1540수집**. 공용 분당 카운터 격리 테스트 3종 신설분이다 (#651) |
| 2026-08-22 | `#657` | 문서 구조 표의 `TEST_PLAN` 수치를 갱신 — **1261함수·1540수집 → 1265함수·1544수집**. `§14.2` 함수 수를 검사하는 가드를 켜자 **16개 파일이 어긋나 있었다** (#652) |
| 2026-08-22 | `#658` | 문서 구조 표의 `TEST_PLAN` 수치를 갱신 — **1265함수·1544수집 → 1268함수·1547수집**. 리포트 시각 표기 테스트 3종 신설분이다 (#646) |
| 2026-08-22 | `#659` | 문서 구조 표의 `TEST_PLAN` 수치를 갱신 — **98파일·1268함수·1547수집 → 99파일·1274함수·1557수집**. `demo_up.sh` 계약 테스트 신설분이다 (#637) |
| 2026-08-22 | `#647` | 배포 절에 **프로덕션에서 OpenAPI 문서가 닫힌다**를 명시 — `/docs`·`/redoc`·`/openapi.json`이 401. 404가 아닌 이유(다른 미등록 경로와 같은 응답)를 함께 적었다 (#593) |
| 2026-08-22 | `#662` | 문서 구조 표의 `API_SPEC.md` 행을 v1.20으로, `DESIGN_SYSTEM.md` 행을 v2.4로 갱신 — 선대 응답의 CII 적용 대상 필드 2종·`CII_APPLICABILITY_UNKNOWN` 경고 신설과 §8.2 배지 규칙 신설 반영 (#653) |
| 2026-08-22 | `#667` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 v2.5로 갱신 — §4.2 용량(DWT·GT) 자릿수·천단위 구분자 신설 반영 (#633) |
| 2026-09-10 | `#929` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 v2.6으로 갱신 — **`rlatnals4114`의 2026-09-10 확정 12건** 반영(§16 항목 1·2·3·5·8·13 종결 · §0.2 제약 6 신설 · §5 전 항목 〔확정〕/〔제안〕 표기와 `--shadow-overlay` · §12 Lucide · §15 `--brand-*`). 값·규격을 정한 것은 확정자이며 개발은 반영만 했다 (`AGENTS §7.3`) (#747 · #694) |
| 2026-09-10 | `#938` | 문서 구조 표의 `PRD.md` 행을 **v4.5**로 갱신 — `§12.3.1` 「필요 감축량(목표 역산)」 신설·`§12.7` 출력 표 행 추가 반영. `§12`가 「목표 달성 **확률**」까지만 정의해 `UIFLOW 2-10`이 요구하는 값의 정의가 정본에 없었다 (#433) |
| 2026-09-10 | `#940` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 **v2.7**로 갱신 — `§8` `BrandLogo` 항목 신설·`§7.2` 브랜드 판 반응형 규칙 추가 반영. `rlatnals4114`의 확정 3-2·3-3이 **정본 어디에도 없어** 같은 질문이 다시 열릴 자리로 남아 있었다 (#934) |
| 2026-09-11 | `#947` | 문서 구조 표의 `API_SPEC.md` 행을 **v1.22**로 갱신 — §6.1 응답 예시에 `simulation_id` 추가 반영. 변경 이력·구현은 v1.15부터 이 필드를 냈는데 **예시만 빠져 있었다** (#840) |
| 2026-09-11 | `#950` | 문서 구조 표의 `PRD.md` 행을 **v4.6**, `API_SPEC.md` 행을 **v1.23**, `DB_SCHEMA.md` 행을 **v1.17**로 갱신 — §8.4 재계산 정책에 선종 변경을 추가하고 `needs_recalc` 설명 두 곳을 같은 문구로 맞췄다 (#944) |
| 2026-09-11 | `#952` | 문서 구조 표의 `API_SPEC.md` 행을 **v1.24**, `DB_SCHEMA.md` 행을 **v1.18**로 갱신 — 선박 제원의 저장 경계(`NUMERIC` 정밀도 = API 입력 경계) 기재 반영 (#860) |
| 2026-09-11 | `#953` | 문서 구조 표의 `API_SPEC.md` 행을 **v1.25**로 갱신 — YTD·연도별 이력에 `in_progress_voyage_count` 신설 반영 (#800) |
| 2026-09-11 | `#954` | 문서 구조 표의 `PRD.md` 행을 **v4.7**로 갱신 — §3.3.8 진행 중 항차의 유종별 연료 배분 규칙 신설 반영 (#885) |
| 2026-09-11 | `#958` | 문서 구조 표의 `DB_SCHEMA.md` 행을 **v1.19**로 갱신 — §8.1.2 「되돌릴 수 없는 downgrade」 신설(프로덕션 차단 · 리비전 단위 해제) (#819) |
| 2026-09-11 | `#963` | 「로컬에서 테스트를 돌리는 법」에 **스위트를 겹쳐 돌리지 못한다**(실행 잠금)와 **테스트 DB 복구** 절차 두 소절을 추가 — 겹친 실행이 서로의 데이터를 지우고 스키마를 내렸고(2026-09-09 세 번), 왕복 검사가 끊겨 DB가 중간 리비전에 남았을 때 복구 절차를 찾는 데 시간이 들었다. 실패 메시지가 이 절을 가리킨다 (#894) |
| 2026-09-11 | `#965` | 헤더 최종 수정일을 본문이 마지막으로 바뀐 날(2026-09-11)로 정정 — `2026-08-22`로 남아 있었다(`AGENTS §4.2` · `#641` 선례) (#759) |
| 2026-08-23 | `#678` | 문서 구조 표의 `API_SPEC.md` 행을 v1.21로, `TEST_PLAN.md` 행을 v1.12로 갱신 — §8.1 CSV 내보내기 컬럼 확정·§3.10 자료 내보내기 케이스 신설 반영. `TEST_PLAN` 실측 수치도 함께 맞췄다 — **세 판본 낡아 있었다**(99파일·1274함수) (#59) |
| 2026-08-23 | `#679` | 문서 구조 표의 `TEST_PLAN.md` 실측 수치 갱신 — `API_SPEC §12` ↔ 실제 라우트 대조 가드 신설분. 두 정본의 버전은 올리지 않았다(`AGENTS §4.3` 각주 보강·소규모 행 추가) (#591) |
| 2026-08-23 | `#680` | 문서 구조 표의 `TEST_PLAN.md` 실측 수치 갱신 — 연료 표시 문구 동기화 가드 신설분. 정본 버전은 올리지 않았다(표시 문구는 정본 개정 대상이 아니다 · `AGENTS §4.6`) (#598) |
| 2026-08-23 | `#682` | 문서 구조 표의 `TEST_PLAN.md` 실측 수치 갱신 — 이슈 매트릭스 집계 가드 신설분 (#93) |
| 2026-08-23 | `#683` | 문서 구조 표의 `TEST_PLAN.md` 실측 수치 갱신 — 응답 계약 가드 신설분. `API_SPEC` 버전은 올리지 않았다(`AGENTS §4.3` 각주 보강) (#559) |
| 2026-08-23 | `#684` | 문서 구조 표의 `TECH_SPEC.md` 행을 v1.8로, `DB_SCHEMA.md` 행을 v1.16으로 갱신 — 시뮬레이션 스냅샷의 선박 제원·기능③ `input_hash` 필드 목록 신설 반영 (#493) |
| 2026-08-23 | `#685` | 문서 구조 표의 `TEST_PLAN.md` 실측 수치 갱신 — 데모 제원·시드 어긋남 감지 신설분 (#587) |
| 2026-08-23 | `#686` | 문서 구조 표의 `TEST_PLAN.md` 실측 수치 갱신 — §5.1 응답 예시 동기화 가드 신설분 (#151) |
| 2026-08-23 | `#687` | 문서 구조 표의 `UIFLOW.md` 행을 v2.6으로 갱신 — `2-10 함대 감축 계획`·`2-11 데이터 점검`을 **1차 심사 범위 밖**으로 판정하고 `PRD §5.2` 제외 범위에 등재한 것을 반영. `PRD`는 각주 신설이라 버전을 올리지 않았다(`AGENTS §4.3`) (#513) |
| 2026-08-23 | `#695` | 문서 구조 표의 `TEST_PLAN` 수치를 갱신 — **105파일·1378함수·1682수집 → 106파일·1395함수·1699수집**. 폰트 부재 시 PDF 거부 테스트 12종 신설분(`test_reports.py` +4 · `test_health.py` +5 · `test_demo_up_script.py` +3)이다. ⚠️ **기재가 이미 1파일·5함수 낮아 있었다** — `TEST_PLAN §14`는 106파일·1383함수로 갱신돼 있었는데 이 표만 뒤처졌다. `test_doc_version_sync`는 **버전만 보고 수치는 보지 않으므로**(`#641`이 같은 드리프트를 겪었다) 함께 맞췄다. 「배포」 절의 폰트 문구도 정정했다 — 폰트를 빼면 tofu가 나가는 것이 아니라 **PDF 요청이 500으로 거부된다** (#689) |
| 2026-08-23 | `#696` | **「전체 테스트는 대상 DB를 파괴한다」 절을 확장하고 「로컬에서 테스트를 돌리는 법」을 신설.** 종전 서술은 위험을 **스키마 드롭 하나**로만 적었는데, 실제로 계정을 지운 것은 그 파일이 아니라 **가드가 안 걸린 12개 파일**이었다. 「개발 DB를 가리키면 여섯 개가 skip된다」는 문장도 더 이상 사실이 아니다 — 이제 **DB를 쓰는 테스트가 실패한다**(skip은 조용해서 돌았다고 착각할 여지를 남긴다). `cii_test`를 한 번 만들면 끝이라는 것과, 그러면 **롤백 6건이 로컬에서도 돈다**는 것을 함께 적었다. 문서 구조 표 수치도 갱신 — `#689` 머지분 위에서 **106파일·1402함수·1708수집** (#691) |
| 2026-08-23 | `#697` | **「시연 계정으로 로그인한다」 절 신설.** 종전에는 로그인 방법으로 **브라우저 콘솔에 `dev-login`을 붙여넣는 길만** 적혀 있었다 — 그 길은 로그인 화면을 통과하지 않아 화면 자체를 시연할 수 없고, 개발자가 아닌 팀원은 쓰기 어렵다. 계정·비밀번호와 함께 **왜 `dev@localhost`로 대신할 수 없는지**(비밀번호 로그인이 의도적으로 막혀 있고 그 설계가 옳다) · **프로덕션에서는 만들어지지 않는다**는 것 · 도메인이 `.local`인 이유(실존 도메인이면 메일이 남의 주소로 나간다)를 함께 적었다. 문서 구조 표 수치도 갱신 — `#689`·`#691` 머지분 위에서 **107파일·1418함수·1727수집** (#692) |
| 2026-08-23 | `#698` | **「배포」 절에 「시연 경로도 `.env`를 읽는다」 각주 신설.** 세 기동 경로 중 compose와 `uvicorn --env-file`만 `.env`를 읽고 **`scripts/demo_up.sh`만 빠져 있었다** — 그래서 8/17부터 `.env`에 있던 `MAIL_BACKEND=smtp`가 서버에 닿지 않아 **회원가입은 201인데 인증 메일이 오지 않았다.** 세 가지를 함께 적었다: `.env`가 없어도 기동한다는 것(gitignore 대상이라 새 클론에는 없다) · `DATABASE_URL`은 스크립트 값이 이긴다는 것(`load_dotenv(override=False)`) · **셸이 `source`하지 않는 이유**(`MAIL_FROM=BlueLog <...>`의 `<`·`>`가 리다이렉션으로 해석돼 구문 오류가 난다). 문서 구조 표 수치도 갱신 — `#689`·`#691`·`#692` 머지분 위에서 **107파일·1426함수·1732수집** (#693) |
| 2026-08-24 | `#714` | 문서 구조 표의 `UIFLOW.md` 행을 v2.7로 갱신 — `§2.2.1 사이드바 순서`를 신설하고 순서를 계층 기준에서 **작업 흐름 기준**으로 바꾼 것을 반영 (#712) |
| 2026-09-11 | `#972` | 문서 구조 표의 `TEST_PLAN` 행에서 수치(107파일·1426함수·1732수집 · 08-23)를 빼고 **`TEST_PLAN §14.2` 합계를 가리키게** 했다 — 이 변경 이력에서 그 수치를 손으로 고친 행만 **16개**이고(`#445`·`#641`·`#631`·`#692`·`#693` 등) 그때마다 다시 낡았다. 수치를 다시 적으면 `tests/test_testplan_sync.py`가 실패한다 (#830) |
| 2026-09-11 | `#970` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 **v2.8**로 갱신 — **`rlatnals4114`의 2026-09-11 확정** 반영(`§5` 〔확정〕/〔제안〕 정의 · 오버레이 두 값과 「그림자 + 테두리」 규정 · `§8` 슬라이더 · `§8.3` 등급 전이 표기 신설 · `§2.1`·`§15` 정정). 값·규격을 정한 것은 확정자이며 개발은 반영만 했다 (`AGENTS §7.3`) |
| 2026-09-11 | `#971` | 문서 구조 표의 `PRD.md` 행을 **v4.8**로 갱신 — §6.4 「상태 문구」 신설(**`rlatnals4114`의 2026-09-11 확정 B·C**). 에러 · 로딩 · 빈 상태의 기본 문구와 패턴을 정본에 등재했다 (#931) |
| 2026-09-11 | `#978` | 문서 구조 표의 `TECH_SPEC.md` 행을 **v1.9**로 갱신 — §10.3 「NumPy 업그레이드 절차와 재현성의 한계」 신설(#833 · #106) |
| 2026-09-11 | `#981` | 「배포」 절 1단계에 **가입 게이트 설정**(`SIGNUP_ALLOWED_DOMAINS` 또는 `SIGNUP_INVITE_CODE`) 안내 추가 — 프로덕션에서 둘 다 없으면 앱이 기동하지 않는다(사내 도구로 확정 · `API_SPEC §1.2` 「가입 제한」) (#808) |
| 2026-09-11 | `#983` | 문서 구조 표의 `API_SPEC.md` 행을 **v1.26**으로 갱신 — §2.15 샘플 선박 목록 조회 신설 반영 (#982) |
| 2026-09-12 | `#994` | 「배포」 절에 **「백업·복구」 소절 신설** — `scripts/db_backup.py`(백업 · 복구 리허설 · 교체), 하루 한 번 주기, 같은 호스트 보관의 한계(`#788`), 되돌릴 수 없는 downgrade 전 백업 의무(`DB_SCHEMA §8.1.2`) (#827) |
| 2026-09-12 | `#1004` | 문서 구조 표의 `API_SPEC.md` 행을 **v1.27**로 갱신 — §3.8 샘플 항만 목록 · §3.9 좌표 기반 추정 거리 신설 반영 (#760) |
| 2026-09-12 | `#1013` 잔여 | 「배포」 절에 **「배포 전 점검 — 계정」 소절 신설** — 가입 게이트는 앞으로의 가입만 막으므로 게이트 이전 계정이 남을 수 있다. `app_user` 목록을 확인하는 명령과, 모르는 주소가 있을 때 멈추는 규칙을 적었다. 지우는 판단을 문서가 대신하지 않는다 — 계산 이력은 `DB_SCHEMA §7.3` immutable 가드가 삭제를 막는다. `#808` 체크리스트 「기존 계정 외에 가입된 계정이 없는지 배포 전 확인 절차를 둔다」의 이행이다 (#808) |
| 2026-09-12 | `#1014` | 문서 구조 표의 `TEST_PLAN.md` 행을 **v1.13**으로 갱신 — §3.11 「요청 캐시」 절 신설(`AGENTS §4.3`). 선대 요약이 요청 하나에서 같은 규제 파라미터를 다시 읽던 것을 없앤 건이다 (#989) |
| 2026-09-12 | `#1018` | 문서 구조 표의 `API_SPEC.md` 행을 **v1.28**로 갱신 — §3.10 「항만명 좌표 조회」 절 신설(`AGENTS §4.3`). 목록 밖 항만의 좌표를 이름으로 찾는 경로다 (#768) |
| 2026-09-12 | `#1018` | 문서 구조 표의 `DB_SCHEMA.md` 행을 **v1.20**으로 갱신 — §2.20 `port_geocode`(항만명 좌표 조회 캐시) 신설 (#768) |
| 2026-09-12 | `#1027` | 문서 구조 표의 `DB_SCHEMA.md` 행을 **v1.21**로 갱신 — §2.21 `vessel_position_snapshot`(선박 위치 이력) 신설. 위치가 덮어쓰는 한 칸이라 항적이 남지 않던 것을 연다 (#764) |
| 2026-09-12 | `#1027` | 문서 구조 표의 `TEST_PLAN.md` 행을 **v1.15**로 갱신 — §3.15 「위치 스냅샷·AIS 수집」 절 신설(`AGENTS §4.3`) (#764) |
| 2026-09-12 | `#1025` | 문서 구조 표의 `TEST_PLAN.md` 행을 **v1.14**로 갱신 — §3.14 「연도별 CII 이력의 연료축」 절 신설(`AGENTS §4.3`). `PRD §21` 「통계 분석」 세 축 중 연료축을 연 건이다 (#769) |
| 2026-09-12 | `#1029` | 문서 구조 표의 `DB_SCHEMA.md` 행을 **v1.22**로 갱신 — §4.2 파티셔닝·§9.2 다중 회사의 **착수 조건**을 숫자로 신설 (#775) |
| 2026-09-12 | `#1028` | 문서 구조 표의 `UIFLOW.md` 행을 **v2.8**로 갱신 — `2-4 대시보드`에 선박 위치 지도 신설(PMTiles 로컬 자산 · 개략도 폴백) (#763) |
| 2026-09-12 | `#1028` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 **v2.9**로 갱신 — §9.5 「지도 위 등급 표시」 신설 (#763) |
| 2026-09-12 | `#1028` | 문서 구조 표의 `TEST_PLAN.md` 행을 **v1.16**으로 갱신 — §3.16 「선대 요약의 항로 좌표」 절 신설 (#763) |
| 2026-09-13 | `#1032` | 문서 구조 표의 `TEST_PLAN.md` 행을 **v1.17**로 갱신 — §3.17 「챗봇 가드·대화 보존」 절 신설(`AGENTS §4.3`) (#120) |
| 2026-09-13 | `#1033` | 문서 구조 표의 `API_SPEC.md` 행을 **v1.29**, `TEST_PLAN.md` 행을 **v1.18**로 갱신 — `API_SPEC §15` Chat API 신설과 `TEST_PLAN §3.18` 신설 반영 (#121) |
| 2026-09-13 | `#1034` | 문서 구조 표의 `UIFLOW.md` 행을 **v2.9**로 갱신 — `2-7 AI 어시스턴트` 주요 UI 신설 반영 (#121) |
| 2026-09-13 | `#1035` | 문서 구조 표의 `TEST_PLAN.md` 행을 **v1.19**로 갱신 — §3.19 「챗봇 용어 풀이 ↔ 정본」 절 신설 (#123) |
| 2026-09-13 | `#1036` | 문서 구조 표의 `TEST_PLAN.md` 행을 **v1.20**으로 갱신 — §3.20 「두 규정 표의 선종 집합」 절 신설 (#834) |
| 2026-09-13 | `#1037` | 「만료 행 정리」 절 신설 — `scripts/purge_expired.py`(`#827` ⑶). `user_session`·`user_token`·`chat_session`이 단조 증가하고 있었다 (#827) |
| 2026-09-13 | `#1037` | 문서 구조 표의 `TEST_PLAN.md` 행을 **v1.21**로 갱신 — §3.21 「만료 행 정리 스크립트」 절 신설 (#827) |
| 2026-09-13 | `#1045` | 문서 구조 표의 `TEST_PLAN.md` 행을 **v1.22**로 갱신 — §3.22 「연료 CF 표 ↔ 시드」 절 신설 (#773) |
| 2026-09-13 | `#1056` | 문서 구조 표의 `PRD.md` 행을 **v4.9**, `DB_SCHEMA.md` 행을 **v1.23**으로 갱신 — `PRD §12.2.1` 「실적 보정계수」 신설 · `annual_simulation_run.apply_feedback_factor` 컬럼(마이그레이션 042) (#363) |
| 2026-09-13 | `#1057` | 문서 구조 표의 `PRD.md` 행을 **v4.10**, `API_SPEC.md` 행을 **v1.30**, `UIFLOW.md` 행을 **v2.10**으로 갱신 — `PRD §17.4` 데이터 점검 판정 · `API_SPEC §2.16` 신설 · `UIFLOW 2-11` 범위 안으로 (#513) |
| 2026-09-13 | `#1065` | 문서 구조 표의 `PRD.md` 행을 **v4.11**, `API_SPEC.md` 행을 **v1.31**, `DB_SCHEMA.md` 행을 **v1.24**로 갱신 — `PRD §12.3.2` 함대 감축 계획 계산 · `API_SPEC §2.17` · `fleet_reduction_plan` 테이블 (#513) |
| 2026-09-13 | `#1066` | 문서 구조 표의 `PRD.md` 행을 **v4.12**, `UIFLOW.md` 행을 **v2.11**로 갱신 — `2-10 함대 감축 계획` 범위 안 · `PRD §6.3` 결정론 안내 문구 (#513) |
| 2026-09-15 | `#1123` | 문서 구조 표의 `PRD.md` 행을 **v4.13**, `API_SPEC.md` 행을 **v1.32**, `DB_SCHEMA.md` 행을 **v1.25**, `UIFLOW.md` 행을 **v2.12**로 갱신 — 역할 2종(사무직·현장직) 도입. 「배포」 절 1단계에 **최초 사무직 설정**(`INITIAL_OFFICE_EMAILS`) 안내와 배포 점검에 역할 확인 행 추가 — 프로덕션에서 비어 있으면 앱이 기동하지 않는다(`API_SPEC §1.2` 「최초 사무직」). ⚠️ `.env.example`은 이 PR에서 고치지 못했다(도구 권한) — `INITIAL_OFFICE_EMAILS` 행을 손으로 추가할 것 (#672) |
| 2026-09-15 | `#1160` | 문서 구조 표의 `API_SPEC.md` 행을 **v1.33**, `TEST_PLAN.md` 행을 **v1.25**, `DB_SCHEMA.md` 행을 **v1.26**로 갱신 · 배포 확인 절 3곳 정정 — **개발 편의 표면 셋(`dev-login` · OpenAPI 문서 · 시연 계정 시드)이 `staging`에서도 닫히게** 판정을 좁혔다. 종전 판정 `not is_production()`은 허용값 넷 중 셋에서 열렸고, `#524` 때문에 **SMTP 준비 전 배포는 `staging`이 정상 경로**라 그 조합이 실제로 자주 온다. 2026-09-15 OCI 배포에서 `dev-login`·`/docs`가 200을 냈다 (#1058) |
| 2026-09-16 | `#1160` | 문서 구조 표의 `DB_SCHEMA.md` 행을 **v1.27**로 갱신하고 엔진 표기를 **CUBRID 11.4.6**으로 정정 — 종전 표는 아직 `PostgreSQL 16`이었다. 「백업·복구」 절을 `cubrid unloaddb`/`loaddb` 기준으로 다시 씀(덤프는 네 파일을 묶은 tar이고 확장자만 `.dump`다 · **CUBRID의 DB 이름은 17자를 넘을 수 없다** · 교체는 `renamedb`이고 그 전에 `server stop`이 필요하다) · 기동 순서·계정 점검의 `POSTGRES_*`·`psql`을 `CUBRID_*`·`csql`로 정정 (#1058) |
| 2026-09-18 | `#1214` | **문서 동기화 부채 일괄 정정 (5이슈).** ⑴ **핵심 기능·MVP 표를 `PRD §5.1`(09-13 개정)에 맞춤** — 함대 감축 계획·데이터 점검·실적 보정계수·AI 어시스턴트(실험) 행 추가, 제외 목록의 「지도 기반 항로 렌더링」 삭제(`PRD §5.2` 범위 안 개정 · #763). ⑵ 문서 구조 표 5행 갱신 — `PRD` v4.14 · `TECH_SPEC` v1.10 · `DB_SCHEMA` v1.28(**20개 → 25개 테이블**, chat 2개 등재 #1080) · `TEST_PLAN` v1.26 · `UIFLOW` v2.13. ⑶ 헤더 최종 수정일 09-11 → 09-17(#1081 ⑼ — 본문 커밋일 09-16보다 5일 낡아 있었다) (#1081 ⑴⑵⑶⑼) |
| 2026-09-18 | `#1225` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 v2.12로 갱신 — `§14` 「비활성 컨트롤은 「왜」를 함께 낸다」 확정(`disabled` 유지 + `aria-describedby`로 사유를 잇는다) · `§16` 항목 20(비활성 컨트롤을 초점에 남길지) 신설 · 「등급 없음」 배지 테두리를 등급 축에서 중립 경계로 정정 (#1170) |
| 2026-09-18 | `#1226` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 v2.13으로 갱신 — `§12`가 지시하던 `strokeWidth={1.5}` 하드코딩을 걷고 아이콘 규격값의 출처를 생성 토큰으로 일원화 · `§15` 네이밍 목록에 `--icon-*` 추가 (#1174) |
| 2026-09-18 | `#1227` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 v2.14로 갱신 — `§14`에 `1.4.11`(비텍스트 3:1)의 적용 갈래 넷 확정 · 아웃라인 컨트롤 18곳을 `--color-border-control`로 이관 (#1202) |
| 2026-09-18 | `#1252` | 소개 문단 아래에 **단일 조직 배포 전제** 한 줄 신설 — 다중 선사 공동 사용 불가(인스턴스 분리로 대응)를 처음 여는 사람이 30초 안에 알게 한다. 심사에서 반드시 나올 질문에 대한 포지셔닝 명시 (#1248) |
| 2026-09-19 | `#1291` | **`#672`가 남긴 유예를 닫는다** (`AGENTS §6.1`) — 그 PR은 「`.env.example`은 도구 권한으로 고치지 못했다, `INITIAL_OFFICE_EMAILS` 행을 손으로 추가할 것」이라고 적어 두었으나 그 손작업은 일어나지 않았고, 이를 잡아야 할 `tests/test_compose_env_wiring.py::test_env_example_documents_every_variable_the_app_reads`도 정규식이 리터럴 인자만 봐서 침묵했다(`env.get(ENV_NAME)`처럼 상수를 경유한 읽기는 못 봤다) — 가드가 초록불인 채 비어 있었다. `.env.example`·`.env.app.example` 둘 다에 `INITIAL_OFFICE_EMAILS` 행을 추가하고, 그 가드가 상수 경유 읽기도 잡도록 넓혔다. 「배포」 절 1단계 안내와 「배포 전 점검 — 계정」에 **`staging`에는 이 값이 비어 있어도 기동을 막는 가드가 없다**는 사실을 덧붙였다 — `production`과 달리 조용히 통과해 첫 사용자가 리포트를 열 때에야 사무직 0명이 드러난다. ⚠️ **본보기만 고쳤다면 배포는 그대로 고장 난 채였다** — OCI 분리 토폴로지가 쓰는 `docker-compose.prod.app.yml`의 `backend`에는 `env_file:`이 없고 `environment:` 목록만 주입되는데 그 목록에 이 키가 **없어서**, `.env`에 채워도 앱은 빈 값을 봤다(`#508`이 `MAIL_BACKEND`에서 겪은 함정과 같다). 그 키를 넣고, **본보기가 적는 값이 compose에서 실제로 쓰이는지** 보는 검사(`test_oci_app_compose_uses_every_variable_its_env_example_declares`)를 새로 들였다 — 이 파일을 보는 검사가 그동안 하나도 없었다 (#1290) |
| 2026-09-19 | `#1308` | 문서 구조 표의 `PRD.md`(v4.16) · `API_SPEC.md`(v1.38) · `DB_SCHEMA.md`(v1.31) · `UIFLOW.md`(v2.14) 행을 갱신 — 관리자(`ADMIN`)를 더해 역할 3종으로, 계정 관리 2경로를 사무직에서 관리자로 뗐다. 배포 절의 최초 권한 변수를 `INITIAL_OFFICE_EMAILS` → **`INITIAL_ADMIN_EMAILS`**로 고쳤다(옛 이름이 남아 있으면 기동 거부) — 과거 변경 이력 행은 기록이라 그대로 둔다 (#1301) |
| 2026-09-20 | `#1311` | 문서 구조 표의 `TECH_SPEC.md` 행을 v1.12로 갱신 — §5.2.1.2 기능③ `parameters_used` 스키마 v1·v2 신설 (#1306) |
| 2026-09-20 | `#1318` | 문서 구조 표의 `API_SPEC.md` 행을 v1.40 · `TECH_SPEC.md` 행을 v1.13으로 갱신 — §8.1·§8.5 CSV 수식 주입 방어의 범위를 「사용자 입력을 반출하는 셀과 라벨」로 좁히고 수치 열은 숫자로 직렬화 (#1247) |
| 2026-09-20 | `#1320` | 문서 구조 표의 `TECH_SPEC.md` 행을 v1.14로 갱신 — §7.1·§7.3 기상 조회 계층을 구현에 맞춤(외부 조회 먼저·실패 시에만 `weather_snapshot` 캐시 · `WeatherProvider(Protocol)` `fetch` 하나 · `source` 값 `open_meteo_marine+forecast` 추가). `DB_SCHEMA §2.13` 값 목록 행도 함께 맞췄다(버전 유지) (#968) |
| 2026-09-20 | `#1360` | **「지도 자산」 절 정정 — 사실 정정이며 배포 방침 변경이 아니다.** `#985`(2026-09-18)가 항만 43곳의 깊은 층(z7–z10)을 걷어내고 전 세계 z0–z5(약 26 MB)로 좁혀 **저장소에 커밋했는데**, 이 절이 여전히 「`.gitignore`가 막아 두었다 · 약 92 MB · z0–z6+z7–z10」이라는 종전 구성을 안내하고 있었다. `git ls-files`로 커밋 여부를 다시 확인하고, 절을 「받는다」에서 「평소엔 손댈 일 없다」로 고쳤다 — 정확한 수치는 `scripts/fetch_basemap.sh` 머리말을, 확대 상한은 `basemap.ts`의 `MAX_ZOOM`을 가리키게 해 값이 다시 벌어지지 않게 했다. `AGENTS §4.3` 「오기·값 정정」이라 버전은 올리지 않는다 (#1340) |
| 2026-09-20 | `#1304` | **`#1058` CUBRID 전환이 남긴 자국을 지운다** (`#1207` · `#1305`) — 「로컬에서 테스트를 돌리는 법」이 `createdb -U cii`·`postgresql+asyncpg://…:5432`를 그대로 내밀어 **적힌 대로 하면 실패**했다. `cubrid createdb … en_US.iso88591` + `cubrid server start`·브로커 포트 33100으로 옮기고, `docker compose down` 뒤 서버를 다시 올려야 한다는 것(진입점이 기동하는 것은 `$CUBRID_DB` 하나뿐)을 함께 적었다. 세 번째 줄은 **전환과 무관하게 원래 틀려 있었다** — `pytest`는 `[dev]` extra인데 `uv`는 extra를 기본으로 설치하지 않으므로 `uv run --extra dev pytest`여야 한다. 같은 문구를 만드는 `tests/db_target.py`도 함께 옮겼고(README가 그것을 그대로 인용한다), 재발은 `test_the_way_out_does_not_tell_people_to_run_postgresql_commands`가 **양쪽에서** 막는다. 함께 `DATABASE_URL` 표기를 **`cubrid+pycubrid://`로 통일**했다 — `aiopycubrid`는 배포본이 아니라 `sqlalchemy-cubrid`가 싣는 async 방언 이름이고 DBAPI는 `pycubrid` 하나다(`entry_points` 직접 확인). ⚠️ **엔진이 받는 값은 그대로 async 방언이다** — `normalize_to_async()`가 `cubrid+` 접두를 전부 async로 바꾸며, 동기 엔진으로 바꾸는 작업이 아니다 (#1305) |
| 2026-09-20 | `#1377` | **「스위트를 겹쳐 돌리지 못한다」 절의 잠금 설명 정정.** 「잠금은 **연결에** 걸려 있어」로 적혀 있었으나 `#1250`(PR #1315)이 **호스트 파일 잠금**(`fcntl.flock` · `/tmp/cii-pytest-suite-<해시>.lock`)으로 바꿨다 — `#1058` CUBRID 전환에서 PostgreSQL advisory lock이 사라져 `_hold_suite_lock()`이 no-op이던 것을 되살린 것이다. **뒤 문장(「강제 종료돼도 남지 않는다」)은 지금도 참이므로 그대로 두었다** — `flock`은 프로세스가 죽으면 OS가 푼다. 틀린 것은 **어디에 걸리는가**뿐이었다. 함께 `tests/conftest.py:295-297`이 적어 둔 한계(**같은 파일 시스템의 실행끼리만 막는다** — 호스트 pytest ↔ 컨테이너 안 pytest는 잡지 못한다)를 인용블록으로 넣었다. `AGENTS §4.3`상 오기 정정이라 버전은 올리지 않는다 (#1374) |
| 2026-09-20 | `#1317` | 문서 구조 표의 `DB_SCHEMA.md` 행을 **v1.32**로 갱신 — §2.1 `vessel.call_sign VARCHAR(7)` 추가(마이그레이션 058 · `#1197` A단계) (`#1779` — 이 PR이 README 표를 고치면서 행을 싣지 않아 사후에 채운다) |
| 2026-09-20 | `#1319` | 문서 구조 표의 `DB_SCHEMA.md` 행을 **v1.33**으로 갱신 — §2.2 `voyage.planned_distance_source VARCHAR(30)` 추가(마이그레이션 059 · `#1052` ⓷ 후속) (`#1779` — 이 PR이 README 표를 고치면서 행을 싣지 않아 사후에 채운다) |
| 2026-09-20 | `#1362` | 문서 구조 표의 `DB_SCHEMA.md` 행을 **v1.34**로 갱신 — head `059` 대조(절 일곱이 `051` 이전에 멈춰 있던 것을 맞춤) (`#1779` — 이 PR이 README 표를 고치면서 행을 싣지 않아 사후에 채운다) |
| 2026-09-21 | `#1519` | 문서 구조 표의 `UIFLOW.md` 행을 **v2.15**로 갱신 — `2-6 설정`에 「규제 기준값」 절 신설 · `SCR-006`(규제 파라미터 조회)을 post-MVP에서 범위 안으로 뒤집었다(`#1239` 결정 A — 유예 조건이던 `#673`이 09-18에 닫힘). `PRD.md`는 각주·값 정정(§6.2 `SCR-006` 「조회·수정」→「조회·개정 적재」 · §20 O-14 현행 각주)이라 버전을 올리지 않았다(`AGENTS §4.3`) (#1239 · #1516) |
| 2026-09-22 | `#1590` | 문서 구조 표의 `TECH_SPEC.md` 행을 **v1.15**로 갱신 — §1.2.1 「응답 직렬화의 절사」 절 신설(`#1349`) |
| 2026-09-22 | `#1606` | 화면 표의 데이터 점검 설명 「실적 미입력」 → 「실적 확정 전」(`#1532` — 정본 개명 미러) |
| 2026-09-22 | `#1676` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 **v2.18**로 갱신 — `§2.5 (b)` 🔒 위험도 단계별 색 · 아이콘 색 확정 |
| 2026-09-22 | `#1677` | 문서 구조 표의 `UIFLOW.md` 행을 **v2.16**으로 갱신 — 09-12~13 신설 화면의 개발 임시안 확정(`#1052`) |
| 2026-09-22 | `#1680` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 **v2.19**로 갱신 — `§14` 채움 Primary의 경계를 테두리가 맡는다(`#1296`) |
| 2026-09-22 | `#1681` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 **v2.20**으로 갱신 — `§8` 텍스트 버튼 높이 확정(`#1297`) |
| 2026-09-22 | `#1687` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 **v2.21**로 갱신 — `§4.4` 기준 시각 형식 신설(`#1527`) |
| 2026-09-22 | `#1696` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 **v2.22**로 갱신 — 재설계 공통 틀 넷(`#1690`) |
| 2026-09-23 | `#1708` | 「개발 스택」에 **시간대 데이터 — `tzdata`** 소절 (`#1664`). Windows 새 가상환경에서 `Asia/Seoul`이 풀리지 않던 원인(OS 시간대 데이터 없음)과, 운영 Linux 이미지는 OS 데이터를 그대로 쓴다는 점을 적었다 (#1664) |
| 2026-09-23 | `#1731` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 **v2.23**으로 갱신 — `§8.6` 위험도 pill의 조건(`#1728`) (`#1779` — 이 PR이 README 표를 고치면서 행을 싣지 않아 사후에 채운다) |
| 2026-09-23 | `#1734` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 v2.24로 갱신 — §14 문서 언어 경계(루트는 `ko` · 영문으로 바뀌는 자리에만 `lang="en"`) 신설 반영 (#1652) |
| 2026-09-23 | `#1758` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 **v2.25**로 갱신 — §7.1 「분할하지 않는 화면이 있다」 신설 · §8.6 감축 계획 행의 보조를 하나로(`#1756`) (`#1779` — 이 PR이 README 표를 고치면서 행을 싣지 않아 사후에 채운다) |
| 2026-09-23 | `#1764` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 **v2.26**으로 갱신 — §3에 `page`(28) 행 신설 · `body` 14 → 15(`#1763`) (`#1779` — 이 PR이 README 표를 고치면서 행을 싣지 않아 사후에 채운다) |
| 2026-09-23 | `#1773` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 **v2.27**로(§8 탭 신설) · `UIFLOW.md` 행을 **v2.17**로(`2-8` 선박 상세 「화면 구성 — 탭 넷」) 갱신(`#1772`) (`#1779` — 이 PR이 README 표를 고치면서 행을 싣지 않아 사후에 채운다) |
| 2026-09-23 | `#1743` | 문서 구조 표의 `API_SPEC.md` 행을 v1.43으로 갱신 — §1.2.1~§1.2.10 인증 요청 표 10종 신설(요청 필드 대조 가드의 `NO_TABLE_YET`을 비웠다) 반영 (#1602) |
| 2026-09-23 | `#1713` | 문서 구조 표의 `TEST_PLAN.md` 행을 **v1.28**로 — `§1.6` 「픽스처와 테스트 격리」 재작성 (#1583) |
| 2026-09-23 | `#1802` | **변경 이력에서 빠진 일곱 행을 채우고 재발 가드를 둔다** (`#1779`). 문서 구조 표를 고친 PR 일곱(`#1317` · `#1319` · `#1362` · `#1731` · `#1758` · `#1764` · `#1773`)이 이 표에 행을 싣지 않았다. `tests/test_doc_version_sync.py`는 **표의 최종 상태**만 봐서 잡지 못했다 — 표의 현재 판본마다 이 변경 이력에 그 문서·판본을 적은 행이 있는지 보는 검사를 더했다 |
| 2026-09-23 | `#1808` | 문서 구조 표의 `DB_SCHEMA.md` 행을 **v1.35**로 — §2.7 `simulation_snapshot.not_underway_json` 추가(마이그레이션 060 · 연말 예상 확정분의 이미 쓴 정박·묘박 몫) (#1803) |
| 2026-09-23 | `#1817` | 문서 구조 표의 `API_SPEC.md` 행을 **v1.44**로 — §6.5 선박별 연간 시뮬레이션 실행 목록 신설 (#1805) |
| 2026-09-23 | `#1823` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 **v2.28**로 — §9.5 「본문 전체를 차지할 때」 · 마커 선수 방향·정박·항구 · 팝오버 신설 (#1821) |
| 2026-09-23 | `#1830` | 문서 구조 표의 `API_SPEC.md` 행을 **v1.45**, `TEST_PLAN.md` 행을 **v1.29**로 — `API_SPEC §2.18` 올해 누적 CII 추이 조회 · `TEST_PLAN §4.11` 신설. 실시간 CII 화면의 누적 CII 추이(항차 경계마다 한 점)를 그릴 엔드포인트 (#1671) |
| 2026-09-24 | `#1849` | 문서 구조 표의 `API_SPEC.md` 행을 **v1.46**, `TEST_PLAN.md` 행을 **v1.30**으로 — `API_SPEC §3.11` 공개 해상 경로망 위의 바닷길 · `TEST_PLAN §3.28` 신설. 「지도 자산」 아래 **「해상 경로망 — 항로선의 출처」** 절과 참고 문헌 두 줄(`searoute-py` Apache-2.0 · Eurostat SeaRoute EUPL-1.2), 저장소 루트에 `NOTICE` 신설 (#1300) |
| 2026-09-24 | `#1854` | 「테스트 DB 복구」 절에 **같은 이름 트리거가 둘 이상인 경우도 같은 절차**라는 문단 추가 (`#1373` 체크리스트 ⑸). CUBRID는 중복 생성을 막지 않고 중복이 생기면 이름으로는 지울 수 없어(-503) 다시 만드는 수밖에 없다 — 왕복 검사의 중복 단언과 `db/trigger_ddl.replace_trigger`의 오류가 이 절을 가리킨다 (#1373) |
| 2026-09-24 | `#1848` | 문서 구조 표의 `DB_SCHEMA.md` 행을 **v1.36**, `TEST_PLAN.md` 행을 **v1.31**으로 — `DB_SCHEMA §2.1·§2.15` 활성 키 열·유니크 인덱스(마이그레이션 061) · `TEST_PLAN §5.10` 격리 수준 전제 가드 신설. 동시 중복 등록을 DB가 막고 서비스가 같은 409로 바꾼다 (#1631) |
| 2026-09-24 | `#1875` | **「`docker compose down` 뒤에는 서버를 다시 올려야 한다」 경고를 정정.** 로컬 CUBRID 데이터도 명명 볼륨이 아니라 이미지가 선언한 익명 볼륨에 있어, `down`은 `-v` 없이도 다음 `up`에서 새 익명 볼륨을 만든다(2026-09-24 실측·#1867) — 종전 문구는 `cii_test` 서버만 내려간다고 적어, 실제로는 `cii`·`cii_test` 데이터가 함께 사라지는데도 재기동만 하면 되는 것처럼 읽혔다. 데이터를 지키려면 `docker compose stop`을 쓰라고 함께 적었다. `AGENTS §4.3`상 오기 정정이라 버전은 올리지 않는다 (#1867) |
| 2026-09-25 | `#1892` | **로컬 DB 경고를 새 마운트에 맞춤** — `cubrid-data`가 이미지의 데이터 경로에 붙어(#1867) `down`(`-v` 없이)은 더 이상 데이터를 지우지 않는다. 금지 대상은 `down -v`이고, 그 전에 만든 로컬 스택은 처음 한 번 옮기거나(`OPERATIONS §9.2.1`) 다시 만든다 (#1867) |
| 2026-09-26 | `#1920` | 문서 구조 표의 `DB_SCHEMA.md` 행을 **v1.37**로 · **26개 테이블** — `DB_SCHEMA §2.25` `port_call_record`(공적 재항 기록 원본 · 마이그레이션 063) (#1197) |
| 2026-09-26 | `#1921` | 문서 구조 표의 `PRD.md` 행을 **v4.17**로 — `PRD §17.4.4` 「공적 기록과 다름」 신설(데이터 점검 다섯째 심각도) (#1197) |
| 2026-09-26 | `#1929` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 **v2.29**로 — `§9.5` 마커 팝오버 구현 실측 반영(`#1831`). **겹친 배를 묶지 않는다**(같은 항구 3척이 중심 간격 2px로 겹치고 타일이 `z6`까지라 확대해도 풀리지 않으나, 좌측 패널 행의 「지도에서 보기」가 **선박 id로** 카드를 열어 겹친 배도 전부 열린다) · 닫는 길에 **닫기 버튼 · 지도 확대** · v2.28이 적은 **[실시간 CII] 버튼 제거**(그 경로가 항차 id를 요구한다) |
| 2026-09-26 | `#1939` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 **v2.30**으로 — `§7.2` 좁은 창에서 **사이드바를 축소(64) 상태로**(기준 `1100px`) · **상단바 유틸리티는 본문 열보다 넓어지지 않는다**(`#1885`). 「접힘 동작 자체는 MVP 범위 밖」으로 둔 동안 400px에서 `scrollWidth 547` · 본문 열 **88px**였다. ⚠️ 축소 상태에서 **라벨은 지우지 말고 시각적으로만 감춘다**(아이콘이 `aria-hidden`이라 항목에 이름이 남지 않는다) |
| 2026-09-26 | `#1948` | 문서 구조 표의 `API_SPEC.md` 행을 **v1.47**(§3.12 공적 기록으로 채우기) · `DB_SCHEMA.md` 행을 **v1.38**(실제 시각 출처 열 넷 064) · `TEST_PLAN.md` 행을 **v1.32**(§3.29)로 (#1923) |
| 2026-09-27 | `#1964` | 문서 구조 표 — `DESIGN_SYSTEM` **v2.31**(`§4.4` 입력 칸도 KST 고정). 그 PR이 상태 칸과 자기 변경 이력에만 적고 이 표와 `| 버전 |` 행을 올리지 않아 뒤늦게 싣는다 (#1953) |
| 2026-09-27 | `#1969` | 문서 구조 표 — `DESIGN_SYSTEM` **v2.32**(`§3` 여덟 행이 전부 토큰 · `§8` 배지 크기는 `§3` 소유 · `§9.1` 축 라벨 = `caption` · `§15`에 `--font-*`) (#1953) |
| 2026-09-27 | `#1980` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 v2.33으로 갱신 — §2.3 Success 문자 별칭 `#2b7b50` 확정 반영 (#1653) |
| 2026-09-29 | `#2039` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 **v2.34**로 — `§9.1` 「차트는 배율을 타지 않는다」🔒 신설(뷰박스 1칸 = 1 CSS px) · `§9.2` 실적·예측 선 `2px` → **`1.5px`**. `§9`가 치수를 px로 적으면서 **단위를 말하지 않아** 1920에서 선이 `4.37px`, 축 라벨이 `26.2px`로 그려지고 있었다 (#2038) |
| 2026-09-29 | `#2059` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 **v2.35**로 — `§11`에 「행 단위로 성격이 갈리는 표」 갈음 규정을 신설하고 `[#2017]` 각주를 확정으로 바꿨다 (#2056) |
| 2026-10-01 | `#2079` | 문서 구조 표의 `PRD.md` 행을 **v4.18**로 — `§6.4` 상태 문구 표에 파일 선택 컨트롤 두 행(단추 「파일 선택」 · 고르기 전 「선택된 파일 없음」)을 신설했다. `#2049`가 브라우저 기본 영문 단추를 가리면서 문구를 화면에서 새로 정했는데 기댈 패턴이 없었다 — 코드에만 있는 문구는 다음에 같은 자리가 생길 때 갈린다(「선박을 먼저 선택해 주세요」가 네 벌로 갈려 있던 `#2048`). 문구는 `rlatnals4114`의 2026-10-01 확정이다 (#2079) |
| 2026-10-01 | `#2081` | 문서 구조 표의 `PRD.md` **v4.19** · `API_SPEC.md` **v1.48** · `DB_SCHEMA.md` **v1.39** — 프로필 이미지의 **근거 조항을 먼저 세웠다**. 이 제품의 첫 「사용자가 올린 바이트」이고(CSV 둘은 파싱하고 버린다), `UIFLOW 2-6`이 근거 조항 없는 기능을 post-MVP에 두므로 조항 없이 넣을 수 없었다. `PRD §5.1`에 SHOULD 행과 범위 여섯을 못 박은 각주 · `DB_SCHEMA §2.15`에 `avatar_image`(TEXT+base64 — 드라이버가 BLOB 왕복을 스스로 못 한다고 적었다)와 `avatar_etag` · `API_SPEC §1.2.5a`에 세 경로. 확정은 `rlatnals4114`의 2026-10-01 (#2081) |
| 2026-10-01 | `#2082` | 문서 구조 표의 `API_SPEC.md` 행을 **v1.49**로 — §1.2.5a의 413 코드를 `HTTP_ERROR`로 정정하고 §12의 「미구현」 표시를 걷었다(프로필 이미지 2단계 구현). `§1.4`가 미등록 status를 이미 덮으므로 새 오류 코드를 만들지 않는다 (#2082) |
| 2026-10-01 | `#2083` | 문서 구조 표의 `API_SPEC.md` 행을 **v1.50**으로 — `GET /auth/me`에 `has_avatar`. 바이트가 아니라 있다/없다만 싣는다(이미지는 ETag 경로가 따로 낸다). 깃발이 없으면 올리기 전이 기본 상태인 사용자들이 화면마다 404를 만든다 (#2083) |
| 2026-10-06 | `#2227` | 문서 구조 표의 `API_SPEC.md` 행을 **v1.51**로 — `GET /auth/me`에 `is_tour`(#2203). 사이드바 계정 카드가 둘러보기 계정의 역할 자리에 「관리자」 대신 「둘러보기」를 적는 근거다 |
| 2026-10-06 | `#2233` | 문서 구조 표의 `PRD.md` **v4.20**(§5.1 「알림」 MAY) · `API_SPEC.md` **v1.52**(§2.19 「알림」 신설 · `GET /fleet/notifications`) — #2204 |
| 2026-10-06 | `#2244` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 **v2.36**으로 — `§15`의 토큰 선언 블록(168줄)을 걷고 「값은 이 문서가 들고 있지 않다」를 확정으로 적었으며, `§2.2` 중립 표를 실제 토큰 이름·값으로 다시 맞췄다 (#2149) |
| 2026-10-07 | `#2265` | **진입 문서의 낡은 서술 정정** — 「`api/main.py:165-168`」 줄번호 인용을 심볼 인용으로(그 줄은 미들웨어 스택 주석이 돼 있었다). 문서 구조 표는 그대로 (#2141) |
| 2026-10-07 | `#2326` | 「만료 행 정리」 절의 crontab 한 줄을 **`ops.yml purge`**(기본 `--dry-run` · `confirm`에 `cii`)로 정정하고 주기 실행을 두지 않는 이유를 적었다 — `PRD §16.3`·`docs/OPERATIONS.md` §3.8과 같은 결정. 「crontab이 매일 돌면서도 90일 삭제가 한 번도 일어나지 않았다」는 걸려 있었는지 확인되지 않은 추정이라 가정형으로 고쳤다 (#2116) |
| 2026-10-07 | `#2331` | 배포 절의 최초 관리자 서술 두 곳 — `INITIAL_ADMIN_EMAILS`의 주소는 **이메일 인증을 마친 뒤에** 관리자가 된다(가입은 현장직). 문서 구조 표는 그대로 (#2108) |
| 2026-10-07 | `#2330` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 **v2.37**로 — 10/7 화면 개편(`§7.1` 셸 산술 · `§7.2` 계정 카드 맨 아래 · `§2.6` 보조 토큰 · `§9.5` 대시보드 지도 카드) (#2324) |
| 2026-10-08 | `#2341` | 「백업·복구」 절의 **「주기는 하루 한 번 — 호스트 crontab 한 줄」을 「주기 실행 없음 · `ops.yml backup`을 손으로」로 정정** (`#2329`). 백업 주기는 `#788` 결정(2026-09-17 「10/10까지 수동 + 시연 전날 1회」)이고 실행 경로는 같은 이슈의 2026-09-26 결정(`ops.yml`)이다 — 사람이 서버에 들어가 명령을 치는 경로가 없어 crontab을 걸 수도 없다. 「만료 행 정리」 절의 「README가 적은 crontab」은 지금 README에 그 줄이 없으므로 「그때 적어 두었던」으로 고쳤다. 같은 전제를 쓰던 `DB_SCHEMA §8.1.2` · `docs/OPERATIONS.md` 체크리스트 · `scripts/db_backup.py` 머리주석도 함께 맞췄다 (#2329) |
| 2026-10-08 | `#2367` | 문서 구조 표의 API_SPEC.md **v1.53**(§8.2 항차 CSV 번호 묶음·재업로드 규칙)으로 갱신 (#2094) |
| 2026-10-08 | `#2369` | 문서 구조 표의 TECH_SPEC.md **v1.16**(§20 보안 응답 헤더)으로 갱신 (#2111) |
| 2026-10-08 | `#2370` | 문서 구조 표의 TECH_SPEC.md **v1.17**(§16 공용 검증·라우트 예외·경계 가드)으로 갱신 (#2101) |
| 2026-10-09 | `#2375` | TEST_PLAN v1.33 · 실제 표본과 고정 기대값이 있는 Fixture 3·전체 분기 계측 정의 (#2144) |
| 2026-10-09 | `#2378` | 운영 배포 정본을 OPERATIONS v1.1로 명시 — SSH/DB stdin 인증·공개 Git 토큰 제거 (#2117) |
| 2026-10-09 | `#2384` | 문서 구조 표의 DESIGN_SYSTEM.md **v2.38**(§3 서체 Pretendard #2382) |
| 2026-10-09 | `#2385` | 문서 구조 표의 DESIGN_SYSTEM.md **v2.39**(§2.2.1 중립 단계 체계 #2383) |
| 2026-10-09 | `#2402` | 문서 구조 표의 DESIGN_SYSTEM.md **v2.40**(§7.1 본문 최대 폭 1920 하나 #2401) |
| 2026-10-14 | `#2444` | 문서 구조 표의 `API_SPEC.md` 행을 **v1.54**로 — `§15.8` `GET /chat/sessions/{session_id}/messages`(저장된 대화 다시 불러오기) 신설. 챗봇 대화가 새로고침하면 사라졌다 — 서버에 90일 남는 대화에 닿을 경로가 없었다 (#1981) |
| 2026-10-15 | `#2526` | 문서 구조 표의 `API_SPEC.md` 행을 **v1.55**로 — `§3.13` `PUT /voyages/{id}/annual-inclusion`(실적 확정 항차의 연간 반영 여부만 바꾼다) 신설 (#2420) |
| 2026-10-16 | `#2527` | 문서 구조 표의 `API_SPEC.md` 행을 **v1.56**으로 — `§15.9` 챗봇 답 즐겨찾기(별 달기·떼기·목록) 신설과 `§15.1`·`§15.8` 응답의 `message_id` (#2405) |
| 2026-10-16 | `#2528` | 변경 이력 커밋 열의 이슈 번호 90행을 그 행을 실은 PR 번호로(#2269 결정 1·3) — 매핑 `docs/changelog_remap_2269.tsv` · 삭제 검사 대신 `scripts/verify_changelog_remap.py` 대조. `§4.3`상 값 정정이라 버전은 올리지 않는다 (#2269) |
| 2026-10-18 | `#2534` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 **v2.41**로 — `§4.5` 항구 이름 표시 규정 신설(기록의 항구를 화면에 적는 규칙이 `VoyagePanel`의 주석에만 있어 정박 탭이 저장값 「BUSAN」을 그대로 보였다 · `§4.4`와 같은 갈래로 저장은 원문 · 표시는 `name_ko` · 목록 밖과 조회 실패는 저장값 그대로) (#2434) |
| 2026-10-18 | `#2535` | 문서 구조 표의 `DESIGN_SYSTEM.md` 행을 **v2.42**로 — `§4.1` 「경계값을 값 옆에 적지 않는다」 확정(3자리 고정이라 경계 양쪽 두 입력이 같은 숫자로 나오지만, 가늠은 여유율 문구(0.1% 미만)와 등급 스케일 바가, 경계값 숫자는 목표 등급 카드 풀이와 CII 상한이 이미 맡는다 · `#2352`가 미룬 결정) (#2427) |
| 2026-10-25 | `#2562` | 문서 구조 표의 `API_SPEC.md` 행을 **v1.57**(선체 상태 보정 % §2.3·§5.1), `DB_SCHEMA.md` 행을 **v1.40**(선체 상태 보정 071)으로 (`#2561`) |
| 2026-12-06 | `#2590` | 첫머리에 **목업 데모 링크**(`https://26-hp043.github.io/26_HP043/demo/`)를 더했다 — `VITE_DEMO=1` 빌드를 GitHub Pages 소개 페이지 아래 `/demo/`에 올린다(`.github/workflows/pages.yml` · `frontend/README.md` 「목업 데모」) |
