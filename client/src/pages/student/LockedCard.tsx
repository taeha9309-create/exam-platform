import { Lock, Pause } from 'lucide-react';
import { t } from '@/copy/ko';
import { Card } from '@/components/ui/card';

/**
 * 잠금·일시정지 화면(설계 6.2): 가운데 카드. 이유, "시간은 계속 흐릅니다"와 남은 시간, 이어서 응시하는 방법을 알린다.
 * 이유 문장만 role=alert다(남은 시간은 매초 바뀌므로 live region에 넣지 않는다). 남은 시간은 상단 바의 timer와 겹치지 않게 일반 글자로 그린다.
 */
export function LockedCard({ reason, autoLocked, remainingText }: { reason: string; autoLocked: boolean; remainingText: string }) {
  const Icon = autoLocked ? Lock : Pause;
  return (
    <Card className="mx-auto mt-10 flex max-w-md flex-col items-center gap-3 p-8 text-center" data-testid="locked-card" data-reason={autoLocked ? 'auto' : 'paused'}>
      <Icon aria-hidden="true" size={32} className="text-fg-muted" />
      <h2 className="m-0 text-xl font-semibold">{t.student.taking.lockedTitle}</h2>
      <p role="alert" className="m-0 text-base">
        {reason}
      </p>
      <p className="m-0 text-base font-semibold">{t.student.taking.timeKeepsRunning}</p>
      <p className="m-0 text-sm text-fg-muted">
        {t.student.taking.remaining} <span className="text-lg font-bold tabular-nums text-fg">{remainingText}</span>
      </p>
      <p className="m-0 text-sm text-fg-muted">{t.student.taking.resumeNote}</p>
    </Card>
  );
}
