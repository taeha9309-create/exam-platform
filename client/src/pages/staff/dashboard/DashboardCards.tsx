import { useEffect, useRef, useState } from 'react';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { t } from '../../../copy/ko';
import { postAction, type ProctorActionBody } from '../staffApi';
import { ErrorAlert, useBusy, useStaffError } from '../staffUi';
import { ActionBar } from './ActionBar';
import { CardStatusBadge, StudentCard } from './StudentCard';
import { StudentPanel } from './StudentPanel';
import { SummaryBar, summarize } from './SummaryBar';
import type { Dashboard, NetworkIncident } from './useDashboard';

/** 네트워크 장애 의심 배너(SPEC 5.5). 해제(null)되면 사라진다. 스크롤해도 위에 붙어 있다(sticky). */
export function NetworkIncidentBanner({ incident }: { incident: NetworkIncident | null }) {
  if (!incident) return null;
  return (
    <div role="status" className="sticky top-0 z-30 my-2 rounded-lg border-2 border-attention bg-canvas px-4 py-3">
      <strong className="text-attention">{t.staff.dash.networkIncident(incident.count)}</strong>
      <div className="text-body-sm text-body">{t.staff.dash.networkIncidentHelp}</div>
    </div>
  );
}

/**
 * 요약 줄 + 학생 카드 격자 + 우측 Sheet(선택한 학생의 상세와 조치).
 * `status`는 시험 상태(OPEN이면 준비 완료 N/M, 그 외에는 상태별 개수), `rosterCount`는 스냅샷 전 총원 표시용이다.
 */
