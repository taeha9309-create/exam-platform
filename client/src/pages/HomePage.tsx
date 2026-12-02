import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { t } from '@/copy/ko';

/** 사이트 첫 주소(/)의 시작 화면: 교수자는 로그인으로, 학생은 시험 코드로 입장한다. */
export function HomePage() {
  const navigate = useNavigate();
  const [raw, setRaw] = useState('');
  const code = raw.trim().toUpperCase();

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!code) return;
    navigate(`/e/${encodeURIComponent(code)}`);
  }

  return (
    <main className="box-border m-0 flex min-h-screen flex-col items-center justify-center gap-6 bg-surface-muted p-6 font-sans text-fg">
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="m-0 text-2xl font-semibold">{t.pages.homeTitle}</h1>
        <p className="m-0 text-base text-fg-muted">{t.pages.homeIntro}</p>
      </div>
      <div className="box-border flex w-full max-w-md flex-col gap-4">
        <Card>
          <CardHeader>
            <CardTitle>{t.pages.homeStaffHeading}</CardTitle>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full">
              <Link to="/staff/login">{t.pages.homeStaffLogin}</Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t.pages.homeStudentHeading}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} className="m-0 flex flex-col gap-3">
              <label htmlFor="home-exam-code" className="text-sm font-medium">
                {t.pages.homeCodeLabel}
              </label>
              <Input
                id="home-exam-code"
                value={raw}
                onChange={(e) => setRaw(e.target.value)}
                maxLength={8}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
              />
              <Button type="submit" disabled={!code} className="w-full">
                {t.pages.homeCodeEnter}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
