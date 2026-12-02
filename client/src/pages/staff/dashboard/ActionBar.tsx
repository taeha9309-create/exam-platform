import type { AttemptSummary } from '@exam/shared';
import { useEffect, useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { t } from '../../../copy/ko';
import type { ProctorActionBody } from '../staffApi';

const parseMinutes = (s: string): number | null => (/^\d+$/.test(s.trim()) && Number(s) >= 1 && Number(s) <= 60 ? Number(s) : null);

/** 잠겨 있던 시간(분, 올림). 화면에 보여 주기만 하며 실제 값은 서버가 계산한다(5.7). */
const pausedMinutes = (pausedAt: number | null, now: number) => (pausedAt === null ? 1 : Math.max(1, Math.ceil((now - pausedAt) / 60_000)));

const inputClass = 'box-border h-8 rounded-button border border-border bg-surface px-2 font-[inherit] text-sm text-fg focus-visible:outline-2 focus-visible:outline-accent';

/**
 * 선택한 학생 한 명에게 하는 조치(F-16). 사유가 비면 조치 버튼은 비활성이다(ACK는 카드의 [확인]).
 * 조치는 위험도 순서로 묶는다: 확인·경고 / 제어 / 위험(응시 종료는 확인 단계를 거친다).
 */
export function ActionBar({ card, busy, onAct }: { card: AttemptSummary; busy: boolean; onAct: (body: ProctorActionBody) => Promise<boolean> }) {
  const [reason, setReason] = useState('');
  const [minutes, setMinutes] = useState('10');
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const ids = useId();

  // 학생을 바꾸면 입력을 비운다
  useEffect(() => {
    setReason('');
    setConfirmEnd(false);
  }, [card.studentNo]);
  // 잠겨 있던 시간 표시용 시계(표시만)
  useEffect(() => {
    if (card.state !== 'PAUSED') return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(timer);
  }, [card.state]);

  const trimmed = reason.trim();
  const noReason = trimmed.length === 0;
  const mins = parseMinutes(minutes);
  const active = card.state === 'ACTIVE';
  const paused = card.state === 'PAUSED';
  const off = busy || noReason;
  /** 조치가 성공하면 사유 입력란을 비운다(실패하면 유지) */
  const send = async (body: ProctorActionBody) => {
    if (await onAct(body)) setReason('');
  };
  const D = t.staff.dash;

  return (
    <section aria-label={D.actionsFor(card.name, card.studentNo)} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <label htmlFor="proctor-reason" className="font-medium">
            {D.reasonLabel}
          </label>
          <span className="rounded-button border border-border px-1.5 text-xs text-fg-muted">{D.reasonRequiredMark}</span>
        </div>
        <input id="proctor-reason" className={`${inputClass} w-full`} value={reason} maxLength={500} aria-required="true" onChange={(e) => setReason(e.target.value)} />
        <div className="flex flex-wrap gap-1.5">
          {[D.quickOk, D.quickSelf, D.quickWarn].map((q) => (
            <Button key={q} variant="secondary" size="sm" onClick={() => setReason(q)}>
              {q}
            </Button>
          ))}
        </div>
        {noReason ? <p className="m-0 text-fg-muted">{D.reasonRequired}</p> : null}
      </div>

      <div role="group" aria-labelledby={`${ids}-confirm`} className="flex flex-col gap-1.5">
        <h5 id={`${ids}-confirm`} className="m-0 text-xs font-semibold text-fg-muted">
          {D.groupConfirm}
        </h5>
        <div className="flex flex-wrap gap-1.5">
          <Button variant="secondary" size="sm" disabled={off} onClick={() => void send({ type: 'WARN', reason: trimmed })}>
            {D.warn}
          </Button>
        </div>
      </div>

      <div role="group" aria-labelledby={`${ids}-control`} className="flex flex-col gap-1.5">
        <h5 id={`${ids}-control`} className="m-0 text-xs font-semibold text-fg-muted">
          {D.groupControl}
        </h5>
        <div className="flex flex-wrap items-center gap-1.5">
          {active ? (
            <Button variant="secondary" size="sm" disabled={off} onClick={() => void send({ type: 'PAUSE', reason: trimmed })}>
              {D.pause}
            </Button>
          ) : null}
          {paused ? (
            <>
              <Button variant="secondary" size="sm" disabled={off} onClick={() => void send({ type: 'RESUME', reason: trimmed })}>
                {D.resume}
              </Button>
              {card.locked ? (
                <Button variant="secondary" size="sm" disabled={off} onClick={() => void send({ type: 'RESUME', reason: trimmed, payload: { addPausedTime: true } })}>
                  {D.resumeAddTime(pausedMinutes(card.pausedAt, now))}
                </Button>
              ) : null}
            </>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <label htmlFor="proctor-minutes">{D.minutes}</label>
          <input id="proctor-minutes" className={`${inputClass} w-16`} inputMode="numeric" value={minutes} aria-invalid={mins === null} onChange={(e) => setMinutes(e.target.value)} />
          <Button variant="secondary" size="sm" disabled={off || mins === null} onClick={() => mins !== null && void send({ type: 'ADD_TIME', reason: trimmed, payload: { minutes: mins } })}>
            {D.addTime}
          </Button>
          {mins === null ? <span role="note">{D.minutesInvalid}</span> : null}
        </div>
      </div>

      <div role="group" aria-labelledby={`${ids}-danger`} className="flex flex-col gap-1.5 border-t border-border pt-3">
        <h5 id={`${ids}-danger`} className="m-0 text-xs font-semibold text-danger">
          {D.groupDanger}
        </h5>
        {confirmEnd ? (
          // 되돌릴 수 없는 조치라 한 번 더 확인한다. 처음 포커스는 [취소]에 둔다.
          <div role="group" aria-labelledby={`${ids}-confirm-title`} className="flex flex-col gap-2 rounded-card border border-danger bg-danger/5 p-3">
            <strong id={`${ids}-confirm-title`}>{D.terminateConfirmTitle}</strong>
            <p className="m-0">{D.terminateConfirmBody}</p>
            <div className="flex gap-1.5">
              <Button variant="secondary" size="sm" autoFocus disabled={busy} onClick={() => setConfirmEnd(false)}>
                {t.staff.common.cancel}
              </Button>
              <Button
                variant="destructive"
                size="sm"
                disabled={busy}
                onClick={() => {
                  void send({ type: 'TERMINATE', reason: trimmed }).finally(() => setConfirmEnd(false));
                }}
              >
                {D.terminateConfirmAction}
              </Button>
            </div>
          </div>
        ) : (
          <div>
            <Button variant="destructive" size="sm" disabled={off} onClick={() => setConfirmEnd(true)}>
              {D.terminate}
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
