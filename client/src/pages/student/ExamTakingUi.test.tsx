// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../student/studentApi', async (orig) => ({
  ...(await orig<typeof import('../../student/studentApi')>()),
  getStudentExam: vi.fn(),
  postSubmit: vi.fn(),
}));

import { t } from '../../copy/ko';
import * as api from '../../student/studentApi';
import { ExamTaking, type ExamSocket } from './ExamTaking';
import { ViolationAlert } from './ViolationAlert';

type Handler = (payload?: unknown) => void;
const handlers = new Map<string, Handler[]>();
const fakeSocket = {
  connected: true,
  on: vi.fn((ev: string, h: Handler) => {
    handlers.set(ev, [...(handlers.get(ev) ?? []), h]);
  }),
  off: vi.fn((ev: string, h: Handler) => {
    handlers.set(ev, (handlers.get(ev) ?? []).filter((x) => x !== h));
  }),
  emit: vi.fn(),
  timeout: () => ({ emit: vi.fn() }),
};
const serverEmit = (ev: string, payload?: unknown) => act(() => (handlers.get(ev) ?? []).forEach((h) => h(payload)));

const QUESTIONS: api.StudentQuestion[] = [
  { id: 'q1', type: 'MCQ', prompt: '1+1은?', points: 2, choices: [{ id: 'c1', text: '둘' }, { id: 'c2', text: '셋' }] },
  { id: 'q2', type: 'ESSAY', prompt: '설명하시오', points: 5 },
];

function renderTaking(over: { state?: 'ACTIVE' | 'PAUSED'; violationCount?: number; locked?: boolean; answers?: api.StudentExam['answers'] } = {}) {
  vi.mocked(api.getStudentExam).mockResolvedValue({ questions: QUESTIONS, answers: over.answers ?? [], pasteMode: 'RECORD' } as api.StudentExam);
  return render(
    <ExamTaking
      examCode="ABCD2345"
      token="tok"
      socket={fakeSocket as unknown as ExamSocket}
      state={over.state ?? 'ACTIVE'}
      deadline={Date.now() + 754_000}
      clock={{ now: () => Date.now() }}
      violationCount={over.violationCount ?? 0}
      locked={over.locked}
      connected
      onRefresh={vi.fn()}
    />,
  );
}

beforeEach(() => {
  localStorage.clear();
  handlers.clear();
  Object.defineProperty(document, 'fullscreenElement', { value: document.documentElement, configurable: true });
});
afterEach(() => {
  Reflect.deleteProperty(document, 'fullscreenElement');
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
});

/** 진한 경고색(danger) 계열 클래스를 가진 요소를 찾는다. */
const dangerElements = () => Array.from(document.querySelectorAll('[class]')).filter((el) => /(^|\s)(bg|border|text)-danger/.test(el.getAttribute('class') ?? ''));

describe('상시 경고색 없음, 위반 때만 강조', () => {
  it('정상 응시 중에는 강조 알림이 없고 진한 경고색(danger) 요소도 없다', async () => {
    renderTaking();
    await screen.findByText('1+1은?');
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByTestId('violation-alert')).toBeNull();
    expect(dangerElements()).toEqual([]);
    // 상단 바는 중립 톤이고 기록 안내는 항상 있다
    const header = screen.getByTestId('exam-header');
    expect(header.className).toContain('bg-canvas');
    expect(header.className).not.toMatch(/attention|danger/);
    expect(within(header).getByText(t.student.taking.recording)).toBeTruthy();
    expect(within(header).getByText('위반 0/5')).toBeTruthy();
  });

  it('위반이 오면 강조 알림이 뜨고(아이콘+글자), 닫아도 카운터는 남는다', async () => {
    renderTaking();
    await screen.findByText('1+1은?');
    serverEmit('violation:counted', { count: 1, limit: 5, type: 'LEAVE' });
    const alert = screen.getByTestId('violation-alert');
    expect(alert.getAttribute('role')).toBe('status');
    expect(alert.textContent).toBe('위반 1/5: 화면 이탈');
    expect(alert.querySelector('svg')).not.toBeNull(); // 색 없이도 구분되는 아이콘
    expect(dangerElements().length).toBeGreaterThan(0);
    fireEvent.click(within(alert).getByRole('button', { name: t.ui.dismissNotification }));
    expect(screen.queryByTestId('violation-alert')).toBeNull();
    expect(screen.getByText('위반 1/5')).toBeTruthy();
  });

  it('알림은 몇 초 뒤 저절로 접히고 새 위반이 오면(serial 변경) 다시 펼쳐진다', () => {
    vi.useFakeTimers();
    const { rerender } = render(<ViolationAlert message="위반 1/5: 화면 이탈" serial={1} />);
    expect(screen.queryByTestId('violation-alert')).not.toBeNull();
    act(() => void vi.advanceTimersByTime(9000));
    expect(screen.queryByTestId('violation-alert')).toBeNull();
    rerender(<ViolationAlert message="위반 1/5: 화면 이탈" serial={2} />);
    expect(screen.queryByTestId('violation-alert')).not.toBeNull();
  });
});

