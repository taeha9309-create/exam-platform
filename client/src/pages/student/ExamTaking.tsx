import { EV, VIOLATION_LIMIT, type PasteMode } from '@exam/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from '../../api';
import { t } from '../../copy/ko';
import { drafts } from '../../student/session';
import { type LockManagerLike, useSingleTabGuard } from '../../student/useSingleTabGuard';
import { useSignalCollector } from '../../student/useSignalCollector';
import { type AnswerValue, codePointLength, MAX_TEXT_LENGTH, useAutosave } from '../../student/useAutosave';
import { getStudentExam, postSubmit, type StudentExam } from '../../student/studentApi';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/cn';
import { ExamHeaderBar } from './ExamHeaderBar';
import { FullscreenGate } from './FullscreenGate';
import { LockedCard } from './LockedCard';
import { QuestionNavigator } from './QuestionNavigator';
import { errorCodeOf, studentErrorText } from './studentUi';
import { ViolationAlert } from './ViolationAlert';
import { WarningDialog } from './WarningDialog';

const pad = (n: number) => String(n).padStart(2, '0');
const formatClock = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
function formatRemaining(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  return h > 0 ? `${h}:${pad(m)}:${pad(total % 60)}` : `${pad(m)}:${pad(total % 60)}`;
}
const isAnswered = (v: AnswerValue | undefined) => !!v && ('choiceId' in v ? v.choiceId !== '' : v.text.trim() !== '');
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** 응시 화면이 쓰는 소켓: 자동 저장·신호 전송에 더해 서버 알림(payload 있는 이벤트)을 듣는다. */
export interface ExamSocket {
  connected: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  on(event: string, handler: (payload: any) => void): unknown;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  off(event: string, handler: (payload: any) => void): unknown;
  emit(event: string, payload: unknown): unknown;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  timeout(ms: number): { emit(event: string, payload: unknown, ack: (err: Error | null, res?: any) => void): unknown };
}

export interface ExamTakingProps {
  examCode: string;
  token: string;
  socket: ExamSocket | null;
  state: 'ACTIVE' | 'PAUSED';
  deadline: number | null;
  clock: { now(): number };
  violationCount: number;
  /** 서버가 attempt:state로 알려 준 자동 잠금 여부. boolean이면 위반 수 추정보다 우선한다. */
  locked?: boolean;
  connected: boolean;
  /** GET /api/student/attempt로 서버 상태를 다시 읽는다 */
  onRefresh: () => void;
}

/** P-06 응시(F-11): 문항 목록·자유 이동·남은 시간(서버 시계)·자동 저장·제출. 감지·위반 처리는 계획 2. */
export function ExamTaking(props: ExamTakingProps & { locks?: LockManagerLike | null }) {
  const { locks, ...rest } = props;
  // 같은 응시를 탭 두 개로 열면 탭별 seq가 충돌해 신호가 버려진다(#95). 한 탭만 수집·저장을 시작한다.
  const guard = useSingleTabGuard(`exam-attempt:${props.examCode}`, locks === undefined ? {} : { locks });
  if (guard === 'checking') return <p>{t.student.loading}</p>;
  if (guard === 'blocked') {
    return (
      <main className="mx-auto box-border max-w-3xl bg-canvas p-6 font-sans">
        <p role="alert" className="m-0 rounded-md border border-hairline bg-canvas px-3 py-2 text-body-sm text-danger">
          {t.student.taking.otherTab}
        </p>
      </main>
    );
  }
  return <ExamTakingActive {...rest} />;
}

