import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useParams } from 'react-router-dom';
import { t } from '../../copy/ko';
import { DetailedApiError, getExam, patchExam, putQuestions, putRoster, type ExamDetail, type QuestionDto, type QuestionError, type RosterError } from './staffApi';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cardVariants } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { ErrorBox, ExamStatusBadge, Field, Hint, SuccessNote } from './StaffParts';
import { ErrorAlert, PageShell, useBusy, useStaffError } from './staffUi';

type Tab = 'info' | 'questions' | 'roster' | 'settings';
const TABS: Tab[] = ['info', 'questions', 'roster', 'settings'];

/** 화면에서 편집 중인 문항. key는 React 목록용(서버로 보내지 않는다). */
interface DraftQuestion {
  key: number;
  type: 'MCQ' | 'ESSAY';
  prompt: string;
  points: string;
  choices: { id: string; text: string }[];
  correctChoiceId: string;
}

const MAX_CHOICES = 6;
const KNOWN_FIELDS = ['prompt', 'points', 'choices', 'correctChoiceId'];

/** 보기 id: 서버는 영숫자·_·-만 받는다. 같은 문항 안에서 겹치지 않게 c1, c2…를 쓴다. */
function nextChoiceId(choices: { id: string }[]): string {
  const used = new Set(choices.map((c) => c.id));
  for (let n = 1; ; n++) if (!used.has(`c${n}`)) return `c${n}`;
}

function toDrafts(questions: QuestionDto[], nextKey: () => number): DraftQuestion[] {
  return questions.map((q) => ({
    key: nextKey(),
    type: q.type,
    prompt: q.prompt,
    points: String(q.points),
    choices: (q.choices ?? []).map((c) => ({ id: c.id, text: c.text })),
    correctChoiceId: q.correctChoiceId ?? '',
  }));
}

function toPayload(d: DraftQuestion): QuestionDto {
  const points = Number(d.points);
  const base = { type: d.type, prompt: d.prompt, points: Number.isFinite(points) ? points : 0 };
  return d.type === 'MCQ' ? { ...base, choices: d.choices, correctChoiceId: d.correctChoiceId || undefined } : base;
}

function isDetails<T>(details: unknown, test: (x: unknown) => boolean): details is T[] {
  return Array.isArray(details) && details.every(test);
}
const isQuestionError = (x: unknown) => typeof x === 'object' && x !== null && typeof (x as QuestionError).index === 'number' && typeof (x as QuestionError).field === 'string';
const isRosterError = (x: unknown) => typeof x === 'object' && x !== null && typeof (x as RosterError).line === 'number';

const rosterToCsv = (roster: ExamDetail['roster']) => roster.map((r) => `${r.studentNo},${r.name}`).join('\n');

/** S-03 시험 편집: 탭(기본정보·문항·명단·설정) */
export function ExamEditPage() {
  const { id = '' } = useParams();
  const toText = useStaffError();
  const [exam, setExam] = useState<ExamDetail | null>(null);
  const [tab, setTab] = useState<Tab>('info');
  const [loadError, setLoadError] = useState<string | null>(null);
  const keyCounter = useRef(0);
  const nextKey = () => ++keyCounter.current;

  useEffect(() => {
    let alive = true;
    getExam(id)
      .then(({ exam: e }) => alive && setExam(e))
      .catch((err) => alive && setLoadError(toText(err)));
    return () => {
      alive = false;
    };
  }, [id, toText]);

  return (
    <PageShell title={t.pages.staffEdit}>
      <ErrorAlert message={loadError} />
      {exam === null ? (
        loadError ? null : <Hint>{t.staff.common.loading}</Hint>
      ) : (
        <>
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <h2 className="m-0 text-title-lg text-ink">{exam.title}</h2>
            <ExamStatusBadge status={exam.status} />
          </div>
          <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
            <TabsList aria-label={t.pages.staffEdit}>
              {TABS.map((k) => (
                <TabsTrigger key={k} value={k}>
                  {t.staff.edit.tabs[k]}
                </TabsTrigger>
              ))}
            </TabsList>
            {/* 탭을 바꿔도 입력 중인 내용이 사라지지 않도록 모든 패널을 그대로 두고 hidden으로 숨기기만 한다(forceMount는 hidden을 풀어 버려서 직접 준다) */}
            {TABS.map((k) => (
              <TabsContent key={k} value={k} forceMount hidden={tab !== k}>
                {k === 'info' ? <InfoTab exam={exam} onSaved={setExam} /> : null}
                {k === 'questions' ? <QuestionsTab exam={exam} nextKey={nextKey} onSaved={(questions) => setExam((e) => (e ? { ...e, questions } : e))} /> : null}
                {k === 'roster' ? <RosterTab exam={exam} onSaved={(n) => setExam((e) => (e ? { ...e, rosterCount: n } : e))} /> : null}
                {k === 'settings' ? <SettingsTab exam={exam} onSaved={setExam} /> : null}
              </TabsContent>
            ))}
          </Tabs>
        </>
      )}
    </PageShell>
  );
}

