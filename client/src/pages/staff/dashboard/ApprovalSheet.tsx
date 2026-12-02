import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { t } from '../../../copy/ko';
import { ErrorAlert } from '../staffUi';
import type { PendingApproval } from './useDashboard';

const inputClass = 'box-border h-8 rounded-button border border-border bg-surface px-2 font-[inherit] text-sm text-fg focus-visible:outline-2 focus-visible:outline-accent';

/**
 * 알림 줄의 "승인 요청 N건 [보기]"와, [보기]로 여는 우측 Sheet(승인 목록).
 * 사유는 빈 채로 시작하고, 비었거나 공백뿐이면 승인·거절은 비활성이다(#54). 승인·거절 호출은 부모가 한다.
 */
export function ApprovalAlert({
  approvals,
  disabled,
  error,
  open,
  onOpenChange,
  onResolve,
}: {
  approvals: PendingApproval[];
  disabled: boolean;
  /** 열려 있는 동안의 오류는 목록 위에 보인다(Sheet 뒤에 가려지지 않도록) */
  error: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onResolve: (a: PendingApproval, approve: boolean, reason: string) => void;
}) {
  const R = t.staff.run;
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {approvals.length > 0 || open ? (
        <div role="status" className="flex items-center gap-3 rounded-card border border-attention bg-attention/10 px-3 py-2">
          <strong>{R.approvalAlert(approvals.length)}</strong>
          <SheetTrigger asChild>
            <Button variant="secondary" size="sm">
              {R.approvalOpen}
            </Button>
          </SheetTrigger>
        </div>
      ) : null}
      <SheetContent aria-describedby={undefined}>
        <SheetTitle className="m-0 pr-8 text-lg">{R.approvals}</SheetTitle>
        <SheetDescription className="sr-only">{t.staff.dash.approvalReasonHint}</SheetDescription>
        <ErrorAlert message={error} />
        {approvals.length === 0 ? (
          <p>{R.noApprovals}</p>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {approvals.map((a) => (
              <ApprovalItem key={a.attemptId} approval={a} disabled={disabled} onResolve={onResolve} />
            ))}
          </ul>
        )}
      </SheetContent>
    </Sheet>
  );
}

function ApprovalItem({ approval, disabled, onResolve }: { approval: PendingApproval; disabled: boolean; onResolve: (a: PendingApproval, approve: boolean, reason: string) => void }) {
  const [reason, setReason] = useState<string>('');
  const inputId = `reason-${approval.attemptId}`;
  const valid = reason.trim().length > 0;
  return (
    <li className="flex flex-col gap-1.5 rounded-card border border-border p-3">
      <div className="flex flex-wrap items-baseline gap-2">
        <strong>{approval.kind === 'LATE' ? t.staff.run.kindLate : t.staff.run.kindDuplicate}</strong>
        <span>{approval.studentNo !== null ? `${approval.studentNo} ${approval.name ?? ''}`.trim() : t.staff.run.attemptLabel(approval.attemptId.slice(0, 8))}</span>
      </div>
      <label htmlFor={inputId}>{t.staff.run.reason}</label>
      <input id={inputId} className={`${inputClass} w-full`} value={reason} maxLength={500} aria-required="true" aria-describedby={`${inputId}-hint`} onChange={(e) => setReason(e.target.value)} />
      <span id={`${inputId}-hint`} className="text-fg-muted">
        {t.staff.dash.approvalReasonHint}
      </span>
      <div className="flex flex-wrap gap-1.5">
        {/* 빠른 입력은 눌러야만 채워진다(미리 채우지 않는다) */}
        <Button variant="secondary" size="sm" onClick={() => setReason(t.staff.run.reasonQuick)}>
          {t.staff.run.reasonQuick}
        </Button>
        <Button size="sm" disabled={disabled || !valid} onClick={() => onResolve(approval, true, reason.trim())}>
          {t.staff.run.approve}
        </Button>
        <Button variant="secondary" size="sm" disabled={disabled || !valid} onClick={() => onResolve(approval, false, reason.trim())}>
          {t.staff.run.reject}
        </Button>
      </div>
    </li>
  );
}
