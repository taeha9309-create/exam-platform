// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { t } from '@/copy/ko';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from './dialog';


afterEach(() => {
  cleanup();
  Reflect.deleteProperty(document, 'fullscreenElement');
});

function Example() {
  return (
    <Dialog>
      <DialogTrigger>열기</DialogTrigger>
      <DialogContent>
        <DialogTitle>제목</DialogTitle>
        <DialogDescription>설명</DialogDescription>
        <button>첫째</button>
        <button>둘째</button>
      </DialogContent>
    </Dialog>
  );
}

describe('Dialog', () => {
  it('열면 이름이 있는 dialog가 보이고 닫기 버튼 라벨은 ko.ts 문구다', () => {
    render(<Example />);
    fireEvent.click(screen.getByRole('button', { name: '열기' }));
    const dlg = screen.getByRole('dialog', { name: '제목' });
    expect(dlg.getAttribute('aria-describedby')).toBeTruthy();
    expect(screen.getByRole('button', { name: t.ui.close })).toBeTruthy();
  });

  it('closeLabel prop으로 닫기 라벨을 바꿀 수 있다', () => {
    render(
      <Dialog defaultOpen>
        <DialogContent closeLabel="돌아가기">
          <DialogTitle>제목</DialogTitle>
          <DialogDescription>설명</DialogDescription>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByRole('button', { name: '돌아가기' })).toBeTruthy();
  });

  it('Escape로 닫히고 포커스가 트리거로 돌아온다', async () => {
    render(<Example />);
    const trigger = screen.getByRole('button', { name: '열기' });
    trigger.focus();
    fireEvent.click(trigger);
    const dlg = screen.getByRole('dialog');
    fireEvent.keyDown(dlg, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.activeElement).toBe(trigger);
  });

  it('닫기 버튼으로 닫힌 뒤에도 포커스가 트리거로 돌아온다', async () => {
    render(<Example />);
    const trigger = screen.getByRole('button', { name: '열기' });
    trigger.focus();
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('button', { name: t.ui.close }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.activeElement).toBe(trigger);
  });

  it('열릴 때 포커스가 안으로 들어가고 Tab이 안에서만 순환한다', async () => {
    render(<Example />);
    fireEvent.click(screen.getByRole('button', { name: '열기' }));
    const dlg = screen.getByRole('dialog');
    await waitFor(() => expect(dlg.contains(document.activeElement)).toBe(true));
    // 마지막 포커스 가능 요소에서 Tab → 첫 요소로, 첫 요소에서 Shift+Tab → 마지막으로 순환한다.
    const focusables = Array.from(dlg.querySelectorAll<HTMLElement>('button'));
    const first = focusables[0]!;
    const last = focusables[focusables.length - 1]!;
    last.focus();
    fireEvent.keyDown(last, { key: 'Tab' });
    expect(document.activeElement).toBe(first);
    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(last);
    expect(dlg.contains(document.activeElement)).toBe(true);
  });

  it('전체화면 상태에서도 콘텐츠가 document.body 포털 안에 렌더되어 보인다', () => {
    Object.defineProperty(document, 'fullscreenElement', { value: document.documentElement, configurable: true });
    const { container } = render(<Example />);
    fireEvent.click(screen.getByRole('button', { name: '열기' }));
    const dlg = screen.getByRole('dialog', { name: '제목' });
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
