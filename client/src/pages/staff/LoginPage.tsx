import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../../api';
import { BrandMark } from '@/components/BrandMark';
import { HeroBand } from '@/components/HeroBand';
import { ProductPreviewCards } from '@/components/ProductPreviewCards';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { errorText, t } from '../../copy/ko';
import { login } from './staffApi';
import { ErrorAlert, useBusy } from './staffUi';

/** S-01 교수자 로그인. 인증은 서버가 심는 httpOnly 쿠키라 화면은 토큰을 만지지 않는다. 왼쪽은 소개(어두운 히어로), 오른쪽은 가운데 정렬 폼. */
export function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { busy, run } = useBusy();

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    void run('login', async () => {
      try {
        await login(email, password);
        navigate('/staff/exams', { replace: true });
      } catch (err) {
        // 서버가 계정 존재 여부를 숨기는 단일 문구(INVALID_CREDENTIALS)를 주므로 그대로 보여 준다
        setError(err instanceof ApiError ? errorText(err.code) : t.errors.UNKNOWN);
      }
    });
  };

  return (
    // 전역 리셋이 없어 body 기본 여백(8px)이 남으므로, 화면을 뷰포트에 고정해 여백 없이 가득 채운다.
    <main className="box-border fixed inset-0 m-0 overflow-y-auto bg-canvas font-sans text-ink">
      <div className="grid min-h-full grid-cols-1 md:grid-cols-2">
      <HeroBand className="flex flex-col justify-between gap-10 p-6 md:p-12">
        <BrandMark size="md" tone="dark" />
        <div className="flex flex-col gap-4">
          <h1 className="m-0 break-keep text-display-sm leading-[1.15] md:text-display-lg md:leading-[1.1]">{t.brand.tagline}</h1>
          <p className="m-0 max-w-md break-keep text-body-md text-on-dark-soft">{t.landing.subtitle}</p>
        </div>
        <ProductPreviewCards className="hidden md:block" />
      </HeroBand>
      <div className="box-border flex items-center justify-center bg-canvas p-6 md:p-12">
        <form className="m-0 flex w-full max-w-[400px] flex-col gap-5" onSubmit={onSubmit}>
          <h2 className="m-0 text-title-lg text-ink">{t.landing.loginTitle}</h2>
          <label className="flex flex-col gap-2 text-body-sm font-medium text-ink">
            {t.staff.login.email}
            <Input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label className="flex flex-col gap-2 text-body-sm font-medium text-ink">
            {t.staff.login.password}
            <Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          <ErrorAlert message={error} />
          <Button type="submit" size="lg" className="w-full" disabled={busy !== null}>
            {busy ? t.staff.login.submitting : t.staff.login.submit}
          </Button>
          <p className="m-0 text-center text-body-sm text-body">
            {t.landing.studentLink}{' '}
            <Link to="/" className="font-medium text-primary underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
              {t.landing.studentLinkAction}
            </Link>
          </p>
        </form>
      </div>
      </div>
    </main>
  );
}
