// TEMPORARY DIAGNOSTIC 테스트. 진단 엔드포인트와 함께 제거할 것.
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';

describe('GET /api/_diag/ip (임시)', () => {
  it('trustProxy=1이면 X-Forwarded-For의 마지막 값을 ip로 본다', async () => {
    const res = await request(createApp({ trustProxy: 1 })).get('/api/_diag/ip').set('X-Forwarded-For', '1.1.1.1, 2.2.2.2');
    expect(res.status).toBe(200);
    expect(res.body.ip).toBe('2.2.2.2');
    expect(res.body.trustProxy).toBe(1);
    expect(res.body.headers['x-forwarded-for']).toBe('1.1.1.1, 2.2.2.2');
  });

  it('trustProxy=2이면 마지막 바로 앞 값을 ip로 본다', async () => {
    const res = await request(createApp({ trustProxy: 2 })).get('/api/_diag/ip').set('X-Forwarded-For', '1.1.1.1, 2.2.2.2');
    expect(res.body.ip).toBe('1.1.1.1');
    expect(res.body.ips).toEqual(['1.1.1.1', '2.2.2.2']); // Express의 ips는 소켓 주소를 뺀 체인 전체(왼쪽이 원 클라이언트)
  });

  it('열거한 키만 응답하고 쿠키·Authorization은 노출하지 않는다', async () => {
    const res = await request(createApp({ trustProxy: 2 }))
      .get('/api/_diag/ip')
      .set('Cookie', 'sid=secret')
      .set('Authorization', 'Bearer secret');
    expect(Object.keys(res.body).sort()).toEqual(['headers', 'ip', 'ips', 'remoteAddress', 'trustProxy']);
    expect(Object.keys(res.body.headers).sort()).toEqual([
      'cf-connecting-ip',
      'cf-ray',
      'forwarded',
      'true-client-ip',
      'x-forwarded-for',
      'x-forwarded-proto',
      'x-real-ip',
    ]);
    expect(res.body.headers['x-real-ip']).toBeNull();
    expect(res.headers['set-cookie']).toBeUndefined();
    expect(res.headers['authorization']).toBeUndefined();
    expect(res.text).not.toContain('secret');
  });

  it('Cache-Control: no-store', async () => {
    const res = await request(createApp()).get('/api/_diag/ip');
    expect(res.headers['cache-control']).toBe('no-store');
  });
});
