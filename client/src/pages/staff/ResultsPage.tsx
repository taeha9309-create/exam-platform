import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { t } from '../../copy/ko';
import { getResults, gradeAnswer, type ResultsResponse } from './staffApi';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Hint, Stat, SuccessNote } from './StaffParts';
import { ErrorAlert, PageShell, useBusy, useStaffError } from './staffUi';

type Row = ResultsResponse['rows'][number];

/** 점수 입력 검증: 0 이상의 정수이고 배점 이하(F-17). 비어 있으면 아직 입력 전이라 저장만 막는다. */
function checkScore(text: string, max: number): { ok: boolean; message: string | null } {
  if (text.trim() === '') return { ok: false, message: null };
  if (!/^\d+$/.test(text.trim())) return { ok: false, message: t.staff.results.invalidScore };
  if (Number(text) > max) return { ok: false, message: t.staff.results.overMax(max) };
  return { ok: true, message: null };
}

/** S-06 결과 표와 서술형 채점 */
export function ResultsPage() {
  const { id = '' } = useParams();
  const toText = useStaffError();
  const [data, setData] = useState<ResultsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const { busy, run } = useBusy();

  const load = useCallback(async () => {
    try {
      const res = await getResults(id);
      setData(res);
      // 이미 채점된 점수는 입력칸에 미리 채운다. 입력 중인 값은 건드리지 않는다.
      setInputs((cur) => {
        const next = { ...cur };
        for (const r of res.rows) for (const a of r.answers) if (a.awardedPoints !== null && a.awardedPoints !== undefined && next[a.answerId] === undefined) next[a.answerId] = String(a.awardedPoints);
        return next;
      });
    } catch (err) {
      setError(toText(err));
    }
  }, [id, toText]);

  useEffect(() => {
    void load();
  }, [load]);

  const save = (answerId: string, points: number) => {
    setError(null);
    setNotice(null);
    void run(`grade-${answerId}`, async () => {
      try {
        await gradeAnswer(answerId, points);
        setNotice(t.staff.results.gradeSaved);
        await load();
      } catch (err) {
        setError(toText(err));
      }
    });
  };

  const questions = new Map((data?.questions ?? []).map((q) => [q.id, q]));
  const score = (v: number | null) => (v === null ? t.staff.results.ungraded : String(v));
  // 요약 카드 값(표시용 계산): 응시 수, 총점이 확정된 응시자의 평균, 아직 점수가 없는 서술형 답안 수
  const totals = (data?.rows ?? []).map((r) => r.total).filter((v): v is number => v !== null);
  const average = totals.length === 0 ? t.staff.results.averageNone : (totals.reduce((a, b) => a + b, 0) / totals.length).toFixed(1);
  const ungradedCount = (data?.rows ?? []).reduce((n, r) => n + r.answers.filter((a) => questions.get(a.questionId)?.type === 'ESSAY' && (a.awardedPoints === null || a.awardedPoints === undefined)).length, 0);

  return (
    <PageShell title={t.pages.staffResults}>
      <ErrorAlert message={error} />
      {notice ? <SuccessNote>{notice}</SuccessNote> : null}
      {data === null ? (
        error ? null : <Hint>{t.staff.common.loading}</Hint>
      ) : data.rows.length === 0 ? (
        <Card variant="compact">
          <p className="m-0 text-title-md text-ink">{t.staff.results.empty}</p>
        </Card>
      ) : (
        <div className="flex flex-col gap-6">
          <section aria-label={t.staff.results.summaryLabel} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Stat label={t.staff.results.summaryCount} value={t.staff.results.unitPeople(data.rows.length)} />
            <Stat label={t.staff.results.summaryAverage} value={average} />
            <Stat label={t.staff.results.summaryUngraded} value={t.staff.results.unitItems(ungradedCount)} />
          </section>

          <div className="overflow-x-auto rounded-lg border border-hairline">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t.staff.results.colStudentNo}</TableHead>
                  <TableHead>{t.staff.results.colName}</TableHead>
                  <TableHead>{t.staff.results.colState}</TableHead>
                  <TableHead>{t.staff.results.colMcq}</TableHead>
                  <TableHead>{t.staff.results.colEssay}</TableHead>
                  <TableHead>{t.staff.results.colTotal}</TableHead>
                  <TableHead>{t.staff.results.colSignals}</TableHead>
                  <TableHead>{t.staff.results.colActions}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.rows.map((r: Row) => (
                  <TableRow key={r.attemptId}>
                    <TableCell className="tabular-nums">{r.studentNo}</TableCell>
                    <TableCell className="font-semibold">{r.name}</TableCell>
                    <TableCell>{t.staff.results.stateLabel[r.state] ?? r.state}</TableCell>
                    <TableCell className="tabular-nums">{r.mcqScore}</TableCell>
                    <TableCell className="tabular-nums">{score(r.essayScore)}</TableCell>
                    <TableCell className="tabular-nums">{score(r.total)}</TableCell>
                    <TableCell className="tabular-nums">
                      {r.signalCounts.INFO}/{r.signalCounts.WARN}/{r.signalCounts.ALERT}
                    </TableCell>
                    <TableCell className="tabular-nums">{r.actionCount}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <h2 className="m-0 text-title-lg text-ink">{t.staff.results.essays}</h2>
          {data.rows.map((r) => {
            const essays = r.answers.filter((a) => questions.get(a.questionId)?.type === 'ESSAY');
            if (essays.length === 0) return null;
            const who = `${r.studentNo} ${r.name}`;
            return (
              <Card key={r.attemptId} variant="compact" role="region" aria-label={who} className="flex flex-col gap-4">
                <h3 className="m-0 text-title-md text-ink">{who}</h3>
                {essays.map((a) => {
                  const q = questions.get(a.questionId)!;
                  const value = inputs[a.answerId] ?? '';
                  const check = checkScore(value, q.points);
                  const inputId = `score-${a.answerId}`;
                  return (
                    <div key={a.answerId} className="flex flex-col gap-3 border-t border-hairline pt-4">
                      {/* 학생 답안은 React 기본 이스케이프로만 출력한다 */}
                      <p className="m-0 whitespace-pre-wrap text-body-md text-ink">{a.text ? a.text : t.staff.results.noAnswer}</p>
                      <div className="flex flex-wrap items-center gap-3">
                        <label htmlFor={inputId} className="text-body-sm font-semibold text-ink">
                          {t.staff.results.score(who, q.position + 1)}
                        </label>
                        <Input id={inputId} className="w-28" inputMode="numeric" value={value} aria-invalid={check.message ? true : undefined} onChange={(e) => setInputs((cur) => ({ ...cur, [a.answerId]: e.target.value }))} />
                        <span className="text-body-sm tabular-nums text-body">{t.staff.results.maxPoints(q.points)}</span>
                        <Button size="sm" disabled={!check.ok || busy !== null} aria-describedby={check.message ? `${inputId}-msg` : undefined} onClick={() => save(a.answerId, Number(value))}>
                          {t.staff.results.saveGrade}
                        </Button>
                      </div>
                      {check.message ? (
                        <p id={`${inputId}-msg`} className="m-0 text-body-sm font-medium text-danger">
                          {check.message}
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </Card>
            );
          })}
        </div>
      )}
    </PageShell>
  );
}
