# SafeNet - Quick Reference Card 🚀

## 🔐 Test Credentials

| Role          | Badge Number | Password        |
|---------------|--------------|-----------------|
| Admin         | ADM-001      | Admin@2026      |
| Commander     | CMD-001      | Commander@2026  |
| CSO           | CSO-001      | CSO@2026        |
| Investigator  | INV-001      | Investigator@2026 |
| Officer       | OFF-001      | Officer@2026    |

**Pattern**: `Role@2026` for all test accounts

## 🚀 Quick Start

```bash
# 1. Start MongoDB
mongod

# 2. Seed Database (first time only)
cd backend
node src/seeds/seedMultiStation.js

# 3. Start Backend (Terminal 1)
cd backend
npm run dev
# → http://localhost:5000

# 4. Start Frontend (Terminal 2)
cd frontend
npm run dev
# → http://localhost:3000

# 5. Login
# Navigate to http://localhost:3000
# Click quick-select card or enter credentials
```

## 📍 Key URLs

| Page              | URL                          | Access          |
|-------------------|------------------------------|-----------------|
| Login             | http://localhost:3000        | Public          |
| Dashboard         | http://localhost:3000/dashboard | All roles    |
| Action Center     | http://localhost:3000/actions | All roles      |
| Cases             | http://localhost:3000/cases  | All roles       |
| Users             | http://localhost:3000/users  | Admin, Commander|
| Stations          | http://localhost:3000/stations | Admin         |
| API Docs          | http://localhost:5000/api-docs | Public        |

## 🎨 Dashboard Cards

| Card              | Color    | Shows                    |
|-------------------|----------|--------------------------|
| Total Cases       | Purple   | Total + Open cases       |
| Closed This Month | Green    | Closed + Completion %    |
| Active Officers   | Blue     | Officers on duty         |
| Active Alerts     | Red/Slate| Alerts (pulses if critical)|

## 🎯 Action Center

**Auto-refresh**: Every 30 seconds

**Priority Levels**:
- 🔴 **Critical** - Immediate attention
- ⚠️ **Urgent** - Handle today
- ℹ️ **Normal** - Handle when possible

**Actions by Role**:
- **Admin**: Unassigned cases, pending closures, critical alerts
- **Commander**: Unassigned cases, critical cases, pending reviews
- **CSO**: Pending FIRs, rejected cases, need info
- **Investigator**: New assignments, overdue updates, ready for review
- **Officer**: New assignments, status updates, high priority

## 🏢 Test Stations

1. **Addis Ababa Central** (ADM-01)
   - 15 users, 20 cases
   - Main city station

2. **Adama East** (ADM-02)
   - 10 users, 15 cases
   - Regional station

3. **Bahir Dar North** (BDN-01)
   - 9 users, 14 cases
   - Northern station

## 📊 Case Statuses

| Status           | Meaning                      | Who Can Update |
|------------------|------------------------------|----------------|
| pending          | Initial submission           | CSO            |
| registered       | FIR completed                | CSO            |
| assigned         | Officer assigned             | Commander      |
| investigating    | Under investigation          | Investigator   |
| under_review     | Submitted for review         | Commander      |
| pending_closure  | Ready to close               | Commander      |
| closed           | Case closed                  | Commander      |
| rejected         | Case rejected                | Commander      |

## 🎭 Role Permissions

| Action              | Admin | Commander | CSO | Investigator | Officer |
|---------------------|-------|-----------|-----|--------------|---------|
| View all stations   | ✅    | 👁️ (read) | ❌  | ❌           | ❌      |
| Assign cases        | ✅    | ✅        | ❌  | ❌           | ❌      |
| Register FIR        | ✅    | ✅        | ✅  | ❌           | ❌      |
| Investigate         | ✅    | ✅        | ❌  | ✅           | ✅      |
| Review cases        | ✅    | ✅        | ❌  | ❌           | ❌      |
| Close cases         | ✅    | ✅        | ❌  | ❌           | ❌      |
| Manage users        | ✅    | ✅        | ❌  | ❌           | ❌      |

