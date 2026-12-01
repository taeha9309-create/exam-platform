import { Maximize } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { t } from '../../copy/ko';

/**
 * 전체화면이 아닐 때 문항 대신 보이는 화면(P-07). requestFullscreen은 사용자 클릭에서만 허용되므로 버튼 클릭에서 부른다.
 * 모달 대화상자가 아니라 문항 자리를 대신하는 카드다: 모달은 뒤 화면(타이머 등)을 접근성 트리에서 숨겨 기존 동작·E2E와 달라진다.
 */
export function FullscreenGate() {
  const [failed, setFailed] = useState(false);
  const enter = () => {
    setFailed(false);
    const req = document.documentElement.requestFullscreen?.();
    if (req && typeof req.catch === 'function') req.catch(() => setFailed(true));
  };
  return (
    <Card className="mx-auto mt-10 flex max-w-md flex-col items-center gap-3 border-2 border-attention p-8 text-center" data-testid="fullscreen-gate">
      <Maximize aria-hidden="true" size={32} className="text-attention" />
      <h2 className="m-0 text-xl font-semibold">{t.student.taking.fullscreenGateTitle}</h2>
      <p className="m-0 text-base">{t.student.taking.fullscreenGateBody}</p>
      <Button onClick={enter}>{t.student.taking.fullscreenGateButton}</Button>
      {failed ? (
        <p role="alert" className="m-0 text-sm text-danger">
          {t.student.taking.fullscreenGateFailed}
        </p>
      ) : null}
    </Card>
  );
}
