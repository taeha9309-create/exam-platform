import { OctagonAlert, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { t } from '@/copy/ko';

const AUTO_CLOSE_MS = 8000;

/**
 * 위반이 기록된 순간에만 뜨는 강조 알림(설계 6.2). 몇 초 뒤 접히고, 닫기 버튼으로도 닫는다.
 * 카운터는 상단 바에 항상 남으므로 알림이 접혀도 정보는 사라지지 않는다.
 * Radix Toast는 숨은 live region(role=status)을 하나 더 만들어 기존 접근성 구조·테스트와 겹치므로, 인라인 알림으로 구현한다.
 * 같은 문구가 다시 와도(새 위반) `serial`이 바뀌어 다시 펼쳐진다.
 */
export function ViolationAlert({ message, serial }: { message: string; serial: number }) {
  const [open, setOpen] = useState(true);
  useEffect(() => {
    setOpen(true);
    const id = setTimeout(() => setOpen(false), AUTO_CLOSE_MS);
    return () => clearTimeout(id);
  }, [message, serial]);
  if (!open) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-24 z-30 flex justify-center px-4">
      <div
        role="status"
        data-testid="violation-alert"
        className="pointer-events-auto relative box-border flex max-w-xl items-center gap-2 rounded-lg border-2 border-danger bg-canvas py-3 pl-4 pr-12 text-body-md font-semibold text-danger shadow-soft"
      >
        <OctagonAlert aria-hidden="true" size={20} className="shrink-0" />
        {message}
        <button
          type="button"
          aria-label={t.ui.dismissNotification}
          onClick={() => setOpen(false)}
          className="absolute right-2 top-1/2 inline-flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 text-danger hover:bg-surface-strong focus-visible:outline-2 focus-visible:outline-primary"
        >
          <X aria-hidden="true" size={16} />
        </button>
      </div>
    </div>
  );
}
