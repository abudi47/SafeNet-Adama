# Interactive API testing (FastAPI-style Swagger)

Use the built-in **Swagger UI** to call endpoints from the browser — same idea as Python FastAPI’s `/docs`.

You do **not** need FastAPI or a separate tool; the Node services ship Swagger UI with **Try it out**.

## SafeNet backend (main API)

| URL | Purpose |
|-----|---------|
| **http://localhost:5000/docs** | Swagger UI — test endpoints here |
| http://localhost:5000/redoc | ReDoc (read-only, nicer layout) |
| http://localhost:5000/openapi.json | OpenAPI 3 JSON |

```bash
cd backend && npm run dev
```

### Quick test flow (like FastAPI)

1. Open **http://localhost:5000/docs**
2. Expand **Auth** → `POST /api/auth/login` → **Try it out**
3. Body (pre-filled examples):

```json
{
  "badgeNumber": "ADM-001",
  "password": "Admin@2026"
}
```

4. **Execute** → copy `data.token` from the response
5. Click **Authorize** (top right) → enter: `Bearer <paste-token>` → **Authorize**
6. Try any protected route (e.g. `GET /api/cases`) → **Try it out** → **Execute**

The token is saved in the browser (`persistAuthorization`) until you clear it.

### Tips

- **Filter** — use the search box at the top of Swagger UI
- **Multipart** — public report with photos: use `multipart/form-data` on `POST /api/public/report`
- **Rate limits** — login is limited; docs paths (`/docs`, `/openapi.json`) are **not** rate-limited
- Static export: `cd backend && npm run swagger:export` → `docs/api/openapi.json`

---

## National ID service

| URL | Purpose |
|-----|---------|
| **http://localhost:6010/docs** | Swagger UI |
| http://localhost:6010/redoc | ReDoc |
| http://localhost:6010/openapi.json | OpenAPI JSON |

```bash
cd national-id-service && npm install && npm run dev
```

### Authorize with API key

1. Open **http://localhost:6010/docs**
2. Click **Authorize**
3. **apiKeyAuth** → Value = your `API_KEY` from `national-id-service/.env` (not the header name — Swagger sends `X-API-Key` for you)
4. Try `GET /api/citizens/search?q=Abebe` → **Execute**

---

## Comparison with FastAPI

| FastAPI (Python) | SafeNet (Express) |
|------------------|-------------------|
| `/docs` | `/docs` |
| `/redoc` | `/redoc` |
| `/openapi.json` | `/openapi.json` |
| Try it out | Try it out (enabled) |
| Bearer auth | **Authorize** → `Bearer <jwt>` |
| API key header | NID: **Authorize** → `X-API-Key` |

---

## Other tools

- **Postman / Insomnia** — import `docs/api/openapi.json`
- **Insomnia collection** — `backend/insomnia-collection.json`
- Demo logins — [TEST-CREDENTIALS-CARD.md](../testing/TEST-CREDENTIALS-CARD.md)

## Maintaining docs

Route changes: add `@swagger` JSDoc above handlers in `backend/src/routes/*.js`, then `npm run swagger:export`.
