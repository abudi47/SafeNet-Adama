# Docker — SafeNet Adama UPIIS

Run the full stack locally with Docker Compose: MongoDB, backend API, ML service,
national ID service, and the web frontend (nginx + React build).

## Prerequisites

- Docker Engine 24+ and Docker Compose v2
- ~4 GB free disk for images

## Quick start

```bash
cp .env.docker.example .env
# Edit .env — at minimum set JWT_SECRET to a long random string

docker compose up --build -d
```

| Service | URL |
|---------|-----|
| Web app | http://localhost:3000 |
| Backend API | http://localhost:5000 |
| Swagger | http://localhost:5000/api-docs |
| ML service | http://localhost:5001/api/ml/health |
| National ID | http://localhost:6010 |

## Seed demo data (first run)

```bash
docker compose exec backend npm run seed
# Or multi-station dataset:
docker compose exec backend npm run seed:multi
```

Demo logins: [docs/testing/TEST-CREDENTIALS-CARD.md](docs/testing/TEST-CREDENTIALS-CARD.md)
(default password pattern `Role@2026`, e.g. `Admin@2026`). Seeding and Quick Fill need
`DEMO_MODE=true` in `.env`; the example file sets it. Use it for local review only.

## Useful commands

```bash
docker compose ps
docker compose logs -f backend
docker compose down          # stop containers
docker compose down -v       # stop and remove MongoDB volume
```

## Architecture

```text
Browser → frontend:80 (nginx)
            ├─ /api/*      → backend:5000
            └─ /socket.io  → backend:5000
backend → mongo, ml-service:5001, national-id-service:6010
ml-service → mongo (same DB name as backend)
national-id-service → mongo (separate DB: safenet_national_id)
```

## Production notes

- Change `JWT_SECRET` and `NATIONAL_ID_SERVICE_KEY` in `.env`.
- Set real Cloudinary credentials if using evidence uploads.
- For cloud deploy, see `render.yaml` (Render) or build individual service Dockerfiles.

## Package for submission / offline review

```bash
./scripts/package-submission.sh
```

Creates `SafeNet-Adama-submission.zip` in the repo root (source + `.git`, no `node_modules`).

### Silver upload

| Field | Value |
|-------|--------|
| Archive | `SafeNet-Adama-submission.zip` (regenerate after changes) |
| Dockerfile | **`Dockerfile`** at repo root (not `backend/Dockerfile`) |
| Primary language | JavaScript or TypeScript |

The root `Dockerfile` copies from `backend/` because Silver builds with the extracted
archive root as context. `backend/Dockerfile` is only for `docker compose build backend`.