/** 기본정보·설정은 RUNNING 전까지 바꿀 수 있다(SPEC 2.1). */
const settingsEditable = (e: ExamDetail) => e.status === 'DRAFT' || e.status === 'OPEN';

function InfoTab({ exam, onSaved }: { exam: ExamDetail; onSaved: (e: ExamDetail) => void }) {
  const toText = useStaffError();
  const [title, setTitle] = useState(exam.title);
  const [instructions, setInstructions] = useState(exam.instructions);
  const [durationMin, setDurationMin] = useState(String(exam.durationMin));
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const { busy, run } = useBusy();
  const editable = settingsEditable(exam);

  const save = () => {
    setError(null);
    setSaved(false);
    void run('info', async () => {
      try {
        const res = await patchExam(exam.id, { title, instructions, durationMin: Number(durationMin) });
        onSaved(res.exam);
        setSaved(true);
      } catch (err) {
        setError(toText(err));
      }
    });
  };

  return (
    <div className="flex max-w-xl flex-col gap-4">
      {editable ? null : <Hint>{t.staff.edit.settingsLocked}</Hint>}
      <Field label={t.staff.edit.title}>
        <Input value={title} maxLength={100} disabled={!editable} onChange={(e) => setTitle(e.target.value)} />
      </Field>
      <Field label={t.staff.edit.instructions}>
        <Textarea value={instructions} maxLength={2000} disabled={!editable} onChange={(e) => setInstructions(e.target.value)} />
      </Field>
      <Field label={t.staff.edit.duration}>
        <Input type="number" min={1} max={300} value={durationMin} disabled={!editable} onChange={(e) => setDurationMin(e.target.value)} />
      </Field>
      <ErrorAlert message={error} />
      {saved ? <SuccessNote>{t.staff.edit.saved}</SuccessNote> : null}
      <div>
        <Button disabled={!editable || busy !== null} onClick={save}>
          {busy ? t.staff.common.saving : t.staff.edit.saveInfo}
        </Button>
      </div>
    </div>
  );
}

