// 교수자 화면 공통 부품: 오류 문구 변환, 중복 요청 방지, 대화상자, 페이지 틀.
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../../api';
import { errorText, t } from '../../copy/ko';
import { BrandMark } from '@/components/BrandMark';
import { Button } from '@/components/ui/button';
import { logout } from './staffApi';
import styles from './staff.module.css';

/** 오류를 한국어 문구로 바꾼다. 로그인이 풀렸으면(401) 로그인 화면으로 보낸다. */
export function useStaffError(): (err: unknown) => string {
  const navigate = useNavigate();
  return useCallback(
    (err: unknown) => {
      if (err instanceof ApiError) {
        if (err.status === 401 && err.code === 'UNAUTHORIZED') navigate('/staff/login', { replace: true });
        return errorText(err.code);
      }
      return t.errors.UNKNOWN;
    },
    [navigate],
  );
}

/**
 * 한 번에 하나의 요청만 실행한다. 요청 중에는 busy가 키 이름이라 버튼을 비활성화할 수 있고,
 * 같은 틱에 두 번 눌러도(ref로 막는다) 서버에는 한 번만 간다.
 */
export function useBusy() {
  const [busy, setBusy] = useState<string | null>(null);
  const running = useRef(false);
  const run = useCallback(async (key: string, fn: () => Promise<void>) => {
    if (running.current) return;
    running.current = true;
    setBusy(key);
    try {
      await fn();
    } finally {
      running.current = false;
      setBusy(null);
    }
  }, []);
  return { busy, run };
}

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

/** 모달 대화상자: 열릴 때 안으로 포커스 이동, Esc로 닫기, Tab이 밖으로 나가지 않음, 닫히면 원래 위치로 포커스 복귀. */
export function Dialog({ title, onClose, children, fullscreen = false }: { title: string; onClose: () => void; children: ReactNode; fullscreen?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useRef(`dlg-${Math.random().toString(36).slice(2)}`).current;

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const el = ref.current;
    if (el && !el.contains(document.activeElement)) (el.querySelector<HTMLElement>(FOCUSABLE) ?? el).focus();
    return () => previous?.focus?.();
  }, []);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== 'Tab' || !ref.current) return;
    const items = Array.from(ref.current.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (items.length === 0) return;
    const first = items[0]!;
    const last = items[items.length - 1]!;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <div className={fullscreen ? styles.overlayFull : 'fixed inset-0 z-50 flex items-center justify-center bg-surface-dark/60'}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={fullscreen ? styles.dialogFull : 'box-border w-[90%] max-w-md rounded-xl border border-hairline bg-canvas p-8 text-ink shadow-soft focus:outline-none'}
        onKeyDown={onKeyDown}
      >
        <h2 id={titleId} className={fullscreen ? undefined : 'm-0 mb-3 text-title-md'}>
          {title}
        </h2>
        {children}
      </div>
    </div>
  );
}

/** 되돌릴 수 없는 동작 앞의 확인 대화상자. 처음 포커스는 [취소]에 둔다. danger(기본)이면 확인 버튼이 빨간 글자 알약이다(빨강 배경 금지). */
export function ConfirmDialog({
  title,
  body,
  busy,
  onConfirm,
  onCancel,
  danger = true,
}: {
  title: string;
  body: string;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  danger?: boolean;
}) {
  return (
    <Dialog title={title} onClose={onCancel}>
      <p className="m-0 mb-6 text-body-md text-body">{body}</p>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="secondary" autoFocus onClick={onCancel} disabled={busy}>
          {t.staff.common.cancel}
        </Button>
        <Button variant={danger ? 'destructive' : 'default'} onClick={onConfirm} disabled={busy}>
          {t.staff.common.confirm}
        </Button>
      </div>
    </Dialog>
  );
}

/**
 * 목록·편집·운영·결과 화면의 공통 틀. 위쪽은 흰 상단 내비(top-nav-light, 높이 64px): 왼쪽 워드마크 + 제목, 오른쪽 시험 목록 링크·로그아웃.
 * `bar`를 주면 제목 자리에 그 내용(운영 화면의 시험 제목·상태·진행 버튼)을 넣고, 문서 구조용 h1(title)은 화면 밖 글자로 남긴다.
 */
export function PageShell({ title, children, back = true, bar }: { title: string; children: ReactNode; back?: boolean; bar?: ReactNode }) {
  const navigate = useNavigate();
  const onLogout = async () => {
    try {
      await logout();
    } catch {
      // 401(이미 만료)이나 네트워크 오류여도 로그인 화면으로 보낸다
    }
    navigate('/staff/login', { replace: true });
  };
  return (
    <div className="min-h-screen bg-canvas font-sans text-ink">
      <header className="border-b border-hairline bg-canvas">
        <div className={`mx-auto flex min-h-16 ${bar ? 'max-w-[1440px]' : 'max-w-[1200px]'} flex-wrap items-center gap-x-4 gap-y-2 px-6 py-2`}>
          <div className="flex min-w-0 flex-1 basis-[420px] items-center gap-4">
            <BrandMark size="sm" />
            <span aria-hidden="true" className="h-5 w-px shrink-0 bg-hairline" />
            {bar ? (
              <>
                <h1 className="sr-only">{title}</h1>
                {bar}
              </>
            ) : (
              <h1 className="m-0 min-w-0 truncate text-title-md font-semibold">{title}</h1>
            )}
          </div>
          <nav className="ml-auto flex shrink-0 items-center gap-2" aria-label={t.appName}>
            {back ? (
              <Button asChild variant="outline" size="sm">
                <Link to="/staff/exams">{t.staff.common.back}</Link>
              </Button>
            ) : null}
            <Button variant="secondary" size="sm" onClick={() => void onLogout()}>
              {t.staff.common.logout}
            </Button>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-[1200px] px-6 py-6">{children}</main>
    </div>
  );
}

export function ErrorAlert({ message }: { message: string | null }) {
  return message ? (
    <p role="alert" className="my-2 text-body-sm font-medium text-danger">
      {message}
    </p>
  ) : null;
}
