# SafeNet Adama UPIIS — Documentation Index

Welcome to the **SafeNet Adama Urban Police Integrated Information System (UPIIS)** documentation.

## 📚 Documentation Files

### 1. **COMPLETE-SYSTEM-GUIDE.md** 
**Comprehensive system documentation covering everything**

This is the **main documentation file** that covers:
- ✅ Complete system overview
- ✅ What SafeNet is and what it does
- ✅ All 6 user roles with detailed responsibilities
- ✅ Backend service architecture
- ✅ Frontend application structure
- ✅ ML service capabilities
- ✅ Technology stack
- ✅ Getting started guide

**Read this first** for a complete understanding of the system.

📄 [View Complete System Guide](./COMPLETE-SYSTEM-GUIDE.md)

---

### 2. **ROLES-QUICK-REFERENCE.md**
**Quick reference guide for all user roles**

Perfect for:
- ✅ Understanding what each role can do
- ✅ Quick capability lookup
- ✅ Role comparison matrix
- ✅ Typical workflows by role
- ✅ Training recommendations

**Use this** when you need to quickly check role permissions or capabilities.

📄 [View Roles Quick Reference](./ROLES-QUICK-REFERENCE.md)

---

### 3. **SERVICES-ARCHITECTURE.md**
**Deep dive into the three microservices**

Technical documentation covering:
- ✅ Backend service (Node.js + Express)
- ✅ Frontend service (React + TypeScript)
- ✅ ML service (Python + Flask)
- ✅ API endpoints
- ✅ Directory structures
- ✅ Service communication
- ✅ Deployment strategies

**Use this** for development, deployment, and technical understanding.

📄 [View Services Architecture](./SERVICES-ARCHITECTURE.md)

---

### 4. **00-System-Overview.md**
**High-level system architecture overview**

Visual documentation with:
- ✅ System architecture diagrams
- ✅ Data model relationships
- ✅ Workflow diagrams
- ✅ Security architecture
- ✅ Tech stack summary

**Use this** for presentations and high-level understanding.

📄 [View System Overview](./00-System-Overview.md)

---

## 🎯 Quick Navigation

### For New Users
1. Start with [COMPLETE-SYSTEM-GUIDE.md](./COMPLETE-SYSTEM-GUIDE.md) - Read the "What is SafeNet?" section
2. Then read your specific role section in [ROLES-QUICK-REFERENCE.md](./ROLES-QUICK-REFERENCE.md)
3. Review [00-System-Overview.md](./00-System-Overview.md) for visual understanding

### For Developers
1. Read [SERVICES-ARCHITECTURE.md](./SERVICES-ARCHITECTURE.md) - Understand the three services
2. Review [COMPLETE-SYSTEM-GUIDE.md](./COMPLETE-SYSTEM-GUIDE.md) - Backend, Frontend, ML sections
3. Check API documentation at `http://localhost:5000/api-docs`

### For Administrators
1. Read [ROLES-QUICK-REFERENCE.md](./ROLES-QUICK-REFERENCE.md) - Understand all roles
2. Review [COMPLETE-SYSTEM-GUIDE.md](./COMPLETE-SYSTEM-GUIDE.md) - Administrator section
3. Check [00-System-Overview.md](./00-System-Overview.md) - Security architecture

### For Commanders
1. Read [COMPLETE-SYSTEM-GUIDE.md](./COMPLETE-SYSTEM-GUIDE.md) - Commander section
2. Review [00-System-Overview.md](./00-System-Overview.md) - Core workflow
3. Check [ROLES-QUICK-REFERENCE.md](./ROLES-QUICK-REFERENCE.md) - Role comparison

---

## 📖 Additional Documentation

### API Plans
Detailed API specifications for each module:
- [01-Auth-API.md](./api-plans/01-Auth-API.md) - Authentication & Authorization
- [02-Users-API.md](./api-plans/02-Users-API.md) - User Management
- [03-Stations-API.md](./api-plans/03-Stations-API.md) - Station Management
- [04-Cases-API.md](./api-plans/04-Cases-API.md) - Case Management
- [05-CriminalRecords-API.md](./api-plans/05-CriminalRecords-API.md) - Criminal Records
- [06-Evidence-API.md](./api-plans/06-Evidence-API.md) - Evidence Management
- [07-Alerts-API.md](./api-plans/07-Alerts-API.md) - Alerts & Notifications
- [08-Patrols-API.md](./api-plans/08-Patrols-API.md) - Patrol Logs
- [09-Hotspots-API.md](./api-plans/09-Hotspots-API.md) - Hotspots & ML
- [10-Reports-API.md](./api-plans/10-Reports-API.md) - Reports
- [11-Persons-API.md](./api-plans/11-Persons-API.md) - Persons
- [12-AuditLogs-API.md](./api-plans/12-AuditLogs-API.md) - Audit Logs
- [13-Public-API.md](./api-plans/13-Public-API.md) - Public Portal

---

## 🚀 Quick Start

### 1. System Requirements
- Node.js 18+
- Python 3.8+
- MongoDB 6.0+
- npm or yarn

### 2. Installation
```bash
# Clone repository
git clone <repository-url>
cd safenet-upiis

# Setup Backend
cd backend
npm install
cp .env.example .env
npm run seed
npm run dev

# Setup Frontend (new terminal)
cd frontend
npm install
cp .env.example .env
npm run dev

# Setup ML Service (new terminal)
cd ml-service
pip install -r requirements.txt
cp .env.example .env
python app.py
```

### 3. Access
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:5000
- **API Docs**: http://localhost:5000/api-docs
- **ML Service**: http://localhost:5001

