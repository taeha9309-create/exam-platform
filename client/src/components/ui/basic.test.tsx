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
    expect(screen.getByRole('button', { name: '기본' }).className).toContain('bg-accent');
    expect(screen.getByRole('button', { name: '보조' }).className).toContain('border-border');
    expect(screen.getByRole('button', { name: '삭제' }).className).toContain('bg-danger');
    expect(screen.getByRole('button', { name: '투명' }).className).not.toContain('bg-accent');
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
    expect(b.className).not.toMatch(/\bpx-3\b/);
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
    expect(screen.getByRole('link', { name: '링크' }).className).toContain('bg-accent');
  });
});

describe('Input·Textarea', () => {
  it('className 병합·ref·props 전달', () => {
    const ref = createRef<HTMLInputElement>();
    render(<Input ref={ref} className="w-1/2" aria-label="이름" defaultValue="가" />);
    const el = screen.getByRole('textbox', { name: '이름' }) as HTMLInputElement;
    expect(ref.current).toBe(el);
    expect(el.className).toContain('w-1/2');
    expect(el.className).toContain('border-border');
    expect(el.value).toBe('가');
    render(<Textarea className="h-40" aria-label="답안" />);
    const ta = screen.getByRole('textbox', { name: '답안' });
    expect(ta.tagName).toBe('TEXTAREA');
    expect(ta.className).toContain('h-40');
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
    expect(card.className).toContain('rounded-card');
    expect(screen.getByRole('heading', { name: '제목' })).toBeTruthy();
    expect(screen.getByText('내용')).toBeTruthy();
  });
});

describe('Badge', () => {
  it.each(['ok', 'attention', 'danger', 'info', 'neutral'] as const)('%s variant는 자기 색 클래스를 가진다', (v) => {
    render(<Badge variant={v}>{v}</Badge>);
    expect(screen.getByText(v).className).toContain(`text-${v}`);
    cleanup();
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
