# SafeNet Adama — Web Frontend

React + TypeScript + Vite web application for the Urban Police Integrated
Information System (UPIIS). Role-based dashboards, public crime reporting,
real-time alerts, and hotspot mapping.

## Stack

- React 19, TypeScript, Vite
- Tailwind CSS, Radix UI, shadcn-style components
- React Router, Context API, Socket.io client
- Leaflet maps, Recharts, i18next

## Development

```bash
npm install
npm run dev          # http://localhost:3000 (see vite.config)
npm run build
npm run test
npm run test:e2e     # Playwright (requires backend)
```

## Configuration

- `VITE_API_URL` — backend API base URL (defaults to `/api` with dev proxy)
- See root [README.md](../README.md) and [docs/](../docs/) for full system setup

## License

MIT — see [LICENSE](../LICENSE) and [IP_OWNERSHIP.md](../IP_OWNERSHIP.md).