### 4. Default Credentials
```
Commander:    CMD001 / password123
Admin:        ADM001 / password123
CSO:          CSO001 / password123
Investigator: INV001 / password123
Officer:      OFF001 / password123
```

---

## 🎓 Learning Path

### Week 1: Understanding the System
- [ ] Read COMPLETE-SYSTEM-GUIDE.md (System Overview section)
- [ ] Read ROLES-QUICK-REFERENCE.md (Your role section)
- [ ] Review 00-System-Overview.md (Visual diagrams)
- [ ] Install and run the system locally

### Week 2: Hands-on Practice
- [ ] Log in with different roles
- [ ] Create a test case
- [ ] Add evidence
- [ ] Generate a report
- [ ] Review audit logs

### Week 3: Advanced Features
- [ ] Explore ML hotspot predictions
- [ ] Test real-time alerts
- [ ] Practice patrol logging
- [ ] Review criminal records

### Week 4: Administration
- [ ] User management
- [ ] Station management
- [ ] Report generation
- [ ] System monitoring

---

## 🔍 Common Questions

### Q: What is SafeNet?
**A:** SafeNet is a comprehensive digital platform for police operations, replacing paper-based processes with an integrated system for crime management, evidence tracking, and predictive analytics.

### Q: How many user roles are there?
**A:** 6 roles: Public User, CSO, Officer, Investigator, Administrator, and Commander.

### Q: What technologies are used?
**A:** Backend (Node.js + Express), Frontend (React + TypeScript), ML Service (Python + Flask), Database (MongoDB).

### Q: Can citizens report crimes?
**A:** Yes, through the public portal at `/report` without authentication.

### Q: How does the ML service work?
**A:** It uses K-Means, DBSCAN, and Random Forest algorithms to predict crime hotspots based on historical case data.

### Q: Is there a mobile app?
**A:** Yes, for police officers to use in the field for patrols and evidence collection.

### Q: How is security handled?
**A:** JWT authentication, role-based access control, password hashing, rate limiting, and audit logging.

### Q: Can I customize the system?
**A:** Yes, the system is modular and can be extended with new features and modules.

---

## 📞 Support & Resources

### Documentation
- **Complete Guide**: [COMPLETE-SYSTEM-GUIDE.md](./COMPLETE-SYSTEM-GUIDE.md)
- **Roles Reference**: [ROLES-QUICK-REFERENCE.md](./ROLES-QUICK-REFERENCE.md)
- **Services Architecture**: [SERVICES-ARCHITECTURE.md](./SERVICES-ARCHITECTURE.md)
- **System Overview**: [00-System-Overview.md](./00-System-Overview.md)

### API Documentation
- **Swagger UI**: http://localhost:5000/api-docs
- **API Plans**: [api-plans/](./api-plans/)

### Code
- **Backend**: `/backend`
- **Frontend**: `/frontend`
- **ML Service**: `/ml-service`

---

## 📊 System Statistics

| Metric | Count |
|--------|-------|
| **Services** | 3 (Backend, Frontend, ML) |
| **User Roles** | 6 |
| **API Modules** | 13 |
| **Data Models** | 11 |
| **ML Algorithms** | 3 |
| **Frontend Pages** | 21 |
| **API Endpoints** | 100+ |
| **UI Components** | 25+ |

---

## 🎯 Key Features

✅ **Crime Management** - Complete case lifecycle  
✅ **Evidence Tracking** - QR codes & chain of custody  
✅ **Criminal Database** - National ID integration  
✅ **Real-time Alerts** - Socket.io notifications  
✅ **Patrol Management** - GPS tracking  
✅ **Predictive Analytics** - ML-powered hotspots  
✅ **Role-based Access** - 6 distinct roles  
✅ **Audit Logging** - Immutable activity tracking  
✅ **Public Portal** - Citizen crime reporting  
✅ **Multi-language** - i18next support  
✅ **Mobile App** - Field officer companion  
✅ **Analytics** - Reports and dashboards  

---

## 🏆 Best Practices

### For Users
- ✅ Always log out when leaving workstation
- ✅ Never share credentials
- ✅ Report suspicious activity
- ✅ Follow evidence handling procedures

### For Developers
- ✅ Follow code style guidelines
- ✅ Write meaningful commit messages
- ✅ Test before deploying
- ✅ Document new features

### For Administrators
- ✅ Review audit logs regularly
- ✅ Monitor user activity
- ✅ Keep user accounts up to date
- ✅ Generate regular reports

---

## 📝 Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2024 | Initial release |

---

## 📄 License

This system is proprietary software developed for Adama City Police Force.

---

**Last Updated**: 2024  
**Version**: 1.0.0  
**System**: SafeNet Adama UPIIS

---

## 🗺️ Documentation Map

```
docs/
├── README.md                          ← You are here
├── COMPLETE-SYSTEM-GUIDE.md          ← Main documentation
├── ROLES-QUICK-REFERENCE.md          ← Role capabilities
├── SERVICES-ARCHITECTURE.md          ← Technical details
├── 00-System-Overview.md             ← Visual overview
└── api-plans/                        ← API specifications
    ├── 01-Auth-API.md
    ├── 02-Users-API.md
    ├── 03-Stations-API.md
    ├── 04-Cases-API.md
    ├── 05-CriminalRecords-API.md
    ├── 06-Evidence-API.md
    ├── 07-Alerts-API.md
    ├── 08-Patrols-API.md
    ├── 09-Hotspots-API.md
    ├── 10-Reports-API.md
    ├── 11-Persons-API.md
    ├── 12-AuditLogs-API.md
    └── 13-Public-API.md
```

---

**Need help?** Start with [COMPLETE-SYSTEM-GUIDE.md](./COMPLETE-SYSTEM-GUIDE.md) for a comprehensive overview of the entire system.
