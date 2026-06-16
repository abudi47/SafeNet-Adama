# SafeNet API — Insomnia collections

## Import

1. Open [Insomnia](https://insomnia.rest/) → **Application** → **Import/Export** → **Import Data**
2. Choose one of:
   - **`insomnia.json`** — full bundle (backend + national-id workspaces)
   - **`../../backend/insomnia-collection.json`** — backend API only
   - **`insomnia-national-id.json`** — National ID service only

## Environments

### SafeNet UPIIS API (`base_url`)

| Variable | Example |
|----------|---------|
| `base_url` | `http://localhost:5000/api` |
| `token` | Paste JWT after **Login** |
| `case_id` | MongoDB case `_id` |
| `alert_id` | MongoDB alert `_id` |
| `station_id` | MongoDB station `_id` |
| `record_id` | Criminal record `_id` (wanted/missing detail) |
| `case_number` | e.g. `FIR-2026-0001` for public track |

**Seed logins** (after `npm run seed` in `backend/`):

| Role | Badge | Password |
|------|-------|----------|
| Admin | `ADM-001` | `Admin@2026` |
| Commander | `CMD-01` | `Commander@2026` |
| CSO | `CSO-01-01` | `CSO@2026` |
| Investigator | `INV-01-01` | `Investigator@2026` |
| Officer | `OFF-01-01` | `Officer@2026` |

### National ID Service

| Variable | Example |
|----------|---------|
| `api_url` | `http://127.0.0.1:6010/api` |
| `api_key` | Same as `API_KEY` in `national-id-service/.env` |

## OpenAPI

Machine-readable spec: [openapi.json](./openapi.json) (Swagger from backend).
