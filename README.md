# SafeNet Adama UPIIS

Urban Police Integrated Information System for Adama — case management, patrols, alerts, criminal records, and ML-assisted assignment.

## Documentation

All project documentation lives under **[docs/](./docs/)**:

- **[docs/README.md](./docs/README.md)** — documentation hub and folder guide
- **[docs/INDEX.md](./docs/INDEX.md)** — detailed file index

## Quick start

```bash
# Backend
cd backend && npm install && npm run dev

# Frontend
cd frontend && npm install && npm run dev

# ML service (optional)
cd ml-service && pip install -r requirements.txt && python app.py
```

See [docs/guides/COMPLETE-SYSTEM-GUIDE.md](./docs/guides/COMPLETE-SYSTEM-GUIDE.md) for full setup and [docs/testing/TEST-CREDENTIALS-CARD.md](./docs/testing/TEST-CREDENTIALS-CARD.md) for demo logins.

## Repository layout

| Path | Description |
|------|-------------|
| `backend/` | Node.js API |
| `frontend/` | React + TypeScript web app |
| `mobile/` | React Native mobile app |
| `ml-service/` | Python ML / assignment service |
| `docs/` | Organized documentation |
