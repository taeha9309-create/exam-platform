import { ShieldCheck } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { t } from '../../copy/ko';
import { postConsent, type AttemptView } from '../../student/studentApi';
import { StudentShell } from './StudentShell';
import { studentErrorText } from './studentUi';

/** P-03 사전 고지·동의(F-08). 동의하지 않으면 다음 단계로 갈 수 없다. */
export function ConsentStep({ token, onUpdate }: { token: string; onUpdate: (view: AttemptView) => void }) {
  const [declined, setDeclined] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const running = useRef(false);
  const c = t.student.consent;

  const answer = async (agree: boolean) => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError(null);
    try {
      const view = await postConsent(token, agree);
      if (agree) onUpdate(view);
      else setDeclined(true);
    } catch (err) {
      setError(studentErrorText(err));
    } finally {
      running.current = false;
      setBusy(false);
    }
  };

  if (declined) {
    return (
      <StudentShell step={2}>
        <h1 className="m-0 text-title-lg text-ink">{c.title}</h1>
        <p role="alert" className="m-0 text-body-md text-ink">
          {c.declinedBody}
        </p>
        <Button variant="secondary" size="lg" className="w-full" onClick={() => setDeclined(false)}>
          {c.review}
        </Button>
      </StudentShell>
    );
  }

  return (
    <StudentShell step={2}>
      <div className="flex flex-col gap-2">
        <h1 className="m-0 text-title-lg text-ink">{c.title}</h1>
        <p className="m-0 text-body-md text-body">{c.intro}</p>
      </div>
      <Section title={c.collectTitle}>
        <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-body-md text-ink">
          {c.collectItems.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </Section>
      <Section title={c.purposeTitle}>
        <p className="m-0 text-body-md text-ink">{c.purpose}</p>
      </Section>
      <Section title={c.retentionTitle}>
        <p className="m-0 text-body-md text-ink">{c.retention}</p>
      </Section>
      <Section title={c.noJudgementTitle}>
        <p className="m-0 text-body-md text-ink">{c.noJudgement}</p>
      </Section>
      <Section title={c.pasteTitle}>
        <p className="m-0 text-body-md text-ink">{c.pasteRecord}</p>
      </Section>
      <Section title={c.ruleTitle} emphasized>
        <p className="m-0 text-body-md text-ink">{c.violationRule}</p>
      </Section>
      {error ? (
        <p role="alert" className="m-0 text-body-sm font-semibold text-danger">
          {error}
        </p>
      ) : null}
      {/* 하단 고정: 내용이 길어도 동의·거절 버튼이 항상 보인다. 카드 패딩만큼 음수 여백으로 카드 폭을 채운다. */}
      <div
        data-testid="consent-actions"
        className="sticky bottom-0 -mx-8 -mb-8 box-border flex flex-col gap-3 rounded-b-xl border-0 border-t border-solid border-hairline bg-canvas px-8 py-4 sm:flex-row-reverse"
      >
        <Button size="lg" className="flex-1" onClick={() => void answer(true)} disabled={busy}>
          {c.agree}
        </Button>
        <Button variant="secondary" size="lg" className="flex-1" onClick={() => void answer(false)} disabled={busy}>
          {c.decline}
        </Button>
      </div>
    </StudentShell>
  );
}

/** 고지 구획: 제목(h2)과 내용. 위반 규칙만 연회색 면으로 눈에 띄게 한다. */
function Section({ title, emphasized = false, children }: { title: string; emphasized?: boolean; children: ReactNode }) {
  return (
    <section className={emphasized ? 'flex flex-col gap-2 rounded-lg bg-surface-soft p-4' : 'flex flex-col gap-2 border-0 border-b border-solid border-hairline-soft pb-5'}>
      <h2 className="m-0 flex items-center gap-2 text-title-sm text-ink">
        {emphasized ? <ShieldCheck aria-hidden="true" size={18} /> : null}
        {title}
      </h2>
      {children}
    </section>
  );
}
