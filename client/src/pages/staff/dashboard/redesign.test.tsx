// @vitest-environment jsdom
// 감독 대시보드 리디자인(계획 4 Task 2): 상태 배지 매핑, 색 없이 구분, 요약 줄, 우측 Sheet(열림·닫힘·포커스), 위험 조치 확인 단계.
import { VIOLATION_LIMIT, type AttemptSummary } from '@exam/shared';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../staffApi', async (orig) => ({
  ...(await orig<typeof import('../staffApi')>()),
  postAction: vi.fn(),
  getTimeline: vi.fn(),
}));

const handlers = new Map<string, (...args: unknown[]) => void>();
const fakeSocket = {
  connected: false,
  on: vi.fn((ev: string, h: (...args: unknown[]) => void) => {
    handlers.set(ev, h);
    return fakeSocket;
  }),
  off: vi.fn(),
  emit: vi.fn(),
  disconnect: vi.fn(),
};
vi.mock('../../../socket', () => ({ connectStaffSocket: () => fakeSocket }));

import { STATUSES } from '@/components/StatusBadge';
import { t } from '../../../copy/ko';
import * as staffApi from '../staffApi';
import { DashboardCards } from './DashboardCards';
import { cardStatus } from './StudentCard';
import { summarize } from './SummaryBar';
import { useDashboard } from './useDashboard';

const EXAM_ID = '11111111-1111-4111-8111-111111111111';
const emitServer = (ev: string, payload: unknown) => act(() => handlers.get(ev)!(payload));

const summary = (i: number, over: Partial<AttemptSummary> = {}): AttemptSummary => ({
  attemptId: `att-${i}`,
  studentNo: `2024${String(i).padStart(4, '0')}`,
  name: `학생${String(i).padStart(2, '0')}`,
  state: 'ACTIVE',
  ready: true,
  consentDeclined: false,
  violationCount: 0,
  unackedSeverity: 'NONE',
  locked: false,
  connected: true,
  away: false,
  extraSeconds: 0,
  deadline: Date.now() + 600_000,
  pausedAt: null,
  lastSignal: null,
  ...over,
});

function Harness({ status }: { status?: string }) {
  const dash = useDashboard(EXAM_ID);
  return <DashboardCards dash={dash} status={status} rosterCount={4} />;
}

const renderDash = (attempts: AttemptSummary[], opts: { status?: string; ready?: number } = {}) => {
  const utils = render(
    <MemoryRouter>
      <Harness status={opts.status} />
    </MemoryRouter>,
  );
  emitServer('dashboard:snapshot', {
    exam: { id: EXAM_ID, title: '시험', status: opts.status ?? 'RUNNING', endsAt: null, lockNewEntry: false, serverNow: Date.now(), ready: opts.ready ?? 0, total: attempts.length },
    attempts,
    pendingApprovals: [],
    networkIncident: null,
  });
  return utils;
};
const cardOf = (name: string) => screen.getAllByTestId('student-card').find((c) => c.textContent?.includes(name))!;

