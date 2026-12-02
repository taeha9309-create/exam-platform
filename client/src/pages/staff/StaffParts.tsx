// 교수자 목록·편집·결과·설문 화면이 함께 쓰는 작은 표현 부품. 동작(API·검증)은 갖지 않는다.
import { CircleCheck, CircleDashed, CirclePlay, DoorOpen, TriangleAlert, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { t } from '@/copy/ko';
import { cn } from '@/lib/cn';

// 시험 상태: 아이콘 모양 + 글자 + 글자색으로 구분한다(색만으로 구분하지 않는다). 파랑은 쓰지 않는다.
const EXAM_STATUS: Record<string, { icon: LucideIcon; variant: NonNullable<BadgeProps['variant']> }> = {
  DRAFT: { icon: CircleDashed, variant: 'neutral' },
  OPEN: { icon: DoorOpen, variant: 'attention' },
  RUNNING: { icon: CirclePlay, variant: 'ok' },
  ENDED: { icon: CircleCheck, variant: 'neutral' },
};

export function ExamStatusBadge({ status }: { status: string }) {
  const cfg = EXAM_STATUS[status] ?? { icon: CircleDashed, variant: 'neutral' as const };
  const Icon = cfg.icon;
  return (
    <Badge variant={cfg.variant} data-exam-status={status}>
      <Icon aria-hidden="true" size={14} />
      {t.staff.status[status] ?? status}
    </Badge>
  );
}

/** 저장 성공 안내: 초록 글자 + 체크 아이콘(배경 채움 없음). 스크린리더에는 status로 알린다. */
export function SuccessNote({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="m-0 flex items-center gap-2 text-body-md font-semibold text-ok">
      <CircleCheck aria-hidden="true" size={18} className="shrink-0" />
      {children}
    </p>
  );
}

/** 오류 목록 상자: 흰 바탕 + hairline + 빨간 글자·경고 아이콘(배경 채움 없음). */
export function ErrorBox({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="box-border flex items-start gap-3 rounded-md border border-hairline p-4 text-body-sm font-medium text-danger">
      <TriangleAlert aria-hidden="true" size={18} className="mt-px shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** 입력 칸 하나: 라벨(글자) 아래에 입력. 라벨이 입력을 감싸므로 접근성 이름은 라벨 글자다. */
export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn('flex flex-col gap-2 text-body-sm font-semibold text-ink', className)}>
      {label}
      {children}
    </label>
  );
}

/** 읽기 쉬운 보조 문구(body-sm 이상, body 색). */
export function Hint({ children, id, className }: { children: ReactNode; id?: string; className?: string }) {
  return (
    <p id={id} className={cn('m-0 text-body-sm text-body', className)}>
      {children}
    </p>
  );
}

/** 요약 숫자 카드 한 장(결과 화면). 숫자는 고정폭. */
export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="box-border flex flex-col gap-1 rounded-lg border border-hairline bg-canvas p-5">
      <span className="text-caption text-body">{label}</span>
      <span className="text-title-lg tabular-nums text-ink">{value}</span>
    </div>
  );
}
