import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { BrandMark } from '@/components/BrandMark';
import { Stepper } from '@/components/Stepper';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/cn';
import { t } from '../../copy/ko';

/**
 * 학생 입장 흐름의 공용 틀: 흰 캔버스, 높이 64의 얇은 상단 내비(왼쪽 워드마크), 가운데 정렬 카드.
 * step을 주면 카드 위에 단계 표시(입장 → 본인 확인 → 동의 → 환경 점검 → 대기)를 그린다.
 * preflight가 없으므로 루트에서 글꼴·박스·여백을 직접 지정한다.
 */
export function StudentShell({ step, children, className }: { step?: number; children: ReactNode; className?: string }) {
  return (
    <div className="m-0 box-border min-h-screen bg-canvas font-sans text-ink">
      <header className="box-border flex h-16 items-center border-0 border-b border-solid border-hairline px-6">
        <BrandMark size="sm" />
      </header>
      <main className="mx-auto box-border flex w-full max-w-[600px] flex-col gap-6 px-4 pb-12 pt-10">
        {step !== undefined ? <Stepper steps={[...t.student.steps]} current={step} className="justify-center" /> : null}
        <Card className={cn('flex flex-col gap-5', className)}>{children}</Card>
      </main>
    </div>
  );
}

/** 상태 화면의 머리: 아이콘 원 + 제목(h1) + 설명. 승인 대기·안내·제출 후 화면이 함께 쓴다. */
export function StatusHeading({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <span className="inline-flex size-14 items-center justify-center rounded-full bg-surface-strong text-ink">
        <Icon aria-hidden="true" size={28} />
      </span>
      <h1 className="m-0 text-title-lg text-ink">{title}</h1>
      {children}
    </div>
  );
}
