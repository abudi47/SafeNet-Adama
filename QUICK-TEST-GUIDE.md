# Quick Test Guide 🚀

## System Status
- ✅ Backend: Running on http://localhost:5000
- ✅ Frontend: Running on http://localhost:3001
- ✅ Database: Seeded with 3 stations, 34 users, 51 cases

## Quick Test Credentials

### 🔴 Admin (City-wide Access)
```
Badge: ADM-001
Password: Admin@2026
Can Access: ALL stations, ALL cases
```

### 🟢 Central Station (ADM-01)
```
Commander:     CMD-01      / Commander@2026  → All Central cases
CSO:           CSO-01-01   / CSO@2026        → All Central cases
Investigator:  INV-01-01   / Investigator@2026 → Assigned cases only
Officer:       OFF-01-01   / Officer@2026    → Assigned cases only
```

### 🔵 East Station (ADM-02)
```
Commander:     CMD-02      / Commander@2026  → All East cases
CSO:           CSO-02-01   / CSO@2026        → All East cases
Investigator:  INV-02-01   / Investigator@2026 → Assigned cases only
Officer:       OFF-02-01   / Officer@2026    → Assigned cases only
```

### 🟡 West Station (ADM-03)
```
Commander:     CMD-03      / Commander@2026  → All West cases
CSO:           CSO-03-01   / CSO@2026        → All West cases
Investigator:  INV-03-01   / Investigator@2026 → Assigned cases only
Officer:       OFF-03-01   / Officer@2026    → Assigned cases only
```

## 5-Minute Test Scenarios

### Scenario 1: Station Isolation (2 min)
1. Login as `CMD-01` / `Commander@2026`
2. Go to Cases → Should see **16 cases** (Central only)
3. Logout
4. Login as `CMD-02` / `Commander@2026`
5. Go to Cases → Should see **15 cases** (East only)
6. **Result**: ✅ Commanders see only their station's cases

### Scenario 2: Admin Cross-Station Access (1 min)
1. Login as `ADM-001` / `Admin@2026`
2. Go to Cases → Should see **51 cases** (all stations)
3. Use station filter dropdown → Can filter by station
4. **Result**: ✅ Admin sees all cases from all stations

### Scenario 3: Commander Assignment (2 min)
1. Login as `CMD-01` / `Commander@2026`
2. Go to Commander Dashboard (`/commander/assignments`)
3. Select an unassigned case
4. View AI suggestions → Should show only Central Station officers
5. Assign an officer
6. **Result**: ✅ Assignment successful, officer notified

### Scenario 4: Officer Restricted Access (1 min)
1. Login as `OFF-01-01` / `Officer@2026`
2. Go to Cases → Should see only **assigned cases**
3. Try to view unassigned case → Should be denied
4. **Result**: ✅ Officers see only their assigned cases

### Scenario 5: CSO Case Registration (1 min)
1. Login as `CSO-01-01` / `CSO@2026`
2. Go to Cases → Click "Register New Case"
3. Fill in details and submit
4. **Result**: ✅ Case automatically assigned to Central Station

## Case Distribution

| Station | Total Cases | Status Breakdown |
|---------|-------------|------------------|
| **Central (ADM-01)** | 16 | Pending: 2, Registered: 1, Assigned: 3, Investigating: 2, Under Review: 3, Pending Closure: 3, Closed: 2 |
| **East (ADM-02)** | 15 | Registered: 1, Assigned: 1, Investigating: 6, Under Review: 3, Pending Closure: 3, Closed: 1 |
| **West (ADM-03)** | 20 | Pending: 2, Registered: 4, Assigned: 6, Investigating: 4, Under Review: 2, Pending Closure: 1, Closed: 1 |
| **TOTAL** | **51** | Various statuses across all stations |

## Role Access Matrix

| Role | Scope | Cases Visible | Can Assign | Can Create FIR |
|------|-------|---------------|------------|----------------|
| **Admin** | City-wide | All cases (51) | ✅ Any station | ✅ |
| **Commander** | Station | Station cases only | ✅ Own station | ✅ |
| **CSO** | Station | Station cases only | ❌ | ✅ |
| **Investigator** | Station + Assignment | Assigned cases only | ❌ | ❌ |
| **Officer** | Station + Assignment | Assigned cases only | ❌ | ❌ |

## Key URLs

- **Login**: http://localhost:3001/login
- **Dashboard**: http://localhost:3001/dashboard
- **Cases**: http://localhost:3001/cases
- **Commander Dashboard**: http://localhost:3001/commander/assignments
- **API Docs**: http://localhost:5000/api-docs

## Quick Commands

### Re-seed Database
```bash
cd backend
npm run seed:multi
```

### Restart Backend
```bash
cd backend
npm run dev
```

### Restart Frontend
```bash
cd frontend
npm run dev
```

### Check Server Health
```bash
curl http://localhost:5000/api/health
```

## Expected Behavior

### ✅ What Should Work
- Login with any test credential
- Station-specific case visibility
- Commander assignment workflow
- AI-powered assignment suggestions
- Real-time notifications
- Case status transitions
- Audit logging

### ❌ What Should Be Blocked
- Commander accessing other station's cases
- Officer viewing unassigned cases
- CSO assigning cases
- Investigator creating FIRs
- Cross-station case assignment (for commanders)

## Defense Demo Flow

1. **Show Login System** (30 sec)
   - Demonstrate quick-select dropdown
   - Show station-organized credentials

2. **Demonstrate Station Isolation** (1 min)
   - Login as CMD-01 → Show 16 Central cases
   - Login as CMD-02 → Show 15 East cases
   - Highlight access control

3. **Show Assignment Workflow** (1 min)
   - Login as commander
   - Show AI suggestions
   - Assign case to officer

4. **Demonstrate Admin Access** (30 sec)
   - Login as admin
   - Show all 51 cases
   - Filter by station

5. **Highlight Security** (30 sec)
   - Role-based access control
   - Station isolation
   - Audit logging

**Total Demo Time**: ~3-4 minutes

---

**Status**: ✅ Ready for Testing  
**Last Updated**: May 1, 2026  
**Seed Status**: Complete  
**Servers**: Running  
