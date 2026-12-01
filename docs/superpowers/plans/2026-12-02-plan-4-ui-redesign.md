# 계획 4: UI/UX 리디자인 Implementation Plan (초안)

> **상태: 승인됨(2026-12-02, "권장대로": B 하이브리드, 범위 P0+P1, 일정 (나)).** Task 6(P2)은 여력이 있을 때만 하고, **UI PR은 Render 자동 배포를 끈 상태에서 병합**한다(설계서 9절). For agentic workers: 승인 뒤 superpowers:subagent-driven-development로 작업 단위(Task)별 실행. 하네스 규칙(이슈=작업 지시서, Operator→Reviewer→CI→사용자 병합)은 기존과 같다.

**Goal:** 기능·로직 변경 없이 화면 표현 계층을 새 디자인 토큰·공용 컴포넌트로 교체한다.

**Architecture:** Tailwind v4(preflight 없이 시작)와 필요한 shadcn/ui 컴포넌트(코드는 `client/src/components/ui/`로 복사해 우리가 소유)를 도입하고, 화면을 한 번에 하나씩 옮긴다(옛 CSS 모듈과 공존, 화면별 병합·롤백).

**Tech Stack:** React 18, Vite 8, Tailwind CSS 4.3, Radix UI(사용하는 것만), class-variance-authority, clsx, tailwind-merge(+선택 lucide-react).

**Spec:** `docs/superpowers/specs/2026-12-02-ui-redesign-design.md`(승인본), `docs/ui-redesign/ANALYSIS.md`.

## Global Constraints
- `server/`, `shared/`, `prisma/`, `e2e/` 외 클라이언트 밖 코드는 수정하지 않는다(E2E 선택자 변경은 해당 Task가 명시한 최소 범위만).
- 화면 문구는 `client/src/copy/ko.ts`에만. 금지어(부정행위·AI 사용·적발·커닝) 정적 검사 통과. 외부 컴포넌트 기본 영어 문구는 `ko.ts`로 대체.
- 전체화면 요청 대상은 `document.documentElement` 유지(포털이 전체화면 안에서 보임). 위반 카운트·게이트·한 탭 가드 동작 불변.
- 각 Task 종료 조건: `npm run typecheck` · `npm test` · `npm run build` 통과, `npm run e2e` 통과(로컬), 전후 캡처 비교 첨부.
- 번들 증가량(gzip)을 PR에 기록(목표 +100KB 이내).

## Review Focus
1. **전체화면 중 Dialog/Sheet/Toast**가 보이는가(포털 위치). → Task 1 테스트.
2. **옛 화면과 새 화면이 공존하는 동안** 기본 스타일(리셋) 충돌이 없는가. → Task 0 정책(preflight 비활성).
3. **상태가 색 없이도 구분되는가**(흑백 캡처). → Task 2·3 캡처 검사.
4. **E2E가 role/name으로 찾는 요소**의 접근성 이름이 바뀌지 않았는가. → 각 Task의 E2E.
5. **상시 경고색 제거**가 위반 이벤트 때의 강조를 약화시키지 않는가. → Task 3 테스트.

## 작업 순서
| 파동 | 작업 | 선행 | 병렬 |
|---|---|---|---|
| 0 | Task 0 기반(Tailwind·토큰·alias) | 승인 | 단독 |
| 1 | Task 1 공용 컴포넌트 | 0 | 단독 |
| 2 | Task 2 감독 대시보드(P0), Task 3 학생 응시·잠금·경고(P0) | 1 | 병렬(파일 분리) |
| 3 | Task 4 학생 입장 흐름(P1), Task 5 시험 목록·편집·진행 헤더(P1) | 2 | 병렬 |
| 4 | Task 6 로그인·결과·설문·안내(P2), Task 7 회귀·접근성·정리 | 3 | 6 후 7 |

### Task 0: 기반 — Tailwind v4·토큰·경로 별칭
**Files:** Modify `client/package.json`, `client/vite.config.ts`, `client/tsconfig.json`, `client/index.html`(필요 시); Create `client/src/styles/tokens.css`, `client/src/styles/index.css`, `client/src/lib/cn.ts`
- [ ] 의존성: `tailwindcss`, `@tailwindcss/vite`(둘 다 4.3.x 고정), `clsx`, `tailwind-merge`, `class-variance-authority`. `@/` 별칭(`tsconfig` paths + vite alias).
- [ ] `index.css`: `@import "tailwindcss/theme" layer(theme); @import "tailwindcss/utilities" layer(utilities);` — **preflight 미포함**(옛 화면 보호). 토큰은 `@theme`로 정의(SPEC 5절).
- [ ] 테스트: 기존 `npm test`·`npm run build` 통과 + 시각 변화 없음(캡처 비교로 확인).
- [ ] Commit

