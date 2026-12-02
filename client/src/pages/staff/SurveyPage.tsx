import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ApiError } from '../../api';
import { t } from '../../copy/ko';
import { getSurvey, type SurveyResponseDto } from './staffApi';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Hint, Stat } from './StaffParts';
import { ErrorAlert, PageShell, useStaffError } from './staffUi';

/** S-07 설문 요약: 응답 수, 난이도 분포(1~5), 평균, 의견 목록(서버가 요청마다 섞어 보낸다) */
export function SurveyPage() {
  const { id = '' } = useParams();
  const toText = useStaffError();
  const [data, setData] = useState<SurveyResponseDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notEnded, setNotEnded] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => {
    setNotEnded(false);
    setError(null);
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    let alive = true;
    getSurvey(id)
      .then((d) => alive && setData(d))
      .catch((err) => {
        if (!alive) return;
        // 시험이 끝나기 전에는 오류가 아니라 안내로 보여 준다.
        if (err instanceof ApiError && err.status === 409 && err.code === 'NOT_ENDED') setNotEnded(true);
        else setError(toText(err));
      });
    return () => {
      alive = false;
    };
  }, [id, toText, attempt]);

  const max = Math.max(1, ...(data?.distribution ?? [0]));

  return (
    <PageShell title={t.pages.staffSurvey}>
      <ErrorAlert message={error} />
      {notEnded ? (
        <Card variant="compact" className="flex flex-col items-start gap-3">
          <p role="status" className="m-0 text-title-md text-ink">
            {t.staff.survey.notEnded}
          </p>
          <Button variant="secondary" onClick={retry}>
            {t.staff.survey.retry}
          </Button>
        </Card>
      ) : data === null ? (
        error ? null : <Hint>{t.staff.common.loading}</Hint>
      ) : (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Card variant="compact" className="flex flex-col gap-1">
              <p className="m-0 text-title-lg tabular-nums text-ink">{t.staff.survey.count(data.count)}</p>
            </Card>
            <Card variant="compact" className="flex flex-col gap-1">
              <span className="text-caption text-body">{t.staff.survey.average}</span>
              <strong className="text-title-lg font-normal tabular-nums text-ink">{data.average === null ? t.staff.survey.noAverage : data.average.toFixed(2)}</strong>
            </Card>
          </div>

          <Card variant="compact" className="flex flex-col gap-3">
            <h2 className="m-0 text-title-md text-ink">{t.staff.survey.distribution}</h2>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {data.distribution.map((n, i) => (
                <li key={i} className="flex items-center gap-3 text-body-sm text-ink">
                  <span className="w-10 shrink-0 tabular-nums">{t.staff.survey.level(i + 1)}</span>
                  <span className="h-3 min-w-0 flex-1 rounded-pill bg-surface-strong" aria-hidden="true">
                    <span className="block h-3 rounded-pill bg-primary" style={{ width: `${(n / max) * 100}%` }} />
                  </span>
                  <span className="w-8 shrink-0 text-right tabular-nums">{n}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card variant="compact" className="flex flex-col gap-3">
            <h2 className="m-0 text-title-md text-ink">{t.staff.survey.comments}</h2>
            <Hint>{t.staff.survey.anonymousNote}</Hint>
            {data.comments.length === 0 ? (
              <Hint>{t.staff.survey.noComments}</Hint>
            ) : (
              <ul className="m-0 flex list-none flex-col p-0">
                {data.comments.map((c, i) => (
                  <li key={i} className="whitespace-pre-wrap border-t border-hairline py-3 text-body-md text-ink first:border-t-0">
                    {c}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </PageShell>
  );
}
