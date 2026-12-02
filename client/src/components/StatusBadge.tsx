import { CircleCheck, CircleDashed, CirclePause, ClipboardCheck, Info, Lock, OctagonAlert, TriangleAlert, type LucideIcon } from 'lucide-react';
import { forwardRef, type HTMLAttributes } from 'react';
import { t } from '@/copy/ko';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { cn } from '@/lib/cn';

export const STATUSES = ['ok', 'attention', 'danger', 'locked', 'paused', 'absent', 'done', 'info'] as const;
export type Status = (typeof STATUSES)[number];

// 상태마다 아이콘 모양·라벨·색이 모두 다르다. 색을 못 보더라도 아이콘 모양과 글자로 구분된다.
const CONFIG: Record<Status, { icon: LucideIcon; variant: NonNullable<BadgeProps['variant']> }> = {
  ok: { icon: CircleCheck, variant: 'ok' },
  attention: { icon: TriangleAlert, variant: 'attention' },
  danger: { icon: OctagonAlert, variant: 'danger' },
  locked: { icon: Lock, variant: 'danger' },
  paused: { icon: CirclePause, variant: 'attention' },
  absent: { icon: CircleDashed, variant: 'neutral' },
  done: { icon: ClipboardCheck, variant: 'info' },
  info: { icon: Info, variant: 'info' },
};

export interface StatusBadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  status: Status;
}

export const StatusBadge = forwardRef<HTMLSpanElement, StatusBadgeProps>(function StatusBadge({ status, className, ...props }, ref) {
  const { icon: Icon, variant } = CONFIG[status];
  return (
    // 배경은 항상 연회색 알약이고, 상태는 아이콘 모양·글자·글자색으로 구분한다. data-status는 테스트·스타일 훅이다.
    <Badge ref={ref} variant={variant} data-status={status} className={cn(className)} {...props}>
      {/* 아이콘은 장식이다. 의미는 옆의 글자가 전달한다. */}
      <Icon aria-hidden="true" size={14} />
      <span>{t.ui.status[status]}</span>
    </Badge>
  );
});
