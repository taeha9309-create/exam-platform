import { CircleCheck } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ApiError } from '../../api';
import { t } from '../../copy/ko';
import { codePointLength } from '../../student/useAutosave';
import { postSurvey } from '../../student/studentApi';
import { StatusHeading, StudentShell } from './StudentShell';
import { studentErrorText } from './studentUi';

const COMMENT_MAX = 1000;

/** P-08 제출 완료 + 종료 설문(F-18). 난이도·의견은 선택, [건너뛰기] 가능. 안내 문구는 익명 저장과 한계를 함께 알린다. */
export function SubmittedSurvey({
  token,
  terminated,
  surveyDone,
  onFinished,
}: {
  token: string;
  terminated: boolean;
  surveyDone: boolean;
  onFinished: () => void;
}) {
  const s = t.student.submitted;
  const [difficulty, setDifficulty] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [done, setDone] = useState<'sent' | 'skipped' | null>(surveyDone ? 'sent' : null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const running = useRef(false);
  const tooLong = codePointLength(comment) > COMMENT_MAX;

  const send = async (skip: boolean) => {
    if (running.current || (!skip && tooLong)) return;
    running.current = true;
    setBusy(true);
    setError(null);
    try {
      const body: { difficulty?: number; comment?: string } = {};
      if (!skip) {
        if (difficulty !== null) body.difficulty = difficulty;
        if (comment.trim()) body.comment = comment.trim();
      }
      await postSurvey(token, body);
      setDone(skip ? 'skipped' : 'sent');
      onFinished();
    } catch (err) {
      if (err instanceof ApiError && err.code === 'ALREADY_SUBMITTED') {
        setDone('sent'); // 이미 낸 설문(새로고침 등): 중복 응답은 서버가 막는다
        onFinished();
      } else setError(studentErrorText(err));
    } finally {
      running.current = false;
      setBusy(false);
    }
  };

  return (
    <StudentShell>
      <StatusHeading icon={CircleCheck} title={s.title}>
        <p className="m-0 text-body-md text-body">{terminated ? s.terminated : s.body}</p>
      </StatusHeading>
      {done ? (
        <p role="status" className="m-0 text-center text-body-md text-ink">
          {done === 'sent' ? s.done : s.skipped}
        </p>
      ) : (
        <form
          className="flex flex-col gap-5 border-0 border-t border-solid border-hairline pt-6"
          aria-labelledby="survey-title"
          onSubmit={(e) => {
            e.preventDefault();
            void send(false);
          }}
        >
          <h2 id="survey-title" className="m-0 text-title-md text-ink">
            {s.surveyTitle}
          </h2>
          <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
            <legend className="mb-2 p-0 text-title-sm text-ink">{s.difficulty}</legend>
            {s.difficultyLevels.map((label, i) => (
              <label
                key={label}
                className="box-border flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-solid border-hairline px-4 py-2 text-body-md text-ink has-[:checked]:border-primary has-[:checked]:bg-surface-soft"
              >
                <input type="radio" name="difficulty" value={i + 1} checked={difficulty === i + 1} onChange={() => setDifficulty(i + 1)} className="m-0 size-4 accent-primary" />
                {label}
              </label>
            ))}
          </fieldset>
          <div className="flex flex-col gap-2">
            <label htmlFor="survey-comment" className="text-title-sm text-ink">
              {s.comment}
            </label>
            <Textarea id="survey-comment" className="min-h-40" value={comment} onChange={(e) => setComment(e.target.value)} />
            <span className={tooLong ? 'text-caption tabular-nums text-danger' : 'text-caption tabular-nums text-body'}>{s.commentCount(codePointLength(comment), COMMENT_MAX)}</span>
          </div>
          <p className="m-0 text-body-sm text-body">{s.anonymousNote}</p>
          {error ? (
            <p role="alert" className="m-0 text-body-sm font-semibold text-danger">
              {error}
            </p>
          ) : null}
          <div className="flex flex-col gap-3 sm:flex-row-reverse">
            <Button type="submit" size="lg" className="flex-1" disabled={busy || tooLong}>
              {busy ? s.sending : s.send}
            </Button>
            <Button variant="secondary" size="lg" className="flex-1" onClick={() => void send(true)} disabled={busy}>
              {s.skip}
            </Button>
          </div>
        </form>
      )}
    </StudentShell>
  );
}
