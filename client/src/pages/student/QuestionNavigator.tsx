import { Check, Circle } from 'lucide-react';
import { t } from '@/copy/ko';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';

export interface NavItem {
  id: string;
  answered: boolean;
}

/**
 * 문항 내비게이터(설계 6.2): 번호 칩. 색만으로 구분하지 않는다.
 * 답안 있음 = 연회색 칩 + 체크 아이콘, 미응답 = 빈 칩 + 빈 원, 현재 = 파랑 2px 테두리(aria-current).
 * 기존 접근성 이름(`N번` + 답안 있음/미응답)은 화면 밖 글자로 유지한다. 칩은 nav > ol > li > button 구조다.
 * [제출]은 내비게이터 아래에 눈에 띄게 둔다.
 */
export function QuestionNavigator({
  items,
  current,
  onSelect,
  onSubmit,
  submitting,
}: {
  items: NavItem[];
  current: number;
  onSelect: (index: number) => void;
  onSubmit: () => void;
  submitting: boolean;
}) {
  return (
    <nav aria-label={t.student.taking.questionList} className="flex flex-col gap-4">
      <ol className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(3.25rem,1fr))] gap-2 p-0">
        {items.map((item, i) => {
          const isCurrent = i === current;
          return (
            <li key={item.id}>
              <button
                type="button"
                aria-current={isCurrent ? 'true' : undefined}
                data-answered={item.answered ? 'true' : 'false'}
                onClick={() => onSelect(i)}
                className={cn(
                  'box-border flex h-12 w-full cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border bg-canvas font-[inherit] text-body-sm leading-none text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                  item.answered ? 'border-surface-strong bg-surface-strong text-ink' : 'border-hairline text-body',
                  isCurrent ? 'border-2 border-primary font-semibold text-ink' : '',
                )}
              >
                <span className="sr-only">{t.student.taking.questionLabel(i + 1)}</span>
                <span aria-hidden="true" className="text-base font-semibold tabular-nums">
                  {i + 1}
                </span>
                {item.answered ? <Check aria-hidden="true" size={14} className="text-ok" /> : <Circle aria-hidden="true" size={12} />}
                <span className="sr-only">{item.answered ? t.student.taking.answered : t.student.taking.unanswered}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <ul className="m-0 flex list-none flex-wrap gap-x-3 gap-y-1 p-0 text-caption text-body" aria-hidden="true">
        <li className="inline-flex items-center gap-1">
          <Check size={12} /> {t.student.taking.answered}
        </li>
        <li className="inline-flex items-center gap-1">
          <Circle size={10} /> {t.student.taking.unanswered}
        </li>
        <li className="inline-flex items-center gap-1">
          <span className="inline-block size-3 rounded-xs border-2 border-primary" /> {t.student.taking.legendCurrent}
        </li>
      </ul>
      <Button size="lg" className="w-full" onClick={onSubmit} disabled={submitting}>
        {t.student.taking.submit}
      </Button>
    </nav>
  );
}
