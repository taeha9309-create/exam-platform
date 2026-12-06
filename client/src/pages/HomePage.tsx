import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BrandMark } from '@/components/BrandMark';
import { HeroBand } from '@/components/HeroBand';
import { ProductPreviewCards } from '@/components/ProductPreviewCards';
import { Button } from '@/components/ui/button';
import { t } from '@/copy/ko';

const FEATURE_ICONS = [
  // 기록
  <path key="a" d="M6 3h9l3 3v15H6V3Zm3 8h6M9 15h6" />,
  // 확인(사람)
  <path key="b" d="M12 12a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-7 8c0-3.5 3.1-6 7-6s7 2.5 7 6" />,
  // 보관 기간(시계)
  <path key="c" d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v4.5l3 1.5" />,
];

/** 사이트 첫 주소(/)의 시작 화면: 어두운 히어로(교수자 로그인·시험 코드 입장) + 밝은 핵심 가치 구간. */
export function HomePage() {
  const navigate = useNavigate();
  const [raw, setRaw] = useState('');
  // 붙여넣을 때 따라오는 공백·줄바꿈이 8자 제한을 잡아먹어 코드 끝이 잘리지 않도록, 영문·숫자만 남기고 8자로 자른다.
  const code = raw.trim().toUpperCase();

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!code) return;
    navigate(`/e/${encodeURIComponent(code)}`);
  }

  return (
    // 전역 리셋이 없어 body 기본 여백(8px)이 남으므로, 화면을 뷰포트에 고정해 여백 없이 가득 채운다.
    <main className="box-border fixed inset-0 m-0 overflow-y-auto bg-canvas font-sans text-ink">
      <HeroBand className="px-6 pb-16 md:px-12 md:pb-24">
        <header className="mx-auto flex h-16 max-w-[1200px] items-center justify-between">
          <BrandMark size="sm" tone="dark" />
          <Button asChild variant="outline" size="sm" className="border-on-dark bg-transparent text-on-dark hover:bg-surface-dark-elevated active:bg-surface-dark-elevated">
            <Link to="/staff/login">{t.pages.homeStaffLogin}</Link>
          </Button>
        </header>
        <div className="mx-auto mt-12 grid max-w-[1200px] items-center gap-12 lg:mt-20 lg:grid-cols-2">
          <div className="flex flex-col gap-6">
            <h1 className="m-0 break-keep text-display-md leading-[1.15] md:text-display-lg md:leading-[1.1]">{t.brand.tagline}</h1>
            <p className="m-0 max-w-xl break-keep text-body-md text-on-dark-soft">{t.landing.subtitle}</p>
            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
              <Button asChild size="lg">
                <Link to="/staff/login">{t.pages.homeStaffLogin}</Link>
              </Button>
              <form onSubmit={onSubmit} className="m-0 flex h-14 w-full max-w-sm items-center rounded-pill border border-on-dark-soft/50 bg-surface-dark-elevated pl-6 pr-1.5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary">
                <label htmlFor="home-exam-code" className="sr-only">
                  {t.pages.homeCodeLabel}
                </label>
                <input
                  id="home-exam-code"
                  value={raw}
                  onChange={(e) => setRaw(e.target.value.replace(/[^A-Za-z0-9]/g, '').slice(0, 8))}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  placeholder={t.landing.codePlaceholder}
                  className="box-border m-0 h-full min-w-0 flex-1 border-0 bg-transparent font-[inherit] text-body-md text-on-dark outline-none placeholder:text-on-dark-soft"
                />
                <Button type="submit" size="md" disabled={!code}>
                  {t.pages.homeCodeEnter}
                </Button>
              </form>
            </div>
          </div>
          <ProductPreviewCards className="hidden lg:block lg:justify-self-end" />
        </div>
      </HeroBand>
      <section aria-label={t.landing.featuresLabel} className="box-border bg-surface-soft px-6 py-16 md:px-12">
        <div className="mx-auto grid max-w-[1200px] gap-6 md:grid-cols-3">
          {t.landing.features.map((f, i) => (
            <div key={f.title} className="box-border rounded-xl border border-hairline bg-canvas p-8">
              <span className="mb-4 flex size-10 items-center justify-center rounded-full bg-surface-strong text-ink">
                <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  {FEATURE_ICONS[i]}
                </svg>
              </span>
              <h2 className="m-0 text-title-md text-ink">{f.title}</h2>
              <p className="m-0 mt-2 text-body-sm text-body">{f.body}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
