# 🔐 Test Credentials Quick Reference Card

## 🌐 System URLs
- **Frontend**: http://localhost:3001
- **Backend**: http://localhost:5000
- **Login**: http://localhost:3001/login

---

## 🔴 ADMIN (City-wide Access)
```
Badge:    ADM-001
Password: Admin@2026
Access:   ALL 51 cases from ALL stations
```

---

## 🟢 CENTRAL STATION (ADM-01) - 16 Cases

### Commander (Full Station Access)
```
Badge:    CMD-01
Password: Commander@2026
Access:   All 16 Central Station cases
```

### CSO (Station Cases)
```
Badge:    CSO-01-01
Password: CSO@2026
Access:   All 16 Central Station cases
```

### Investigator (Assigned Only)
```
Badge:    INV-01-01
Password: Investigator@2026
Access:   Only assigned cases
```

### Officer (Assigned Only)
```
Badge:    OFF-01-01
Password: Officer@2026
Access:   Only assigned cases
```

---

## 🔵 EAST STATION (ADM-02) - 15 Cases

### Commander (Full Station Access)
```
Badge:    CMD-02
Password: Commander@2026
Access:   All 15 East Station cases
```

### CSO (Station Cases)
```
Badge:    CSO-02-01
Password: CSO@2026
Access:   All 15 East Station cases
```

### Investigator (Assigned Only)
```
Badge:    INV-02-01
Password: Investigator@2026
Access:   Only assigned cases
```

### Officer (Assigned Only)
```
Badge:    OFF-02-01
Password: Officer@2026
Access:   Only assigned cases
```

---

## 🟡 WEST STATION (ADM-03) - 20 Cases

### Commander (Full Station Access)
```
Badge:    CMD-03
Password: Commander@2026
Access:   All 20 West Station cases
```

### CSO (Station Cases)
```
Badge:    CSO-03-01
Password: CSO@2026
Access:   All 20 West Station cases
```

### Investigator (Assigned Only)
```
Badge:    INV-03-01
Password: Investigator@2026
Access:   Only assigned cases
```

### Officer (Assigned Only)
```
Badge:    OFF-03-01
Password: Officer@2026
Access:   Only assigned cases
```

---

## 📊 Quick Stats

| Station | Cases | Commander | CSOs | Investigators | Officers |
|---------|-------|-----------|------|---------------|----------|
| Central | 16    | 1         | 2    | 3             | 5        |
| East    | 15    | 1         | 2    | 3             | 5        |
| West    | 20    | 1         | 2    | 3             | 5        |
| **Total** | **51** | **3** | **6** | **9** | **15** |

**Plus**: 1 City-wide Admin = **34 Total Users**

---

## 🎯 Quick Test Scenarios

### Test 1: Station Isolation (30 sec)
1. Login: `CMD-01` / `Commander@2026`
2. Check: Should see **16 cases** (Central only)
3. ✅ Pass: Cannot see East/West cases

### Test 2: Admin Access (30 sec)
1. Login: `ADM-001` / `Admin@2026`
2. Check: Should see **51 cases** (all stations)
3. ✅ Pass: Can filter by any station

### Test 3: Officer Restriction (30 sec)
1. Login: `OFF-01-01` / `Officer@2026`
2. Check: Should see **only assigned cases**
3. ✅ Pass: Cannot see unassigned cases

---

## 🔑 Password Pattern
All passwords follow: `Role@2026`

- Admin@2026
- Commander@2026
- CSO@2026
- Investigator@2026
- Officer@2026

---

## 🚀 Quick Commands

### Re-seed Database
```bash
cd backend && npm run seed:multi
```

### Start Servers
```bash
# Backend
cd backend && npm run dev

# Frontend
cd frontend && npm run dev
```

---

## ✅ System Status
- Database: ✅ Seeded
- Backend: ✅ Running (port 5000)
- Frontend: ✅ Running (port 3001)
- Test Data: ✅ Loaded (51 cases, 34 users)

---

**Print this card for quick reference during testing!**