### Task 1: 공용 컴포넌트(shadcn 필요한 것만)
**Files:** Create `client/src/components/ui/{button,input,textarea,card,badge,dialog,sheet,tabs,table,toast}.tsx`, `client/src/components/{Stepper,StatusBadge}.tsx`, 각 `*.test.tsx`; Modify `client/src/copy/ko.ts`(공용 문구)
- **Interfaces — Produces:** `Button({variant,size,...})`, `Badge({variant:'ok'|'attention'|'danger'|'info'|'neutral'})`, `StatusBadge({status})`(점+글자+색, `ko.ts` 라벨), `Dialog`/`Sheet`(Radix 기반, 닫기 라벨은 `ko.ts`), `Stepper({steps,current})`.
- [ ] 테스트: 키보드 포커스 이동·닫기·포커스 복귀, **전체화면(`document.fullscreenElement` = `documentElement`) 상태에서 Dialog가 `body` 포털로 렌더되어 보임**, 모든 `StatusBadge` 상태가 아이콘/글자로 구분됨(색 없이).
- [ ] 외부 컴포넌트의 영어 문구가 DOM에 남지 않음(`Close` 등)을 금지어 검사와 함께 고정.
- [ ] Commit

### Task 2: 감독 대시보드(S-04/S-05) — P0
**Files:** Modify `client/src/pages/staff/ExamRunPage.tsx`, `client/src/pages/staff/dashboard/*`(카드·조치·상세·승인), 관련 `*.test.tsx`, `client/src/copy/ko.ts`; 필요 시 `e2e/detection-flow.spec.ts` 선택자(명시)
- [ ] 요약 줄·알림 줄·카드(상태 배지)·우측 Sheet(상세+조치 그룹)·승인 목록(Sheet/Popover) 구현. `useDashboard` 훅·소켓·API 호출은 불변.
- [ ] 테스트: 카드 상태별 배지 라벨, 정렬·검색 유지, ACK·조치·승인 호출 불변(기존 `dashboard.test.tsx`·`studentPanel.test.tsx`·`ExamRunPage.test.tsx` 갱신), 위험 조치 확인 단계, 흑백 캡처 비교.
- [ ] 완료: 1440×900에서 카드가 첫 화면에 보임(캡처), `detection-flow` E2E 통과. Commit

### Task 3: 학생 응시·잠금·경고(P-06/P-07) — P0
**Files:** Modify `client/src/pages/student/{ExamTaking,FullscreenGate,WarningDialog}.tsx`, `student.module.css`(이 화면 범위), 테스트, `ko.ts`
- [ ] 상단 얇은 중립 바(시간·저장·위반 카운터·기록 안내), 문항 내비게이터, 중앙 문항 영역, 잠금/일시정지 카드("시간은 계속 흐릅니다" 포함), 위반 알림 토스트.
- [ ] 테스트: 상시 경고색 요소 없음, 위반 이벤트 시에만 강조 알림, 잠금 카드에 남은 시간 표시, 전체화면 게이트·경고 Dialog 동작 불변(`ExamProtection.test.tsx` 유지), `core-flow`·`answer-preservation`·`detection-flow` E2E 통과.
- [ ] Commit

### Task 4: 학생 입장 흐름(P-01~P-05) — P1
Stepper 도입, 동의 화면 구조 정리(접이식 + 하단 고정 [동의]), 환경 점검 설명 문구. `StudentFlow.test.tsx`·`core-flow` 통과.

### Task 5: 시험 목록·편집·진행 헤더(S-02/S-03) — P1
목록 우선·[새 시험] Dialog, 편집 오류를 칸 옆에 표시, 진행 헤더 정리. `ExamListPage.test.tsx`·`ExamEditPage.test.tsx` 갱신.

### Task 6: 로그인·결과·설문·안내(S-01/S-06/S-07/P-08/P-09) — P2 (선택, 여력이 있을 때)
토큰·컴포넌트 적용. 점수 저장 알림 가시성, 서술형 입력 위치 개선.

### Task 7: 회귀·접근성·정리
- [ ] `scripts/ui-capture.mjs` 재실행 전후 비교표(`docs/ui-redesign/`), 번들 증가량 기록, 사용하지 않는 옛 CSS 정리, 접근성 점검(포커스 링·대비), `docs/DEMO.md`·README의 화면 문구 인용 갱신, 평가자 흐름 리허설(`demo:reset` 후).
- [ ] 기능 SPEC의 화면 문구 변경분은 별도 PR(승인 라벨)

## 위험과 롤백
- 화면 단위 PR이라 문제가 생기면 해당 PR만 되돌린다. Task 0·1은 시각 변화가 없어 되돌릴 일이 적다.
- 마감 직전 병합 금지 구간을 정하고(사용자 결정, 설계서 9절), 병합 뒤에는 E2E·평가자 흐름 점검·`demo:reset`을 다시 한다.
