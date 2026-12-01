import { describe, expect, it } from 'vitest';
import { cn } from './cn';

describe('cn', () => {
  it('거짓 값은 버리고 나머지를 공백으로 잇는다', () => {
    expect(cn('a', false, undefined, null, 'b')).toBe('a b');
  });
  it('조건부 객체·배열 입력을 처리한다', () => {
    expect(cn(['a', { b: true, c: false }])).toBe('a b');
  });
  it('충돌하는 Tailwind 클래스는 뒤의 것이 이긴다', () => {
    expect(cn('p-2 text-sm', 'p-4')).toBe('text-sm p-4');
  });
});
