# SafeNet System Quick Reference

Operational overview for demos, onboarding, and stakeholder walkthroughs.

## Elevator pitch (30 seconds)

SafeNet Adama UPIIS transforms paper-based police operations into a modern,
real-time, AI-augmented digital ecosystem. The system reduces bottlenecks through
**distributed workflows** and **intelligent automation**, while maintaining full
audit trails and role-based security.

---

## Key statistics

| Metric | Value | Impact |
|--------|-------|--------|
| **Microservices** | 3 | Backend, Frontend, ML Service |
| **User Roles** | 6 | Public, CSO, Officer, Investigator, Admin, Commander |
| **API Modules** | 13 | Complete REST API coverage |
| **Data Models** | 11 | MongoDB collections |
| **ML Algorithms** | 3 | K-Means, DBSCAN, Random Forest |
| **Assignment Factors** | 4 | Workload, Expertise, Performance, Proximity |
| **Max Assignment Score** | 150 | AI-powered officer ranking |

---

## Core workflow

```
1. Citizen Report (Public Portal)
   ↓
2. CSO Verification & FIR Creation
   ↓
3. Commander Dashboard
   - View unassigned cases
   - AI suggests top 5 officers
   - Scores: 0-150 points
   - One-click assignment
   ↓
4. Investigation (Officers + Investigator)
   ↓
5. Commander Approval & Closure
```

---

## AI assignment algorithm

### Scoring breakdown (0-150 points)

```
Workload (50%):     0-50 points
Expertise (30%):    0-30 points
Performance (10%):  0-10 points
Proximity (10%):    0-10 points
```

---

## FAQ

### Why distributed assignment instead of centralized admin?

Commanders have domain expertise and real-time visibility at each station.
AI suggestions support data-driven decisions while keeping humans in control.

### How accurate is the AI scoring?

Four weighted factors use historical case data. Commanders can override any
suggestion; the system tracks outcomes for continuous improvement.

### What if the ML service fails?

Core case management continues. Commanders assign officers manually when ML
is unavailable — fault isolation by design.

### How is data privacy handled?

JWT authentication, RBAC, field-level filtering, audit logs, and bcrypt password
hashing. Sensitive fields are never returned in API responses.

---

## Demo flow (5 minutes)

1. Login as Commander (`CMD-001` / `Commander@2026`)
2. Open Case Assignments — review station workload
3. Select an unassigned case
4. Review AI officer suggestions and scoring
5. Assign top officer — verify real-time status update
6. Show audit log entry

Full credentials: [TEST-CREDENTIALS-CARD.md](../testing/TEST-CREDENTIALS-CARD.md)

---

## Service URLs (local)

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend | http://localhost:5000 |
| ML service | http://localhost:5001 |

**Last updated:** 2026-05-01
