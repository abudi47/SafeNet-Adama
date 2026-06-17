# SafeNet Adama UPIIS — Documentation

Welcome to the **SafeNet Adama Urban Police Integrated Information System (UPIIS)** documentation hub.

## Folder structure

| Folder | Contents |
|--------|----------|
| [architecture/](./architecture/) | System design, services, codebase analysis, assignment optimization |
| [guides/](./guides/) | User guides, roles, case workflow, quick reference, setup |
| [workflows/](./workflows/) | Distributed workflow, action center, UAT scenarios |
| [api/](./api/) | REST API specifications, OpenAPI/Swagger |
| [frontend/](./frontend/) | UI redesign, dashboard, theme, and visual updates |
| [performance/](./performance/) | Performance tuning, checklists, before/after |
| [testing/](./testing/) | Test credentials, quick test guides |
<<<<<<< HEAD
| [defense/](./defense/) | Defense presentation quick reference |
| [visualizations/](./visualizations/) | Interactive HTML (**how the system works**, database schema, workflows) |
=======
| [visualizations/](./visualizations/) | Interactive HTML presentations and diagrams |
>>>>>>> 33f92aaaba5e32f3cd10c398b94c62f3264ba771
| [changelogs/](./changelogs/) | Implementation completion and fix summaries |
| [meta/](./meta/) | Documentation maintenance, context, project notes |
| [project-reports/](./project-reports/) | Progress report HTML files |

See [INDEX.md](./INDEX.md) for a detailed file-by-file index.

## Start here

### New to the project
1. [guides/COMPLETE-SYSTEM-GUIDE.md](./guides/COMPLETE-SYSTEM-GUIDE.md) — full system overview
2. [guides/ROLES-QUICK-REFERENCE.md](./guides/ROLES-QUICK-REFERENCE.md) — role capabilities
3. [guides/ML-SERVICE-ROLE-GUIDE.md](./guides/ML-SERVICE-ROLE-GUIDE.md) — ML service usage by role and scenario
4. [architecture/00-System-Overview.md](./architecture/00-System-Overview.md) — high-level architecture

### Developers
1. [architecture/SERVICES-ARCHITECTURE.md](./architecture/SERVICES-ARCHITECTURE.md) — backend, frontend, ML services
2. [api/SWAGGER-API.md](./api/SWAGGER-API.md) — interactive Swagger UI (`/api-docs`) and OpenAPI export
3. [api/](./api/) — API module specifications (markdown)
4. [architecture/codebase-analysis.md](./architecture/codebase-analysis.md) — code structure

<<<<<<< HEAD
### Defense / presentation
1. [visualizations/how-our-system-works.html](./visualizations/how-our-system-works.html) — complete system visualization (architecture, APIs, flows)
2. [visualizations/database-schema.html](./visualizations/database-schema.html) — MongoDB ER-style schema (13 collections + NID service)
3. [visualizations/safenet-overall.html](./visualizations/safenet-overall.html) — main interactive presentation
4. [visualizations/ml-service-role-scenarios.html](./visualizations/ml-service-role-scenarios.html) — ML service roles & scenarios
5. [defense/DEFENSE-QUICK-REFERENCE.md](./defense/DEFENSE-QUICK-REFERENCE.md) — print-friendly quick reference
6. [testing/TEST-CREDENTIALS-CARD.md](./testing/TEST-CREDENTIALS-CARD.md) — demo login credentials
=======
### Demo & stakeholder walkthrough
1. [visualizations/safenet-overall.html](./visualizations/safenet-overall.html) — main interactive system overview
2. [visualizations/ml-service-role-scenarios.html](./visualizations/ml-service-role-scenarios.html) — ML service roles & scenarios
3. [guides/SYSTEM-QUICK-REFERENCE.md](./guides/SYSTEM-QUICK-REFERENCE.md) — print-friendly quick reference
4. [testing/TEST-CREDENTIALS-CARD.md](./testing/TEST-CREDENTIALS-CARD.md) — demo login credentials
>>>>>>> 33f92aaaba5e32f3cd10c398b94c62f3264ba771

### Case workflow
1. [guides/CASE-WORKFLOW.md](./guides/CASE-WORKFLOW.md) — short lifecycle overview
2. [guides/ROLE-WORKFLOWS.md](./guides/ROLE-WORKFLOWS.md) — per-role transitions
3. [workflows/UPDATED-WORKFLOW.md](./workflows/UPDATED-WORKFLOW.md) — distributed assignment workflow

## Service READMEs

- Backend: [../backend/README.md](../backend/README.md) (if present) — see `backend/MULTI-STATION-SEED-README.md`
- Frontend: [../frontend/README.md](../frontend/README.md)
- Mobile: [../mobile/README.md](../mobile/README.md)
- ML service: [../ml-service/README.md](../ml-service/README.md)
