import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { t } from '../../copy/ko';
import { ApiError } from '../../api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ApprovalAlert } from './dashboard/ApprovalSheet';
import { DashboardCards, NetworkIncidentBanner } from './dashboard/DashboardCards';
import { useDashboard, type PendingApproval } from './dashboard/useDashboard';
import { endExam, getExam, openExam, patchExam, regeneratePasscode, resolveApproval, startExam, type ApprovalAction, type ExamDetail } from './staffApi';
import { ConfirmDialog, Dialog, ErrorAlert, PageShell, useBusy, useStaffError } from './staffUi';
import styles from './staff.module.css';

function formatRemaining(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

/** 입장 열기 조건(F-06): 문항 1개 이상, 명단 1명 이상 */
const openBlocked = (e: ExamDetail) => e.questions.length === 0 || e.rosterCount === 0;

/** 운영 화면 + 감독 대시보드(S-04): 위쪽은 시험 진행, 아래쪽은 학생 카드. */
export function ExamRunPage() {
  const { id = '' } = useParams();
  const toText = useStaffError();
  const [exam, setExam] = useState<ExamDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<'end' | 'reissue' | null>(null);
  const [showPasscode, setShowPasscode] = useState(false);
  const [approvalsOpen, setApprovalsOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const { busy, run } = useBusy();

  useEffect(() => {
    let alive = true;
    getExam(id)
      .then(({ exam: e }) => alive && setExam(e))
      .catch((err) => alive && setError(toText(err)));
    return () => {
      alive = false;
    };
  }, [id, toText]);

  // 남은 시간 표시용 1초 시계. 마감 판정은 서버가 하며 이 값은 표시에만 쓴다.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // 실시간 상태(입장 현황·승인 요청·학생 카드)는 useDashboard가 소켓 하나로 받는다. 화면은 스냅샷+이벤트로만 갱신한다.
  const dash = useDashboard(id);
  const { socketDown, pendingApprovals: approvals } = dash;

  const act = useCallback(
    (key: string, fn: () => Promise<void>) => {
      setError(null);
      void run(key, async () => {
        try {
          await fn();
        } catch (err) {
          setError(toText(err)); // 409 BUSY는 "잠시 후 다시 시도" 문구
        }
      });
    },
    [run, toText],
  );

  if (exam === null) {
    return (
      <PageShell title={t.pages.staffRun}>
        <ErrorAlert message={error} />
        {error ? null : <p>{t.staff.common.loading}</p>}
      </PageShell>
    );
  }

  const inProgress = exam.status === 'OPEN' || exam.status === 'RUNNING';
  const remainingMs = exam.status === 'RUNNING' && exam.endsAt ? new Date(exam.endsAt).getTime() - now : null;
  const blocked = openBlocked(exam);
  const disabled = busy !== null;

  const onOpen = () => act('open', async () => setExam((await openExam(exam.id)).exam));
  const onStart = () => act('start', async () => setExam((await startExam(exam.id)).exam));
  const onEnd = () =>
    act('end', async () => {
      try {
        setExam((await endExam(exam.id)).exam);
      } finally {
        setConfirm(null);
      }
    });
  const onReissue = () =>
    act('reissue', async () => {
      try {
        const { passcode } = await regeneratePasscode(exam.id);
        setExam((e) => (e ? { ...e, passcode } : e));
      } finally {
        setConfirm(null);
      }
    });
  const onToggleLock = (lock: boolean) => act('lock', async () => setExam((await patchExam(exam.id, { lockNewEntry: lock })).exam));
  const onResolve = (a: PendingApproval, approve: boolean, reason: string) =>
    act(`approval-${a.attemptId}`, async () => {
      const type: ApprovalAction = a.kind === 'LATE' ? (approve ? 'APPROVE_ENTRY' : 'REJECT_ENTRY') : approve ? 'APPROVE_SESSION' : 'REJECT_SESSION';
      try {
        await resolveApproval(a.attemptId, type, reason);
        dash.removeApproval(a.attemptId);
      } catch (err) {
        // 이미 처리됨(INVALID_STATE)이면 목록에서 지운다. BUSY는 일시적 충돌이라 항목을 남기고 다시 시도 안내만 보인다.
        if (err instanceof ApiError && err.status === 409 && err.code === 'INVALID_STATE') {
          dash.removeApproval(a.attemptId);
          setError(t.staff.dash.resolvedGone);
          return;
        }
        throw err;
      }
    });

  const statusVariant = exam.status === 'RUNNING' ? 'ok' : exam.status === 'OPEN' ? 'info' : 'neutral';

  return (
    <PageShell
      title={t.pages.staffRun}
      bar={
        // 상단 내비 안의 시험 진행 줄: 제목·상태·남은 시간 / 시험 진행 버튼. 시험 종료만 위험 조치(알약 + 빨간 글자)다.
      <section aria-label={t.staff.run.status} className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2 min-[1280px]:flex-nowrap">
        <h2 className="m-0 min-w-[8rem] max-w-[320px] truncate text-title-md font-semibold">{exam.title}</h2>
        <Badge variant={statusVariant}>{t.staff.status[exam.status] ?? exam.status}</Badge>
        <span className="flex shrink-0 items-baseline gap-1.5 whitespace-nowrap">
          <span className="text-body-sm text-body">{t.staff.run.remaining}</span>
          <span className="text-number-display font-semibold tabular-nums">{remainingMs === null ? t.staff.run.notStarted : formatRemaining(remainingMs)}</span>
        </span>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          {exam.status === 'DRAFT' ? (
            <Button size="sm" disabled={blocked || disabled} aria-describedby={blocked ? 'open-why' : undefined} onClick={onOpen}>
              {t.staff.run.open}
            </Button>
          ) : null}
          {inProgress ? (
            <>
              <Button variant="secondary" size="sm" disabled={!exam.passcode} onClick={() => setShowPasscode(true)}>
                {t.staff.run.showPasscode}
              </Button>
              <Button variant="secondary" size="sm" disabled={disabled} onClick={() => setConfirm('reissue')}>
                {t.staff.run.reissue}
              </Button>
              <label className="flex items-center gap-1.5 text-nav">
                <input type="checkbox" className="size-4 accent-primary" checked={exam.lockNewEntry} disabled={disabled} onChange={(e) => onToggleLock(e.target.checked)} /> {t.staff.run.lockNewEntry}
              </label>
            </>
          ) : null}
          {exam.status === 'OPEN' ? (
            <Button size="sm" disabled={disabled} onClick={onStart}>
              {t.staff.run.start}
            </Button>
          ) : null}
          {exam.status === 'RUNNING' ? (
            <Button variant="destructive" size="sm" disabled={disabled} onClick={() => setConfirm('end')}>
              {t.staff.run.end}
            </Button>
          ) : null}
          {exam.status === 'ENDED' ? (
            <>
              <Button asChild variant="secondary" size="sm">
                <Link to={`/staff/exams/${exam.id}/results`}>{t.staff.run.resultsLink}</Link>
              </Button>
              <Button asChild variant="secondary" size="sm">
                <Link to={`/staff/exams/${exam.id}/survey`}>{t.staff.run.surveyLink}</Link>
              </Button>
            </>
          ) : null}
        </div>
      </section>
      }
    >
      {exam.status === 'DRAFT' && blocked ? (
        <p id="open-why" className="my-2 text-body-sm text-body">
          {t.staff.run.openBlocked} <Link to={`/staff/exams/${exam.id}/edit`}>{t.staff.run.editLink}</Link>
        </p>
      ) : null}
      {inProgress ? (
        <p className="m-0 mt-1 text-body-sm text-body">
          {t.staff.run.entryUrl}: <code className="rounded-xs bg-surface-strong px-1.5 py-0.5 text-ink">{`${window.location.origin}/e/${exam.examCode}`}</code>
        </p>
      ) : null}
      {inProgress ? (
        <p className="m-0 mt-1 text-body-sm text-body">
          {t.staff.run.examCodeLabel}: <code className="rounded-xs bg-surface-strong px-1.5 py-0.5 font-bold text-ink">{exam.examCode}</code>
        </p>
      ) : null}

      {/* 알림 줄: 네트워크 장애(위에 붙음)·오류·연결 끊김·승인 요청 */}
      <div className="mt-2 flex flex-col gap-2">
        <NetworkIncidentBanner incident={dash.networkIncident} />
        {approvalsOpen ? null : <ErrorAlert message={error} />}
        {socketDown ? (
          <p role="status" className="my-2 text-body-sm text-body">
            {t.staff.run.socketDown}
          </p>
        ) : null}
        {inProgress ? <ApprovalAlert approvals={approvals} disabled={disabled} error={approvalsOpen ? error : null} open={approvalsOpen} onOpenChange={setApprovalsOpen} onResolve={onResolve} /> : null}
      </div>

      {exam.status !== 'DRAFT' ? <DashboardCards dash={dash} status={exam.status} rosterCount={exam.rosterCount} /> : null}

      {confirm === 'end' ? <ConfirmDialog title={t.staff.run.endConfirmTitle} body={t.staff.run.endConfirmBody} busy={disabled} onConfirm={onEnd} onCancel={() => setConfirm(null)} /> : null}
      {confirm === 'reissue' ? <ConfirmDialog danger={false} title={t.staff.run.reissueConfirmTitle} body={t.staff.run.reissueConfirmBody} busy={disabled} onConfirm={onReissue} onCancel={() => setConfirm(null)} /> : null}

      {showPasscode && exam.passcode ? (
        <Dialog title={t.staff.run.passcodeOverlay} onClose={() => setShowPasscode(false)} fullscreen>
          {/* 비밀번호는 이 오버레이 안에만 그려지고 저장소·URL·콘솔에는 남기지 않는다 */}
          <p className={styles.passcode}>{exam.passcode}</p>
          <Button onClick={() => setShowPasscode(false)}>{t.staff.run.closeOverlay}</Button>
        </Dialog>
      ) : null}
    </PageShell>
  );
}
