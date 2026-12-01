# 화면 캡처 목록

현재(리디자인 전) 서비스의 화면 캡처다. `scripts/ui-capture.mjs`가 자동 생성한다(실행 방법: [README.md](README.md)).
화면 ID는 SPEC 3장 화면 목록을 따른다(S-xx 교수자, P-xx 학생). 교수자 화면 1440x900, 학생 화면 1280x800, 별도 표시한 것만 1024x768. 데모 데이터만 담겨 있어 개인정보는 없다.

만든 이미지: 66장 (교수자 36, 학생 30)

| 화면 ID | 상태 | 파일 | 캡처 방법 |
|---|---|---|---|
| S-01 | 로그인 (빈 폼) | [staff/01-login-empty.png](staff/01-login-empty.png) | /staff/login 첫 화면 |
| S-01 | 로그인 (오류 문구) | [staff/02-login-error.png](staff/02-login-error.png) | 틀린 비밀번호로 로그인 시도 |
| S-02 | 시험 목록 (시험 없음, 빈 상태) | [staff/03-exam-list-empty.png](staff/03-exam-list-empty.png) | 시험이 없는 두 번째 교수자(empty@exam.local)로 로그인 |
| S-04 | 진행 화면 DRAFT (문항·명단 없음: [입장 열기] 비활성+안내) | [staff/04-run-draft-blocked.png](staff/04-run-draft-blocked.png) | 문항·명단 없는 준비 중 시험의 /run |
| S-02 | 시험 목록 (준비 중 + 입장 중, 삭제 버튼 상태 비교) | [staff/05-exam-list-draft-open.png](staff/05-exam-list-draft-open.png) | /staff/exams, 시험 2개(DRAFT·OPEN) |
| S-03 | 시험 편집 - 기본정보 탭 | [staff/06-edit-info.png](staff/06-edit-info.png) | 편집 화면 첫 탭 |
| S-03 | 시험 편집 - 문항 탭 (문항 없음) | [staff/07-edit-questions-empty.png](staff/07-edit-questions-empty.png) | 문항 탭, 빈 상태 |
| S-03 | 시험 편집 - 문항 탭 (객관식 + 서술형 편집 중) | [staff/08-edit-questions-mcq-essay.png](staff/08-edit-questions-mcq-essay.png) | 객관식·서술형 문항 추가 후 입력 |
| S-03 | 시험 편집 - 문항 오류 표시 | [staff/09-edit-questions-error.png](staff/09-edit-questions-error.png) | 지문·정답이 빈 문항을 추가하고 [문항 저장] |
| S-03 | 시험 편집 - 명단 탭 (빈 명단) | [staff/10-edit-roster-empty.png](staff/10-edit-roster-empty.png) | 명단 탭 첫 화면 |
| S-03 | 시험 편집 - 명단 CSV 오류(줄별 오류 목록) | [staff/11-edit-roster-error.png](staff/11-edit-roster-error.png) | 중복·빈 값·형식 오류가 섞인 CSV 저장 |
| S-03 | 시험 편집 - 명단 CSV 저장 성공 | [staff/12-edit-roster-saved.png](staff/12-edit-roster-saved.png) | 올바른 CSV 5명 저장 |
| S-03 | 시험 편집 - 설정 탭(무결성 설정: 붙여넣기 모드·섞기) | [staff/13-edit-settings.png](staff/13-edit-settings.png) | 설정 탭 |
| S-04 | 진행 화면 DRAFT ([입장 열기] 활성) | [staff/14-run-draft-ready.png](staff/14-run-draft-ready.png) | 문항·명단을 채운 준비 중 시험의 /run |
| S-04 | 진행 화면 OPEN (입장 현황 0/20, 승인 요청 없음) | [staff/15-run-open-empty.png](staff/15-run-open-empty.png) | 데모 시험 /run, 입장 전 |
| S-04 | 시험 비밀번호 크게 보기(전체화면 오버레이) | [staff/16-run-passcode-overlay.png](staff/16-run-passcode-overlay.png) | [비밀번호 크게 보기] |
| S-04 | 진행 화면 OPEN (입장 현황 N/20) | [staff/17-run-open-waiting.png](staff/17-run-open-waiting.png) | 학생 여러 명이 대기실에 입장한 뒤 |
| S-04 | 조치 대화상자 - 경고 메시지 입력 | [staff/18-action-warn-input.png](staff/18-action-warn-input.png) | 카드 [조치] 선택 후 사유 입력(전송 전) |
| S-04 | 조치 대화상자 - 일시정지 사유 입력 | [staff/19-action-pause-input.png](staff/19-action-pause-input.png) | 학생02 선택, 사유 입력(전송 전) |
| S-04 | 조치 대화상자 - 시간 추가 입력(일시정지 학생 선택 상태) | [staff/20-action-add-time-input.png](staff/20-action-add-time-input.png) | 추가할 시간 10분 입력 |
| S-04 | 조치 대화상자 - 잠금 학생 선택 ([재개]·[잠겨 있던 시간 N분 추가]) | [staff/21-action-resume-locked.png](staff/21-action-resume-locked.png) | 자동 잠금된 학생03 선택 |
| S-04 | RUNNING 감독 대시보드 (초록·INFO 점·WARN·ALERT·잠금·일시정지·미입장·제출 카드 + 승인 요청 2건) | [staff/22-dashboard-running.png](staff/22-dashboard-running.png) | 가상 신호 + 브라우저 학생, 뷰포트 |
| S-04 | RUNNING 감독 대시보드 풀페이지 (카드 20장 전체) | [staff/23-dashboard-running-full.png](staff/23-dashboard-running-full.png) | 같은 화면 풀페이지 |
| S-04 | RUNNING 감독 대시보드 1024x768 (뷰포트) | [staff/24-dashboard-running-1024x768.png](staff/24-dashboard-running-1024x768.png) | 같은 화면 1024x768 |
| S-04 | RUNNING 감독 대시보드 1024x768 (풀페이지) | [staff/25-dashboard-running-1024x768-full.png](staff/25-dashboard-running-1024x768-full.png) | 같은 화면 1024x768 풀페이지 |
| S-05 | 학생 상세 패널 - 신호 타임라인·조치 기록(학생01) | [staff/26-student-panel-timeline.png](staff/26-student-panel-timeline.png) | 카드의 [상세] 클릭. 패널이 카드 목록 아래에 인라인으로 열려 풀페이지로 캡처 |
| S-05 | 학생 상세 패널 - 잠긴 학생(위반 5회, 자동 일시정지 기록) | [staff/27-student-panel-locked.png](staff/27-student-panel-locked.png) | 학생03 [상세]. 풀페이지로 캡처 |
| S-02 | 시험 목록 (진행 중 시험은 [삭제] 비활성 + 사유 문구) | [staff/28-exam-list-running.png](staff/28-exam-list-running.png) | RUNNING 시험이 있는 /staff/exams |
| S-04 | 네트워크 장애 의심 배너 (3명 동시 연결 끊김) + 카드 "연결 끊김" | [staff/29-dashboard-network-incident.png](staff/29-dashboard-network-incident.png) | 가상 학생 3명 소켓 동시 종료 |
| S-04 | 진행 화면 - 승인 요청 목록(지각·중복 사유 입력칸, [승인]/[거절]) | [staff/30-run-approvals.png](staff/30-run-approvals.png) | 대시보드 위쪽 승인 요청 영역 |
| S-04 | 시험 종료 확인 대화상자 | [staff/31-run-end-confirm.png](staff/31-run-end-confirm.png) | [시험 종료] 클릭 |
| S-04 | 진행 화면 ENDED (결과·설문 링크, 카드 제출/종료 상태) | [staff/32-run-ended.png](staff/32-run-ended.png) | 시험 종료 후 /run |
| S-06 | 결과·채점 (표 + 서술형 미채점) | [staff/33-results-ungraded.png](staff/33-results-ungraded.png) | 종료 직후 /results |
| S-06 | 결과·채점 (점수 저장 성공, 총점 갱신) | [staff/34-results-graded.png](staff/34-results-graded.png) | 서술형 점수 입력 후 [점수 저장] |
| S-06 | 결과·채점 풀페이지 | [staff/35-results-graded-full.png](staff/35-results-graded-full.png) | 같은 화면 풀페이지 |
| S-07 | 설문 집계 (응답 수·평균 난이도·분포·의견) | [staff/36-survey-summary.png](staff/36-survey-summary.png) | 종료 후 /survey |
| P-09 | 안내 - 시험을 찾을 수 없음 | [student/01-notice-not-found.png](student/01-notice-not-found.png) | 존재하지 않는 시험 코드로 접속 |
| P-01 | 입장 (학번·시험 비밀번호 빈 폼, 시험 제목 표시) | [student/02-entry.png](student/02-entry.png) | /e/{코드} 첫 화면 |
| P-01 | 입장 (오류 문구: 학번·비밀번호 불일치) | [student/03-entry-error.png](student/03-entry-error.png) | 틀린 시험 비밀번호로 입장 |
| P-02 | 본인 확인 ("학생01(20269001) 님이 맞습니까?") | [student/04-confirm.png](student/04-confirm.png) | 올바른 학번·비밀번호 입력 후 |
| P-03 | 사전 고지와 동의 (뷰포트) | [student/05-consent.png](student/05-consent.png) | 본인 확인 직후 |
| P-03 | 사전 고지와 동의 (풀페이지) | [student/06-consent-full.png](student/06-consent-full.png) | 같은 화면 전체 스크롤 길이 |
| P-04 | 환경 점검 (전체화면 전: [다음] 비활성) | [student/07-envcheck-before-fullscreen.png](student/07-envcheck-before-fullscreen.png) | 동의 직후 |
| P-04 | 환경 점검 (전체화면 후: [다음] 활성) | [student/08-envcheck-after-fullscreen.png](student/08-envcheck-after-fullscreen.png) | [전체화면으로 전환] 후 |
| P-03 | 사전 고지 - [동의하지 않음] 선택 후 안내 | [student/09-consent-declined.png](student/09-consent-declined.png) | 학생15가 [동의하지 않음] |
| P-09 | 안내 - 지원하지 않는 브라우저(Firefox 흉내) | [student/10-notice-unsupported-browser.png](student/10-notice-unsupported-browser.png) | userAgentData 제거 + Firefox UA로 환경 점검 단계 진입(진짜 Firefox는 아님) |
| P-04 | 환경 점검 - 모니터 2대 이상 경고 문구 | [student/11-envcheck-extended-monitor.png](student/11-envcheck-extended-monitor.png) | screen.isExtended=true 덮어쓰기(흉내) |
| P-05 | 대기실 (현재 N/20명 입장) | [student/12-waiting-room.png](student/12-waiting-room.png) | 준비를 마친 뒤 시험 시작 전 |
| P-06 | 응시 - 객관식 문항 (선택 후, 문항 목록·기록 중 표시·위반 카운터) | [student/13-taking-mcq.png](student/13-taking-mcq.png) | 시험 시작 후 객관식 선택 |
| P-06 | 응시 - 서술형 문항 (입력 후 "저장됨") | [student/14-taking-essay.png](student/14-taking-essay.png) | 서술형 입력 |
| P-06 | 응시 - 서술형, 1024x768 | [student/15-taking-essay-1024x768.png](student/15-taking-essay-1024x768.png) | 1024x768 컨텍스트의 학생20(서술형 입력 후) |
| P-06 | 응시 - 객관식, 1024x768 | [student/16-taking-mcq-1024x768.png](student/16-taking-mcq-1024x768.png) | 같은 학생의 객관식 문항 |
| P-07 | 위반 알림 배너 ("위반 1/5: 화면 이탈") + 위반 카운터 | [student/17-violation-notice.png](student/17-violation-notice.png) | document.hidden 덮어쓰기로 4초 이탈 흉내 |
| P-07 | 전체화면 해제 게이트(문항 가림) | [student/18-fullscreen-gate.png](student/18-fullscreen-gate.png) | 실제 document.exitFullscreen() |
| P-07 | 자동 잠금 (위반 5회, 감독관 안내 대기) | [student/19-locked-auto.png](student/19-locked-auto.png) | 붙여넣기 이벤트 5회(흉내) |
| P-05 | 승인 대기 (지각 입장, 감독관 승인 대기) | [student/20-pending-late.png](student/20-pending-late.png) | 시험 시작 후 학생17 입장 |
| P-05 | 승인 대기 (중복 접속: 같은 학번으로 이미 접속 기록) | [student/21-pending-duplicate.png](student/21-pending-duplicate.png) | 학생04를 다른 브라우저에서 두 번째로 입장 |
| P-07 | 경고 대화상자 ("감독관 안내") | [student/22-warning-dialog.png](student/22-warning-dialog.png) | 교수자가 [경고 메시지 보내기] |
| P-07 | 일시정지 (감독관 일시정지) | [student/23-paused-by-staff.png](student/23-paused-by-staff.png) | 교수자가 [일시정지] |
| P-09 | 안내 - 입장 거절 | [student/24-notice-rejected.png](student/24-notice-rejected.png) | 교수자가 지각 요청을 [거절] |
| P-09 | 안내 - 다른 기기 접속으로 세션 종료(기존 기기 화면) | [student/25-notice-revoked.png](student/25-notice-revoked.png) | 중복 접속 요청을 [승인]하면 기존 기기가 종료됨 |
| P-09 | 안내 - 입장 마감(신규 입장 차단) | [student/26-notice-entry-closed.png](student/26-notice-entry-closed.png) | [신규 입장 차단] 켠 뒤 학생18이 입장 시도 |
| P-06 | 제출 확인 대화상자 (미응답 문항 수 안내) | [student/27-submit-confirm.png](student/27-submit-confirm.png) | [제출] 클릭 |
| P-08 | 제출 완료 + 종료 설문(난이도·의견, 익명 안내) | [student/28-submitted-survey.png](student/28-submitted-survey.png) | 제출 직후 |
| P-08 | 설문 제출 완료 ("설문에 응해 주셔서 감사합니다") | [student/29-survey-done.png](student/29-survey-done.png) | [설문 제출] |
| P-01 | 입장 오류 - 종료된 시험(지금은 입장할 수 없음) | [student/30-entry-error-ended.png](student/30-entry-error-ended.png) | 시험 종료 후 입장 시도 |

