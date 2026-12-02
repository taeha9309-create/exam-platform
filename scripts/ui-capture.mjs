/**
 * UI 리디자인 사전 조사용 화면 캡처 스크립트 (제품 코드를 바꾸지 않는다).
 *
 * 실행 방법은 docs/ui-redesign/screenshots/README.md. 요약:
 *   - 전용 DB(exam_uicap)·포트 3400의 서버를 띄우고, `demo:reset`으로 데모 데이터를 만든 뒤 이 스크립트를 실행한다.
 *   - 환경변수: DEMO_STAFF_PASSWORD(필수), DEMO_PASSCODE(기본 246810), UICAP_BASE(기본 http://localhost:3400),
 *     UICAP_DATABASE_URL(필수, 반드시 .../exam_uicap 로 끝나는 전용 DB 주소. 빈 목록을 찍은 뒤 데모 데이터를 만드는 데 쓴다)
 *   - 시험 목록은 모든 교수자의 시험을 보여 주므로, "빈 시험 목록"은 DB에 시험이 하나도 없을 때만 찍힌다.
 *     그래서 시작 전 DB에는 교수자 empty@exam.local(같은 비밀번호)만 있고 시험은 없어야 하며, 데모 데이터(demo:reset)는 이 스크립트가 중간에 만든다.
 *
 * 학생 신호(이탈·붙여넣기·연결 끊김 등)는 두 가지로 만든다. 둘 다 "화면 캡처 전용"이며 검증이 아니다.
 *   1) 소켓 가상 학생(Bot): 실제 입장 API로 세션을 만들고 socket.io-client로 hb·signal을 보낸다.
 *   2) 브라우저 학생: 실제 화면을 쓰되 document.hidden 등을 덮어쓴 흉내(e2e/detection-flow.spec.ts와 같은 방식)로 이탈을 만든다.
 * 이 파일은 *.spec.ts가 아니고 package.json 스크립트에도 연결하지 않았으므로 기본 E2E·테스트에 걸리지 않는다.
 */
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { io } from 'socket.io-client';

const BASE = process.env.UICAP_BASE ?? 'http://localhost:3400';
const PASSWORD = process.env.DEMO_STAFF_PASSWORD ?? '';
const PASSCODE = process.env.DEMO_PASSCODE ?? '246810';
const DEMO_EMAIL = 'demo@exam.local';
const EMPTY_EMAIL = 'empty@exam.local';
const DEMO_TITLE = '[데모] 웹 프로그래밍 기말 시험';
const DB_URL = process.env.UICAP_DATABASE_URL ?? '';
if (!PASSWORD) throw new Error('DEMO_STAFF_PASSWORD 환경변수가 필요합니다.');
if (!/\/exam_uicap$/.test(DB_URL)) throw new Error('UICAP_DATABASE_URL은 전용 DB(.../exam_uicap) 주소여야 합니다.');
if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) throw new Error('UICAP_BASE는 로컬 주소만 허용합니다(운영 서버에는 접속하지 않는다).');

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'docs', 'ui-redesign', 'screenshots');
const STAFF_VP = { width: 1440, height: 900 };
const STUDENT_VP = { width: 1280, height: 800 };
const TABLET_VP = { width: 1024, height: 768 };

// ---------- 기록 ----------
const rows = []; // { side, id, state, file, how }
const misses = []; // { id, state, reason }
const counters = { staff: 0, student: 0 };

async function shot(page, side, id, state, how, { full = false, name, keepScroll = false } = {}) {
  if (!keepScroll) await page.evaluate(() => window.scrollTo(0, 0)); // 조작 중 스크롤된 위치가 아니라 화면 맨 위부터 찍는다
  await page.waitForTimeout(350);
  counters[side] += 1;
  const fileName = `${String(counters[side]).padStart(2, '0')}-${name}.png`;
  await mkdir(join(OUT, side), { recursive: true });
  await page.screenshot({ path: join(OUT, side, fileName), fullPage: full });
  rows.push({ side, id, state, file: `${side}/${fileName}`, how });
  console.log(`  [${side}] ${fileName}`);
}
const miss = (id, state, reason) => {
  misses.push({ id, state, reason });
  console.log(`  [못 찍음] ${id} ${state}: ${reason}`);
};
/** 한 구역이 실패해도 나머지를 계속 찍는다. 실패 사유는 INDEX에 남긴다. */
async function section(id, state, fn) {
  try {
    await fn();
  } catch (e) {
    miss(id, state, String(e?.message ?? e).split('\n')[0].slice(0, 200));
  }
}

// ---------- 브라우저 컨텍스트 ----------
const CHROME_BRANDS = `Object.defineProperty(navigator, 'userAgentData', { value: { brands: [{ brand: 'Chromium' }, { brand: 'Google Chrome' }], mobile: false, platform: 'Windows' }, configurable: true });`;

async function studentContext(browser, extraScript = CHROME_BRANDS, opts = {}) {
  const ctx = await browser.newContext({ viewport: STUDENT_VP, locale: 'ko-KR', ...opts });
  await ctx.addInitScript(extraScript);
  return ctx;
}

