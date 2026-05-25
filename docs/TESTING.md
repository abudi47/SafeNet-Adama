# SafeNet UPIIS — Testing Guide

## Run all tests

```bash
cd backend && npm test                    # 40 tests
cd national-id-service && npm test        # 10 tests
cd frontend && npm test                   # 15 unit tests
cd mobile && npm test                     # 6 tests
cd frontend && npm run test:e2e           # Playwright (needs dev/preview server)
```

## Coverage by area

### 1. national-id-service ✅
- **Unit:** API key middleware (401, 503, valid key)
- **Integration:** `POST /api/verify` validation, not found, success by faydaId/fnNumber

### 2. Backend ✅
| Suite | Covers |
|-------|--------|
| `auth.test.js` | JWT, authorize, blacklist |
| `validate.test.js` | express-validator 400 |
| `auth.api.test.js` | Login, protected routes |
| `public.wanted-missing.api.test.js` | List + detail APIs |
| `public.report.api.test.js` | Report validation + create |
| `alerts.security.api.test.js` | CSO vs officer broadcast |
| `alerts.acknowledge.api.test.js` | Ack, idempotency, parallel race, 403 |
| `cases.api.test.js` | CSO CRUD, officer 403 |
| `fayda.api.test.js` | Mocked Fayda proxy + criminal cross-check |

### 3. Frontend ✅
- `alertHelpers.test.ts` — socket/list normalization regression
- `mediaUrl.test.ts` — photo URL resolution
- `AuthContext.test.tsx` — session restore, login, logout
- `PublicPersonDetailPage.test.tsx` — wanted detail load + error state

### 4. Mobile ✅
- `alertUtils.test.ts` — ack detection, location parse, sort

### 5. Playwright E2E ✅ (smoke)
- `e2e/public-pages.spec.ts` — landing, wanted, missing, login
- `e2e/wanted-detail.spec.ts` — optional (`E2E_WANTED_ID` env)

**CI:** `frontend-e2e` job builds app, runs preview on :4173, executes public page specs.

### 6. CI & coverage
- GitHub Actions: `.github/workflows/test.yml`
- Backend/frontend upload coverage artifacts on CI
- `npm run test:coverage` in backend and frontend

## Known gaps / next steps

1. **Alert parallel acknowledge** — concurrent PUT may create duplicate ack entries (test allows ≤2). Consider atomic `$push` with `$ne` filter in controller.
2. **Full E2E with backend** — add MongoDB service + seed + `E2E_WANTED_ID` in CI for detail page.
3. **Evidence upload** — multer integration tests with temp files.
4. **national-id ↔ backend** — wire Fayda integration test with both services running.

## Adding tests

- Only add files under `tests/`, `*.test.ts`, `e2e/`, and test config.
- Backend integration: use `tests/helpers/createTestApp.js` + `factories.js`.
- Mock external IO in `backend/tests/setup/jest.setup.js`.
