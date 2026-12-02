import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** hero-band-dark: 풀블리드 어두운 면(#0a0b0d, 흰 글자). 로그인·시작 화면의 왼쪽/상단 영역에 쓴다. */
export function HeroBand({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('box-border m-0 bg-surface-dark font-sans text-on-dark', className)}>{children}</div>;
}
