// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { t } from '@/copy/ko';
import { BrandMark } from './BrandMark';

afterEach(cleanup);

describe('BrandMark', () => {
  it('서비스 이름 글자를 그리고 로고 마크는 장식(aria-hidden)이다', () => {
    render(<BrandMark />);
    expect(screen.getByText(t.brand.name)).toBeTruthy();
    expect(t.brand.name).toBe('공정시험');
    const logo = screen.getByTestId('brand-logo');
    expect(logo.getAttribute('aria-hidden')).toBe('true');
    expect(logo.getAttribute('focusable')).toBe('false');
  });
  it('size에 따라 로고 크기가 달라지고 showName=false면 글자가 없다', () => {
    const { rerender } = render(<BrandMark size="sm" />);
    expect(screen.getByTestId('brand-logo').getAttribute('width')).toBe('20');
    rerender(<BrandMark size="lg" showName={false} />);
    expect(screen.getByTestId('brand-logo').getAttribute('width')).toBe('40');
    expect(screen.queryByText(t.brand.name)).toBeNull();
  });
  it('슬로건은 판정 표현 없이 관찰 사실을 말한다', () => {
    expect(t.brand.tagline).toBe('시험 중 일어난 일을 사실대로 보여 줍니다.');
  });
});
