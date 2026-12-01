import { RETENTION_DAYS } from '@exam/shared';
import { prisma } from '../db';

/** 보관 삭제 주기: 24시간 */
export const RETENTION_INTERVAL_MS = 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

type Db = Pick<typeof prisma, 'exam' | '$transaction'>;

/**
 * 데이터 보관 삭제 1회 (SPEC 4장, F-20).
 * 종료(ENDED)된 시험 중 endedAt + 90일 < now 인 시험의 Signal·ProctorAction만 지운다.
 * 경계: endedAt < now - 90일 (엄격한 부등호). 정확히 90일 전이면 endedAt + 90일 < now가 거짓이라 남기고, 1ms라도 지나면 지운다.
 * 시험·응시·답안·설문은 지우지 않는다(교수자가 시험을 삭제할 때 cascade).
 * 시험 하나씩 한 트랜잭션에서 두 표를 함께 지운다. deleteMany만 쓰므로 시험·응시 행을 잠그지 않아 진행 중인 요청과 충돌하지 않는다.
 * 멱등: 다시 실행하면 지울 것이 없어 0을 돌려준다.
 */
export async function runRetention(now: Date, db: Db = prisma): Promise<{ signals: number; actions: number }> {
  const cutoff = new Date(now.getTime() - RETENTION_DAYS * DAY_MS);
  const exams = await db.exam.findMany({ where: { status: 'ENDED', endedAt: { lt: cutoff } }, select: { id: true } });
  let signals = 0;
  let actions = 0;
  for (const { id } of exams) {
    // 상태·시각 조건을 삭제 쿼리에도 다시 넣어, 조회 이후 바뀐 시험은 건드리지 않는다.
    const where = { attempt: { examId: id, exam: { status: 'ENDED' as const, endedAt: { lt: cutoff } } } };
    const counts = await db.$transaction(async (tx) => ({
      signals: (await tx.signal.deleteMany({ where })).count,
      actions: (await tx.proctorAction.deleteMany({ where })).count,
    }));
    signals += counts.signals;
    actions += counts.actions;
  }
  // 건수만 기록한다(학번·이름 등 개인정보 없음).
  console.log(`데이터 보관 삭제: 신호 ${signals}건, 조치 ${actions}건 (시험 ${exams.length}개 검사)`);
  return { signals, actions };
}

export interface RetentionOptions {
  intervalMs?: number;
  now?: () => Date;
  /** 테스트용 주입 */
  db?: Db;
}

/**
 * 시작 시 1회 + 24시간마다 보관 삭제를 돌린다. 이전 실행이 끝나지 않았으면 건너뛰고(겹침 없음),
 * 예외는 로그만 남긴다. 타이머는 unref되어 프로세스 종료를 막지 않는다. stop()은 진행 중 실행을 기다린다.
 */
export function startRetentionJob(options: RetentionOptions = {}): { stop(): Promise<void> } {
  const { intervalMs = RETENTION_INTERVAL_MS, now = () => new Date(), db = prisma } = options;
  let running: Promise<void> | null = null;
  let stopped = false;

  const run = () => {
    if (running || stopped) return;
    running = (async () => {
      try {
        await runRetention(now(), db);
      } catch (err) {
        console.error('보관 삭제 오류', err instanceof Error ? err.message : 'unknown');
      }
    })().finally(() => {
      running = null;
    });
  };
  run();
  const timer = setInterval(run, intervalMs);
  timer.unref();

  return {
    async stop() {
      stopped = true;
      clearInterval(timer);
      await running;
    },
  };
}
