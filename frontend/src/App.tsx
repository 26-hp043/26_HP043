import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { AppShell } from './layout/AppShell'
import { ROUTER_BASENAME } from './basePath'
import { RequireAuth } from './auth/RequireAuth'
import { RequireOffice } from './auth/RequireOffice'
import {
  PASSWORD_RESET_PATH,
  SIGNUP_PATH,
  VERIFY_EMAIL_PATH,
} from './auth/session'
import { PasswordResetPage } from './pages/PasswordResetPage'
import { SignupPage } from './pages/SignupPage'
import { VerifyEmailPage } from './pages/VerifyEmailPage'
import { PrivacyPage, TermsPage } from './pages/LegalPage'
import { DEFAULT_PATH, SCREEN_BY_ID } from './screens'
import { LoginFailurePage, LoginPage } from './pages/LoginPage'
import { MainboardPage } from './pages/MainboardPage'
import { VesselRegistrationPage } from './pages/VesselRegistrationPage'
import { VesselManagementPage } from './pages/VesselManagementPage'
import { VesselDetailPage } from './pages/VesselDetailPage'
import { RealtimeCiiPage } from './pages/RealtimeCiiPage'
import { CiiForecastPage } from './pages/CiiForecastPage'
import { RouteComparisonPage } from './pages/RouteComparisonPage'
import { AnnualGradePage } from './pages/AnnualGradePage'
import { DataQualityPage } from './pages/DataQualityPage'
import { FleetReductionPage } from './pages/FleetReductionPage'
import { ReportsPage } from './pages/ReportsPage'
import { SettingsPage } from './pages/SettingsPage'

/**
 * `UIFLOW.md` v2.0 §0·§1·§2의 화면을 라우트로 연결한다.
 *
 * 경로 문자열은 `screens.ts`가 정본이며 여기서 다시 적지 않는다.
 * 화면 ID로 조회하므로 사이드바 순서(`NAV_ORDER`)가 바뀌어도 연결이 어긋나지 않는다.
 *
 * **로그인 계열(§0)은 셸 밖**에 둔다 — 사이드바·상단바가 없는 전체 화면이며,
 * 가드로 보호하면 로그인으로 돌아가는 무한 루프가 된다. 그 외 모든 화면은
 * `RequireAuth`로 감싼다(#278). 가드는 **항상** 적용된다 — 종전 demo 모드의 우회는
 * `#542`가 데모 모드를 폐기하면서 없어졌다(`#1660`).
 *
 * **3계층 드릴다운(#348)** — `/vessels/:vesselId`(선박 상세, 2-8)과
 * `/vessels/:vesselId/voyages/:voyageId`(실시간 CII, 2-9)은 경로 파라미터를
 * 쓴다. 종전 `/fleet`(선대 모니터링)은 대시보드로 통합됐으므로 리다이렉트로
 * 남겨 북마크 호환만 유지한다.
 */
export default function App() {
  return (
    <BrowserRouter basename={ROUTER_BASENAME}>
      <Routes>
        {/*
          UIFLOW v2.1 §0 — 인증 화면(셸 밖·가드 밖).
          비밀번호 재설정·이메일 인증은 **메일 링크로 진입**하므로 세션이 없다.
        */}
        <Route path={SCREEN_BY_ID.LOGIN.path} element={<LoginPage />} />
        <Route path={SCREEN_BY_ID.LOGIN_FAILURE.path} element={<LoginFailurePage />} />
        <Route path={SIGNUP_PATH} element={<SignupPage />} />
        <Route path={PASSWORD_RESET_PATH} element={<PasswordResetPage />} />
        <Route path={VERIFY_EMAIL_PATH} element={<VerifyEmailPage />} />
        {/* 0-5 · 0-6 — 가입 전에 읽어야 하므로 공개 경로다 */}
        <Route path={SCREEN_BY_ID.TERMS.path} element={<TermsPage />} />
        <Route path={SCREEN_BY_ID.PRIVACY.path} element={<PrivacyPage />} />

        <Route
          element={
            <RequireAuth>
              <AppShell />
            </RequireAuth>
          }
        >
          <Route index element={<Navigate to={DEFAULT_PATH} replace />} />

          {/* [선대] 2-4 대시보드 — 종전 1-3 메인보드·/fleet과 통합(#344) */}
          <Route path={SCREEN_BY_ID.MAINBOARD.path} element={<MainboardPage />} />
          <Route
            path="/fleet"
            element={<Navigate to={SCREEN_BY_ID.MAINBOARD.path} replace />}
          />
          {/* [선박·항차] 계층 드릴다운(#348) */}
          <Route
            path={SCREEN_BY_ID.VESSEL_DETAIL.path}
            element={<VesselDetailPage />}
          />
          <Route
            path={SCREEN_BY_ID.REALTIME_CII.path}
            element={<RealtimeCiiPage />}
          />
          {/*
            사무직 전용 화면 3종 (`UIFLOW §2.2` 역할 열 · #672) — `RequireOffice`가 현장직에게
            안내를 보인다. 목록은 `screens.ts`의 `officeOnly`가 정본이고 `screens.test.ts`가
            이 배선과 대조한다.
          */}
          <Route
            path={SCREEN_BY_ID.VESSEL_REGISTRATION.path}
            element={
              <RequireOffice>
                <VesselRegistrationPage />
              </RequireOffice>
            }
          />
          {/*
            [계층 밖] SCR-002 선박 관리 (#510). `/vessels`는 선박 상세
            `/vessels/:vesselId`보다 세그먼트가 하나 짧아 서로 매칭되지 않는다 —
            `screens.test.ts`가 그 성질을 잠근다.
          */}
          <Route
            path={SCREEN_BY_ID.VESSEL_MANAGEMENT.path}
            element={<VesselManagementPage />}
          />
          <Route path={SCREEN_BY_ID.CII_FORECAST.path} element={<CiiForecastPage />} />
          <Route
            path={SCREEN_BY_ID.ROUTE_COMPARISON.path}
            element={<RouteComparisonPage />}
          />
          <Route path={SCREEN_BY_ID.ANNUAL_GRADE.path} element={<AnnualGradePage />} />
          <Route
            path={SCREEN_BY_ID.FLEET_REDUCTION.path}
            element={
              <RequireOffice>
                <FleetReductionPage />
              </RequireOffice>
            }
          />
          <Route path={SCREEN_BY_ID.DATA_QUALITY.path} element={<DataQualityPage />} />
          <Route
            path={SCREEN_BY_ID.REPORTS.path}
            element={
              <RequireOffice>
                <ReportsPage />
              </RequireOffice>
            }
          />
          <Route path={SCREEN_BY_ID.SETTINGS.path} element={<SettingsPage />} />

          <Route path="*" element={<Navigate to={DEFAULT_PATH} replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
