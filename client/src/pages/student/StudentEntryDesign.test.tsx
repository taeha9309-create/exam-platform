// @vitest-environment jsdom
// 학생 입장 흐름의 새 디자인(StudentShell·단계 표시·고정 동의 막대·오류 role=alert)과 금지어 검사.
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '../../copy/ko';
import { ConfirmStep } from './ConfirmStep';
import { ConsentStep } from './ConsentStep';
import { EntryStep } from './EntryStep';
import { Notice } from './Notice';
import { PendingApproval } from './PendingApproval';
import { WaitingRoom } from './WaitingRoom';

afterEach(cleanup);

const FORBIDDEN = ['부정행위', 'AI 사용', '적발', '커닝'];

function currentStep() {
  const list = screen.getByRole('list', { name: t.ui.stepsLabel });
  return within(list)
    .getAllByRole('listitem')
    .find((li) => li.getAttribute('aria-current') === 'step');
}

describe('단계 표시(Stepper)', () => {
  it('입장 화면은 1단계(입장)가 현재 단계다', () => {
    render(<EntryStep examTitle="중간고사" error={null} busy={false} onSubmit={() => {}} />);
    expect(currentStep()?.textContent).toContain(t.student.steps[0]);
  });
  it('본인 확인은 2단계, 동의는 3단계, 대기실은 5단계다', () => {
    render(<ConfirmStep studentNo="1" name="홍길동" busy={false} error={null} onYes={() => {}} onNo={() => {}} />);
    expect(currentStep()?.textContent).toContain(t.student.steps[1]);
    cleanup();
    render(<ConsentStep token="x" onUpdate={vi.fn()} />);
    expect(currentStep()?.textContent).toContain(t.student.steps[2]);
    cleanup();
    render(<WaitingRoom count={null} />);
    expect(currentStep()?.textContent).toContain(t.student.steps[4]);
  });
  it('안내 화면에는 단계 표시가 없다', () => {
    render(<Notice kind="rejected" />);
    expect(screen.queryByRole('list', { name: t.ui.stepsLabel })).toBeNull();
  });
});

describe('입장 화면', () => {
  it('오류는 입력 아래 role=alert로, 비밀번호 도움말과 라벨 연결을 유지한다', () => {
    render(<EntryStep examTitle={null} error="오류 문구" busy={false} onSubmit={() => {}} />);
    expect(screen.getByRole('alert').textContent).toBe('오류 문구');
    expect(screen.getByLabelText(t.student.entry.studentNo)).toBeTruthy();
    expect(screen.getByLabelText(t.student.entry.passcode)).toBeTruthy();
    expect(screen.getByText(t.student.entry.passcodeHelp)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.student.entry.submit })).toBeTruthy();
  });
});

describe('동의 화면', () => {
  it('[동의]·[동의하지 않음]은 하단 고정(sticky) 막대 안에 있다', () => {
    render(<ConsentStep token="x" onUpdate={vi.fn()} />);
    const bar = screen.getByTestId('consent-actions');
    expect(bar.className).toContain('sticky');
    expect(within(bar).getByRole('button', { name: t.student.consent.agree })).toBeTruthy();
    expect(within(bar).getByRole('button', { name: t.student.consent.decline })).toBeTruthy();
  });
  it('고지를 구획(수집 항목·목적·보관 기간·판정하지 않음·붙여넣기·위반 규칙)으로 나눈다', () => {
    render(<ConsentStep token="x" onUpdate={vi.fn()} />);
    const c = t.student.consent;
    for (const name of [c.collectTitle, c.purposeTitle, c.retentionTitle, c.noJudgementTitle, c.pasteTitle, c.ruleTitle]) {
      expect(screen.getByRole('heading', { name })).toBeTruthy();
    }
  });
});

describe('대기실·승인 대기', () => {
  it('인원은 "현재 N/M명 입장"과 시작 안내 한 줄', () => {
    render(<WaitingRoom count={{ ready: 3, total: 20 }} />);
    expect(screen.getByRole('heading', { name: t.student.waiting.title })).toBeTruthy();
    expect(screen.getByText('현재 3/20명 입장').className).toContain('tabular-nums');
    expect(screen.getByText(t.student.waiting.hint)).toBeTruthy();
  });
  it('승인 대기는 상태와 다음 행동을 알린다', () => {
    render(<PendingApproval duplicate error="네트워크 오류" />);
    expect(screen.getByText(t.student.pending.body)).toBeTruthy();
    expect(screen.getByText(t.student.pending.next)).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toBe('네트워크 오류');
  });
});

describe('금지어', () => {
  it('학생 입장 흐름 문구에 금지어가 없다', () => {
    const text = JSON.stringify(t.student);
    for (const w of FORBIDDEN) expect(text).not.toContain(w);
  });
});