export function DashboardCards({ dash, status = 'RUNNING', rosterCount }: { dash: Dashboard; status?: string; rosterCount?: number }) {
  const toText = useStaffError();
  const { busy, run } = useBusy();
  const [error, setError] = useState<string | null>(null);
  const [openNo, setOpenNo] = useState<string | null>(null);
  // [상세]를 다시 누르면 같은 학생이어도 기록을 다시 불러오게 하는 값(입력 중인 사유는 유지된다)
  const [nonce, setNonce] = useState(0);
  const { cards, allCards, signals } = dash;
  const opened = openNo === null ? null : (allCards.find((c) => c.studentNo === openNo) ?? null);
  // 제출·종료 등으로 조치할 수 없는 상태가 되면 조치 영역만 감춘다(상세는 계속 볼 수 있다)
  const canAct = opened !== null && opened.attemptId !== null && (opened.state === 'ACTIVE' || opened.state === 'PAUSED');
  const disabled = busy !== null;
  const sheetOpen = opened !== null && opened.attemptId !== null;
  // 패널은 화면 오른쪽에 고정된다. 헤더 버튼과 요약 막대(검색·정렬)를 가리지 않도록 카드 격자가 시작하는 높이 아래에서 시작한다.
  const gridRef = useRef<HTMLDivElement>(null);
  const [panelTop, setPanelTop] = useState(0);
  useEffect(() => {
    if (!sheetOpen) return;
    const measure = () => setPanelTop(Math.max(0, Math.round(gridRef.current?.getBoundingClientRect().top ?? 0)));
    measure();
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
    };
  }, [sheetOpen]);

  /** 성공하면 true. 실패는 오류 문구로 보이고 false(입력 유지용). */
  const act = async (attemptId: string, key: string, body: ProctorActionBody): Promise<boolean> => {
    setError(null);
    let ok = false;
    await run(key, async () => {
      try {
        await postAction(attemptId, body);
        ok = true;
      } catch (err) {
        setError(toText(err)); // 409 BUSY·INVALID_STATE·EXTRA_TIME_LIMIT 포함
      }
    });
    // 열려 있는 패널의 조치 기록은 신호처럼 실시간으로 오지 않으므로, 조치에 성공하면 다시 불러온다.
    if (ok) setNonce((n) => n + 1);
    return ok;
  };

  const openFor = (studentNo: string) => {
    setNonce((n) => n + 1);
    setOpenNo(studentNo);
  };
  // 닫으면 포커스를 그 학생 카드의 [상세] 버튼으로 돌려준다(Radix 비모달 패널은 트리거가 없어 직접 처리한다)
  const returnTo = useRef<string | null>(null);
  const close = () => {
    returnTo.current = openNo;
    setOpenNo(null);
  };

  const counts = summarize(allCards);

  return (
    <section aria-label={t.staff.dash.title} className="mt-4 flex flex-col gap-4">
      <h3 className="m-0 text-title-md">{t.staff.dash.title}</h3>
      <SummaryBar
        open={status === 'OPEN'}
        ready={dash.ready ?? '-'}
        total={dash.total ?? rosterCount ?? '-'}
        counts={counts}
        query={dash.query}
        onQuery={dash.setQuery}
        sortBy={dash.sortBy}
        onSort={dash.setSortBy}
      />
      {dash.joinFailed ? <p role="status">{t.staff.dash.joinFailed}</p> : null}
      {!sheetOpen ? <ErrorAlert message={error} /> : null}
      <div ref={gridRef} className={sheetOpen ? 'lg:pr-[29rem]' : undefined}>
        {cards.length === 0 ? (
          <p>{dash.query.trim() ? t.staff.dash.noMatch : t.staff.dash.empty}</p>
        ) : (
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-4 p-0">
            {cards.map((c) => (
              <StudentCard
                key={c.studentNo}
                card={c}
                detail={c.attemptId ? signals.get(c.attemptId) : undefined}
                selected={openNo === c.studentNo}
                busy={disabled}
                onSelect={() => (openNo === c.studentNo ? close() : c.attemptId && openFor(c.studentNo))}
                onOpen={() => c.attemptId && openFor(c.studentNo)}
                onAck={() => c.attemptId && void act(c.attemptId, `ack-${c.studentNo}`, { type: 'ACK' })}
              />
            ))}
          </ul>
        )}
      </div>
      {/* 비모달: 패널이 열려 있어도 다른 카드를 계속 보고 누를 수 있다. 바깥을 눌러도 닫히지 않고, [닫기]나 Esc로 닫는다. */}
      <Sheet open={sheetOpen} modal={false} onOpenChange={(o) => !o && close()}>
        {opened && opened.attemptId !== null ? (
          <SheetContent
            aria-describedby={undefined}
            style={{ top: panelTop, bottom: 0, height: 'auto' }}
            onInteractOutside={(e) => e.preventDefault()}
            onCloseAutoFocus={(e) => {
              e.preventDefault();
              const no = returnTo.current;
              returnTo.current = null;
              if (no === null) return;
              document.querySelector<HTMLElement>(`[data-testid="student-card"][data-student-no="${CSS.escape(no)}"] [data-role="open"]`)?.focus();
            }}
          >
            <SheetTitle className="m-0 pr-8">{t.staff.panel.title(opened.name, opened.studentNo)}</SheetTitle>
            <SheetDescription className="sr-only">{t.staff.dash.actionsFor(opened.name, opened.studentNo)}</SheetDescription>
            <div>
              <CardStatusBadge card={opened} />
            </div>
            <ErrorAlert message={error} />
            <StudentPanel
              key={opened.attemptId}
              refresh={nonce}
              card={opened}
              subscribeSignals={dash.subscribeSignals}
              clock={dash.clock}
              actions={
                canAct ? (
                  <ActionBar key={opened.studentNo} card={opened} busy={disabled} onAct={(body) => act(opened.attemptId!, `action-${body.type}`, body)} />
                ) : (
                  <p className="m-0 text-body-sm text-body">{t.staff.dash.noActionNow}</p>
                )
              }
            />
          </SheetContent>
        ) : null}
      </Sheet>
    </section>
  );
}
