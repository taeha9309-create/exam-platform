import { t } from '@/copy/ko';
import { cn } from '@/lib/cn';

export interface StepperProps {
  /** 단계 이름(화면 문구는 쓰는 쪽에서 ko.ts로 넘긴다). */
  steps: string[];
  /** 현재 단계의 0부터 시작하는 위치. */
  current: number;
  /** 목록의 접근성 이름. 기본은 ko.ts의 공용 문구. */
  label?: string;
  className?: string;
}

// 단계 번호와 글자를 함께 보여 색 없이도 위치를 알 수 있다. 현재 단계는 aria-current="step" + 굵은 글씨 + 밑줄 + 파랑 번호 칩.
export function Stepper({ steps, current, label = t.ui.stepsLabel, className }: StepperProps) {
  return (
    <ol aria-label={label} className={cn('m-0 flex list-none flex-wrap items-center gap-4 p-0 text-body-sm', className)}>
      {steps.map((step, i) => {
        const isCurrent = i === current;
        const isDone = i < current;
        return (
          <li
            key={`${i}-${step}`}
            aria-current={isCurrent ? 'step' : undefined}
            className={cn(
              'flex items-center gap-2 border-0 border-b-2 border-transparent pb-1',
              isCurrent && 'border-primary font-semibold text-ink',
              isDone && 'text-ink',
              !isCurrent && !isDone && 'text-body',
            )}
          >
            <span
              className={cn(
                'inline-flex size-6 items-center justify-center rounded-full border border-hairline bg-surface-strong text-caption-strong tabular-nums',
                isCurrent && 'border-primary bg-primary text-on-primary',
              )}
            >
              {i + 1}
            </span>
            <span>{step}</span>
          </li>
        );
      })}
    </ol>
  );
}
