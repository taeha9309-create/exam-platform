import { useId, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { t } from '../../copy/ko';
import { StudentShell } from './StudentShell';

/** P-01 입장: 학번·시험 비밀번호. 비밀번호는 제출하면 곧바로 입력란에서 지운다. */
export function EntryStep({
  examTitle,
  error,
  busy,
  onSubmit,
}: {
  examTitle: string | null;
  error: string | null;
  busy: boolean;
  onSubmit: (studentNo: string, passcode: string) => void;
}) {
  const [studentNo, setStudentNo] = useState('');
  const [passcode, setPasscode] = useState('');
  const id = useId();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const code = passcode;
    setPasscode(''); // 상태에 오래 두지 않는다
    onSubmit(studentNo, code);
  };

  return (
    <StudentShell step={0}>
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-title-lg text-ink">{t.student.entry.title}</h1>
        {examTitle ? <p className="m-0 text-body-md text-body">{t.student.entry.examTitle(examTitle)}</p> : null}
      </div>
      <form className="flex flex-col gap-4" onSubmit={submit}>
        <div className="flex flex-col gap-2">
          <label htmlFor={`${id}-no`} className="text-title-sm text-ink">
            {t.student.entry.studentNo}
          </label>
          <Input id={`${id}-no`} value={studentNo} onChange={(e) => setStudentNo(e.target.value)} autoComplete="off" inputMode="numeric" required maxLength={32} />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={`${id}-pw`} className="text-title-sm text-ink">
            {t.student.entry.passcode}
          </label>
          <Input id={`${id}-pw`} type="password" value={passcode} onChange={(e) => setPasscode(e.target.value)} autoComplete="off" inputMode="numeric" required maxLength={64} aria-describedby={`${id}-pw-help`} />
          <p id={`${id}-pw-help`} className="m-0 text-caption text-body">
            {t.student.entry.passcodeHelp}
          </p>
        </div>
        {error ? (
          <p role="alert" className="m-0 text-body-sm font-semibold text-danger">
            {error}
          </p>
        ) : null}
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? t.student.entry.submitting : t.student.entry.submit}
        </Button>
      </form>
    </StudentShell>
  );
}
