// TEMPORARY DIAGNOSTIC (로그인 IP 한도 조사용). 확인 후 제거할 것.
import { Router } from 'express';

const HEADER_NAMES = [
  'x-forwarded-for',
  'x-forwarded-proto',
  'x-real-ip',
  'cf-connecting-ip',
  'true-client-ip',
  'forwarded',
  'cf-ray',
] as const;

/** 인증 없는 임시 진단 라우터. 응답에는 위에 열거한 헤더와 IP 정보만 담는다(쿠키·Authorization·환경변수 금지). */
export function createDiagRouter(): Router {
  const router = Router();
  router.get('/_diag/ip', (req, res) => {
    const headers: Record<string, string | null> = {};
    for (const name of HEADER_NAMES) {
      const v = req.headers[name];
      headers[name] = v === undefined ? null : Array.isArray(v) ? v.join(', ') : v;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ip: req.ip,
      ips: req.ips,
      trustProxy: req.app.get('trust proxy') ?? null,
      remoteAddress: req.socket.remoteAddress ?? null,
      headers,
    });
  });
  return router;
}