function SettingsTab({ exam, onSaved }: { exam: ExamDetail; onSaved: (e: ExamDetail) => void }) {
  const toText = useStaffError();
  const [pasteMode, setPasteMode] = useState(exam.pasteMode);
  const [shuffle, setShuffle] = useState(exam.shuffle);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const { busy, run } = useBusy();
  const editable = settingsEditable(exam);

  const save = () => {
    setError(null);
    setSaved(false);
    void run('settings', async () => {
      try {
        onSaved((await patchExam(exam.id, { pasteMode, shuffle })).exam);
        setSaved(true);
      } catch (err) {
        setError(toText(err));
      }
    });
  };

  return (
    <div className="flex max-w-xl flex-col gap-4">
      {editable ? null : <Hint>{t.staff.edit.settingsLocked}</Hint>}
      <fieldset disabled={!editable} className="m-0 flex flex-col gap-2 rounded-lg border border-hairline p-5">
        <legend className="px-1 text-body-sm font-semibold text-ink">{t.staff.edit.pasteMode}</legend>
        <label className="flex items-center gap-2 text-body-md text-ink">
          <input type="radio" name="pasteMode" className="size-4 accent-primary" checked={pasteMode === 'RECORD'} onChange={() => setPasteMode('RECORD')} /> {t.staff.edit.pasteRecord}
        </label>
        <label className="flex items-center gap-2 text-body-md text-ink">
          <input type="radio" name="pasteMode" className="size-4 accent-primary" checked={pasteMode === 'BLOCK'} onChange={() => setPasteMode('BLOCK')} /> {t.staff.edit.pasteBlock}
        </label>
      </fieldset>
      <label className="flex items-center gap-2 text-body-md text-ink">
        <input type="checkbox" className="size-4 accent-primary" checked={shuffle} disabled={!editable} onChange={(e) => setShuffle(e.target.checked)} /> {t.staff.edit.shuffle}
      </label>
      <ErrorAlert message={error} />
      {saved ? <SuccessNote>{t.staff.edit.saved}</SuccessNote> : null}
      <div>
        <Button disabled={!editable || busy !== null} onClick={save}>
          {busy ? t.staff.common.saving : t.staff.edit.saveSettings}
        </Button>
      </div>
    </div>
  );
}

