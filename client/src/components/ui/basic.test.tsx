// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { Badge } from './badge';
import { Button } from './button';
import { Card, CardContent, CardHeader, CardTitle } from './card';
import { Input } from './input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './table';
import { Textarea } from './textarea';

afterEach(cleanup);

describe('Button', () => {
  it('기본 variant는 강조색, 종류별로 다른 클래스를 가진다', () => {
    render(
      <>
        <Button>기본</Button>
        <Button variant="secondary">보조</Button>
        <Button variant="destructive">삭제</Button>
        <Button variant="ghost">투명</Button>
      </>,
    );
    const cls = (name: string) => screen.getByRole('button', { name }).className.split(/\s+/);
    // 주요 CTA는 파랑 알약, 보조는 연회색 알약 + 잉크 글자
    expect(cls('기본')).toContain('bg-primary');
    expect(cls('기본')).toContain('rounded-pill');
    expect(cls('보조')).toContain('bg-surface-strong');
    expect(cls('보조')).toContain('text-ink');
    expect(cls('투명')).not.toContain('bg-primary');
    expect(cls('투명')).toContain('text-primary');
  });
  it('destructive는 연회색 알약 + 빨간 글자이고 빨강 배경 클래스가 없다', () => {
    render(<Button variant="destructive">삭제</Button>);
    const c = screen.getByRole('button', { name: '삭제' }).className.split(/\s+/);
    expect(c).toContain('text-semantic-down');
    expect(c).toContain('bg-surface-strong');
    expect(c).toContain('rounded-pill');
    // hover·active 같은 접두어가 붙은 배경까지 포함해 빨강·초록 배경이 없어야 한다
    expect(c.filter((x) => /(^|:)bg-(danger|semantic-down|ok|semantic-up)(\/|$)/.test(x))).toEqual([]);
  });
  it('size: sm 36px·md 44px·lg(pill-cta) 56px', () => {
    render(
      <>
        <Button size="sm">작게</Button>
        <Button>보통</Button>
        <Button size="lg">크게</Button>
      </>,
    );
    expect(screen.getByRole('button', { name: '작게' }).className).toContain('h-9');
    expect(screen.getByRole('button', { name: '보통' }).className).toContain('h-11');
    expect(screen.getByRole('button', { name: '크게' }).className).toContain('h-14');
  });
  it('글자 크기 토큰(text-button)이 색 클래스에 지워지지 않고 비활성 색이 있다', () => {
    render(<Button>기본</Button>);
    const c = screen.getByRole('button', { name: '기본' }).className;
    expect(c).toContain('text-button');
    expect(c).toContain('disabled:bg-primary-disabled');
  });
  it('size, className 병합(뒤의 충돌 클래스가 이김), ref·props 전달', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <Button ref={ref} size="sm" className="px-10 custom" data-x="1" disabled>
        작게
      </Button>,
    );
    const b = screen.getByRole('button', { name: '작게' });
    expect(ref.current).toBe(b);
    expect(b.className).toContain('custom');
    expect(b.className).toContain('px-10');
    expect(b.className).not.toMatch(/\bpx-4\b/); // sm의 기본 가로 패딩은 뒤의 px-10에 밀린다
    expect(b.getAttribute('data-x')).toBe('1');
    expect((b as HTMLButtonElement).disabled).toBe(true);
    expect(b.getAttribute('type')).toBe('button');
  });
  it('asChild로 다른 요소에 스타일을 입힌다', () => {
    render(
      <Button asChild>
        <a href="/x">링크</a>
      </Button>,
    );
    expect(screen.getByRole('link', { name: '링크' }).className).toContain('bg-primary');
  });
});

describe('Input·Textarea', () => {
  it('className 병합·ref·props 전달', () => {
    const ref = createRef<HTMLInputElement>();
    render(<Input ref={ref} className="w-1/2" aria-label="이름" defaultValue="가" />);
    const el = screen.getByRole('textbox', { name: '이름' }) as HTMLInputElement;
    expect(ref.current).toBe(el);
    expect(el.className).toContain('w-1/2');
    expect(el.className).toContain('border-hairline');
    expect(el.className).toContain('h-12'); // 높이 48px
    expect(el.className).toContain('rounded-md'); // 반경 12px
    expect(el.value).toBe('가');
    render(<Textarea className="h-40" aria-label="답안" />);
    const ta = screen.getByRole('textbox', { name: '답안' });
    expect(ta.tagName).toBe('TEXTAREA');
    expect(ta.className).toContain('h-40');
  });
  it('포커스하면 2px 파랑 테두리(파랑 border + 1px 겹침 링)가 되고 기본 outline은 없다', () => {
    render(<Input aria-label="이름" />);
    const c = screen.getByRole('textbox', { name: '이름' }).className.split(/\s+/);
    expect(c).toContain('focus:border-primary');
    expect(c.some((x) => x.startsWith('focus:shadow-[0_0_0_1px_var(--color-primary)]'))).toBe(true);
    expect(c).toContain('focus:outline-none');
  });
});

describe('Card', () => {
  it('구성 요소가 렌더되고 className이 병합된다', () => {
    render(
      <Card className="extra" data-testid="card">
        <CardHeader>
          <CardTitle>제목</CardTitle>
        </CardHeader>
        <CardContent>내용</CardContent>
      </Card>,
    );
    const card = screen.getByTestId('card');
    expect(card.className).toContain('extra');
    expect(card.className).toContain('rounded-xl'); // 24px
    expect(card.className).toContain('border-hairline');
    expect(card.className).toContain('p-8'); // 기본 패딩 32px
    expect(screen.getByRole('heading', { name: '제목' })).toBeTruthy();
    expect(screen.getByText('내용')).toBeTruthy();
  });
});

describe('Card compact', () => {
  it('compact variant는 radius 16·패딩 20이다', () => {
    render(<Card variant="compact" data-testid="c" />);
    const cls = screen.getByTestId('c').className;
    expect(cls).toContain('rounded-lg');
    expect(cls).toContain('p-5');
    expect(cls).not.toContain('rounded-xl');
  });
});

describe('Badge', () => {
  it.each(['ok', 'attention', 'danger', 'info', 'neutral'] as const)('%s variant는 자기 색 클래스를 가진다', (v) => {
    render(<Badge variant={v}>{v}</Badge>);
    expect(screen.getByText(v).className).toContain(`text-${v}`);
    cleanup();
  });
  it('알약 + 연회색 배경이고 의미색은 글자에만 쓴다(배경 채움 없음)', () => {
    render(
      <>
        <Badge variant="danger">d</Badge>
        <Badge variant="ok">o</Badge>
      </>,
    );
    for (const v of ['d', 'o']) {
      const c = screen.getByText(v).className.split(/\s+/);
      expect(c).toContain('rounded-pill');
      expect(c).toContain('bg-surface-strong');
      expect(c.filter((x) => /^bg-(danger|ok)/.test(x))).toEqual([]);
    }
  });
  it('기본은 neutral, className 병합', () => {
    render(<Badge className="mine">x</Badge>);
    expect(screen.getByText('x').className).toContain('text-neutral');
    expect(screen.getByText('x').className).toContain('mine');
  });
});

describe('Table', () => {
  it('시맨틱 table 요소로 렌더된다', () => {
    render(
      <Table className="t">
        <TableHeader>
          <TableRow>
            <TableHead>이름</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>가</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    expect(screen.getByRole('table').className).toContain('t');
    expect(screen.getByRole('columnheader', { name: '이름' })).toBeTruthy();
    expect(screen.getByRole('cell', { name: '가' })).toBeTruthy();
  });
});
