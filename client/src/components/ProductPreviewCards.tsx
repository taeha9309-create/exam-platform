import { t } from '@/copy/ko';
import { cn } from '@/lib/cn';

const CARD = 'box-border absolute rounded-xl bg-surface-dark-elevated p-6 text-on-dark';

/**
 * product-ui-card-dark: 어두운 히어로 안에 겹쳐 떠 있는 제품 화면 예시 카드 3장.
 * 모두 장식이고 실제 데이터가 아니라서 화면 읽기 도구에는 숨긴다. 상태는 아이콘 + 글자로 함께 보인다.
 */
export function ProductPreviewCards({ className }: { className?: string }) {
  const p = t.landing.preview;
  return (
    <div aria-hidden="true" data-testid="preview-cards" className={cn('relative h-[360px] w-full max-w-[480px]', className)}>
      {/* 1. 학생 카드 */}
      <div className={cn(CARD, 'left-0 top-8 w-[300px] -rotate-3')}>
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-dark text-title-sm">03</span>
          <span className="text-title-sm tabular-nums">{p.studentName}</span>
        </div>
        <div className="mt-4 flex items-center justify-between text-body-sm">
          <span className="inline-flex items-center gap-1.5 text-on-dark-soft">
            <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="7" width="10" height="7" rx="2" />
              <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
            </svg>
            {p.studentState}
          </span>
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <svg viewBox="0 0 16 16" width="16" height="16" className="text-semantic-down" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 2 1.8 13h12.4L8 2Z" />
              <path d="M8 6.5v3M8 11.5v.01" />
            </svg>
            {p.studentViolation}
          </span>
        </div>
      </div>
      {/* 2. 타임라인 줄 */}
      <div className={cn(CARD, 'right-0 top-40 w-[340px] rotate-2 py-5')}>
        <div className="flex items-center gap-3 text-body-sm">
          <span className="text-caption tabular-nums text-on-dark-soft">{p.timelineTime}</span>
          <svg viewBox="0 0 16 16" width="16" height="16" className="shrink-0 text-on-dark-soft" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="3" width="12" height="9" rx="2" />
            <path d="M5 14h6" />
          </svg>
          <span>{p.timelineEvent}</span>
        </div>
      </div>
      {/* 3. 요약 칩 */}
      <div className={cn(CARD, 'bottom-0 left-8 flex w-[360px] -rotate-1 flex-wrap gap-2 py-5')}>
        {[p.chipTotal, p.chipAttention, p.chipSubmitted].map((chip) => (
          <span key={chip} className="rounded-pill border border-on-dark-soft/40 px-3 py-1 text-caption-strong tabular-nums">
            {chip}
          </span>
        ))}
      </div>
    </div>
  );
}
