// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { t } from '@/copy/ko';
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from './sheet';


afterEach(() => {
  cleanup();
  Reflect.deleteProperty(document, 'fullscreenElement');
});

function Example() {
  return (
    <Sheet>
      <SheetTrigger>열기</SheetTrigger>
      <SheetContent>
        <SheetTitle>상세</SheetTitle>
        <SheetDescription>설명</SheetDescription>
        <button>첫째</button>
        <button>둘째</button>
      </SheetContent>
    </Sheet>
  );
}

describe('Sheet', () => {
  it('열면 이름이 있는 dialog가 보이고 우측 패널 클래스를 가지며 닫기 라벨은 ko.ts 문구다', () => {
    render(<Example />);
    fireEvent.click(screen.getByRole('button', { name: '열기' }));
    const dlg = screen.getByRole('dialog', { name: '상세' });
    expect(dlg.className).toContain('right-0');
    expect(screen.getByRole('button', { name: t.ui.close })).toBeTruthy();
  });

  it('Escape로 닫히고 포커스가 트리거로 돌아온다', async () => {
    render(<Example />);
    const trigger = screen.getByRole('button', { name: '열기' });
    trigger.focus();
    fireEvent.click(trigger);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.activeElement).toBe(trigger);
  });

  it('닫기 버튼으로 닫힌 뒤 포커스가 트리거로 돌아온다', async () => {
    render(<Example />);
    const trigger = screen.getByRole('button', { name: '열기' });
    trigger.focus();
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('button', { name: t.ui.close }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.activeElement).toBe(trigger);
  });

  it('포커스가 안으로 들어가고 Tab이 안에서만 순환한다', async () => {
    render(<Example />);
    fireEvent.click(screen.getByRole('button', { name: '열기' }));
    const dlg = screen.getByRole('dialog');
    await waitFor(() => expect(dlg.contains(document.activeElement)).toBe(true));
    const focusables = Array.from(dlg.querySelectorAll<HTMLElement>('button'));
    const first = focusables[0]!;
    const last = focusables[focusables.length - 1]!;
    last.focus();
    fireEvent.keyDown(last, { key: 'Tab' });
    expect(document.activeElement).toBe(first);
    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(last);
  });

  it('전체화면 상태에서도 콘텐츠가 document.body 포털 안에 렌더되어 보인다', () => {
    Object.defineProperty(document, 'fullscreenElement', { value: document.documentElement, configurable: true });
    const { container } = render(<Example />);
    fireEvent.click(screen.getByRole('button', { name: '열기' }));
    const dlg = screen.getByRole('dialog', { name: '상세' });
    expect(container.contains(dlg)).toBe(false);
    expect(document.body.contains(dlg)).toBe(true);
    expect(dlg.getAttribute('data-state')).toBe('open');
  });

  it('영어 기본 문구가 DOM에 없다', () => {
    render(<Example />);
    fireEvent.click(screen.getByRole('button', { name: '열기' }));
    expect(document.body.textContent).not.toMatch(/\b(Close|Dismiss)\b/i);
    expect(document.body.innerHTML).not.toMatch(/aria-label="(Close|Dismiss)/i);
  });
});
