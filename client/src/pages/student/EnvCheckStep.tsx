import { Globe, Maximize, Monitor, TriangleAlert, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StatusBadge, type Status } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { t } from '../../copy/ko';
import { detectBrowser } from '../../student/browserCheck';
import { postEnv, type AttemptView } from '../../student/studentApi';
import { Notice } from './Notice';
import { StudentShell } from './StudentShell';
import { studentErrorText } from './studentUi';

/** 점검 항목 한 줄: 아이콘 원 + 항목 이름(h2) + 설명, 오른쪽에 상태 배지. 상태는 아이콘·글자로 함께 전달한다. */
function CheckRow({ id, icon: Icon, label, status, children }: { id: string; icon: LucideIcon; label: string; status: Status; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex items-start gap-3 border-0 border-b border-solid border-hairline-soft pb-4">
      <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-strong text-ink">
        <Icon aria-hidden="true" size={16} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h2 id={id} className="m-0 text-title-sm text-ink">
          {label}
        </h2>
        {children}
      </div>
      <StatusBadge status={status} />
    </section>
  );
}

interface UaNavigator {
  userAgentData?: { brands?: { brand: string }[] };
}

/** P-04 환경 점검(F-09): 브라우저, 전체화면(버튼 클릭으로만 진입), 다중 모니터(경고만, 진행은 막지 않음). */
export function EnvCheckStep({ token, onUpdate }: { token: string; onUpdate: (view: AttemptView) => void }) {
  const browser = detectBrowser((navigator as unknown as UaNavigator).userAgentData?.brands);
  const [fullscreen, setFullscreen] = useState(() => !!document.fullscreenElement);
  const [fsError, setFsError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const running = useRef(false);
  // screen.isExtended는 Chrome·Edge의 최신 속성이다. 값이 없으면(미지원) 서버에는 false로 보내되 화면에는 '확인하지 못함'이라고 쓴다.
  const rawExtended = (screen as unknown as { isExtended?: boolean }).isExtended;
  const monitorKnown = typeof rawExtended === 'boolean';
  const isExtended = rawExtended === true;

  useEffect(() => {
    const onChange = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  if (browser === 'unsupported') return <Notice kind="unsupportedBrowser" />;

  // 전체화면은 사용자 클릭 핸들러 안에서 바로 요청해야 브라우저가 허용한다.
  const enterFullscreen = () => {
    setFsError(false);
    document.documentElement
      .requestFullscreen()
      .then(() => setFullscreen(true))
      .catch(() => setFsError(true));
  };

  const next = async () => {
    if (running.current || !fullscreen) return;
    running.current = true;
    setBusy(true);
    setError(null);
    try {
      onUpdate(await postEnv(token, { browser, isExtended }));
    } catch (err) {
      setError(studentErrorText(err));
    } finally {
      running.current = false;
      setBusy(false);
    }
  };

  const e = t.student.env;
  return (
    <StudentShell step={3}>
      <h1 className="m-0 text-title-lg text-ink">{e.title}</h1>
      <CheckRow id="env-browser" icon={Globe} label={e.browserLabel} status="ok">
        <p className="m-0 text-body-sm text-body">{e.browserOk(e.browserNames[browser] ?? browser)}</p>
      </CheckRow>
      <CheckRow id="env-fs" icon={Maximize} label={e.fullscreenLabel} status={fullscreen ? 'ok' : 'attention'}>
        <p role="status" className="m-0 text-body-sm text-body">
          {fullscreen ? e.fullscreenOn : e.fullscreenOff}
        </p>
        {!fullscreen ? <p className="m-0 text-caption text-body">{e.fullscreenWhy}</p> : null}
        {!fullscreen ? (
          <div className="pt-2">
            <Button variant="secondary" size="sm" onClick={enterFullscreen}>
              {e.fullscreenButton}
            </Button>
          </div>
        ) : null}
        {fsError ? (
          <p role="alert" className="m-0 text-body-sm font-semibold text-danger">
            {e.fullscreenFailed}
          </p>
        ) : null}
      </CheckRow>
      <CheckRow id="env-monitor" icon={Monitor} label={e.monitorLabel} status={!monitorKnown ? 'info' : isExtended ? 'attention' : 'ok'}>
        <p className="m-0 text-body-sm text-body">{!monitorKnown ? e.monitorUnknown : isExtended ? e.monitorMulti : e.monitorOk}</p>
      </CheckRow>
      {isExtended ? (
        <p role="alert" className="m-0 flex items-start gap-2 text-body-sm text-attention">
          <TriangleAlert aria-hidden="true" size={16} className="mt-0.5 shrink-0" />
          <span>{e.extendedWarn}</span>
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="m-0 text-body-sm font-semibold text-danger">
          {error}
        </p>
      ) : null}
      <Button size="lg" className="w-full" onClick={() => void next()} disabled={!fullscreen || busy}>
        {busy ? e.saving : e.next}
      </Button>
    </StudentShell>
  );
}
