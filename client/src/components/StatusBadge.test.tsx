// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { t } from '@/copy/ko';
import { STATUSES, StatusBadge, type Status } from './StatusBadge';

afterEach(cleanup);

function snapshot(status: Status) {
  const { container, unmount } = render(<StatusBadge status={status} />);
  const root = container.firstElementChild as HTMLElement;
  const svg = root.querySelector('svg');
  return {
    label: root.textContent ?? '',
    icon: svg?.getAttribute('class')?.split(/\s+/).find((c) => c.startsWith('lucide-') && c !== 'lucide') ?? '',
    hidden: svg?.getAttribute('aria-hidden'),
    root,
    unmount,
  };
}

describe('StatusBadge', () => {
  it('8가지 상태가 모두 있다', () => {
    expect([...STATUSES].sort()).toEqual(['absent', 'attention', 'danger', 'done', 'info', 'locked', 'ok', 'paused']);
  });

  it('모든 상태가 서로 다른 라벨과 서로 다른 아이콘을 가진다', () => {
    const rows = STATUSES.map((s) => {
      const r = snapshot(s);
      r.unmount();
      return { s, label: r.label, icon: r.icon, hidden: r.hidden };
    });
    expect(new Set(rows.map((r) => r.label)).size).toBe(STATUSES.length);
    expect(new Set(rows.map((r) => r.icon)).size).toBe(STATUSES.length);
    for (const r of rows) {
      expect(r.icon).not.toBe('');
      expect(r.label).toBe(t.ui.status[r.s]);
      expect(r.hidden).toBe('true'); // 아이콘은 장식, 의미는 글자가 전달
    }
  });

  it('색 클래스를 모두 제거해도 아이콘 모양과 글자로 구분된다', () => {
    const seen = new Set<string>();
    for (const s of STATUSES) {
      const r = snapshot(s);
      // 색·배경 클래스를 모두 지운다. 아이콘 모양은 svg 내부 도형이므로 남는다.
      r.root.removeAttribute('class');
      r.root.querySelectorAll('*').forEach((el) => el.removeAttribute('class'));
      const shape = r.root.querySelector('svg')?.innerHTML ?? '';
      expect(shape).not.toBe('');
      seen.add(`${shape}|${r.root.textContent}`);
      r.unmount();
    }
    expect(seen.size).toBe(STATUSES.length);
  });

  it('아이콘 도형만으로도 8상태가 모두 다르다', () => {
    const shapes = new Set(
      STATUSES.map((s) => {
        const r = snapshot(s);
        const shape = r.root.querySelector('svg')?.innerHTML ?? '';
        r.unmount();
        return shape;
      }),
    );
    expect(shapes.size).toBe(STATUSES.length);
  });

  it('배경은 모든 상태에서 연회색 알약으로 같고 의미색은 글자(아이콘 포함)에만 쓴다', () => {
    const backgrounds = new Set<string>();
    for (const s of STATUSES) {
      const r = snapshot(s);
      const cls = r.root.className.split(/\s+/);
      expect(cls).toContain('rounded-pill');
      backgrounds.add(cls.filter((c) => c.startsWith('bg-')).join(' '));
      expect(cls.filter((c) => /^(bg|border)-(ok|attention|danger|info|neutral)/.test(c))).toEqual([]);
      r.unmount();
    }
    expect([...backgrounds]).toEqual(['bg-surface-strong']);
  });

  it('className을 병합하고 기존 대시보드 용어를 그대로 쓴다', () => {
    const { container } = render(<StatusBadge status="locked" className="mine" />);
    expect((container.firstElementChild as HTMLElement).className).toContain('mine');
    expect(t.ui.status.locked).toBe(t.staff.dash.locked);
    expect(t.ui.status.paused).toBe(t.staff.dash.state.PAUSED);
    expect(t.ui.status.absent).toBe(t.staff.dash.state.NOT_ENTERED);
    expect(t.ui.status.done).toBe(t.staff.dash.state.SUBMITTED);
  });
});
