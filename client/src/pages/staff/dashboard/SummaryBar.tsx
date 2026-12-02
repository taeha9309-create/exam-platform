import type { AttemptSummary } from '@exam/shared';
import { Input } from '@/components/ui/input';
import { t } from '../../../copy/ko';
import type { SortBy } from './useDashboard';

export interface StateCounts {
  all: number;
  /** 확인할 신호(WARN·ALERT)가 남은, 입장해 있는 학생 */
  attention: number;
  locked: number;
  paused: number;
  absent: number;
  submitted: number;
}

/** 요약 줄의 개수. 표시용 집계일 뿐이며 정렬·ACK 규칙과 무관하다. 잠김은 일시정지에 들어가지 않는다. */
export function summarize(cards: AttemptSummary[]): StateCounts {
  const out: StateCounts = { all: cards.length, attention: 0, locked: 0, paused: 0, absent: 0, submitted: 0 };
  for (const c of cards) {
    const inRoom = c.state === 'WAITING' || c.state === 'ACTIVE' || c.state === 'PAUSED';
    if (c.state === null) out.absent += 1;
    else if (c.state === 'SUBMITTED') out.submitted += 1;
    else if (c.state === 'PAUSED' && c.locked) out.locked += 1;
    else if (c.state === 'PAUSED') out.paused += 1;
    if (inRoom && (c.unackedSeverity === 'WARN' || c.unackedSeverity === 'ALERT')) out.attention += 1;
  }
  return out;
}

// 정렬 선택(select)은 Input과 같은 모양의 컴팩트 필드(높이 40px)다.
const selectClass = 'box-border h-10 rounded-md border border-hairline bg-canvas px-3 font-[inherit] text-body-sm text-ink focus:border-primary focus:shadow-[0_0_0_1px_var(--color-primary)] focus:outline-none';

/**
 * 요약 줄. 입장 열기(OPEN) 단계에서는 "준비 완료 N/M"만, 시험이 시작된 뒤에는 상태별 개수를 보이고,
 * 오른쪽에 검색·정렬을 둔다.
 */
export function SummaryBar({
  open,
  ready,
  total,
  counts,
  query,
  onQuery,
  sortBy,
  onSort,
}: {
  /** true면 입장 열기 단계(준비 완료 N/M), false면 상태별 개수 */
  open: boolean;
  ready: number | string;
  total: number | string;
  counts: StateCounts;
  query: string;
  onQuery: (q: string) => void;
  sortBy: SortBy;
  onSort: (s: SortBy) => void;
}) {
  const D = t.staff.dash;
  const items: Array<[keyof StateCounts, string]> = [
    ['all', D.summaryAll],
    ['attention', D.summaryAttention],
    ['locked', t.ui.status.locked],
    ['paused', t.ui.status.paused],
    ['absent', t.ui.status.absent],
    ['submitted', t.ui.status.done],
  ];
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-lg bg-surface-soft px-5 py-3">
      {open ? (
        <section aria-label={t.staff.run.waiting} className="flex items-baseline gap-2">
          <span className="text-title-sm">{t.staff.run.readyLabel}</span>
          <span className="text-title-lg font-semibold tabular-nums">{t.staff.run.waitingCount(ready, total)}</span>
          <span className="text-body-sm text-body">{t.staff.run.waitingHelp}</span>
        </section>
      ) : (
        <ul aria-label={D.summaryLabel} className="m-0 flex list-none flex-wrap gap-x-6 gap-y-1 p-0">
          {items.map(([key, label]) => (
            <li key={key} data-summary={key} className="flex items-baseline gap-1.5">
              <span className="text-body-sm text-body">{label}</span>
              <strong className="text-number-display tabular-nums">{counts[key]}</strong>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-body-sm">
          {D.search} <Input type="search" className="h-10 w-44 rounded-pill px-4 text-body-sm" value={query} onChange={(e) => onQuery(e.target.value)} />
        </label>
        <label className="flex items-center gap-2 text-body-sm">
          {D.sort}{' '}
          <select className={selectClass} value={sortBy} onChange={(e) => onSort(e.target.value as SortBy)}>
            <option value="STUDENT_NO">{D.sortStudentNo}</option>
            <option value="NEEDS_ATTENTION">{D.sortAttention}</option>
          </select>
        </label>
      </div>
    </div>
  );
}
