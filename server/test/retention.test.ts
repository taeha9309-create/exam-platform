import { RETENTION_DAYS } from '@exam/shared';
import type { Exam } from '@prisma/client';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '../src/db';
import { runRetention, startRetentionJob } from '../src/jobs/retention';
import { makeExam, makeStaff, resetDb } from './helpers/db';

vi.setConfig({ testTimeout: 30_000 });
const DAY = 86_400_000;
const NOW = new Date('2026-12-01T00:00:00.000Z');
const ago = (days: number, extraMs = 0) => new Date(NOW.getTime() - days * DAY + extraMs);

beforeEach(resetDb);
afterAll(async () => {
  await prisma.$disconnect();
});

let n = 0;
/** 시험 + 응시 1건 + 신호 2건 + 조치 1건 */
async function seed(overrides: Partial<Exam>): Promise<{ exam: Exam; attemptId: string }> {
  const staff = await makeStaff();
  const exam = await makeExam({ ownerId: staff.id, ...overrides });
  const roster = await prisma.rosterEntry.findFirstOrThrow({ where: { examId: exam.id } });
  n += 1;
  const attempt = await prisma.attempt.create({
    data: { examId: exam.id, rosterEntryId: roster.id, sessionTokenHash: `ret-${n}-${Date.now()}`, questionOrder: [], choiceOrders: {} },
  });
  await prisma.signal.createMany({
    data: [
      { attemptId: attempt.id, type: 'LEAVE', severity: 'ALERT' },
      { attemptId: attempt.id, type: 'PASTE', severity: 'INFO' },
    ],
  });
  await prisma.proctorAction.create({ data: { attemptId: attempt.id, staffId: staff.id, type: 'WARN', reason: '테스트' } });
  return { exam, attemptId: attempt.id };
}
const counts = async (attemptId: string) => ({
  signals: await prisma.signal.count({ where: { attemptId } }),
  actions: await prisma.proctorAction.count({ where: { attemptId } }),
});

describe('runRetention (SPEC F-20)', () => {
  it('상수는 90일이다', () => expect(RETENTION_DAYS).toBe(90));

  it('endedAt이 91일 전인 시험의 신호·조치를 삭제하고 건수를 돌려준다', async () => {
    const a = await seed({ status: 'ENDED', endedAt: ago(91) });
    expect(await runRetention(NOW)).toEqual({ signals: 2, actions: 1 });
    expect(await counts(a.attemptId)).toEqual({ signals: 0, actions: 0 });
    // 시험·응시는 남는다
    expect(await prisma.exam.count({ where: { id: a.exam.id } })).toBe(1);
    expect(await prisma.attempt.count({ where: { id: a.attemptId } })).toBe(1);
  });

  it('경계: 89일 전과 정확히 90일 전은 남기고, 90일 + 1ms 경과부터 삭제한다', async () => {
    const d89 = await seed({ status: 'ENDED', endedAt: ago(89) });
    const d90 = await seed({ status: 'ENDED', endedAt: ago(90) });
    const d90over = await seed({ status: 'ENDED', endedAt: ago(90, -1) });
    await runRetention(NOW);
    expect(await counts(d89.attemptId)).toEqual({ signals: 2, actions: 1 });
    expect(await counts(d90.attemptId)).toEqual({ signals: 2, actions: 1 });
    expect(await counts(d90over.attemptId)).toEqual({ signals: 0, actions: 0 });
  });

  it('ENDED가 아닌 시험은 endedAt이 오래돼도 지우지 않는다', async () => {
    const running = await seed({ status: 'RUNNING', startedAt: ago(200), endsAt: ago(199), endedAt: ago(100) });
    const draft = await seed({ status: 'DRAFT', endedAt: null });
    const ongoing = await seed({ status: 'RUNNING', startedAt: ago(200), endsAt: ago(199), endedAt: null });
    expect(await runRetention(NOW)).toEqual({ signals: 0, actions: 0 });
    for (const s of [running, draft, ongoing]) expect(await counts(s.attemptId)).toEqual({ signals: 2, actions: 1 });
  });

  it('다른 시험의 기록은 건드리지 않는다', async () => {
    const old = await seed({ status: 'ENDED', endedAt: ago(120) });
    const recent = await seed({ status: 'ENDED', endedAt: ago(5) });
    await runRetention(NOW);
    expect(await counts(old.attemptId)).toEqual({ signals: 0, actions: 0 });
    expect(await counts(recent.attemptId)).toEqual({ signals: 2, actions: 1 });
  });

  it('두 번 실행해도 안전하다(멱등)', async () => {
    await seed({ status: 'ENDED', endedAt: ago(100) });
    expect(await runRetention(NOW)).toEqual({ signals: 2, actions: 1 });
    expect(await runRetention(NOW)).toEqual({ signals: 0, actions: 0 });
  });

  it('로그에 건수만 남기고 학번·이름은 쓰지 않는다', async () => {
    await seed({ status: 'ENDED', endedAt: ago(100) });
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    await runRetention(NOW);
    const text = spy.mock.calls.flat().join(' ');
    spy.mockRestore();
    expect(text).toContain('2');
    expect(text).not.toMatch(/2026000|학생/);
  });
});

describe('startRetentionJob', () => {
  it('시작 시 1회 실행하고, stop()이 진행 중 실행을 기다린다', async () => {
    const a = await seed({ status: 'ENDED', endedAt: ago(100) });
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const job = startRetentionJob({ intervalMs: 3_600_000, now: () => NOW });
    await job.stop();
    vi.restoreAllMocks();
    expect(await counts(a.attemptId)).toEqual({ signals: 0, actions: 0 });
  });

  it('주기마다 다시 실행한다', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    try {
      const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
      const job = startRetentionJob({ intervalMs: 1000, now: () => NOW });
      await vi.waitFor(() => expect(spy).toHaveBeenCalledTimes(1)); // 시작 시 1회
      const later = await seed({ status: 'ENDED', endedAt: ago(100) });
      expect(await counts(later.attemptId)).toEqual({ signals: 2, actions: 1 });
      await vi.advanceTimersByTimeAsync(1000);
      await job.stop();
      expect(spy).toHaveBeenCalledTimes(2);
      spy.mockRestore();
      expect(await counts(later.attemptId)).toEqual({ signals: 0, actions: 0 });
    } finally {
      vi.useRealTimers();
    }
  });

  it('실행 중 예외는 삼키고 로그만 남긴다', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const broken = { exam: { findMany: () => Promise.reject(new Error('boom')) } } as never;
    const job = startRetentionJob({ intervalMs: 3_600_000, now: () => NOW, db: broken });
    await expect(job.stop()).resolves.toBeUndefined();
    expect(err).toHaveBeenCalled();
    err.mockRestore();
  });
});
