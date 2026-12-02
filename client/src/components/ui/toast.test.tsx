// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { t } from '@/copy/ko';
import { Toast, ToastDescription, ToastProvider, ToastTitle, ToastViewport } from './toast';


afterEach(() => {
  cleanup();
  Reflect.deleteProperty(document, 'fullscreenElement');
});

function Example() {
  return (
    <ToastProvider>
      <Toast open>
        <ToastTitle>저장됨</ToastTitle>
        <ToastDescription>답안을 저장했습니다.</ToastDescription>
      </Toast>
      <ToastViewport />
    </ToastProvider>
  );
}

describe('Toast', () => {
  it('알림 영역과 토스트가 렌더되고 닫기 라벨은 ko.ts 문구다', () => {
    render(<Example />);
    expect(screen.getByText('저장됨')).toBeTruthy();
    expect(screen.getByRole('button', { name: t.ui.dismissNotification })).toBeTruthy();
    expect(screen.getByRole('region', { name: new RegExp(t.ui.notifications) })).toBeTruthy();
  });

  it('전체화면 상태에서도 토스트가 render 컨테이너 밖 document.body 안의 포털에 렌더된다', () => {
    Object.defineProperty(document, 'fullscreenElement', { value: document.documentElement, configurable: true });
    const { container } = render(<Example />);
    const title = screen.getByText('저장됨');
    expect(container.contains(title)).toBe(false);
    expect(document.body.contains(title)).toBe(true);
  });

  it('영어 기본 문구가 DOM에 없다', () => {
    render(<Example />);
    expect(document.body.textContent).not.toMatch(/\b(Close|Dismiss|Notifications)\b/);
    expect(document.body.innerHTML).not.toMatch(/Notifications \(/);
  });
});