beforeEach(() => {
  handlers.clear();
  fakeSocket.connected = false;
  vi.mocked(staffApi.postAction).mockResolvedValue({ attempt: { id: 'x', state: 'ACTIVE' } });
  vi.mocked(staffApi.getTimeline).mockImplementation(async () => ({ attempt: summary(1), signals: [], truncated: false, actions: [] }));
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('cardStatus: 서버 상태·신호 수준·잠금·연결 → StatusBadge 상태', () => {
  const cases: Array<[string, Partial<AttemptSummary>, ReturnType<typeof cardStatus>]> = [
    ['미입장', { state: null, attemptId: null, connected: false }, 'absent'],
    ['제출', { state: 'SUBMITTED' }, 'done'],
    ['종료(교수자)', { state: 'TERMINATED' }, null],
    ['거절', { state: 'REJECTED' }, null],
    ['잠금(일시정지+locked)', { state: 'PAUSED', locked: true, unackedSeverity: 'WARN' }, 'locked'],
    ['일시정지', { state: 'PAUSED', unackedSeverity: 'ALERT' }, 'paused'],
    ['승인 대기', { state: 'PENDING_APPROVAL' }, 'attention'],
    ['응시 + ALERT', { unackedSeverity: 'ALERT' }, 'danger'],
    ['응시 + WARN', { unackedSeverity: 'WARN' }, 'attention'],
    ['응시 중 연결 끊김', { connected: false }, 'attention'],
    ['대기', { state: 'WAITING' }, 'info'],
    ['대기 중 연결 끊김(첫 하트비트 전)', { state: 'WAITING', connected: false }, 'info'],
    ['응시 + INFO', { unackedSeverity: 'INFO' }, 'info'],
    ['응시 + 신호 없음', {}, 'ok'],
  ];
  it.each(cases)('%s', (_name, over, expected) => {
    expect(cardStatus(summary(1, over))).toBe(expected);
  });

  it('StatusBadge의 8가지 상태를 모두 쓸 수 있다(미사용 상태 없음)', () => {
    const used = new Set(cases.map(([, , s]) => s).filter((s) => s !== null));
    expect([...used].sort()).toEqual([...STATUSES].sort());
  });
});

describe('카드는 색 없이도 구분된다', () => {
  it('상태마다 배지의 글자와 아이콘 모양이 모두 다르다', () => {
    const scenarios: Array<Partial<AttemptSummary>> = [
      { state: null, attemptId: null, connected: false },
      { state: 'SUBMITTED' },
      { state: 'TERMINATED' },
      { state: 'PAUSED', locked: true },
      { state: 'PAUSED' },
      { unackedSeverity: 'ALERT' },
      { unackedSeverity: 'WARN' },
      { unackedSeverity: 'INFO' },
      {},
    ];
    renderDash(scenarios.map((over, i) => summary(i + 1, over)));
    const signatures = screen.getAllByTestId('student-card').map((c) => {
      const badge = c.querySelector('span[class*="rounded-button"][class*="border"]')!;
      const icon = [...(badge.querySelector('svg')?.classList ?? [])].find((x) => x.startsWith('lucide-') && x !== 'lucide');
      return `${badge.textContent}|${icon}`;
    });
    expect(new Set(signatures).size).toBe(scenarios.length);
    // 글자만으로도, 아이콘만으로도 서로 구분된다
    expect(new Set(signatures.map((s) => s.split('|')[0])).size).toBe(scenarios.length);
    expect(new Set(signatures.map((s) => s.split('|')[1])).size).toBe(scenarios.length);
  });

  it('위반은 "위반 n/5" 글자와 진행 막대로 보이고, 최근 신호는 시각과 함께 한 줄이다', () => {
    renderDash([summary(1, { violationCount: 2, lastSignal: { type: 'FULLSCREEN_EXIT', severity: 'WARN', receivedAt: Date.UTC(2026, 0, 1, 3, 4, 5) } })]);
    const card = cardOf('학생01');
    expect(within(card).getByText(t.staff.dash.violations(2, VIOLATION_LIMIT))).toBeTruthy();
    expect(within(card).getByTestId('violation-bar').style.width).toBe('40%');
    expect(within(card).getByText(t.staff.dash.signalSummary('FULLSCREEN_EXIT', null, null))).toBeTruthy();
    expect(card.querySelector('small')?.textContent).toMatch(/\d/); // 시각 표기는 실행 환경 로케일에 따라 다르다
  });

  it('제출·종료 카드는 흐리게(data-dim) 표시된다', () => {
    renderDash([summary(1, { state: 'SUBMITTED' }), summary(2, { state: 'TERMINATED' }), summary(3)]);
    expect(cardOf('학생01').getAttribute('data-dim')).toBe('true');
    expect(cardOf('학생02').getAttribute('data-dim')).toBe('true');
    expect(cardOf('학생03').getAttribute('data-dim')).toBe('false');
  });
});

describe('요약 줄', () => {
  it('summarize: 상태별 개수(잠김은 일시정지에 넣지 않는다, 확인 필요는 입장해 있는 WARN·ALERT)', () => {
    const counts = summarize([
      summary(1),
      summary(2, { unackedSeverity: 'WARN' }),
      summary(3, { unackedSeverity: 'ALERT', state: 'PAUSED' }),
      summary(4, { state: 'PAUSED', locked: true, unackedSeverity: 'WARN' }),
      summary(5, { unackedSeverity: 'INFO' }),
      summary(6, { state: null, attemptId: null }),
      summary(7, { state: 'SUBMITTED', unackedSeverity: 'WARN' }),
      summary(8, { state: 'TERMINATED' }),
    ]);
    expect(counts).toEqual({ all: 8, attention: 3, locked: 1, paused: 1, absent: 1, submitted: 1 });
  });

  it('RUNNING 이후에는 상태별 개수를 ko.ts 용어로 보인다', () => {
    renderDash([summary(1), summary(2, { unackedSeverity: 'WARN' }), summary(3, { state: 'PAUSED', locked: true }), summary(4, { state: null, attemptId: null }), summary(5, { state: 'SUBMITTED' })]);
    const bar = screen.getByRole('list', { name: t.staff.dash.summaryLabel });
    const num = (key: string) => bar.querySelector(`[data-summary="${key}"] strong`)?.textContent;
    expect([num('all'), num('attention'), num('locked'), num('paused'), num('absent'), num('submitted')]).toEqual(['5', '1', '1', '0', '1', '1']);
    const text = bar.textContent ?? '';
    for (const w of [t.staff.dash.summaryAll, t.staff.dash.summaryAttention, t.ui.status.locked, t.ui.status.paused, t.ui.status.absent, t.ui.status.done]) expect(text).toContain(w);
    // 개수는 카드 변화를 따라간다
    emitServer('attempt:updated', summary(1, { state: 'PAUSED' }));
    expect(bar.querySelector('[data-summary="paused"] strong')?.textContent).toBe('1');
  });

  it('입장 열기(OPEN) 단계에서는 "준비 완료 N/M"만 보이고, 검색·정렬은 그대로 있다', () => {
    renderDash([summary(1), summary(2)], { status: 'OPEN', ready: 1 });
    const region = screen.getByRole('region', { name: t.staff.run.waiting });
    expect(within(region).getByText(t.staff.run.readyLabel)).toBeTruthy();
    expect(within(region).getByText(t.staff.run.waitingCount(1, 2))).toBeTruthy();
    expect(screen.queryByRole('list', { name: t.staff.dash.summaryLabel })).toBeNull();
    expect(screen.getByLabelText(t.staff.dash.search)).toBeTruthy();
    expect(screen.getByLabelText(t.staff.dash.sort)).toBeTruthy();
  });
});

describe('우측 Sheet(상세+조치)', () => {
  const openBtn = (name: string) => within(cardOf(name)).getByRole('button', { name: t.staff.panel.openLabel(name) });

  it('[상세]로 열고 [닫기]로 닫으면 포커스가 그 카드의 [상세] 버튼으로 돌아온다', async () => {
    renderDash([summary(1), summary(2)]);
    const btn = openBtn('학생01');
    btn.focus();
    fireEvent.click(btn);
    const dlg = await screen.findByRole('dialog', { name: t.staff.panel.title('학생01', '20240001') });
    await waitFor(() => expect(dlg.contains(document.activeElement)).toBe(true));
    fireEvent.click(within(dlg).getByRole('button', { name: t.ui.close }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(btn));
  });

  it('Esc로도 닫히고 포커스가 돌아온다', async () => {
    renderDash([summary(1)]);
    const btn = openBtn('학생01');
    fireEvent.click(btn);
    const dlg = await screen.findByRole('dialog');
    fireEvent.keyDown(dlg, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(btn));
  });

  it('열려 있어도 다른 카드를 누르면 패널이 그 학생으로 바뀐다(바깥을 눌러도 저절로 닫히지 않는다)', async () => {
    renderDash([summary(1), summary(2)]);
    fireEvent.click(openBtn('학생01'));
    await screen.findByRole('dialog', { name: t.staff.panel.title('학생01', '20240001') });
    fireEvent.pointerDown(document.body);
    fireEvent.click(openBtn('학생02'));
    expect(await screen.findByRole('dialog', { name: t.staff.panel.title('학생02', '20240002') })).toBeTruthy();
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
  });

  it('[조치]는 패널을 열고 aria-pressed로 열린 상태를 알리며, 다시 누르면 닫는다', async () => {
    renderDash([summary(1)]);
    const act1 = within(cardOf('학생01')).getByRole('button', { name: t.staff.dash.select });
    expect(act1.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(act1);
    await screen.findByRole('dialog');
    expect(act1.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByLabelText(t.staff.dash.reasonLabel)).toBeTruthy();
    fireEvent.click(act1);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('[상세]를 같은 학생에게 다시 누르면 기록을 다시 불러오고 입력 중인 사유는 유지한다', async () => {
    renderDash([summary(1)]);
    fireEvent.click(openBtn('학생01'));
    await screen.findByRole('dialog');
    await waitFor(() => expect(staffApi.getTimeline).toHaveBeenCalledTimes(1));
    fireEvent.change(screen.getByLabelText(t.staff.dash.reasonLabel), { target: { value: '입력 중' } });
    fireEvent.click(openBtn('학생01'));
    await waitFor(() => expect(staffApi.getTimeline).toHaveBeenCalledTimes(2));
    expect((screen.getByLabelText(t.staff.dash.reasonLabel) as HTMLInputElement).value).toBe('입력 중');
  });

  it('조치는 확인·경고 / 제어 / 위험 세 묶음으로 나뉘고, 위험 묶음에만 [응시 종료]가 있다', async () => {
    renderDash([summary(1)]);
    fireEvent.click(within(cardOf('학생01')).getByRole('button', { name: t.staff.dash.select }));
    const confirmGroup = await screen.findByRole('group', { name: t.staff.dash.groupConfirm });
    const control = screen.getByRole('group', { name: t.staff.dash.groupControl });
    const danger = screen.getByRole('group', { name: t.staff.dash.groupDanger });
    expect(within(confirmGroup).getByRole('button', { name: t.staff.dash.warn })).toBeTruthy();
    expect(within(control).getByRole('button', { name: t.staff.dash.pause })).toBeTruthy();
    expect(within(control).getByRole('button', { name: t.staff.dash.addTime })).toBeTruthy();
    expect(within(danger).getByRole('button', { name: t.staff.dash.terminate })).toBeTruthy();
    expect(within(control).queryByRole('button', { name: t.staff.dash.terminate })).toBeNull();
  });

  it('사유 입력란은 필수 표시가 있고 빈 채로 시작한다(비어 있으면 조치 버튼은 비활성)', async () => {
    renderDash([summary(1)]);
    fireEvent.click(within(cardOf('학생01')).getByRole('button', { name: t.staff.dash.select }));
    const box = (await screen.findByLabelText(t.staff.dash.reasonLabel)) as HTMLInputElement;
    expect(box.value).toBe('');
    expect(box.getAttribute('aria-required')).toBe('true');
    expect(screen.getByText(t.staff.dash.reasonRequiredMark)).toBeTruthy();
    expect((screen.getByRole('button', { name: t.staff.dash.warn }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: t.staff.dash.terminate }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('위험 조치: 확인 단계에서 [취소]에 포커스가 있고, Esc(패널 닫기)나 취소로는 호출되지 않는다', async () => {
    renderDash([summary(1)]);
    fireEvent.click(within(cardOf('학생01')).getByRole('button', { name: t.staff.dash.select }));
    fireEvent.change(await screen.findByLabelText(t.staff.dash.reasonLabel), { target: { value: '본인 요청' } });
    fireEvent.click(screen.getByRole('button', { name: t.staff.dash.terminate }));
    const step = screen.getByRole('group', { name: t.staff.dash.terminateConfirmTitle });
    expect(within(step).getByText(t.staff.dash.terminateConfirmBody)).toBeTruthy();
    await waitFor(() => expect(document.activeElement).toBe(within(step).getByRole('button', { name: t.staff.common.cancel })));
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(staffApi.postAction).not.toHaveBeenCalled();
  });
});
