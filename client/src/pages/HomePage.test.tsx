// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { t } from '@/copy/ko';
import { HomePage } from './HomePage';

afterEach(cleanup);

function Target() {
  const { examCode } = useParams();
  return <div data-testid="target">{examCode}</div>;
}

function setup() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/e/:examCode" element={<Target />} />
      </Routes>
    </MemoryRouter>,
  );
}
const enter = () => screen.getByRole('button', { name: t.pages.homeCodeEnter }) as HTMLButtonElement;
const input = () => screen.getByLabelText(t.pages.homeCodeLabel) as HTMLInputElement;

describe('HomePage', () => {
  it('교수자 로그인 링크가 /staff/login을 가리킨다', () => {
    setup();
    const links = screen.getAllByRole('link', { name: t.pages.homeStaffLogin });
    expect(links.length).toBeGreaterThanOrEqual(1);
    for (const l of links) expect(l.getAttribute('href')).toBe('/staff/login');
  });

  it('코드가 비어 있거나 공백뿐이면 입장 버튼이 비활성이고 제출해도 이동하지 않는다', () => {
    setup();
    expect(enter().disabled).toBe(true);
    fireEvent.change(input(), { target: { value: '   ' } });
    expect(enter().disabled).toBe(true);
    fireEvent.submit(input().closest('form')!);
    expect(screen.queryByTestId('target')).toBeNull();
  });

  it('코드를 입력해 제출하면 공백을 지우고 대문자로 바꿔 /e/<코드>에 이동한다', () => {
    setup();
    fireEvent.change(input(), { target: { value: ' ab12cd3 ' } });
    expect(enter().disabled).toBe(false);
    fireEvent.click(enter());
    expect(screen.getByTestId('target').textContent).toBe('AB12CD3');
  });

  it('제목(h1)은 하나이고 장식 카드는 화면 읽기 도구에서 숨겨진다', () => {
    setup();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByTestId('preview-cards').getAttribute('aria-hidden')).toBe('true');
  });

  it('입력칸은 8자로 제한되고 화면 문구에 금지어가 없다', () => {
    const { container } = setup();
    expect(input().maxLength).toBe(8);
    for (const w of ['부정행위', 'AI 사용', '적발', '커닝']) expect(container.textContent).not.toContain(w);
  });
});
