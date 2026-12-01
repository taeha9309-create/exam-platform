import { describe, expect, it, vi } from 'vitest';
import { resolvePassword } from '../../scripts/create-staff-input.js';

describe('create-staff 비밀번호 해석 (L-3): --password > STAFF_PASSWORD > 프롬프트', () => {
  const prompt = vi.fn(async () => 'from-prompt-1234');

  it('--password가 있으면 최우선이고 경고를 낸다(셸 기록에 남음)', async () => {
    const r = await resolvePassword({ cliPassword: 'cli-pass-1234', env: { STAFF_PASSWORD: 'env-pass-1234' }, isTTY: true, prompt });
    expect(r.password).toBe('cli-pass-1234');
    expect(r.warning).toMatch(/셸 기록/);
    expect(r.warning).not.toContain('cli-pass-1234');
  });

  it('--password가 없으면 STAFF_PASSWORD(경고 없음)', async () => {
    const r = await resolvePassword({ env: { STAFF_PASSWORD: 'env-pass-1234' }, isTTY: true, prompt });
    expect(r).toEqual({ password: 'env-pass-1234' });
  });

  it('둘 다 없고 TTY면 프롬프트가 호출된다', async () => {
    prompt.mockClear();
    const r = await resolvePassword({ env: {}, isTTY: true, prompt });
    expect(r).toEqual({ password: 'from-prompt-1234' });
    expect(prompt).toHaveBeenCalledTimes(1);
  });

  it('빈 STAFF_PASSWORD는 없는 것으로 본다', async () => {
    const r = await resolvePassword({ env: { STAFF_PASSWORD: '' }, isTTY: true, prompt });
    expect(r.password).toBe('from-prompt-1234');
  });

  it('TTY가 아니고 다른 출처도 없으면 null(프롬프트 호출 안 함)', async () => {
    prompt.mockClear();
    expect(await resolvePassword({ env: {}, isTTY: false, prompt })).toEqual({ password: null });
    expect(prompt).not.toHaveBeenCalled();
  });
});
