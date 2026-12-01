/** create-staff의 비밀번호 입력 해석(순수 로직). 비밀번호를 로그·출력에 남기지 않는다. */
export interface ResolvePasswordInput {
  cliPassword?: string;
  env: Record<string, string | undefined>;
  isTTY: boolean;
  /** 입력이 화면에 보이지 않는 프롬프트(TTY일 때만 호출). */
  prompt: () => Promise<string>;
}

/** 우선순위: --password > STAFF_PASSWORD > 프롬프트. 경고 문구에는 비밀번호 값을 넣지 않는다. */
export async function resolvePassword(i: ResolvePasswordInput): Promise<{ password: string | null; warning?: string }> {
  if (i.cliPassword) {
    return { password: i.cliPassword, warning: '경고: --password 인자는 셸 기록(history)·프로세스 목록에 남을 수 있습니다. STAFF_PASSWORD 환경변수나 대화형 입력을 권장합니다.' };
  }
  if (i.env.STAFF_PASSWORD) return { password: i.env.STAFF_PASSWORD };
  if (i.isTTY) return { password: await i.prompt() };
  return { password: null };
}

/** 에코 없이 한 줄을 읽는다(TTY 전용). 입력 글자는 화면에 출력하지 않는다. */
export function promptHidden(question: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const stdin = process.stdin;
    process.stderr.write(question);
    let buf = '';
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    const done = (fn: () => void) => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.off('data', onData);
      process.stderr.write('\n');
      fn();
    };
    const onData = (chunk: string) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') return done(() => resolve(buf));
        if (ch === '\u0003') return done(() => reject(new Error('입력이 취소되었습니다.')));
        if (ch === '\u007f' || ch === '\b') buf = buf.slice(0, -1);
        else buf += ch;
      }
    };
    stdin.on('data', onData);
  });
}
