import { Users } from 'lucide-react';
import { t } from '../../copy/ko';
import { StudentShell } from './StudentShell';

/** P-05(대기실): 시험 시작을 기다린다. 인원 문구는 copy/ko.ts 한 곳(이슈 #52에서 의미 확정 중). */
export function WaitingRoom({ count }: { count: { ready: number; total: number } | null }) {
  return (
    <StudentShell step={4}>
      <h1 className="m-0 text-center text-title-lg text-ink">{t.student.waiting.title}</h1>
      <div className="flex flex-col items-center gap-3 rounded-lg bg-surface-soft px-6 py-8 text-center">
        <span className="inline-flex size-14 items-center justify-center rounded-full bg-surface-strong text-ink">
          <Users aria-hidden="true" size={28} />
        </span>
        <p role="status" className="m-0 text-title-lg tabular-nums text-ink">
          {count ? t.student.waiting.count(count.ready, count.total) : t.student.waiting.countNone}
        </p>
      </div>
      <p className="m-0 text-center text-body-md text-body">{t.student.waiting.hint}</p>
    </StudentShell>
  );
}