function QuestionsTab({ exam, nextKey, onSaved }: { exam: ExamDetail; nextKey: () => number; onSaved: (q: QuestionDto[]) => void }) {
  const toText = useStaffError();
  const [items, setItems] = useState<DraftQuestion[]>(() => toDrafts(exam.questions, nextKey));
  const [errors, setErrors] = useState<Map<number, { field: string; text: string }[]>>(new Map()); // 문항 번호(0부터) → 칸별 오류 문구
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const { busy, run } = useBusy();
  const editable = exam.status === 'DRAFT';

  const update = (key: number, patch: Partial<DraftQuestion>) => setItems((xs) => xs.map((x) => (x.key === key ? { ...x, ...patch } : x)));
  const updateChoice = (key: number, choiceId: string, text: string) =>
    setItems((xs) => xs.map((x) => (x.key === key ? { ...x, choices: x.choices.map((c) => (c.id === choiceId ? { ...c, text } : c)) } : x)));
  const move = (i: number, d: -1 | 1) =>
    setItems((xs) => {
      const j = i + d;
      if (j < 0 || j >= xs.length) return xs;
      const copy = [...xs];
      [copy[i], copy[j]] = [copy[j]!, copy[i]!];
      return copy;
    });

  const addQuestion = (type: 'MCQ' | 'ESSAY') =>
    setItems((xs) => [
      ...xs,
      {
        key: nextKey(),
        type,
        prompt: '',
        points: '1',
        choices: type === 'MCQ' ? [{ id: 'c1', text: '' }, { id: 'c2', text: '' }] : [],
        correctChoiceId: '',
      },
    ]);

  const save = () => {
    setErrors(new Map());
    setGeneralError(null);
    setSaved(false);
    void run('questions', async () => {
      try {
        const res = await putQuestions(exam.id, items.map(toPayload));
        onSaved(res.questions);
        setSaved(true);
      } catch (err) {
        if (err instanceof DetailedApiError && isDetails<QuestionError>(err.details, isQuestionError)) {
          // 서버 오류(index, field, code)를 문항별로 모아 그 문항 아래에 보여 준다. index -1은 목록 전체의 오류
          const map = new Map<number, { field: string; text: string }[]>();
          for (const d of err.details) {
            const label = t.staff.edit.questionFieldLabel[d.field] ?? d.field;
            const msg = t.staff.edit.questionErrors[d.code] ?? t.staff.edit.questionErrors.UNKNOWN!;
            map.set(d.index, [...(map.get(d.index) ?? []), { field: d.field, text: `${label}: ${msg}` }]);
          }
          setErrors(map);
          const general = map.get(-1);
          if (general) setGeneralError(general.map((g) => g.text).join(' '));
        } else {
          setGeneralError(toText(err));
        }
      }
    });
  };

  return (
    <div className="flex flex-col gap-4">
      {editable ? null : <Hint>{t.staff.edit.readOnly}</Hint>}
      {items.length === 0 ? <Hint>{t.staff.edit.noQuestions}</Hint> : null}
      {items.map((q, i) => {
        const qErrors = errors.get(i) ?? [];
        // 서버 오류의 field에 맞는 칸 바로 아래에 문구를 둔다. 아는 칸이 아니면 문항 맨 아래에 둔다.
        const under = (...fields: string[]) =>
          qErrors
            .filter((e) => fields.includes(e.field))
            .map((e, k) => (
              <p key={`${e.field}-${k}`} role="alert" className="m-0 text-body-sm font-medium text-danger">
                {e.text}
              </p>
            ));
        const others = qErrors.filter((e) => !KNOWN_FIELDS.includes(e.field));
        return (
          <fieldset key={q.key} className={cardVariants({ variant: 'compact', className: 'm-0 flex min-w-0 flex-col gap-3' })} disabled={!editable}>
            <legend className="sr-only">{t.staff.edit.questionLabel(i + 1)}</legend>
            <div className="flex flex-wrap items-center gap-3">
              <span aria-hidden="true" className="text-title-sm font-semibold text-ink">
                {t.staff.edit.questionLabel(i + 1)}
              </span>
              <Badge variant="neutral">{q.type === 'MCQ' ? t.staff.edit.typeMcq : t.staff.edit.typeEssay}</Badge>
            </div>
            <Field label={t.staff.edit.prompt}>
              <Textarea value={q.prompt} maxLength={5000} onChange={(e) => update(q.key, { prompt: e.target.value })} />
            </Field>
            {under('prompt')}
            <Field label={t.staff.edit.points} className="max-w-40">
              <Input type="number" min={1} max={1000} value={q.points} onChange={(e) => update(q.key, { points: e.target.value })} />
            </Field>
            {under('points')}
            {q.type === 'MCQ'
              ? q.choices.map((c, ci) => (
                  <div key={c.id} className="flex flex-wrap items-center gap-3">
                    <input
                      type="radio"
                      className="size-4 accent-primary"
                      name={`correct-${q.key}`}
                      aria-label={`${t.staff.edit.choice(ci + 1)} ${t.staff.edit.correct}`}
                      checked={q.correctChoiceId === c.id}
                      onChange={() => update(q.key, { correctChoiceId: c.id })}
                    />
                    <label className="flex min-w-0 flex-1 items-center gap-2 text-body-sm text-body">
                      <span className="shrink-0">{t.staff.edit.choice(ci + 1)}</span>
                      <Input value={c.text} maxLength={500} onChange={(e) => updateChoice(q.key, c.id, e.target.value)} aria-label={t.staff.edit.choice(ci + 1)} />
                    </label>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => update(q.key, { choices: q.choices.filter((x) => x.id !== c.id), correctChoiceId: q.correctChoiceId === c.id ? '' : q.correctChoiceId })}
                    >
                      {t.staff.edit.removeChoice}
                    </Button>
                  </div>
                ))
              : null}
            {q.type === 'MCQ' && q.choices.length < MAX_CHOICES ? (
              <div>
                <Button variant="secondary" size="sm" onClick={() => update(q.key, { choices: [...q.choices, { id: nextChoiceId(q.choices), text: '' }] })}>
                  {t.staff.edit.addChoice}
                </Button>
              </div>
            ) : null}
            {under('choices', 'correctChoiceId')}
            <div className="flex flex-wrap items-center gap-2 border-t border-hairline pt-3">
              <Button variant="secondary" size="sm" disabled={i === 0} onClick={() => move(i, -1)}>
                {t.staff.edit.moveUp}
              </Button>
              <Button variant="secondary" size="sm" disabled={i === items.length - 1} onClick={() => move(i, 1)}>
                {t.staff.edit.moveDown}
              </Button>
              <Button variant="destructive" size="sm" onClick={() => setItems((xs) => xs.filter((x) => x.key !== q.key))}>
                {t.staff.edit.removeQuestion}
              </Button>
            </div>
            {others.map((e, k) => (
              <p key={`${e.field}-${k}`} role="alert" className="m-0 text-body-sm font-medium text-danger">
                {e.text}
              </p>
            ))}
          </fieldset>
        );
      })}
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" disabled={!editable} onClick={() => addQuestion('MCQ')}>
          {t.staff.edit.addMcq}
        </Button>
        <Button variant="secondary" disabled={!editable} onClick={() => addQuestion('ESSAY')}>
          {t.staff.edit.addEssay}
        </Button>
      </div>
      <ErrorAlert message={generalError} />
      {saved ? <SuccessNote>{t.staff.edit.saved}</SuccessNote> : null}
      <div>
        <Button disabled={!editable || busy !== null} onClick={save}>
          {busy ? t.staff.common.saving : t.staff.edit.saveQuestions}
        </Button>
      </div>
    </div>
  );
}