function ExamTakingActive({ examCode, token, socket, state, deadline, clock, violationCount, locked, connected, onRefresh }: ExamTakingProps) {
  const [exam, setExam] = useState<StudentExam | null>(null);
  const [values, setValues] = useState<Record<string, AnswerValue>>({});
  const [loadError, setLoadError] = useState<string | null>(null);
  const [current, setCurrent] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [, setTick] = useState(0);
  const submitRunning = useRef(false);
  const loading = useRef(false);
  const staleRef = useRef<() => void>(() => {});
  const [fullscreen, setFullscreen] = useState(() => !!document.fullscreenElement);
  const [counted, setCounted] = useState<{ count: number; label: string; serial: number } | null>(null);
  const [autoLocked, setAutoLocked] = useState(() => state === 'PAUSED' && violationCount > 0 && violationCount % VIOLATION_LIMIT === 0);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [pasteNotice, setPasteNotice] = useState(false);
  const pasteTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const currentQuestionId = useRef<string | null>(null);

  useEffect(() => {
    const onChange = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);
  useEffect(() => () => clearTimeout(pasteTimer.current), []);

  // 서버 알림: 위반 집계(SPEC 5.7)와 감독관 경고(F-16)
  useEffect(() => {
    if (!socket) return;
    const onViolation = (p: { count?: unknown; limit?: unknown; type?: unknown }) => {
      if (typeof p?.count !== 'number') return;
      const label = typeof p.type === 'string' ? (t.student.taking.violationLabels[p.type] ?? t.student.taking.violationLabelDefault) : t.student.taking.violationLabelDefault;
      setCounted((prev) => ({ count: p.count as number, label, serial: (prev?.serial ?? 0) + 1 }));
      const limit = typeof p.limit === 'number' && p.limit > 0 ? p.limit : VIOLATION_LIMIT;
      if (p.count > 0 && p.count % limit === 0) setAutoLocked(true);
    };
    const onWarning = (p: { message?: unknown }) => {
      const m = p?.message;
      if (typeof m === 'string' && m !== '') setWarnings((w) => [...w, m]);
    };
    socket.on(EV.VIOLATION_COUNTED, onViolation);
    socket.on(EV.PROCTOR_WARNING, onWarning);
    return () => {
      socket.off(EV.VIOLATION_COUNTED, onViolation);
      socket.off(EV.PROCTOR_WARNING, onWarning);
    };
  }, [socket]);
  useEffect(() => {
    if (state === 'ACTIVE') setAutoLocked(false);
  }, [state]);

  useSignalCollector({
    socket,
    examCode,
    enabled: state === 'ACTIVE',
    heartbeatEnabled: true,
    // 서버가 /api/student/exam 응답에 pasteMode를 싣는 것이 계약(없으면 기록만 한다)
    pasteMode: (exam as (StudentExam & { pasteMode?: PasteMode }) | null)?.pasteMode ?? 'RECORD',
    getQuestionId: () => currentQuestionId.current,
    onPasteBlocked: () => {
      setPasteNotice(true);
      clearTimeout(pasteTimer.current);
      pasteTimer.current = setTimeout(() => setPasteNotice(false), 5000);
    },
  });

  const autosave = useAutosave({ socket, examCode, enabled: state === 'ACTIVE', onStale: () => staleRef.current(), onNotActive: onRefresh });
  const { adopt, restore } = autosave;

  const applyServer = useCallback(
    (data: StudentExam, keepDrafts: boolean) => {
      // adopt()는 그 문항의 초안을 지우므로, 되살릴 초안은 먼저 읽어 둔다.
      const savedDrafts = keepDrafts ? new Map(data.questions.map((q) => [q.id, drafts.load(examCode, q.id)])) : null;
      adopt(data.answers.map((a) => ({ questionId: a.questionId, rev: a.rev })));
      const serverRev = new Map(data.answers.map((a) => [a.questionId, a.rev]));
      const next: Record<string, AnswerValue> = {};
      for (const a of data.answers) {
        if (a.choiceId !== undefined) next[a.questionId] = { choiceId: a.choiceId };
        else if (a.text !== undefined) next[a.questionId] = { text: a.text };
      }
      if (savedDrafts) {
        for (const q of data.questions) {
          const d = savedDrafts.get(q.id);
          if (!d) continue;
          const matches = q.type === 'MCQ' ? d.choiceId !== undefined : d.text !== undefined;
          if (!matches || d.rev <= (serverRev.get(q.id) ?? 0)) {
            drafts.remove(examCode, q.id); // 서버가 더 새롭거나 같다
            continue;
          }
          const value: AnswerValue = d.choiceId !== undefined ? { choiceId: d.choiceId } : { text: d.text ?? '' };
          next[q.id] = value;
          restore(q.id, value, d.rev); // 같은 rev로 다시 보낸다
        }
      }
      setValues((prev) => (keepDrafts ? next : { ...prev, ...next }));
      setExam(data);
    },
    [adopt, restore, examCode],
  );

  const load = useCallback(
    async (keepDrafts: boolean) => {
      if (loading.current) return;
      loading.current = true;
      try {
        applyServer(await getStudentExam(token), keepDrafts);
        setLoadError(null);
      } catch (err) {
        if (errorCodeOf(err) === 'NOT_ACTIVE') onRefresh();
        else setLoadError(studentErrorText(err));
      } finally {
        loading.current = false;
      }
    },
    [applyServer, token, onRefresh],
  );
  staleRef.current = () => void load(false);

  useEffect(() => {
    if (state === 'ACTIVE' && !exam && !loadError) void load(true);
  }, [state, exam, loadError, load]);

  // 남은 시간 표시용 1초 틱
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const remaining = deadline === null ? null : Math.max(0, deadline - clock.now());
  const expired = remaining === 0 && state === 'ACTIVE';
  // 마감이 지났는데 아직 ACTIVE면 서버가 제출 처리할 때까지(1초 주기) 상태를 다시 확인한다.
  useEffect(() => {
    if (!expired) return;
    onRefresh();
    const id = setInterval(onRefresh, 2000);
    return () => clearInterval(id);
  }, [expired, onRefresh]);

  const questions = exam?.questions ?? [];
  const unanswered = questions.filter((q) => !isAnswered(values[q.id])).length;

  const onChange = (questionId: string, value: AnswerValue) => {
    setValues((prev) => ({ ...prev, [questionId]: value }));
    autosave.change(questionId, value);
  };

  const submit = async () => {
    if (submitRunning.current) return;
    submitRunning.current = true;
    setSubmitting(true);
    setSubmitError(null);
    try {
      if (!(await autosave.flushAll())) {
        setSubmitError(t.student.taking.unsavedBlock);
        return;
      }
      for (let attempt = 0; ; attempt++) {
        try {
          await postSubmit(token);
          break;
        } catch (err) {
          if (errorCodeOf(err) === 'BUSY' && attempt < 3) {
            await sleep(1000 * 2 ** attempt);
            continue;
          }
          throw err;
        }
      }
      setConfirming(false);
      onRefresh();
    } catch (err) {
      setSubmitError(studentErrorText(err));
      if (err instanceof ApiError && err.code === 'NOT_ACTIVE') onRefresh();
    } finally {
      submitRunning.current = false;
      setSubmitting(false);
    }
  };

  const q = questions[current];
  currentQuestionId.current = q?.id ?? null;
  const shownCount = Math.max(violationCount, counted?.count ?? 0);
  const showGate = state === 'ACTIVE' && !fullscreen;
  const value = q ? values[q.id] : undefined;
  const remainingText = remaining === null ? '--:--' : formatRemaining(remaining);
  const savedText = autosave.pending ? t.student.taking.saving : autosave.savedAt ? t.student.taking.saved(formatClock(autosave.savedAt)) : null;

  return (
    <div className="min-h-screen bg-surface-soft font-sans text-ink">
      <ExamHeaderBar remainingText={remainingText} savedText={savedText} violationCount={shownCount} limit={VIOLATION_LIMIT} />
      {counted ? <ViolationAlert message={t.student.taking.violationNotice(counted.count, VIOLATION_LIMIT, counted.label)} serial={counted.serial} /> : null}
      {pasteNotice ? (
        <p role="status" className="mx-auto my-2 box-border max-w-5xl rounded-lg border border-hairline bg-canvas px-4 py-2 text-body-sm text-attention">
          {t.student.taking.pasteBlocked}
        </p>
      ) : null}
      <main className="mx-auto max-w-5xl px-4 py-8">
        {!connected ? (
          <p role="status" className="m-0 mb-4 rounded-lg border border-hairline bg-canvas px-4 py-2 text-body-sm text-attention">
            {t.student.taking.socketDown}
          </p>
        ) : null}

        {state === 'PAUSED' ? (
          <LockedCard
            reason={(typeof locked === 'boolean' ? locked : autoLocked) ? t.student.taking.autoLocked(VIOLATION_LIMIT) : t.student.taking.paused}
            autoLocked={typeof locked === 'boolean' ? locked : autoLocked}
            remainingText={remainingText}
          />
        ) : showGate ? (
          <FullscreenGate />
        ) : loadError ? (
          <div className="flex flex-col items-start gap-2">
            <p role="alert" className="m-0 text-body-md text-danger">
              {t.student.taking.loadFailed} {loadError}
            </p>
            <Button variant="secondary" onClick={() => void load(!exam)}>
              {t.student.taking.retry}
            </Button>
          </div>
        ) : !exam ? (
          <p>{t.student.loading}</p>
        ) : (
          <div className="grid grid-cols-[13rem_minmax(0,1fr)] gap-8 max-md:grid-cols-1">
            <div className="md:sticky md:top-28 md:self-start">
              <QuestionNavigator
                items={questions.map((item) => ({ id: item.id, answered: isAnswered(values[item.id]) }))}
                current={current}
                onSelect={setCurrent}
                onSubmit={() => setConfirming(true)}
                submitting={submitting}
              />
            </div>
            {q ? (
              <section aria-labelledby={`q-${q.id}`} className="mx-auto box-border w-full max-w-[44rem] rounded-xl border border-hairline bg-canvas p-8 max-sm:p-5">
                <h2 id={`q-${q.id}`} className="m-0 mb-3 text-title-md">
                  {t.student.taking.questionLabel(current + 1)} <span className="text-body-sm font-normal text-body">({t.student.taking.points(q.points)})</span>
                </h2>
                <p className="m-0 mb-6 whitespace-pre-wrap text-body-md leading-relaxed">{q.prompt}</p>
                {q.type === 'MCQ' ? (
                  <div role="radiogroup" aria-labelledby={`q-${q.id}`} className="flex flex-col gap-2">
                    {(q.choices ?? []).map((c) => (
                      <label
                        key={c.id}
                        className={cn(
                          'box-border flex cursor-pointer items-center gap-3 rounded-lg border border-hairline bg-canvas px-4 py-3 text-body-md hover:bg-surface-soft',
                          'has-[:checked]:border-primary has-[:checked]:bg-surface-soft has-[:checked]:font-semibold has-[:checked]:shadow-[0_0_0_1px_var(--color-primary)]',
                        )}
                      >
                        <input
                          type="radio"
                          name={`choice-${q.id}`}
                          className="size-4 shrink-0 accent-primary"
                          checked={!!value && 'choiceId' in value && value.choiceId === c.id}
                          onChange={() => onChange(q.id, { choiceId: c.id })}
                        />
                        {c.text}
                      </label>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col gap-1">
                    <label htmlFor={`essay-${q.id}`} className="text-title-sm">
                      {t.student.taking.essayLabel}
                    </label>
                    <Textarea
                      id={`essay-${q.id}`}
                      className="min-h-56 leading-relaxed"
                      value={value && 'text' in value ? value.text : ''}
                      onChange={(e) => onChange(q.id, { text: e.target.value })}
                      onCompositionStart={autosave.compositionStart}
                      onCompositionEnd={autosave.compositionEnd}
                    />
                    <span className="self-end text-body-sm tabular-nums text-body">{t.student.taking.charCount(codePointLength(value && 'text' in value ? value.text : ''), MAX_TEXT_LENGTH)}</span>
                  </div>
                )}
                {autosave.errors[q.id] === 'TOO_LONG' ? (
                  <p role="alert" className="mt-2 text-body-sm text-danger">
                    {t.student.taking.tooLong(MAX_TEXT_LENGTH)}
                  </p>
                ) : autosave.errors[q.id] ? (
                  <p role="alert" className="mt-2 text-body-sm text-danger">
                    {t.student.taking.invalidAnswer}
                  </p>
                ) : null}
              </section>
            ) : null}
          </div>
        )}
        {submitError && !confirming ? (
          <p role="alert" className="mt-4 text-body-sm text-danger">
            {submitError}
          </p>
        ) : null}
      </main>

      {warnings.length > 0 ? <WarningDialog key={warnings.length} message={warnings[0]!} onConfirm={() => setWarnings((w) => w.slice(1))} /> : null}

      <Dialog open={confirming} onOpenChange={(open) => (!open && !submitting ? setConfirming(false) : undefined)}>
        <DialogContent>
          <DialogTitle>{t.student.taking.confirmTitle}</DialogTitle>
          <DialogDescription className="text-body-md text-body">{t.student.taking.confirmBody(unanswered)}</DialogDescription>
          {submitError ? (
            <p role="alert" className="m-0 text-body-sm text-danger">
              {submitError}
            </p>
          ) : null}
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" autoFocus onClick={() => setConfirming(false)} disabled={submitting}>
              {t.student.taking.cancel}
            </Button>
            <Button onClick={() => void submit()} disabled={submitting}>
              {submitting ? t.student.taking.submitting : t.student.taking.confirmSubmit}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
