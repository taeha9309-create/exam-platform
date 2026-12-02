import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Dialog, DialogDescription, DialogOverlay, DialogPortal, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { t } from '../../copy/ko';

/**
 * 감독관 경고(F-16). [확인]을 눌러야만 닫힌다: Esc·바깥 클릭·닫기(X)로는 닫히지 않는다. 메시지는 텍스트로만 그린다.
 * 공용 DialogContent는 닫기(X)를 항상 그리므로, 같은 Portal·Overlay 위에 Radix Content를 직접 조립한다.
 */
export function WarningDialog({ message, onConfirm }: { message: string; onConfirm: () => void }) {
  const keep = (e: Event) => e.preventDefault();
  return (
    <Dialog open onOpenChange={() => undefined}>
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          onEscapeKeyDown={keep}
          onPointerDownOutside={keep}
          onInteractOutside={keep}
          className="fixed left-1/2 top-1/2 z-50 box-border flex max-h-[90vh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col gap-3 overflow-y-auto rounded-xl border-2 border-attention bg-canvas p-8 text-ink shadow-soft"
        >
          <DialogTitle>{t.student.taking.warningTitle}</DialogTitle>
          <DialogDescription className="whitespace-pre-wrap break-words text-body-md text-ink">{message}</DialogDescription>
          <Button autoFocus className="self-end" onClick={onConfirm}>
            {t.student.taking.warningConfirm}
          </Button>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}
