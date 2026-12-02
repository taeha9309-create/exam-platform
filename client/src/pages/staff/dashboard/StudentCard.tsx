import { VIOLATION_LIMIT, type AttemptSummary, type SignalDto } from '@exam/shared';
import { Ban } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { StatusBadge, type Status } from '@/components/StatusBadge';
import { cn } from '@/lib/cn';
import { t } from '../../../copy/ko';

type Tone = 'green' | 'yellow' | 'red' | 'neutral';

// 카드 테두리. 위반이 실제로 쌓인 카드만 굵은 색 테두리(배경은 채우지 않는다). 색은 보조 신호다: 상태는 배지의 아이콘 모양과 글자로도 구분된다(흑백에서도 구분).
const TONE_CLASS: Record<Tone, string> = {
  green: 'border border-hairline bg-canvas p-4',
  yellow: 'border border-hairline border-l-4 border-l-attention bg-canvas p-4 pl-[13px]',
  red: 'border border-danger bg-canvas p-4',
  neutral: 'border border-dashed border-muted bg-surface-soft p-4',
};

/** 카드 색(SPEC 5.4): NONE·INFO 초록, WARN 노랑, ALERT 빨강. 잠김은 빨강. 미입장은 색 없음. (E2E가 data-tone으로 확인한다) */
export function cardTone(a: AttemptSummary): Tone {
  if (a.locked) return 'red';
  if (a.state === null) return 'neutral';
  switch (a.unackedSeverity) {
    case 'ALERT':
      return 'red';
    case 'WARN':
      return 'yellow';
    default:
      return 'green';
  }
}

export function stateLabel(a: AttemptSummary): string {
  if (a.state === null) return t.staff.dash.state.NOT_ENTERED;
  if (a.state === 'PAUSED' && a.locked) return t.staff.dash.locked;
  return t.staff.dash.state[a.state];
}

const inRoomOf = (a: AttemptSummary) => a.state === 'WAITING' || a.state === 'ACTIVE' || a.state === 'PAUSED';

/**
 * 서버 상태·미확인 신호 수준·잠금·연결 끊김을 StatusBadge 상태 하나로 바꾼다. 표시 매핑만 하며 판정 로직이 아니다.
 * null이면 StatusBadge에 맞는 상태가 없는 경우(종료·거절)이고, 카드는 중립 배지에 상태 글자를 보인다.
 */
export function cardStatus(a: AttemptSummary): Status | null {
  if (a.state === null) return 'absent';
  if (a.state === 'SUBMITTED') return 'done';
  if (a.state === 'TERMINATED' || a.state === 'REJECTED') return null;
  if (a.locked) return 'locked';
  if (a.state === 'PAUSED') return 'paused';
  if (a.state === 'PENDING_APPROVAL') return 'attention';
  if (a.unackedSeverity === 'ALERT') return 'danger';
  if (a.unackedSeverity === 'WARN') return 'attention';
  if (a.state === 'WAITING') return 'info'; // 대기실은 첫 하트비트 전에 잠시 끊김으로 보일 수 있어 주의로 올리지 않는다("연결 끊김" 글자는 그대로 보인다)
  if (!a.connected) return 'attention'; // 응시 중 연결 끊김은 "주의". 카드 색(data-tone)은 서버 규칙 그대로다.
  return a.unackedSeverity === 'INFO' ? 'info' : 'ok';
}

/** 상태 배지: 아이콘 모양+글자+색. StatusBadge에 없는 종료·거절은 중립 배지에 상태 글자를 보인다. */
export function CardStatusBadge({ card }: { card: AttemptSummary }) {
  const status = cardStatus(card);
  if (status) return <StatusBadge status={status} />;
  return (
    <Badge variant="neutral" data-status="ended">
      <Ban aria-hidden="true" size={14} />
      <span>{stateLabel(card)}</span>
    </Badge>
  );
}

// 보조 라벨 알약(연결 끊김·자리 비움 등): 배지와 같은 연회색 알약
const chipClass = 'rounded-pill bg-surface-strong px-2 py-0.5 text-caption-strong text-ink';

const formatTime = (ms: number) => new Date(ms).toLocaleTimeString('ko-KR', { hour12: false });