## 못 찍은 화면

없음(스크립트가 시도한 항목은 모두 촬영됨).

## 캡처 중 발견한 UI 이상 징후

| 화면 | 관찰 |
|---|---|
| S-04 대시보드 (RUNNING) | 입장 현황이 시험 시작 후에도 "0/20"으로 남아 있다(준비 완료 기준이라 시작 뒤 의미가 사라짐). 상단 패널(상태·입장 현황·승인 요청)이 커서 학생 카드가 첫 화면 아래로 밀린다. |
| S-04 대시보드 | 카드 20장이 4열 격자로 한 화면(900px)에 다 들어오지 않는다. 조치 막대가 카드 위에 끼어들어 카드 위치가 밀린다. 1024px에서는 3열이 되고 승인 요청의 [거절] 버튼이 다음 줄로 넘어간다. |
| S-04 카드 | 최근 신호 문구와 시각이 줄바꿈되어 시각이 "23시 23분 / 17초"처럼 두 줄로 끊긴다. INFO 점(●)이 작고 검정이라 의미를 알기 어렵다. 일시정지(회색 굵은 테두리)와 초록 카드의 구분이 약하다. |
| S-04 네트워크 장애 | 배너는 페이지 최상단이라 카드가 보이는 위치에서는 스크롤해야 보인다. 연결이 끊긴 카드는 "연결 끊김" 텍스트뿐 색 변화가 없다(설계상 장애 구간은 색 미반영). |
| S-05 학생 상세 패널 | 모달이 아니라 카드 격자 아래에 인라인으로 열려, 버튼을 누르면 화면 밖에서 열린다(스크롤 필요). |
| S-02 시험 목록 | "새 시험 만들기" 폼이 목록보다 위를 차지해 목록이 아래로 밀린다. 폼 입력창이 매우 넓고 [만들기] 버튼이 입력창 폭 전체다. 삭제 비활성 사유가 행 안에 작은 회색 글씨로만 나온다. |
| S-03 편집 | 문항이 늘어나면 한 화면이 매우 길어진다(문항 5개 이상이면 스크롤 길이 3000px 이상 예상). 문항 오류 문구가 문항 맨 아래에 모여 있어 어느 입력칸의 오류인지 연결이 약하다("보기: 값이 너무 작거나 비어 있습니다"가 보기별로 반복). |
| S-06 결과 | "점수를 저장했습니다." 메시지가 표 위 모서리에 작게 나타나 놓치기 쉽다. 서술형 점수 입력 칸이 표 아래 답안 목록에 있어 표와 떨어져 있다. |
| S-01~S-07 공통 | 전체적으로 기본 브라우저 스타일(기본 버튼·입력창)이며 시각적 위계(제목·본문·보조 글자)가 약하다. 화면 폭 1440px에서도 본문이 중앙 약 1020px 열에 고정되어 좌우 여백이 크다. |
| P-06 응시 | 상단 진한 빨강 띠("기록 중 …")가 항상 보이고, 위반 알림 상자가 그 아래에 한 줄로 붙는다(색 대비는 충분하나 알림 상자 테두리가 연해 눈에 덜 띈다). 문항 영역이 중앙 좁은 열이라 1280px에서도 오른쪽이 많이 비어 있다. |
| P-07 잠금·게이트 | 잠금 화면은 문항 목록 없이 한 줄 안내 상자만 남아 화면이 대부분 비어 있다. 전체화면 게이트와 잠금 모두 "남은 시간"만 남아 다음 행동 안내가 약하다. |
| P-07 경고 대화상자 | 뒤 화면이 반투명 회색으로 덮이지만 상단 빨강 띠가 어두운 빨강으로만 변해 대화상자가 화면 가운데 작게 보인다(레이아웃 깨짐은 없음). |
| P-01~P-05 | 입장·본인 확인·고지·환경 점검 모두 왼쪽 정렬된 중앙 좁은 열의 텍스트와 기본 버튼 구성이다. 동의 화면은 길어서 1280x800에서 스크롤이 필요하다(풀페이지 캡처 별도). |
| P-09 안내 | 안내 화면은 문구와 [처음으로 돌아가기] 버튼만 있어 다음에 할 일 안내가 약하다. |

깨진 레이아웃·글자 겹침·한글 깨짐(두부 글자)은 발견하지 못했다. 한글은 Windows 기본 한글 글꼴(맑은 고딕 계열)로 정상 표시된다.

## 캡처 한계

- Firefox 안내는 진짜 Firefox가 아니라 Chromium에서 `navigator.userAgentData`를 지우고 Firefox UA 문자열을 준 흉내다.
- 이탈·붙여넣기·모니터 2대·연결 끊김 등 신호는 가상 신호(소켓 가상 학생 또는 페이지 안 값 덮어쓰기)이며 화면 캡처에만 썼다.
- 일시정지 학생 화면(P-07)은 한 장만 있다. 학생 화면 1024x768은 응시(서술형·객관식)만 별도 컨텍스트로 찍었다.
- 경고 대화상자·위반 알림 등 일시적 화면은 타이밍에 따라 문구의 시각 숫자가 실행마다 다르다.
