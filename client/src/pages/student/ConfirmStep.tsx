import { UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { t } from '../../copy/ko';
import { StudentShell } from './StudentShell';

/** P-02 본인 확인: "○○○(학번) 님이 맞습니까?" */
export function ConfirmStep({
  studentNo,
  name,
  busy,
  error,
  onYes,
  onNo,
}: {
  studentNo: string;
  name: string;
  busy: boolean;
  error: string | null;
  onYes: () => void;
  onNo: () => void;
}) {
  return (
    <StudentShell step={1}>
      <h1 className="m-0 text-title-md text-ink">{t.student.entry.title}</h1>
      <div className="flex flex-col items-center gap-4 rounded-lg bg-surface-soft px-6 py-8 text-center">
        <span className="inline-flex size-14 items-center justify-center rounded-full bg-surface-strong text-ink">
          <UserRound aria-hidden="true" size={28} />
        </span>
        <p className="m-0 text-title-lg text-ink">{t.student.confirm.question(studentNo, name)}</p>
      </div>
      {error ? (
        <p role="alert" className="m-0 text-body-sm font-semibold text-danger">
          {error}
        </p>
      ) : null}
      <div className="flex flex-col gap-3 sm:flex-row-reverse">
        <Button size="lg" className="flex-1" onClick={onYes} disabled={busy}>
          {busy ? t.student.confirm.working : t.student.confirm.yes}
        </Button>
        <Button variant="secondary" size="lg" className="flex-1" onClick={onNo} disabled={busy}>
          {t.student.confirm.no}
        </Button>
      </div>
    </StudentShell>
  );
}
