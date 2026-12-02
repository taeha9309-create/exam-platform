import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8');
const token = (name: string) => new RegExp(`--${name}:\\s*([^;]+);`).exec(css)?.[1]?.trim();

describe('디자인 토큰(tokens.css)', () => {
  it('브랜드 파랑은 하나이고 active·disabled 값이 있다', () => {
    expect(token('color-primary')).toBe('#0052ff');
    expect(token('color-primary-active')).toBe('#003ecc');
    expect(token('color-primary-disabled')).toBe('#a8b8cc');
  });
  it('면·선·글자 토큰', () => {
    expect(token('color-surface-strong')).toBe('#eef0f3');
    expect(token('color-surface-dark')).toBe('#0a0b0d');
    expect(token('color-hairline')).toBe('#dee1e6');
    expect(token('color-ink')).toBe('#0a0b0d');
  });
  it('반경: 알약 100px, 카드 24px, 기존 이름은 새 값으로 재매핑', () => {
    expect(token('radius-pill')).toBe('100px');
    expect(token('radius-xl')).toBe('24px');
    expect(token('radius-card')).toBe('24px');
    expect(token('radius-button')).toBe('100px');
  });
  it('그림자 단계는 soft 하나뿐이다', () => {
    expect([...css.matchAll(/--shadow-[\w-]+:/g)].map((m) => m[0])).toEqual(['--shadow-soft:']);
    expect(token('shadow-soft')).toBe('0 4px 12px rgba(0, 0, 0, 0.04)');
  });
  it('디스플레이 굵기는 400이고 음수 자간은 디스플레이·큰 제목에만 쓴다', () => {
    for (const n of ['mega', 'xl', 'lg', 'md', 'sm']) expect(token(`text-display-${n}--font-weight`)).toBe('400');
    const negative = [...css.matchAll(/--text-([\w-]+)--letter-spacing:\s*-/g)].map((m) => m[1]);
    expect(negative.every((n) => n!.startsWith('display-') || n === 'title-lg')).toBe(true);
  });
  it('상태 글자색은 흰 바탕에서 대비 4.5:1 이상이다', () => {
    const lum = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    const ratio = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
    for (const name of ['ok', 'attention', 'danger', 'info', 'neutral', 'fg-muted']) {
      const hex = token(`color-${name}`)!;
      expect(ratio(hex, '#ffffff'), `${name} on white`).toBeGreaterThanOrEqual(4.5);
      expect(ratio(hex, '#eef0f3'), `${name} on surface-strong`).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('글꼴 스택은 Inter 번들 + 시스템 한글 글꼴이고 외부 URL이 없다', () => {
    expect(token('font-sans')).toMatch(/^"Inter Variable", Inter, "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic"/);
    expect(css).not.toMatch(/https?:\/\//);
  });
});
