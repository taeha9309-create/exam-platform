import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// 디자인 토큰의 이름(tokens.css)을 tailwind-merge에 알려 준다. 모르면 `text-button`(글자 크기)을
// `text-ink`(글자 색)와 같은 그룹으로 보고 앞의 것을 지워 버린다.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [
        {
          text: ['display-mega', 'display-xl', 'display-lg', 'display-md', 'display-sm', 'title-lg', 'title-md', 'title-sm', 'body-md', 'body-sm', 'caption', 'caption-strong', 'number-display', 'button', 'nav'],
        },
      ],
      rounded: [{ rounded: ['xs', 'sm', 'md', 'lg', 'xl', 'pill', 'full', 'card', 'button'] }],
      shadow: [{ shadow: ['soft'] }],
    },
  },
});

/** 조건부 클래스를 합치고, 충돌하는 Tailwind 유틸리티는 뒤의 것만 남긴다. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
