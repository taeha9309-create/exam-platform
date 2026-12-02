import { Clock, Eye, TriangleAlert } from 'lucide-react';
import { t } from '@/copy/ko';
import { cn } from '@/lib/cn';

/**
 * 응시 상단 바(설계 6.2). 시험 내내 보이는 줄이므로 중립(회색) 톤이다.
 * 남은 시간·저장 상태·위반 카운터를 보여 주고, 기록 안내는 작은 회색 글씨 한 줄로 둔다.
 * 위반 카운터는 0이면 중립, 1 이상이면 주의 톤(아이콘+글자+색)이다.
 */
export function ExamHeaderBar({
  remainingText,
  savedText,
  violationCount,
  limit,
}: {
  remainingText: string;
  savedText: string | null;
  violationCount: number;
  limit: number;
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-surface-muted font-sans text-fg" data-testid="exam-header">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-2">
        <div className="flex items-center gap-2">
          <Clock aria-hidden="true" size={18} className="text-fg-muted" />
          <span className="text-sm text-fg-muted">{t.student.taking.remaining}</span>
          <span role="timer" aria-label={t.student.taking.remaining} className="text-2xl font-bold tabular-nums leading-none">
            {remainingText}
          </span>
        </div>
        {savedText ? <span className="text-sm text-fg-muted">{savedText}</span> : null}
        <span
          className={cn(
            'ml-auto inline-flex items-center gap-1 rounded-button border px-2 py-0.5 text-sm font-medium',
            violationCount > 0 ? 'border-attention/40 bg-attention/10 text-attention' : 'border-border bg-surface text-fg-muted',
          )}
        >
          <TriangleAlert aria-hidden="true" size={14} />
          <span>{t.student.taking.violationCounter(violationCount, limit)}</span>
        </span>
      </div>
      <p className="m-0 mx-auto flex max-w-5xl items-center gap-1 px-4 pb-2 text-xs text-fg-muted">
        <Eye aria-hidden="true" size={12} />
        <span>{t.student.taking.recording}</span>
      </p>
    </header>
  );
}
