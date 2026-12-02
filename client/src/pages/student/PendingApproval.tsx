import { Hourglass } from 'lucide-react';
import { t } from '../../copy/ko';
import { StatusHeading, StudentShell } from './StudentShell';

/** P-05(승인 대기): 지각 입장 또는 중복 접속의 감독관 승인을 기다린다. */
export function PendingApproval({ duplicate = false, error }: { duplicate?: boolean; error?: string | null }) {
  return (
    <StudentShell>
      <StatusHeading icon={Hourglass} title={t.student.pending.title}>
        <p role="status" className="m-0 text-body-md text-ink">
          {t.student.pending.body}
        </p>
      </StatusHeading>
      {duplicate ? <p className="m-0 text-center text-body-sm text-body">{t.student.pending.duplicateBody}</p> : null}
      {error ? (
        <p role="alert" className="m-0 text-center text-body-sm font-semibold text-danger">
          {error}
        </p>
      ) : null}
      <p className="m-0 text-center text-body-sm text-body">{t.student.pending.next}</p>
    </StudentShell>
  );
}
