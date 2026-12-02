import { Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { t } from '../../copy/ko';
import { StatusHeading, StudentShell } from './StudentShell';

export type NoticeKind = 'unsupportedBrowser' | 'entryClosed' | 'rejected' | 'revoked' | 'finished' | 'notFound';

/** P-09 안내 화면: 지원하지 않는 브라우저, 입장 마감, 거절, 세션 종료 등. */
export function Notice({ kind, onBack }: { kind: NoticeKind; onBack?: () => void }) {
  return (
    <StudentShell>
      <StatusHeading icon={Info} title={t.student.notice.title}>
        <p role="alert" className="m-0 text-body-md text-ink">
          {t.student.notice[kind]}
        </p>
      </StatusHeading>
      {onBack ? (
        <Button variant="secondary" size="lg" className="w-full" onClick={onBack}>
          {t.student.notice.back}
        </Button>
      ) : null}
    </StudentShell>
  );
}
