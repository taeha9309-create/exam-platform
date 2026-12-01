# 화면 캡처 실행 방법

UI 리디자인 사전 조사용이다. 제품 코드는 바꾸지 않으며 `npm run`에 연결하지 않았다(기본 E2E의 `*.spec.ts` 대상도 아님).
결과 이미지 목록은 [INDEX.md](INDEX.md)(스크립트가 자동 생성, [NOTES.md](NOTES.md) 내용을 끝에 덧붙임).

전용 DB `exam_uicap`, 포트 3400을 쓴다(기본 E2E의 3100·`exam_e2e`와 겹치지 않음). 비밀번호는 임의 값을 환경변수로만 준다.

```bash
# 1) 전용 DB 만들기 (docker compose의 db 컨테이너 기준)
docker exec sdd-lab-db-1 psql -U exam -d postgres -c "CREATE DATABASE exam_uicap"

# 2) 빌드와 마이그레이션
npm ci && npm run db:generate -w @exam/server && npx playwright install chromium
npm run build
export DATABASE_URL=postgresql://exam:exam@localhost:5432/exam_uicap
npm run db:deploy -w @exam/server

# 3) 빈 목록용 교수자만 만든다(시험은 만들지 않는다. 데모 데이터는 스크립트가 중간에 만든다)
npm run create-staff -- --email empty@exam.local --name 빈교수 --password "$PW"

# 4) 서버 실행 (다른 터미널)
JWT_SECRET=<임의 32자 이상> PORT=3400 NODE_ENV=production node server/dist/index.js

# 5) 캡처 (같은 비밀번호 $PW, 8자 이상)
UICAP_DATABASE_URL=$DATABASE_URL DEMO_STAFF_PASSWORD="$PW" node scripts/ui-capture.mjs
```

- 환경변수: `DEMO_STAFF_PASSWORD`(필수), `DEMO_PASSCODE`(기본 246810), `UICAP_BASE`(기본 `http://localhost:3400`, 로컬 주소만 허용), `UICAP_DATABASE_URL`(필수, `.../exam_uicap`로 끝나야 함).
- 다시 찍으려면 DB를 지우고 1~4를 다시 한다(시험 목록은 전체 교수자의 시험을 보여 주므로, 빈 목록은 시험이 없을 때만 찍힌다). 이전 `staff/`·`student/` 폴더는 지우고 실행한다.
- 약 3분 걸린다. 끝나면 서버를 종료하고 `DROP DATABASE exam_uicap WITH (FORCE)`로 지운다.
- 크기: 교수자 1440x900, 학생 1280x800, 별도 표시 화면은 1024x768. 개인정보 없이 데모 데이터만 쓴다.