// ---------- 소켓 가상 학생 ----------
class Bot {
  constructor(no, code) {
    this.no = no;
    this.code = code;
    this.seq = 0;
    this.token = null;
    this.socket = null;
    this.hb = null;
  }
  async post(path, body, token) {
    const res = await fetch(`${BASE}/api${path}`, { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`${path} ${res.status} ${json?.error?.code ?? ''}`);
    return json;
  }
  /** 입장 → 동의 → 환경 점검 → 소켓 연결 */
  async join({ consent = true } = {}) {
    const r = await this.post('/student/confirm', { examCode: this.code, studentNo: this.no, passcode: PASSCODE });
    this.token = r.sessionToken;
    await this.post('/student/consent', { agree: consent }, this.token);
    if (!consent) return this;
    await this.post('/student/env', { browser: 'chrome', isExtended: false, fullscreen: true }, this.token);
    await this.connect();
    return this;
  }
  async connect() {
    this.socket = io(BASE, { auth: { sessionToken: this.token }, transports: ['websocket'], reconnection: false });
    await new Promise((ok, ng) => {
      this.socket.once('connect', ok);
      this.socket.once('connect_error', ng);
    });
    this.hb = setInterval(() => this.socket?.connected && this.socket.emit('hb', { seq: ++this.seq }), 5000);
  }
  disconnect() {
    clearInterval(this.hb);
    this.socket?.disconnect();
    this.socket = null;
  }
  signal(type, extra = {}) {
    return new Promise((ok) => {
      this.socket.timeout(5000).emit('signal', { seq: ++this.seq, type, clientAt: Date.now(), meta: {}, ...extra }, (err, res) => ok(err ? { ok: false } : res));
    });
  }
}

// ---------- 학생 화면 도우미 ----------
async function goToConsent(page, code, no, name, passcode = PASSCODE) {
  await page.goto(`${BASE}/e/${code}`);
  await page.getByLabel('학번').fill(no);
  await page.getByLabel('시험 비밀번호').fill(passcode);
  await page.getByRole('button', { name: '입장', exact: true }).click();
  await page.getByText(`${name}(${no}) 님이 맞습니까?`).waitFor();
  await page.getByRole('button', { name: '맞습니다' }).click();
  await page.getByRole('heading', { name: '사전 고지와 동의' }).waitFor();
}
async function toWaitingRoom(page, code, no, name) {
  await goToConsent(page, code, no, name);
  await page.getByRole('button', { name: '동의하고 계속' }).click();
  await page.getByRole('button', { name: '전체화면으로 전환' }).click();
  await page.getByText('전체화면입니다.').waitFor();
  await page.getByRole('button', { name: '다음', exact: true }).click();
  await page.getByRole('heading', { name: '대기실' }).waitFor();
}
const qButtons = (page) => page.getByRole('navigation', { name: '문항 목록' }).getByRole('listitem').getByRole('button');
async function openQuestionOfType(page, type) {
  await qButtons(page).first().waitFor();
  const n = await qButtons(page).count();
  for (let i = 0; i < n; i++) {
    await qButtons(page).nth(i).click();
    const isEssay = await page.getByLabel('답안 입력').isVisible();
    if ((type === 'ESSAY') === isEssay) return;
  }
  throw new Error(`${type} 문항을 찾지 못함`);
}
async function leaveTab(page) {
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    document.hasFocus = () => false;
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('blur'));
  });
}
async function returnToTab(page) {
  await page.evaluate(() => {
    delete document.hidden;
    delete document.visibilityState;
    delete document.hasFocus;
    window.dispatchEvent(new Event('focus'));
    document.dispatchEvent(new Event('visibilitychange'));
  });
}
async function pasteInto(field, text) {
  await field.evaluate((el, value) => {
    const dt = new DataTransfer();
    dt.setData('text', value);
    el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
  }, text);
}

// ---------- 교수자 화면 도우미 ----------
async function staffLogin(page, email) {
  await page.goto(`${BASE}/staff/login`);
  await page.getByLabel('이메일').fill(email);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '로그인', exact: true }).click();
  await page.waitForURL(/\/staff\/exams$/);
}
// 승인 요청 Sheet(모달): 알림 줄의 [보기]로 열고, 해당 학번의 항목을 돌려준다.
async function openApprovals(page, no) {
  const dlg = page.getByRole('dialog', { name: '승인 요청' });
  if (!(await dlg.isVisible())) {
    await page.getByRole('status').filter({ hasText: /승인 요청/ }).getByRole('button', { name: '보기' }).click();
    await dlg.waitFor({ timeout: 8000 });
  }
  const item = dlg.getByRole('listitem').filter({ hasText: no });
  await item.waitFor({ timeout: 8000 });
  return item;
}
async function closeApprovals(page) {
  await page.keyboard.press('Escape');
  await page.getByRole('dialog', { name: '승인 요청' }).waitFor({ state: 'hidden', timeout: 5000 });
}
const card = (page, no) => page.locator(`[data-testid="student-card"][data-student-no="${no}"]`);
async function selectCard(page, no, name) {
  const c = card(page, no);
  if ((await c.getByRole('button', { name: '조치', exact: true }).getAttribute('aria-pressed')) !== 'true') await c.getByRole('button', { name: '조치', exact: true }).click();
  await page.getByRole('region', { name: `조치 대상: ${name} (${no})` }).waitFor();
}

