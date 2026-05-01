# Multi-Station Seed Setup

## Overview
This seed script creates a comprehensive multi-station setup with users for each role at each station and assigns cases appropriately.

## What Gets Created

### 3 Stations
1. **Adama Central Police Station** (ADM-01) - Central District
2. **Adama East Police Station** (ADM-02) - East District  
3. **Adama West Police Station** (ADM-03) - West District

### Users Per Station
Each station gets:
- **1 Commander** - Station-level authority
- **2 CSOs** - Customer Service Officers
- **3 Investigators** - Case investigators
- **5 Officers** - Field officers

Plus:
- **1 City-wide Admin** - Full system access

**Total: 34 users** (33 station-specific + 1 admin)

### Cases
- **15-20 cases per station** with various statuses
- Cases assigned to appropriate officers/investigators
- Realistic distribution across crime types and priorities
- **Total: ~50 cases**

### Criminal Records
- **10 criminal records** with various wanted statuses

## How to Run

### 1. Start MongoDB
```bash
# Make sure MongoDB is running
sudo systemctl start mongod
# or
mongod --dbpath /path/to/data
```

### 2. Run the Seed Script
```bash
cd backend
npm run seed:multi
```

### 3. Verify
The script will output:
- Number of stations, users, and cases created
- Test credentials for each role at each station
- Case distribution by station

## Test Credentials

### City-wide Admin
```
Badge: ADM-001
Password: Admin@2026
Access: All stations, all cases
```

### Central Station (ADM-01)
```
Commander:     CMD-01      / Commander@2026
CSO:           CSO-01-01   / CSO@2026
Investigator:  INV-01-01   / Investigator@2026
Officer:       OFF-01-01   / Officer@2026
```

### East Station (ADM-02)
```
Commander:     CMD-02      / Commander@2026
CSO:           CSO-02-01   / CSO@2026
Investigator:  INV-02-01   / Investigator@2026
Officer:       OFF-02-01   / Officer@2026
```

### West Station (ADM-03)
```
Commander:     CMD-03      / Commander@2026
CSO:           CSO-03-01   / CSO@2026
Investigator:  INV-03-01   / Investigator@2026
Officer:       OFF-03-01   / Officer@2026
```

## Password Pattern
All passwords follow the pattern: `Role@2026`
- Admin@2026
- Commander@2026
- CSO@2026
- Investigator@2026
- Officer@2026

## Role Scope Verification

After seeding, you can verify the station-specific access:

### Commander (Station-Specific)
1. Login as `CMD-01` (Central Station Commander)
2. Should see only Central Station cases
3. Cannot see East or West station cases
4. Can assign officers from Central Station only

### Admin (City-Wide)
1. Login as `ADM-001`
2. Should see ALL cases from ALL stations
3. Can assign officers from any station
4. Full system access

### CSO (Station-Specific)
1. Login as `CSO-01-01` (Central Station)
2. Should see only Central Station cases
3. Can create FIRs for Central Station

### Investigator (Station-Specific + Assignment)
1. Login as `INV-01-01` (Central Station)
2. Should see only assigned cases
3. Cases must be from Central Station

### Officer (Station-Specific + Assignment)
1. Login as `OFF-01-01` (Central Station)
2. Should see only assigned cases
3. Cases must be from Central Station

## Frontend Login Page

The login page has been updated with:

### Quick Test Login Dropdown
- Select station and role from dropdown
- Auto-fills credentials
- Click "Fill Credentials" button

### Quick Fill Buttons (Collapsible)
- Organized by station
- One-click credential fill
- Shows all available test accounts

## Database Structure

```
safenet (database)
├── stations (3 documents)
│   ├── ADM-01 (Central)
│   ├── ADM-02 (East)
│   └── ADM-03 (West)
│
├── users (34 documents)
│   ├── 1 admin (city-wide)
│   ├── 3 commanders (1 per station)
│   ├── 6 CSOs (2 per station)
│   ├── 9 investigators (3 per station)
│   └── 15 officers (5 per station)
│
├── cases (~50 documents)
│   ├── ~17 cases for Central Station
│   ├── ~17 cases for East Station
│   └── ~16 cases for West Station
│
└── criminal_records (10 documents)
```

## Testing Scenarios

### Scenario 1: Commander Station Isolation
1. Login as `CMD-01` (Central)
2. Go to Cases page
3. Verify you only see Central Station cases
4. Try to access a case from East Station (should fail)

### Scenario 2: Commander Assignment
1. Login as `CMD-01` (Central)
2. Go to Commander Dashboard (`/commander/assignments`)
3. Select an unassigned case from Central Station
4. View AI suggestions (should only show Central Station officers)
5. Assign an officer
6. Verify assignment successful

### Scenario 3: Admin Cross-Station Access
1. Login as `ADM-001`
2. Go to Cases page
3. Verify you see cases from ALL stations
4. Filter by station using dropdown
5. Can assign officers from any station

### Scenario 4: Officer Assignment Restriction
1. Login as `OFF-01-01` (Central)
2. Go to Cases page
3. Should only see cases assigned to you
4. Cannot see other officers' cases
5. Cannot see cases from other stations

## Troubleshooting

### MongoDB Connection Error
```
Error: connect ECONNREFUSED 127.0.0.1:27017
```
**Solution:** Start MongoDB service
```bash
sudo systemctl start mongod
```

### Duplicate Key Error
```
Error: E11000 duplicate key error
```
**Solution:** Database already has data. Clear it first:
```bash
# In MongoDB shell
use safenet
db.dropDatabase()
```
Then run seed again.

### Permission Denied
```
Error: Permission denied
```
**Solution:** Check MongoDB permissions or run with appropriate user.

## Clean Database (Optional)

To start fresh:

```bash
# Option 1: Drop database in MongoDB shell
mongosh
use safenet
db.dropDatabase()
exit

# Option 2: The seed script automatically clears data
npm run seed:multi
```

## Next Steps

After seeding:

1. **Start Backend**
   ```bash
   npm run dev
   ```

2. **Start Frontend**
   ```bash
   cd ../frontend
   npm run dev
   ```

3. **Test Login**
   - Go to http://localhost:5173
   - Use quick test login dropdown
   - Try different roles and stations

4. **Verify Station Isolation**
   - Login as different commanders
   - Verify each sees only their station's cases

5. **Test Assignment Workflow**
   - Login as commander
   - Go to `/commander/assignments`
   - Assign cases to officers

## Files Modified

### Backend
- `backend/src/seeds/seedMultiStation.js` - New comprehensive seed script
- `backend/package.json` - Added `seed:multi` script
- `backend/src/controllers/cases.controller.js` - Commander remains station-specific

### Frontend
- `frontend/src/pages/auth/LoginPage.tsx` - Updated with multi-station test credentials

## Summary

✅ **3 stations** with complete staff
✅ **34 users** across all roles
✅ **~50 cases** distributed across stations
✅ **Station-specific access** for commanders
✅ **City-wide access** for admin
✅ **Updated login page** with quick-select
✅ **Ready for testing** and defense demo

---

**Last Updated:** 2026-05-01
**Version:** 1.0 - Multi-Station Setup
**Status:** ✅ Ready to Seed