export function StudentCard({
  card,
  detail,
  selected,
  busy,
  onSelect,
  onAck,
  onOpen,
}: {
  card: AttemptSummary;
  /** `signal:new`로 받은 최근 신호 상세(없으면 요약의 종류만 표시) */
  detail: SignalDto | undefined;
  /** 이 학생의 상세·조치 패널이 열려 있음 */
  selected: boolean;
  busy: boolean;
  /** [조치] 버튼: 상세·조치 패널을 열거나(이미 열려 있으면) 닫는다 */
  onSelect: () => void;
  onAck: () => void;
  /** 상세 패널 열기(카드 클릭 또는 [상세] 버튼) */
  onOpen: () => void;
}) {
  const tone = cardTone(card);
  const paused = card.state === 'PAUSED';
  const dim = card.state === 'SUBMITTED' || card.state === 'TERMINATED';
  const inRoom = inRoomOf(card);
  const last = card.lastSignal;
  const useDetail = detail && last && detail.type === last.type && detail.receivedAt === last.receivedAt;
  const canAct = card.attemptId !== null && (card.state === 'ACTIVE' || card.state === 'PAUSED');
  const status = cardStatus(card);
  const label = stateLabel(card);
  // 배지 글자와 같은 상태 이름(잠김·일시정지·미입장·제출)은 한 번만 보인다
  const showStateText = status === null ? false : t.ui.status[status] !== label;
  const pct = Math.min(100, Math.round((card.violationCount / VIOLATION_LIMIT) * 100));
  const barTone = card.violationCount >= VIOLATION_LIMIT ? 'bg-danger' : card.violationCount > 0 ? 'bg-attention' : 'bg-muted-soft';

  return (
    <li
      data-testid="student-card"
      data-student-no={card.studentNo}
      data-tone={tone}
      data-paused={String(paused)}
      data-locked={String(card.locked)}
      data-dim={String(dim)}
      data-severity={card.unackedSeverity}
      className={cn(
        'box-border m-0 flex list-none flex-col gap-2 rounded-lg text-body-sm transition-shadow hover:shadow-soft',
        TONE_CLASS[tone],
        paused && !card.locked && 'border-dashed',
        dim && 'opacity-60',
        selected && 'outline outline-2 outline-offset-1 outline-primary',
        card.attemptId !== null && 'cursor-pointer',
      )}
      onClick={
        card.attemptId !== null
          ? (e) => {
              // 버튼(비활성 버튼 포함)을 누른 클릭은 패널을 열지 않는다
              if ((e.target as Element).closest('button')) return;
              onOpen();
            }
          : undefined
      }
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <strong className="block truncate text-title-sm">{card.name}</strong>
          <span className="tabular-nums text-body">{card.studentNo}</span>
        </div>
        <CardStatusBadge card={card} />
      </div>
      {showStateText || (inRoom && !card.connected) || card.away || card.consentDeclined ? (
        <div className="flex flex-wrap gap-1">
          {showStateText ? <span className={chipClass}>{label}</span> : null}
          {inRoom && !card.connected ? <span className={chipClass}>{t.staff.dash.disconnected}</span> : null}
          {card.away ? <span className={chipClass}>{t.staff.dash.away}</span> : null}
          {card.consentDeclined ? <span className={chipClass}>{t.staff.dash.consentDeclined}</span> : null}
        </div>
      ) : null}
      <div className="flex items-center gap-2">
        <span className="whitespace-nowrap tabular-nums">{t.staff.dash.violations(card.violationCount, VIOLATION_LIMIT)}</span>
        {/* 막대는 글자 "위반 n/5"를 눈으로 보여 주는 장식이다 */}
        <div aria-hidden="true" className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-strong">
          <div data-testid="violation-bar" className={cn('h-full', barTone)} style={{ width: `${pct}%` }} />
        </div>
      </div>
      <div className="truncate text-body" title={last ? undefined : t.staff.dash.noSignal}>
        {last ? (
          <>
            <span className="text-ink">{t.staff.dash.signalSummary(last.type, useDetail ? detail.durationMs : null, useDetail ? detail.meta : null)}</span> <small className="tabular-nums">{formatTime(last.receivedAt)}</small>
          </>
        ) : (
          t.staff.dash.noSignal
        )}
      </div>
      {card.attemptId !== null ? (
        <div className="flex gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            aria-label={t.staff.panel.openLabel(card.name)}
            data-role="open"
            onClick={(e) => {
              e.stopPropagation();
              onOpen();
            }}
          >
            {t.staff.panel.open}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={busy || card.unackedSeverity === 'NONE'}
            onClick={(e) => {
              e.stopPropagation();
              onAck();
            }}
          >
            {t.staff.dash.ack}
          </Button>
          {canAct ? (
            <Button
              variant={selected ? 'default' : 'secondary'}
              size="sm"
              aria-pressed={selected}
              onClick={(e) => {
                e.stopPropagation();
                onSelect();
              }}
            >
              {t.staff.dash.select}
            </Button>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}