// =====================================================================
const browser = await chromium.launch();
const cleanup = [];
let exitCode = 0;
try {
  await mkdir(OUT, { recursive: true });

  // ---------------------------------------------------------------
  // A. 교수자 로그인 · 빈 목록 (두 번째 교수자)
  // ---------------------------------------------------------------
  console.log('A. 로그인·빈 목록');
  const emptyCtx = await browser.newContext({ viewport: STAFF_VP, locale: 'ko-KR' });
  cleanup.push(emptyCtx);
  const ep = await emptyCtx.newPage();
  await section('S-01', '로그인', async () => {
    await ep.goto(`${BASE}/staff/login`);
    await ep.getByLabel('이메일').waitFor();
    await shot(ep, 'staff', 'S-01', '로그인 (빈 폼)', '/staff/login 첫 화면', { name: 'login-empty' });
    await ep.getByLabel('이메일').fill(EMPTY_EMAIL);
    await ep.getByLabel('비밀번호').fill('틀린-비밀번호-1234');
    await ep.getByRole('button', { name: '로그인', exact: true }).click();
    await ep.getByRole('alert').waitFor();
    await shot(ep, 'staff', 'S-01', '로그인 (오류 문구)', '틀린 비밀번호로 로그인 시도', { name: 'login-error' });
  });
  await section('S-02', '시험 목록 (빈 상태)', async () => {
    await staffLogin(ep, EMPTY_EMAIL);
    await ep.getByText('아직 시험이 없습니다.').waitFor();
    await shot(ep, 'staff', 'S-02', '시험 목록 (시험 없음, 빈 상태)', '시험이 없는 두 번째 교수자(empty@exam.local)로 로그인', { name: 'exam-list-empty' });
  });
  await emptyCtx.close();

  // 빈 목록을 찍었으니 이제 데모 데이터(시험 1개: OPEN, 문항 7·명단 20)를 만든다. 전용 DB에만 쓴다.
  execFileSync(process.execPath, ['--import', 'tsx', 'scripts/demo-reset.ts'], {
    cwd: ROOT,
    env: { ...process.env, DATABASE_URL: DB_URL, DEMO_STAFF_PASSWORD: PASSWORD, DEMO_PASSCODE: PASSCODE, NODE_ENV: 'development' },
    stdio: 'ignore',
  });

  // ---------------------------------------------------------------
  // B. 데모 교수자: 목록 · 편집 · 진행(DRAFT)
  // ---------------------------------------------------------------
  console.log('B. 시험 목록·편집·진행(DRAFT)');
  const staffCtx = await browser.newContext({ viewport: STAFF_VP, locale: 'ko-KR' });
  cleanup.push(staffCtx);
  const sp = await staffCtx.newPage(); // 항상 진행 화면(대시보드)을 보여 주는 페이지
  const sp2 = await staffCtx.newPage(); // 목록·편집·결과 등 보조 페이지
  await staffLogin(sp2, DEMO_EMAIL);
  const api = staffCtx.request;

  // 데모 시험(OPEN) 찾기
  await sp2.goto(`${BASE}/staff/exams`);
  const demoRow = sp2.getByRole('row').filter({ hasText: DEMO_TITLE });
  await demoRow.waitFor();
  await demoRow.getByRole('link', { name: '진행' }).click();
  await sp2.getByRole('heading', { name: DEMO_TITLE }).waitFor();
  const examId = /\/staff\/exams\/([^/]+)\/run/.exec(sp2.url())[1];
  const examCode = (await sp2.locator('code').textContent()).split('/e/')[1];

  // 문항·명단이 비어 있는 준비 중 시험(편집 화면 촬영용)
  const created = await api.post(`${BASE}/api/exams`, { data: { title: '[UI] 기말 대비 퀴즈', instructions: '화면 캡처용 준비 중 시험입니다.', durationMin: 45 } });
  const draftId = (await created.json()).exam.id;

  await section('S-04', '진행 화면 DRAFT (입장 열기 막힘)', async () => {
    await sp2.goto(`${BASE}/staff/exams/${draftId}/run`);
    await sp2.getByRole('button', { name: '입장 열기' }).waitFor();
    await shot(sp2, 'staff', 'S-04', '진행 화면 DRAFT (문항·명단 없음: [입장 열기] 비활성+안내)', '문항·명단 없는 준비 중 시험의 /run', { name: 'run-draft-blocked' });
  });

  await section('S-02', '시험 목록 (시험 있음)', async () => {
    await sp2.goto(`${BASE}/staff/exams`);
    await sp2.getByRole('row').filter({ hasText: '[UI] 기말 대비 퀴즈' }).waitFor();
    await shot(sp2, 'staff', 'S-02', '시험 목록 (준비 중 + 입장 중, 삭제 버튼 상태 비교)', '/staff/exams, 시험 2개(DRAFT·OPEN)', { name: 'exam-list-draft-open' });
  });

  await section('S-03', '시험 편집', async () => {
    await sp2.goto(`${BASE}/staff/exams/${draftId}/edit`);
    await sp2.getByRole('tab', { name: '기본정보' }).waitFor();
    await shot(sp2, 'staff', 'S-03', '시험 편집 - 기본정보 탭', '편집 화면 첫 탭', { name: 'edit-info' });

    await sp2.getByRole('tab', { name: '문항' }).click();
    await sp2.getByText('아직 문항이 없습니다.').waitFor();
    await shot(sp2, 'staff', 'S-03', '시험 편집 - 문항 탭 (문항 없음)', '문항 탭, 빈 상태', { name: 'edit-questions-empty' });

    const panel = sp2.getByRole('tabpanel', { name: '문항' });
    await panel.getByRole('button', { name: '객관식 문항 추가' }).click();
    await panel.getByRole('button', { name: '서술형 문항 추가' }).click();
    const f = panel.locator('fieldset');
    await f.nth(0).getByLabel('지문').fill('HTTP 상태 코드 404의 의미는?');
    await f.nth(0).getByLabel('배점').fill('10');
    await f.nth(0).getByLabel('보기 1', { exact: true }).fill('요청한 자원을 찾을 수 없음');
    await f.nth(0).getByLabel('보기 2', { exact: true }).fill('서버 내부 오류');
    await f.nth(0).getByLabel('보기 1 정답').check();
    await f.nth(1).getByLabel('지문').fill('REST API가 무엇인지 두세 문장으로 설명하시오.');
    await f.nth(1).getByLabel('배점').fill('20');
    await shot(sp2, 'staff', 'S-03', '시험 편집 - 문항 탭 (객관식 + 서술형 편집 중)', '객관식·서술형 문항 추가 후 입력', { name: 'edit-questions-mcq-essay', full: true });

    // 문항 오류: 지문이 빈 객관식 + 정답 미선택
    await panel.getByRole('button', { name: '객관식 문항 추가' }).click();
    await panel.getByRole('button', { name: '문항 저장' }).click();
    await panel.getByRole('alert').first().waitFor();
    await shot(sp2, 'staff', 'S-03', '시험 편집 - 문항 오류 표시', '지문·정답이 빈 문항을 추가하고 [문항 저장]', { name: 'edit-questions-error', full: true });
    await f.nth(2).getByRole('button', { name: '문항 삭제' }).click();
    await panel.getByRole('button', { name: '문항 저장' }).click();
    await sp2.getByText('저장했습니다.').first().waitFor();

    await sp2.getByRole('tab', { name: '명단' }).click();
    await shot(sp2, 'staff', 'S-03', '시험 편집 - 명단 탭 (빈 명단)', '명단 탭 첫 화면', { name: 'edit-roster-empty' });
    const csv = sp2.getByLabel('명단 CSV (학번,이름 한 줄에 한 명)');
    await csv.fill('20269001,학생01\n20269001,학생01\n,학생03\n20269004');
    await sp2.getByRole('button', { name: '명단 저장' }).click();
    await sp2.getByRole('alert').first().waitFor();
    await shot(sp2, 'staff', 'S-03', '시험 편집 - 명단 CSV 오류(줄별 오류 목록)', '중복·빈 값·형식 오류가 섞인 CSV 저장', { name: 'edit-roster-error' });
    await csv.fill('20269001,학생01\n20269002,학생02\n20269003,학생03\n20269004,학생04\n20269005,학생05');
    await sp2.getByRole('button', { name: '명단 저장' }).click();
    await sp2.getByText('명단 5명을 저장했습니다.').waitFor();
    await shot(sp2, 'staff', 'S-03', '시험 편집 - 명단 CSV 저장 성공', '올바른 CSV 5명 저장', { name: 'edit-roster-saved' });

    await sp2.getByRole('tab', { name: '설정' }).click();
    await sp2.getByText('붙여넣기 모드').waitFor();
    await shot(sp2, 'staff', 'S-03', '시험 편집 - 설정 탭(무결성 설정: 붙여넣기 모드·섞기)', '설정 탭', { name: 'edit-settings' });
  });

  await section('S-04', '진행 화면 DRAFT (입장 열기 가능)', async () => {
    await sp2.goto(`${BASE}/staff/exams/${draftId}/run`);
    await sp2.getByRole('button', { name: '입장 열기' }).waitFor();
    await shot(sp2, 'staff', 'S-04', '진행 화면 DRAFT ([입장 열기] 활성)', '문항·명단을 채운 준비 중 시험의 /run', { name: 'run-draft-ready' });
  });

  // ---------------------------------------------------------------
  // C. 데모 시험 OPEN: 진행 화면 · 학생 입장 화면
  // ---------------------------------------------------------------
  console.log('C. OPEN 진행 화면·학생 입장');
  await sp.goto(`${BASE}/staff/exams/${examId}/run`);
  await sp.getByRole('region', { name: '입장 현황' }).waitFor();
  await section('S-04', '진행 화면 OPEN', async () => {
    await shot(sp, 'staff', 'S-04', '진행 화면 OPEN (입장 현황 0/20, 승인 요청 없음)', '데모 시험 /run, 입장 전', { name: 'run-open-empty', full: true });
    await sp.getByRole('button', { name: '비밀번호 크게 보기' }).click();
    await sp.getByRole('dialog').waitFor();
    await shot(sp, 'staff', 'S-04', '시험 비밀번호 크게 보기(전체화면 오버레이)', '[비밀번호 크게 보기]', { name: 'run-passcode-overlay' });
    await sp.getByRole('button', { name: '닫기' }).click();
  });

  // 학생 화면: 시험 코드 오류 / 입장 / 본인 확인 / 동의 / 환경 점검
  const s1ctx = await studentContext(browser);
  cleanup.push(s1ctx);
  const s1 = await s1ctx.newPage();
  await section('P-09', '시험 없음 안내', async () => {
    await s1.goto(`${BASE}/e/ZZZZZZZZ`);
    await s1.getByText('시험을 찾을 수 없습니다').waitFor();
    await shot(s1, 'student', 'P-09', '안내 - 시험을 찾을 수 없음', '존재하지 않는 시험 코드로 접속', { name: 'notice-not-found' });
  });
  await section('P-01', '입장', async () => {
    await s1.goto(`${BASE}/e/${examCode}`);
    await s1.getByRole('button', { name: '입장', exact: true }).waitFor();
    await shot(s1, 'student', 'P-01', '입장 (학번·시험 비밀번호 빈 폼, 시험 제목 표시)', '/e/{코드} 첫 화면', { name: 'entry' });
    await s1.getByLabel('학번').fill('20269001');
    await s1.getByLabel('시험 비밀번호').fill('000000');
    await s1.getByRole('button', { name: '입장', exact: true }).click();
    await s1.getByText('학번 또는 시험 비밀번호가 맞지 않습니다').waitFor();
    await shot(s1, 'student', 'P-01', '입장 (오류 문구: 학번·비밀번호 불일치)', '틀린 시험 비밀번호로 입장', { name: 'entry-error' });
  });
  await section('P-02', '본인 확인', async () => {
    await s1.getByLabel('시험 비밀번호').fill(PASSCODE);
    await s1.getByRole('button', { name: '입장', exact: true }).click();
    await s1.getByText('학생01(20269001) 님이 맞습니까?').waitFor();
    await shot(s1, 'student', 'P-02', '본인 확인 ("학생01(20269001) 님이 맞습니까?")', '올바른 학번·비밀번호 입력 후', { name: 'confirm' });
    await s1.getByRole('button', { name: '맞습니다' }).click();
    await s1.getByRole('heading', { name: '사전 고지와 동의' }).waitFor();
  });
  await section('P-03', '사전 고지·동의', async () => {
    await shot(s1, 'student', 'P-03', '사전 고지와 동의 (뷰포트)', '본인 확인 직후', { name: 'consent' });
    await shot(s1, 'student', 'P-03', '사전 고지와 동의 (풀페이지)', '같은 화면 전체 스크롤 길이', { name: 'consent-full', full: true });
  });
  await section('P-04', '환경 점검', async () => {
    await s1.getByRole('button', { name: '동의하고 계속' }).click();
    await s1.getByRole('heading', { name: '환경 점검' }).waitFor();
    await shot(s1, 'student', 'P-04', '환경 점검 (전체화면 전: [다음] 비활성)', '동의 직후', { name: 'envcheck-before-fullscreen' });
    await s1.getByRole('button', { name: '전체화면으로 전환' }).click();
    await s1.getByText('전체화면입니다.').waitFor();
    await shot(s1, 'student', 'P-04', '환경 점검 (전체화면 후: [다음] 활성)', '[전체화면으로 전환] 후', { name: 'envcheck-after-fullscreen' });
    await s1.getByRole('button', { name: '다음', exact: true }).click();
    await s1.getByRole('heading', { name: '대기실' }).waitFor();
  });

  // 동의 거부 학생(15), Firefox 흉내(13), 모니터 2대 흉내(14)
  const s15ctx = await studentContext(browser);
  cleanup.push(s15ctx);
  const s15 = await s15ctx.newPage();
  await section('P-03', '동의 거부', async () => {
    await goToConsent(s15, examCode, '20269015', '학생15');
    await s15.getByRole('button', { name: '동의하지 않음' }).click();
    await s15.getByText('동의하지 않으면 응시할 수 없습니다').waitFor();
    await shot(s15, 'student', 'P-03', '사전 고지 - [동의하지 않음] 선택 후 안내', '학생15가 [동의하지 않음]', { name: 'consent-declined' });
  });
  const s13ctx = await studentContext(browser, 'Object.defineProperty(navigator, "userAgentData", { value: undefined, configurable: true });', {
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:128.0) Gecko/20100101 Firefox/128.0',
  });
  cleanup.push(s13ctx);
  const s13 = await s13ctx.newPage();
  await section('P-09', 'Firefox 안내', async () => {
    await goToConsent(s13, examCode, '20269013', '학생13');
    await s13.getByRole('button', { name: '동의하고 계속' }).click();
    await s13.getByText('Chrome 또는 Edge에서만 응시할 수 있습니다').first().waitFor();
    await shot(s13, 'student', 'P-09', '안내 - 지원하지 않는 브라우저(Firefox 흉내)', 'userAgentData 제거 + Firefox UA로 환경 점검 단계 진입(진짜 Firefox는 아님)', { name: 'notice-unsupported-browser' });
  });
  const s14ctx = await studentContext(browser, `${CHROME_BRANDS} Object.defineProperty(window.screen, 'isExtended', { value: true, configurable: true });`);
  cleanup.push(s14ctx);
  const s14 = await s14ctx.newPage();
  await section('P-04', '모니터 2대 경고', async () => {
    await goToConsent(s14, examCode, '20269014', '학생14');
    await s14.getByRole('button', { name: '동의하고 계속' }).click();
    await s14.getByRole('heading', { name: '환경 점검' }).waitFor();
    await s14.getByRole('button', { name: '전체화면으로 전환' }).click();
    await s14.getByText('모니터가 2대 이상 연결되어 있습니다').waitFor();
    await shot(s14, 'student', 'P-04', '환경 점검 - 모니터 2대 이상 경고 문구', 'screen.isExtended=true 덮어쓰기(흉내)', { name: 'envcheck-extended-monitor' });
    await s14.getByRole('button', { name: '다음', exact: true }).click();
    await s14.getByRole('heading', { name: '대기실' }).waitFor();
  });

  // 브라우저 학생 02, 03, 04a(중복 접속용)
  const s2ctx = await studentContext(browser);
  const s3ctx = await studentContext(browser);
  const s4ctx = await studentContext(browser);
  cleanup.push(s2ctx, s3ctx, s4ctx);
  const s2 = await s2ctx.newPage();
  const s3 = await s3ctx.newPage();
  const s4 = await s4ctx.newPage();
  await toWaitingRoom(s2, examCode, '20269002', '학생02');
  await toWaitingRoom(s3, examCode, '20269003', '학생03');
  await toWaitingRoom(s4, examCode, '20269004', '학생04');
  const s20ctx = await studentContext(browser, CHROME_BRANDS, { viewport: TABLET_VP });
  cleanup.push(s20ctx);
  const s20 = await s20ctx.newPage();
  await toWaitingRoom(s20, examCode, '20269020', '학생20');

  // 소켓 가상 학생
  const bots = {};
  for (const no of ['20269005', '20269006', '20269007', '20269008', '20269009', '20269010', '20269011', '20269012']) bots[no] = await new Bot(no, examCode).join();
  cleanup.push({ close: async () => Object.values(bots).forEach((b) => b.disconnect()) });

  await section('P-05', '대기실', async () => {
    await shot(s1, 'student', 'P-05', '대기실 (현재 N/20명 입장)', '준비를 마친 뒤 시험 시작 전', { name: 'waiting-room' });
  });
  await section('S-04', '진행 화면 OPEN (입장 현황)', async () => {
    await sp.waitForTimeout(1500);
    await shot(sp, 'staff', 'S-04', '진행 화면 OPEN (입장 현황 N/20)', '학생 여러 명이 대기실에 입장한 뒤', { name: 'run-open-waiting' });
  });

  // ---------------------------------------------------------------
  // D. 시험 시작 → 응시 화면
  // ---------------------------------------------------------------
  console.log('D. 시험 시작·응시');
  await sp.getByRole('button', { name: '시험 시작' }).click();
  await s1.getByRole('timer').waitFor({ timeout: 8000 });
  await s2.getByRole('timer').waitFor({ timeout: 8000 });
  await s3.getByRole('timer').waitFor({ timeout: 8000 });
  await s4.getByRole('timer').waitFor({ timeout: 8000 });
  await s14.getByRole('timer').waitFor({ timeout: 8000 });
  await s20.getByRole('timer').waitFor({ timeout: 8000 });

  await section('P-06', '응시', async () => {
    await openQuestionOfType(s1, 'MCQ');
    await s1.getByRole('radio').first().check();
    await shot(s1, 'student', 'P-06', '응시 - 객관식 문항 (선택 후, 문항 목록·기록 중 표시·위반 카운터)', '시험 시작 후 객관식 선택', { name: 'taking-mcq' });
    await openQuestionOfType(s1, 'ESSAY');
    await s1.getByLabel('답안 입력').fill('REST는 자원을 URL로 표현하고 HTTP 메서드로 조작하는 API 설계 방식이다.\n상태를 서버에 저장하지 않는다.');
    await s1.getByText(/저장됨 \d\d:\d\d:\d\d/).waitFor();
    await shot(s1, 'student', 'P-06', '응시 - 서술형 문항 (입력 후 "저장됨")', '서술형 입력', { name: 'taking-essay' });
  });
  await section('P-06', '응시 1024x768', async () => {
    // 전체화면 중에는 창 크기를 바꿀 수 없어, 처음부터 1024x768 컨텍스트인 학생20으로 찍는다.
    await openQuestionOfType(s20, 'ESSAY');
    await s20.getByLabel('답안 입력').fill('쿠키는 요청마다 서버로 전송되지만 로컬 스토리지는 브라우저에만 남는다.');
    await s20.getByText(/저장됨 \d\d:\d\d:\d\d/).waitFor();
    await shot(s20, 'student', 'P-06', '응시 - 서술형, 1024x768', '1024x768 컨텍스트의 학생20(서술형 입력 후)', { name: 'taking-essay-1024x768' });
    await openQuestionOfType(s20, 'MCQ');
    await shot(s20, 'student', 'P-06', '응시 - 객관식, 1024x768', '같은 학생의 객관식 문항', { name: 'taking-mcq-1024x768' });
  });

  await section('P-07', '위반 알림', async () => {
    await leaveTab(s1);
    await s1.waitForTimeout(4200);
    await returnToTab(s1);
    await s1.getByText(/위반 1\/5: 화면 이탈/).waitFor({ timeout: 5000 });
    await shot(s1, 'student', 'P-07', '위반 알림 배너 ("위반 1/5: 화면 이탈") + 위반 카운터', 'document.hidden 덮어쓰기로 4초 이탈 흉내', { name: 'violation-notice' });
  });
  await section('P-07', '전체화면 해제 게이트', async () => {
    await s1.evaluate(() => document.exitFullscreen());
    await s1.getByRole('heading', { name: '전체화면으로 돌아가 주세요' }).waitFor({ timeout: 5000 });
    await shot(s1, 'student', 'P-07', '전체화면 해제 게이트(문항 가림)', '실제 document.exitFullscreen()', { name: 'fullscreen-gate' });
    await s1.getByRole('button', { name: '전체화면으로 돌아가기' }).click();
    await s1.getByRole('heading', { name: '전체화면으로 돌아가 주세요' }).waitFor({ state: 'detached' });
  });

  // 학생03: 붙여넣기 5회 → 자동 잠금 / 학생14: 서술형 열어 둠
  await section('P-07', '자동 잠금', async () => {
    await openQuestionOfType(s3, 'ESSAY');
    const essay = s3.getByLabel('답안 입력');
    for (let i = 0; i < 5; i++) await pasteInto(essay, `붙여넣기 시도 ${i + 1}`);
    await s3.getByText('위반이 5회 쌓여 화면이 잠겼습니다').waitFor({ timeout: 6000 });
    await shot(s3, 'student', 'P-07', '자동 잠금 (위반 5회, 감독관 안내 대기)', '붙여넣기 이벤트 5회(흉내)', { name: 'locked-auto' });
  });

  // 가상 학생 신호
  await bots['20269005'].signal('LEAVE', { durationMs: 1500, meta: { cause: 'blur' } });
  await bots['20269006'].signal('LEAVE', { durationMs: 5000, meta: { cause: 'hidden' } });
  await bots['20269007'].signal('LEAVE', { durationMs: 20000, meta: { cause: 'hidden' } });
  await bots['20269008'].signal('PASTE', { meta: { length: 340, blocked: false } });
  await bots['20269008'].signal('PASTE', { meta: { length: 120, blocked: false } });
  await bots['20269008'].signal('LEAVE_START');
  // 학생14: 모니터 2대 신호는 서버가 환경 점검 때 남겼다.
  // 가상 학생 12는 제출(제출 카드 + 설문 응답 1개)
  await bots['20269012'].post('/student/submit', {}, bots['20269012'].token);
  await bots['20269012'].post('/student/survey', { difficulty: 4, comment: '서술형 시간이 조금 부족했습니다.' }, bots['20269012'].token);
  bots['20269012'].disconnect();

  // 늦은 입장(16... 가상 학생 말고 브라우저 학생 17) · 중복 접속(학생04 두 번째 브라우저)
  const s17ctx = await studentContext(browser);
  const s4bctx = await studentContext(browser);
  cleanup.push(s17ctx, s4bctx);
  const s17 = await s17ctx.newPage();
  const s4b = await s4bctx.newPage();
  await section('P-05', '승인 대기(지각)', async () => {
    // 지각 입장은 본인 확인 직후 바로 승인 대기 화면이 된다(동의·환경 점검은 승인 뒤).
    await s17.goto(`${BASE}/e/${examCode}`);
    await s17.getByLabel('학번').fill('20269017');
    await s17.getByLabel('시험 비밀번호').fill(PASSCODE);
    await s17.getByRole('button', { name: '입장', exact: true }).click();
    await s17.getByText('학생17(20269017) 님이 맞습니까?').waitFor();
    await s17.getByRole('button', { name: '맞습니다' }).click();
    await s17.getByRole('heading', { name: '승인 대기' }).waitFor();
    await shot(s17, 'student', 'P-05', '승인 대기 (지각 입장, 감독관 승인 대기)', '시험 시작 후 학생17 입장', { name: 'pending-late' });
  });
  await section('P-05', '승인 대기(중복 접속)', async () => {
    await s4b.goto(`${BASE}/e/${examCode}`);
    await s4b.getByLabel('학번').fill('20269004');
    await s4b.getByLabel('시험 비밀번호').fill(PASSCODE);
    await s4b.getByRole('button', { name: '입장', exact: true }).click();
    await s4b.getByText('학생04(20269004) 님이 맞습니까?').waitFor();
    await s4b.getByRole('button', { name: '맞습니다' }).click();
    await s4b.getByRole('heading', { name: '승인 대기' }).waitFor();
    await shot(s4b, 'student', 'P-05', '승인 대기 (중복 접속: 같은 학번으로 이미 접속 기록)', '학생04를 다른 브라우저에서 두 번째로 입장', { name: 'pending-duplicate' });
  });

  // ---------------------------------------------------------------
  // E. 교수자 대시보드(RUNNING): 경고 · 일시정지 · 시간 추가 조치
  // ---------------------------------------------------------------
  console.log('E. 감독 대시보드·조치');
  await sp.reload();
  await card(sp, '20269001').waitFor();
  await card(sp, '20269003').and(sp.locator('[data-locked="true"]')).waitFor({ timeout: 8000 });

  await section('S-04', '조치: 경고', async () => {
    await selectCard(sp, '20269001', '학생01');
    await sp.getByLabel('사유(경고는 학생에게 보이는 메시지)').fill('옆 사람 화면을 보지 마세요');
    await shot(sp, 'staff', 'S-04', '조치 대화상자 - 경고 메시지 입력', '카드 [조치] 선택 후 사유 입력(전송 전)', { name: 'action-warn-input' });
    await sp.getByRole('button', { name: '경고 메시지 보내기' }).click();
    const warning = s1.getByRole('dialog', { name: '감독관 안내' });
    await warning.waitFor({ timeout: 5000 });
    await shot(s1, 'student', 'P-07', '경고 대화상자 ("감독관 안내")', '교수자가 [경고 메시지 보내기]', { name: 'warning-dialog' });
    await warning.getByRole('button', { name: '확인' }).click();
  });
  await section('S-04', '조치: 일시정지', async () => {
    await selectCard(sp, '20269002', '학생02');
    await sp.getByLabel('사유(경고는 학생에게 보이는 메시지)').fill('현장 확인을 위해 잠시 멈춥니다');
    await shot(sp, 'staff', 'S-04', '조치 대화상자 - 일시정지 사유 입력', '학생02 선택, 사유 입력(전송 전)', { name: 'action-pause-input' });
    await sp.getByRole('button', { name: '일시정지', exact: true }).click();
    await s2.getByText('감독관이 응시를 일시정지했습니다').waitFor({ timeout: 5000 });
    await shot(s2, 'student', 'P-07', '일시정지 (감독관 일시정지)', '교수자가 [일시정지]', { name: 'paused-by-staff' });
    await selectCard(sp, '20269002', '학생02');
    await sp.getByLabel('사유(경고는 학생에게 보이는 메시지)').fill('설명 지연으로 시간을 늘립니다');
    await sp.getByLabel('추가할 시간(분)').fill('10');
    await shot(sp, 'staff', 'S-04', '조치 대화상자 - 시간 추가 입력(일시정지 학생 선택 상태)', '추가할 시간 10분 입력', { name: 'action-add-time-input' });
    await sp.getByRole('button', { name: '시간 추가', exact: true }).click();
    await sp.waitForTimeout(500);
  });
  await section('S-04', '조치: 재개(잠금 학생)', async () => {
    await selectCard(sp, '20269003', '학생03');
    await sp.getByLabel('사유(경고는 학생에게 보이는 메시지)').fill('현장 확인 후 재개');
    await shot(sp, 'staff', 'S-04', '조치 대화상자 - 잠금 학생 선택 ([재개]·[잠겨 있던 시간 N분 추가])', '자동 잠금된 학생03 선택', { name: 'action-resume-locked' });
  });

  // 카드 상태가 모두 모이도록 잠시 대기
  await sp.waitForTimeout(1500);
  await section('S-04', '대시보드(승인 요청·카드 상태)', async () => {
    // 앞 단계에서 열린 학생 상세 Sheet가 있으면 닫아 카드 격자 전체가 보이게 한다.
    if (await sp.getByRole('dialog').first().isVisible()) {
      await sp.keyboard.press('Escape');
      await sp.waitForTimeout(500);
    }
    // 승인 요청은 알림 줄(role=status)의 "승인 요청 N건 [보기]"로 여는 Sheet에 있다. 알림 줄이 뜰 때까지 기다린다.
    await sp.getByRole('status').filter({ hasText: /승인 요청 \d+건/ }).waitFor({ timeout: 8000 });
    await shot(sp, 'staff', 'S-04', 'RUNNING 감독 대시보드 (초록·INFO 점·WARN·ALERT·잠금·일시정지·미입장·제출 카드 + 승인 요청 2건)', '가상 신호 + 브라우저 학생, 뷰포트', { name: 'dashboard-running' });
    await shot(sp, 'staff', 'S-04', 'RUNNING 감독 대시보드 풀페이지 (카드 20장 전체)', '같은 화면 풀페이지', { name: 'dashboard-running-full', full: true });
    await sp.setViewportSize(TABLET_VP);
    await shot(sp, 'staff', 'S-04', 'RUNNING 감독 대시보드 1024x768 (뷰포트)', '같은 화면 1024x768', { name: 'dashboard-running-1024x768' });
    await shot(sp, 'staff', 'S-04', 'RUNNING 감독 대시보드 1024x768 (풀페이지)', '같은 화면 1024x768 풀페이지', { name: 'dashboard-running-1024x768-full', full: true });
    await sp.setViewportSize(STAFF_VP);
  });

  await section('S-05', '학생 상세 패널', async () => {
    await card(sp, '20269001').getByRole('button', { name: '학생01 상세 보기' }).click();
    const panel = sp.getByRole('dialog', { name: '학생01 (20269001) 상세' });
    await panel.getByTestId('signal-item').first().waitFor({ timeout: 8000 });
    await shot(sp, 'staff', 'S-05', '학생 상세 패널 - 신호 타임라인·조치 기록(학생01)', '카드의 [상세] 클릭. 패널이 카드 목록 아래에 인라인으로 열려 풀페이지로 캡처', { name: 'student-panel-timeline', full: true });
    await panel.getByRole('button', { name: '닫기' }).click();
    await card(sp, '20269003').getByRole('button', { name: '학생03 상세 보기' }).click();
    const panel3 = sp.getByRole('dialog', { name: '학생03 (20269003) 상세' });
    await panel3.getByTestId('signal-item').first().waitFor({ timeout: 8000 });
    await shot(sp, 'staff', 'S-05', '학생 상세 패널 - 잠긴 학생(위반 5회, 자동 일시정지 기록)', '학생03 [상세]. 풀페이지로 캡처', { name: 'student-panel-locked', full: true });
    await panel3.getByRole('button', { name: '닫기' }).click();
  });

  await section('S-02', '시험 목록 (RUNNING)', async () => {
    await sp2.goto(`${BASE}/staff/exams`);
    await sp2.getByRole('row').filter({ hasText: DEMO_TITLE }).waitFor();
    await shot(sp2, 'staff', 'S-02', '시험 목록 (진행 중 시험은 [삭제] 비활성 + 사유 문구)', 'RUNNING 시험이 있는 /staff/exams', { name: 'exam-list-running' });
  });

  // 네트워크 장애: 가상 학생 3명의 소켓을 동시에 끊고 유예(10초)가 지나길 기다린다
  await section('S-04', '네트워크 장애 배너', async () => {
    for (const no of ['20269009', '20269010', '20269011']) bots[no].disconnect();
    await sp.getByText(/네트워크 장애 의심/).waitFor({ timeout: 30000 });
    await shot(sp, 'staff', 'S-04', '네트워크 장애 의심 배너 (3명 동시 연결 끊김) + 카드 "연결 끊김"', '가상 학생 3명 소켓 동시 종료', { name: 'dashboard-network-incident' });
  });

  // 승인·거절: 학생17 거절 → 거절 안내, 학생04 중복 승인 → 기존 세션 종료 안내
  await section('P-09', '입장 거절 안내', async () => {
    const item = await openApprovals(sp, '20269017');
    await shot(sp, 'staff', 'S-04', '진행 화면 - 승인 요청 Sheet(지각·중복 사유 입력칸, [승인]/[거절])', '알림 줄 [보기]로 연 우측 Sheet', { name: 'run-approvals' });
    await item.getByLabel('사유').fill('현장 확인 완료');
    await item.getByRole('button', { name: '거절' }).click();
    await closeApprovals(sp);
    await s17.getByText('입장이 거절되었습니다').waitFor({ timeout: 8000 });
    await shot(s17, 'student', 'P-09', '안내 - 입장 거절', '교수자가 지각 요청을 [거절]', { name: 'notice-rejected' });
  });
  await section('P-09', '세션 종료 안내', async () => {
    const item = await openApprovals(sp, '20269004');
    await item.getByRole('button', { name: '현장 확인 완료' }).click(); // 빠른 입력 칩
    await item.getByRole('button', { name: '승인', exact: true }).click();
    await closeApprovals(sp);
    await s4.getByText('다른 기기에서 접속하여 이 화면은 종료되었습니다').waitFor({ timeout: 8000 });
    await shot(s4, 'student', 'P-09', '안내 - 다른 기기 접속으로 세션 종료(기존 기기 화면)', '중복 접속 요청을 [승인]하면 기존 기기가 종료됨', { name: 'notice-revoked' });
  });

  // 입장 마감(신규 입장 차단)
  await section('P-09', '입장 마감 안내', async () => {
    await sp.getByLabel('신규 입장 차단').click();
    await sp.waitForTimeout(1000);
    const s18ctx = await studentContext(browser);
    cleanup.push(s18ctx);
    const s18 = await s18ctx.newPage();
    await s18.goto(`${BASE}/e/${examCode}`);
    await s18.getByLabel('학번').fill('20269018');
    await s18.getByLabel('시험 비밀번호').fill(PASSCODE);
    await s18.getByRole('button', { name: '입장', exact: true }).click();
    await s18.getByText('학생18(20269018) 님이 맞습니까?').waitFor();
    await s18.getByRole('button', { name: '맞습니다' }).click();
    await s18.getByText('입장이 마감되었습니다').waitFor({ timeout: 8000 });
    await shot(s18, 'student', 'P-09', '안내 - 입장 마감(신규 입장 차단)', '[신규 입장 차단] 켠 뒤 학생18이 입장 시도', { name: 'notice-entry-closed' });
    await sp.getByLabel('신규 입장 차단').click();
  });

  // ---------------------------------------------------------------
  // F. 제출 · 설문 · 시험 종료 · 결과 · 설문 집계
  // ---------------------------------------------------------------
  console.log('F. 제출·종료·결과');
  await section('P-06', '제출 확인', async () => {
    await s1.getByRole('button', { name: '제출', exact: true }).click();
    await s1.getByRole('button', { name: '제출하기' }).waitFor();
    await shot(s1, 'student', 'P-06', '제출 확인 대화상자 (미응답 문항 수 안내)', '[제출] 클릭', { name: 'submit-confirm' });
    await s1.getByRole('button', { name: '제출하기' }).click();
    await s1.getByRole('heading', { name: '제출이 완료되었습니다' }).waitFor();
    await shot(s1, 'student', 'P-08', '제출 완료 + 종료 설문(난이도·의견, 익명 안내)', '제출 직후', { name: 'submitted-survey' });
    await s1.getByRole('radio', { name: '3' }).check();
    await s1.getByLabel('교수님께 하고 싶은 말').fill('시험이 무난했습니다.');
    await s1.getByRole('button', { name: '설문 제출' }).click();
    await s1.getByText('설문에 응해 주셔서 감사합니다').waitFor();
    await shot(s1, 'student', 'P-08', '설문 제출 완료 ("설문에 응해 주셔서 감사합니다")', '[설문 제출]', { name: 'survey-done' });
  });

  await section('S-04', '시험 종료', async () => {
    await sp.getByRole('button', { name: '시험 종료' }).click();
    await sp.getByRole('dialog').waitFor();
    await shot(sp, 'staff', 'S-04', '시험 종료 확인 대화상자', '[시험 종료] 클릭', { name: 'run-end-confirm' });
    await sp.getByRole('dialog').getByRole('button', { name: '확인' }).click();
    await sp.getByRole('link', { name: '결과 보기' }).waitFor();
    await sp.waitForTimeout(800);
    await shot(sp, 'staff', 'S-04', '진행 화면 ENDED (결과·설문 링크, 카드 제출/종료 상태)', '시험 종료 후 /run', { name: 'run-ended', full: true });
  });

  await section('P-09', '종료 후 입장 오류', async () => {
    const s19ctx = await studentContext(browser);
    cleanup.push(s19ctx);
    const s19 = await s19ctx.newPage();
    await s19.goto(`${BASE}/e/${examCode}`);
    await s19.getByLabel('학번').fill('20269019');
    await s19.getByLabel('시험 비밀번호').fill(PASSCODE);
    await s19.getByRole('button', { name: '입장', exact: true }).click();
    await s19.getByRole('alert').or(s19.getByText('입장할 수 없는')).first().waitFor({ timeout: 8000 });
    await shot(s19, 'student', 'P-01', '입장 오류 - 종료된 시험(지금은 입장할 수 없음)', '시험 종료 후 입장 시도', { name: 'entry-error-ended' });
  });

  await section('S-06', '결과·채점', async () => {
    await sp2.goto(`${BASE}/staff/exams/${examId}/results`);
    await sp2.getByRole('row').filter({ hasText: '20269001' }).first().waitFor();
    await shot(sp2, 'staff', 'S-06', '결과·채점 (표 + 서술형 미채점)', '종료 직후 /results', { name: 'results-ungraded' });
    const who = '20269001 학생01';
    const score = sp2.getByLabel(`${who} 6번 문항 서술형 점수`).or(sp2.getByLabel(new RegExp(`${who} \\d번 문항 서술형 점수`))).first();
    await score.fill('20');
    await score.locator('xpath=following::button[1]').click();
    await sp2.getByText('점수를 저장했습니다.').waitFor();
    await shot(sp2, 'staff', 'S-06', '결과·채점 (점수 저장 성공, 총점 갱신)', '서술형 점수 입력 후 [점수 저장]', { name: 'results-graded' });
    await shot(sp2, 'staff', 'S-06', '결과·채점 풀페이지', '같은 화면 풀페이지', { name: 'results-graded-full', full: true });
  });

  await section('S-07', '설문 집계', async () => {
    await sp2.goto(`${BASE}/staff/exams/${examId}/survey`);
    await sp2.getByText(/응답 \d+개/).waitFor();
    await shot(sp2, 'staff', 'S-07', '설문 집계 (응답 수·평균 난이도·분포·의견)', '종료 후 /survey', { name: 'survey-summary' });
  });
} catch (e) {
  console.error('치명적 오류:', e);
  exitCode = 1;
} finally {
  for (const c of cleanup) await c.close().catch(() => undefined);
  await browser.close().catch(() => undefined);
}