describe('잠금·일시정지 카드', () => {
  it('감독관 일시정지: 제목·이유·"시간은 계속 흐릅니다"·남은 시간·이어서 응시 안내가 있다', async () => {
    renderTaking({ state: 'PAUSED', locked: false });
    const card = await screen.findByTestId('locked-card');
    expect(card.getAttribute('data-reason')).toBe('paused');
    expect(within(card).getByRole('heading', { name: t.student.taking.lockedTitle })).toBeTruthy();
    expect(within(card).getByRole('alert').textContent).toBe(t.student.taking.paused);
    expect(within(card).getByText(t.student.taking.timeKeepsRunning)).toBeTruthy();
    expect(within(card).getByText(t.student.taking.resumeNote)).toBeTruthy();
    expect(card.textContent).toMatch(/남은 시간\s*12:(33|34|3\d)/);
    // 이 화면에서도 상단 바의 timer는 하나뿐이다(카드의 남은 시간은 timer 역할이 아니다)
    expect(screen.getAllByRole('timer')).toHaveLength(1);
    expect(screen.queryByRole('radio')).toBeNull();
  });

  it('위반 5회 자동 잠금: 이유 문구가 다르고 시간은 계속 흐른다는 안내가 같이 있다', async () => {
    renderTaking({ state: 'PAUSED', locked: true, violationCount: 5 });
    const card = await screen.findByTestId('locked-card');
    expect(card.getAttribute('data-reason')).toBe('auto');
    expect(within(card).getByText(t.student.taking.autoLocked(5))).toBeTruthy();
    expect(within(card).getByText(t.student.taking.timeKeepsRunning)).toBeTruthy();
  });
});

describe('문항 내비게이터', () => {
  it('번호 칩이 미응답·답안 있음·현재를 글자와 아이콘으로 구분한다(색에 의존하지 않음)', async () => {
    renderTaking({ answers: [{ questionId: 'q1', choiceId: 'c1', rev: 1 }] as api.StudentExam['answers'] });
    await screen.findByText('1+1은?');
    const nav = screen.getByRole('navigation', { name: t.student.taking.questionList });
    const chips = within(nav).getAllByRole('listitem').flatMap((li) => within(li).getAllByRole('button'));
    expect(chips).toHaveLength(2);
    const [first, second] = chips as [HTMLElement, HTMLElement];
    expect(first.getAttribute('aria-current')).toBe('true');
    expect(second.getAttribute('aria-current')).toBeNull();
    expect(first.getAttribute('data-answered')).toBe('true');
    expect(second.getAttribute('data-answered')).toBe('false');
    expect(within(first).getByText(t.student.taking.answered)).toBeTruthy();
    expect(within(second).getByText(t.student.taking.unanswered)).toBeTruthy();
    // 두 상태는 서로 다른 아이콘(svg)을 가진다
    expect(first.querySelector('svg')?.outerHTML).not.toBe(second.querySelector('svg')?.outerHTML);
    // 접근성 이름은 기존과 같다(N번 + 상태)
    expect(first.textContent).toMatch(/^1번.*답안 있음/);
    // [제출]은 내비게이터 안, 칩 목록 밖에 있다
    expect(within(nav).getByRole('button', { name: t.student.taking.submit })).toBeTruthy();
  });

  it('칩을 누르면 그 문항으로 이동하고, 답을 고르면 칩이 답안 있음으로 바뀐다', async () => {
    renderTaking();
    await screen.findByText('1+1은?');
    fireEvent.click(screen.getByRole('radio', { name: '둘' }));
    expect(screen.getByRole('button', { name: /^1번/ }).getAttribute('data-answered')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: /^2번/ }));
    expect(await screen.findByLabelText(t.student.taking.essayLabel)).toBeTruthy();
    expect(screen.getByRole('button', { name: /^2번/ }).getAttribute('aria-current')).toBe('true');
  });
});

describe('대화상자', () => {
  it('경고 대화상자에는 [확인] 외에 닫는 수단(X)이 없다', async () => {
    renderTaking();
    await screen.findByText('1+1은?');
    serverEmit('proctor:warning', { message: '자리를 지켜 주세요' });
    const dialog = screen.getByRole('dialog', { name: t.student.taking.warningTitle });
    expect(within(dialog).getAllByRole('button').map((b) => b.textContent)).toEqual([t.student.taking.warningConfirm]);
  });

  it('제출 확인 대화상자: [제출] → 확인창(돌아가기 포커스) → Esc로 닫힘', async () => {
    renderTaking();
    await screen.findByText('1+1은?');
    fireEvent.click(screen.getByRole('button', { name: t.student.taking.submit }));
    const dialog = screen.getByRole('dialog', { name: t.student.taking.confirmTitle });
    expect(dialog.textContent).toContain(t.student.taking.confirmBody(2));
    expect(within(dialog).getByRole('button', { name: t.student.taking.confirmSubmit })).toBeTruthy();
    expect(document.activeElement?.textContent).toBe(t.student.taking.cancel);
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
