// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { t } from '@/copy/ko';
import { Stepper } from './Stepper';

afterEach(cleanup);

describe('Stepper', () => {
  it('목록 시맨틱이고 현재 단계에만 aria-current="step"이 있다', () => {
    render(<Stepper steps={['동의', '점검', '입장']} current={1} />);
    expect(screen.getByRole('list', { name: t.ui.stepsLabel })).toBeTruthy();
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(items.map((i) => i.getAttribute('aria-current'))).toEqual([null, 'step', null]);
  });

  it('라벨은 prop 문구를 쓰고 label prop으로 목록 이름을 바꿀 수 있다', () => {
    render(<Stepper steps={['가', '나']} current={0} label="입장 단계" className="mine" />);
    expect(screen.getByRole('list', { name: '입장 단계' }).className).toContain('mine');
    expect(screen.getByText('가')).toBeTruthy();
  });

  it('번호가 함께 보여 색 없이도 순서와 위치를 알 수 있다', () => {
    render(<Stepper steps={['가', '나', '다']} current={1} />);
    const items = screen.getAllByRole('listitem');
    expect(items.map((i) => i.textContent)).toEqual(['1가', '2나', '3다']);
  });
});