// ---------- INDEX.md ----------
const sorted = [...rows].sort((a, b) => (a.side === b.side ? a.file.localeCompare(b.file) : a.side === 'staff' ? -1 : 1));
const esc = (s) => String(s).replaceAll('|', '\\|');
const lines = [
  '# 화면 캡처 목록',
  '',
  '현재(리디자인 전) 서비스의 화면 캡처다. `scripts/ui-capture.mjs`가 자동 생성한다(실행 방법: [README.md](README.md)).',
  '화면 ID는 SPEC 3장 화면 목록을 따른다(S-xx 교수자, P-xx 학생). 교수자 화면 1440x900, 학생 화면 1280x800, 별도 표시한 것만 1024x768. 데모 데이터만 담겨 있어 개인정보는 없다.',
  '',
  `만든 이미지: ${rows.length}장 (교수자 ${rows.filter((r) => r.side === 'staff').length}, 학생 ${rows.filter((r) => r.side === 'student').length})`,
  '',
  '| 화면 ID | 상태 | 파일 | 캡처 방법 |',
  '|---|---|---|---|',
  ...sorted.map((r) => `| ${r.id} | ${esc(r.state)} | [${r.file}](${r.file}) | ${esc(r.how)} |`),
  '',
  '## 못 찍은 화면',
  '',
  ...(misses.length ? ['| 화면 ID | 상태 | 이유 |', '|---|---|---|', ...misses.map((m) => `| ${m.id} | ${esc(m.state)} | ${esc(m.reason)} |`)] : ['없음(스크립트가 시도한 항목은 모두 촬영됨).']),
  '',
];
let notes = '';
try {
  notes = await readFile(join(OUT, 'NOTES.md'), 'utf8');
} catch {
  /* NOTES.md는 선택 */
}
await writeFile(join(OUT, 'INDEX.md'), lines.join('\n') + (notes ? `\n${notes}\n` : ''), 'utf8');
console.log(`완료: ${rows.length}장, 못 찍음 ${misses.length}건`);
process.exitCode = exitCode;