function RosterTab({ exam, onSaved }: { exam: ExamDetail; onSaved: (count: number) => void }) {
  const toText = useStaffError();
  const [csv, setCsv] = useState(() => rosterToCsv(exam.roster));
  const [lines, setLines] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [savedCount, setSavedCount] = useState<number | null>(null);
  const { busy, run } = useBusy();
  const editable = exam.status === 'DRAFT';

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setCsv(await file.text());
    e.target.value = '';
  };

  const save = () => {
    setLines([]);
    setError(null);
    setSavedCount(null);
    void run('roster', async () => {
      try {
        const res = await putRoster(exam.id, csv);
        setSavedCount(res.rosterCount);
        onSaved(res.rosterCount);
      } catch (err) {
        if (err instanceof DetailedApiError && isDetails<RosterError>(err.details, isRosterError)) {
          setLines(err.details.map((d) => t.staff.edit.rosterLine(d.line, t.staff.edit.rosterErrors[d.code] ?? d.message ?? t.errors.INVALID_INPUT)));
        } else {
          setError(toText(err));
        }
      }
    });
  };

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      {editable ? null : <Hint>{t.staff.edit.readOnly}</Hint>}
      <Hint>{t.staff.edit.rosterCurrent(exam.rosterCount)}</Hint>
      <Field label={t.staff.edit.rosterCsv}>
        <Textarea className="min-h-40 font-mono" value={csv} disabled={!editable} onChange={(e) => setCsv(e.target.value)} />
      </Field>
      <Field label={t.staff.edit.rosterFile}>
        <input type="file" accept=".csv,text/csv,text/plain" disabled={!editable} onChange={(e) => void onFile(e)} className="font-[inherit] text-body-sm text-ink" />
      </Field>
      {lines.length > 0 || error ? (
        <ErrorBox>
          {error ? <p className="m-0">{error}</p> : null}
          {lines.length > 0 ? (
            <ul className="m-0 list-none p-0">
              {lines.map((l, i) => (
                <li key={i} className="my-1">
                  {l}
                </li>
              ))}
            </ul>
          ) : null}
        </ErrorBox>
      ) : null}
      {savedCount !== null ? <SuccessNote>{t.staff.edit.rosterSaved(savedCount)}</SuccessNote> : null}
      <div>
        <Button disabled={!editable || busy !== null} onClick={save}>
          {busy ? t.staff.common.saving : t.staff.edit.saveRoster}
        </Button>
      </div>
    </div>
  );
}
