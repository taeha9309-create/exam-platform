import { t } from '@/copy/ko';
import { cn } from '@/lib/cn';

export interface BrandMarkProps {
  /** sm: 상단 내비용(로고 20px), md: 기본(28px), lg: 히어로용(40px) */
  size?: 'sm' | 'md' | 'lg';
  /** false이면 로고 마크만 그린다(마크는 장식이므로 이름은 부모가 정한다). */
  showName?: boolean;
  /** dark: 어두운 히어로 위(흰 글자) */
  tone?: 'light' | 'dark';
  className?: string;
}

const SIZES = { sm: { icon: 20, text: 'text-title-sm' }, md: { icon: 28, text: 'text-title-md' }, lg: { icon: 40, text: 'text-title-lg' } } as const;

/**
 * "공정시험" 워드마크: 직접 그린 방패+체크 마크(브랜드 파랑)와 서비스 이름.
 * 마크는 장식이라 aria-hidden이고, 이름은 글자로 읽힌다. 마크 모양은 public/favicon.svg와 같다.
 */
export function BrandMark({ size = 'md', showName = true, tone = 'light', className }: BrandMarkProps) {
  const { icon, text } = SIZES[size];
  return (
    <span className={cn('inline-flex items-center gap-2', tone === 'dark' ? 'text-on-dark' : 'text-ink', className)}>
      <svg aria-hidden="true" focusable="false" viewBox="0 0 32 32" width={icon} height={icon} data-testid="brand-logo" className="shrink-0">
        <path d="M16 2.5 5 6.6v8.2c0 6.6 4.4 11.6 11 14.7 6.6-3.1 11-8.1 11-14.7V6.6L16 2.5Z" fill="var(--color-primary)" />
        <path d="m10.6 16.4 3.9 3.9 7-7.6" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {showName ? <span className={cn(text, 'whitespace-nowrap font-semibold tracking-tight')}>{t.brand.name}</span> : null}
    </span>
  );
}