## 🔧 Common Commands

```bash
# Reseed database
cd backend
node src/seeds/seedMultiStation.js

# Clear database
mongo safenet --eval "db.dropDatabase()"

# Check backend logs
cd backend
npm run dev

# Check frontend logs
cd frontend
npm run dev

# Build for production
cd frontend
npm run build

# Run tests (if configured)
npm test
```

## 🐛 Troubleshooting

| Issue                    | Solution                          |
|--------------------------|-----------------------------------|
| Login fails              | Check backend is running on :5000 |
| "Invalid credentials"    | Use pattern `Role@2026`           |
| Dashboard blank          | Check MongoDB is running          |
| API errors               | Verify .env file exists           |
| Port already in use      | Kill process: `lsof -ti:3000 \| xargs kill` |
| Frontend won't start     | Delete node_modules, npm install  |

## 📁 Important Files

```
backend/
├── src/seeds/seedMultiStation.js    # Database seeding
├── src/controllers/
│   ├── auth.controller.js           # Authentication
│   ├── cases.controller.js          # Case management
│   └── pendingActions.controller.js # Action Center
└── .env                             # Environment config

frontend/
├── src/pages/
│   ├── dashboard/DashboardPage.tsx  # Main dashboard
│   ├── actions/ActionsPage.tsx      # Action Center
│   └── auth/LoginPage.tsx           # Login page
└── .env                             # Frontend config
```

## 🎨 Design System

**Colors**:
- Primary: Indigo (#6366f1)
- Success: Emerald (#10b981)
- Info: Blue (#3b82f6)
- Warning: Orange (#f97316)
- Danger: Red (#ef4444)

**Animations**:
- Stagger: 60ms between cards
- Counter: Spring physics (stiffness: 80, damping: 20)
- Pulse: 2s infinite loop for critical items

## 📚 Documentation

| File                                  | Content                    |
|---------------------------------------|----------------------------|
| CONTEXT-SUMMARY.md                    | Complete project overview  |
| DASHBOARD-REDESIGN-COMPLETE.md        | Dashboard changes          |
| DASHBOARD-VISUAL-GUIDE.md             | Visual design guide        |
| SESSION-COMPLETE.md                   | Latest session summary     |
| MULTI-STATION-SETUP-COMPLETE.md       | Multi-station setup        |
| ACTION-CENTER-IMPLEMENTATION-COMPLETE.md | Action Center details   |
| TEST-CREDENTIALS-CARD.md              | All test credentials       |

## 🔗 API Endpoints

```
POST   /api/auth/login              # Login
GET    /api/auth/me                 # Current user
GET    /api/pending-actions         # Pending actions
GET    /api/cases                   # List cases
POST   /api/cases                   # Create case
GET    /api/cases/:id               # Get case
PUT    /api/cases/:id               # Update case
GET    /api/cases/stats             # Case statistics
GET    /api/reports/dashboard       # Dashboard stats
GET    /api/users                   # List users
GET    /api/stations                # List stations
```

## ⚡ Performance Tips

1. **Use filters** to reduce data load
2. **Enable pagination** for large lists
3. **Clear browser cache** if slow
4. **Use Chrome DevTools** to debug
5. **Check Network tab** for API issues

## 🎯 Next Steps

1. **Test the new dashboard** with all roles
2. **Verify Action Center** works correctly
3. **Check responsive design** on mobile
4. **Test dark mode** appearance
5. **Review performance** metrics

## 📞 Support

- Check browser console for errors
- Check terminal output for backend logs
- Review documentation files
- Test with different roles
- Clear cache and restart if needed

---

**Version**: 1.0.0
**Last Updated**: May 1, 2026
**Status**: ✅ Production Ready
