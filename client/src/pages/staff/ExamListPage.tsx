import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { t } from '../../copy/ko';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { createExam, deleteExam, listExams, type ExamListItem } from './staffApi';
import { Field, Hint, ExamStatusBadge } from './StaffParts';
import { ConfirmDialog, ErrorAlert, PageShell, useBusy, useStaffError } from './staffUi';

/** 삭제는 DRAFT·ENDED에서만 가능(F-02). OPEN·RUNNING은 서버도 409로 막으므로 버튼을 끈다. */
const canDelete = (status: string) => status === 'DRAFT' || status === 'ENDED';

/** S-02 시험 목록·생성 */
export function ExamListPage() {
  const navigate = useNavigate();
  const toText = useStaffError();
  const [exams, setExams] = useState<ExamListItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [durationMin, setDurationMin] = useState('60');
  const [createOpen, setCreateOpen] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null); // 생성 대화상자 안에 보이는 오류(목록 오류와 따로 둔다)
  const [deleteTarget, setDeleteTarget] = useState<ExamListItem | null>(null);
  const { busy, run } = useBusy();
  const onCreateOpenChange = (open: boolean) => {
    if (open) setCreateError(null);
    setCreateOpen(open);
  };

  const reload = useCallback(async () => {
    try {
      setExams((await listExams()).exams);
    } catch (err) {
      setError(toText(err));
    }
  }, [toText]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const onCreate = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setCreateError(null);
    void run('create', async () => {
      try {
        const { exam } = await createExam({ title, instructions, durationMin: Number(durationMin) });
        navigate(`/staff/exams/${exam.id}/edit`);
      } catch (err) {
        setCreateError(toText(err));
      }
    });
  };

  const onDelete = () => {
    const target = deleteTarget;
    if (!target) return;
    void run('delete', async () => {
      try {
        await deleteExam(target.id);
        setDeleteTarget(null);
        await reload();
      } catch (err) {
        setDeleteTarget(null);
        setError(toText(err));
      }
    });
  };

  return (
    <PageShell title={t.pages.staffExams} back={false}>
      <Dialog open={createOpen} onOpenChange={onCreateOpenChange}>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h2 className="m-0 text-title-lg text-ink">{t.pages.staffExams}</h2>
          {/* DialogTrigger라서 닫을 때 포커스가 이 버튼으로 돌아온다 */}
          <DialogTrigger asChild>
            <Button>{t.staff.list.newExamButton}</Button>
          </DialogTrigger>
        </div>
      <ErrorAlert message={error} />

      {exams === null ? (
        error ? null : <Hint>{t.staff.common.loading}</Hint>
      ) : exams.length === 0 ? (
        <Card variant="compact" className="flex flex-col items-start gap-3">
          <p className="m-0 text-title-md text-ink">{t.staff.list.empty}</p>
          <Hint>{t.staff.list.emptyHint}</Hint>
        </Card>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-hairline">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t.staff.list.colTitle}</TableHead>
                <TableHead>{t.staff.list.colStatus}</TableHead>
                <TableHead>{t.staff.list.colOwner}</TableHead>
                <TableHead>{t.staff.list.colAttempts}</TableHead>
                <TableHead>{t.staff.list.colCreated}</TableHead>
                <TableHead>{t.staff.list.colActions}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {exams.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="font-semibold">{e.title}</TableCell>
                  <TableCell>
                    <ExamStatusBadge status={e.status} />
                  </TableCell>
                  <TableCell>{e.ownerName}</TableCell>
                  <TableCell className="tabular-nums">
                    {e.attemptCount}/{e.rosterCount}
                  </TableCell>
                  <TableCell className="tabular-nums">{new Date(e.createdAt).toLocaleDateString('ko-KR')}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button asChild variant="secondary" size="sm">
                        <Link to={`/staff/exams/${e.id}/edit`}>{t.staff.list.edit}</Link>
                      </Button>
                      <Button asChild variant="secondary" size="sm">
                        <Link to={`/staff/exams/${e.id}/run`}>{t.staff.list.run}</Link>
                      </Button>
                      {e.status === 'ENDED' ? (
                        <>
                          <Button asChild variant="ghost" size="sm">
                            <Link to={`/staff/exams/${e.id}/results`}>{t.staff.list.results}</Link>
                          </Button>
                          <Button asChild variant="ghost" size="sm">
                            <Link to={`/staff/exams/${e.id}/survey`}>{t.staff.list.survey}</Link>
                          </Button>
                        </>
                      ) : null}
                      <Button variant="destructive" size="sm" disabled={!canDelete(e.status) || busy !== null} onClick={() => setDeleteTarget(e)} aria-describedby={canDelete(e.status) ? undefined : `why-${e.id}`}>
                        {t.staff.list.remove}
                      </Button>
                    </div>
                    {canDelete(e.status) ? null : <Hint id={`why-${e.id}`} className="mt-2">{t.staff.list.removeDisabled}</Hint>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* 생성 대화상자(위 Dialog의 내용) */}
        <DialogContent>
          <DialogTitle>{t.staff.list.newExam}</DialogTitle>
          <DialogDescription>{t.staff.list.newExamHint}</DialogDescription>
          <form className="mt-2 flex flex-col gap-4" onSubmit={onCreate}>
            <Field label={t.staff.list.title}>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} required />
            </Field>
            <Field label={t.staff.list.instructions}>
              <Textarea value={instructions} onChange={(e) => setInstructions(e.target.value)} maxLength={2000} />
            </Field>
            <Field label={t.staff.list.duration}>
              <Input type="number" min={1} max={300} value={durationMin} onChange={(e) => setDurationMin(e.target.value)} required />
            </Field>
            <ErrorAlert message={createError} />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setCreateOpen(false)}>
                {t.staff.common.cancel}
              </Button>
              <Button type="submit" disabled={busy !== null}>
                {t.staff.list.create}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {deleteTarget ? (
        <ConfirmDialog title={t.staff.list.confirmDeleteTitle} body={`${deleteTarget.title} — ${t.staff.list.confirmDeleteBody}`} busy={busy !== null} onConfirm={onDelete} onCancel={() => setDeleteTarget(null)} />
      ) : null}
    </PageShell>
  );
}
