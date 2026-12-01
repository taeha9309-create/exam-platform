import { z } from 'zod';

/**
 * 공통 문자열 검증. 사용자가 보낸 문자열을 DB에 넣기 전에 걸러 낸다.
 * - 제어 문자(U+0000~U+001F, U+007F): 특히 NUL(U+0000)은 PostgreSQL이 문자열로 받지 못해 500과 로그 범람을 만든다.
 * - 짝 없는 서로게이트(U+D800~U+DFFF 단독): 올바른 UTF-8로 저장할 수 없어 DB·JSON 직렬화에서 오류가 난다.
 * 줄바꿈·탭이 필요한 필드(안내문·지문·서술형)만 allowNewlines로 \n, \r, \t를 허용한다.
 */

const CONTROL_STRICT = /[\u0000-\u001f\u007f]/;
const CONTROL_NO_NEWLINE = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
const LONE_SURROGATE = /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/;

export function hasControlChars(s: string, allowNewlines: boolean): boolean {
  return (allowNewlines ? CONTROL_NO_NEWLINE : CONTROL_STRICT).test(s);
}

export function hasLoneSurrogate(s: string): boolean {
  return LONE_SURROGATE.test(s);
}

/**
 * 보이지 않거나 표시를 바꾸는 문자: ZWSP(U+200B), LRM·RLM(U+200E·200F), 방향 제어(U+202A~202E, U+2066~2069), 줄·문단 구분(U+2028·2029),
 * 한글 채움(U+115F·1160·3164), C1 제어(U+0080~009F, NEL=U+0085 포함). 빈 사유로 위장하거나 한 줄 필드에 줄바꿈을 끼우는 데 쓰인다.
 * 이모지 결합용 ZWJ(U+200D)·변이 선택자는 정상 입력에 쓰이므로 넣지 않는다.
 * 전체 입력에 적용하면 이름·제목에 영향이 있을 수 있어 safeString에는 넣지 않고, 사유(조치 reason)에서만 쓴다.
 */
const HIDDEN = /[\u0080-\u009f\u115f\u1160\u200b\u200e\u200f\u2028\u2029\u202a-\u202e\u2066-\u2069\u3164]/;

export function hasHiddenChars(s: string): boolean {
  return HIDDEN.test(s);
}

export interface SafeStringOptions {
  min: number;
  max: number;
  /** \n, \r, \t 허용(여러 줄 입력 필드용). 기본 false */
  allowNewlines?: boolean;
}

/** 길이(code point, 즉 글자 기준 — zod 4가 code point로 세며 PostgreSQL VarChar와 같다)·제어 문자·짝 없는 서로게이트를 한 번에 검사하는 zod 문자열. */
export function safeString({ min, max, allowNewlines = false }: SafeStringOptions) {
  return z
    .string()
    .min(min)
    .max(max)
    .refine((s) => !hasControlChars(s, allowNewlines), { message: '허용되지 않는 제어 문자가 있습니다.' })
    .refine((s) => !hasLoneSurrogate(s), { message: '올바르지 않은 유니코드 문자가 있습니다.' });
}
