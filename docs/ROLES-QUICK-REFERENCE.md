# SafeNet UPIIS — Roles Quick Reference Guide

## 🎯 Quick Role Overview

| Role | Badge Prefix | Primary Function | Access Level |
|------|--------------|------------------|--------------|
| **Public User** | N/A | Report crimes, view registries | Public Portal |
| **CSO** | CSO### | Review reports, create FIRs | Web Portal (Limited) |
| **Officer** | OFF### | Patrol, field work, evidence | Web + Mobile |
| **Investigator** | INV### | Case investigation, evidence | Web Portal |
| **Administrator** | ADM### | System management, assignments | Web Portal (Full) |
| **Commander** | CMD### | Strategic oversight, approvals | Web Portal (Complete) |

---

## 👤 Public User (Citizen)

### What They Do
Citizens who need to interact with police services

### Key Responsibilities
- Report crimes
- Track case status
- View public registries

### Access
- ✅ Public Portal (no login)
- ❌ Internal systems

### Typical Tasks
1. Submit crime report online
2. Check case status with case number
3. Search wanted persons
4. Search missing persons
5. View crime safety map

---

## 🎧 CSO (Customer Service Officer)

### What They Do
Front-line staff who process public reports and create official cases

### Key Responsibilities
- Review public crime reports
- Validate report information
- Create official FIRs
- Forward cases to administrators

### Access
- ✅ Web Portal
- ✅ Dashboard
- ✅ Cases (view/create)
- ✅ Stations
- ✅ Criminal Records
- ✅ Persons
- ✅ Reports
- ✅ Hotspots
- ❌ User Management
- ❌ Audit Logs
- ❌ Case Assignment

### Typical Day
1. Log in to web portal
2. Review new public reports
3. Contact reporters for verification
4. Create official FIR with case number
5. Add initial evidence and notes
6. Forward to admin for assignment
7. Generate daily report

### Important Notes
- Can only see cases from their station
- Cannot assign cases to investigators
- Can add CSO-type notes only
- Must validate all public reports

---

## 👮 Police Officer

### What They Do
Field officers who patrol, respond to incidents, and collect evidence

### Key Responsibilities
- Patrol management
- Respond to alerts
- Collect field evidence
- Verify IDs
- Add field notes

### Access
- ✅ Web Portal (limited)
- ✅ Mobile App (primary)
- ✅ Cases (assigned only)
- ✅ Evidence
- ✅ Alerts
- ✅ Patrols
- ✅ Criminal Records
- ❌ Case Creation
- ❌ User Management
- ❌ Full Dashboard

### Typical Day
1. Start patrol shift (mobile app)
2. Receive real-time alert
3. Navigate to incident location
4. Collect evidence (photos/videos)
5. Verify suspect ID (National ID lookup)
6. Add field notes to case
7. End patrol shift

### Mobile App Features
- Patrol HUD
- GPS tracking
- Quick ID verification
- Evidence capture
- Alert notifications
- Offline mode

### Important Notes
- Can only view assigned cases
- Primary tool is mobile app
- Must log patrol start/end
- GPS route automatically tracked

---

## 🔍 Investigator

### What They Do
Detectives who investigate cases, gather evidence, and build case files

### Key Responsibilities
- Investigate assigned cases
- Manage evidence
- Link suspects
- Interview witnesses
- Update case status

### Access
- ✅ Web Portal
- ✅ Dashboard
- ✅ Cases (assigned + create)
- ✅ Evidence (full)
- ✅ Alerts
- ✅ Criminal Records
- ✅ Persons
- ❌ User Management
- ❌ Case Assignment
- ❌ Case Closure

### Typical Day
1. Review assigned cases
2. Analyze evidence
3. Search criminal database
4. Link suspects to case
5. Interview victims/witnesses
6. Add investigation notes
7. Update case status
8. Submit for review

### Case Status Flow
- Receive: `assigned`
- Work: `investigating`
- Submit: `under_review`
- Wait for commander approval

### Important Notes
- Can only work on assigned cases
- Cannot close cases (commander only)
- Must maintain evidence chain of custody
- Can create new cases if needed

---

## 👔 Administrator

### What They Do
System managers who oversee operations, assign cases, and manage users

### Key Responsibilities
- Assign cases to investigators
- Manage user accounts
- Oversee evidence handling
- Generate reports
- Monitor system activity

### Access
- ✅ **Full Web Portal Access**
- ✅ All Cases
- ✅ All Evidence
- ✅ User Management
- ✅ Station Management
- ✅ Criminal Records
- ✅ Persons
- ✅ Reports
- ✅ Hotspots
- ✅ Audit Logs
- ❌ City-wide Alert Broadcasting (Commander only)

### Typical Day
1. Review new FIRs from CSOs
2. Assign cases to investigators
3. Monitor case progress
4. Create/manage user accounts
5. Generate daily/weekly reports
6. Review evidence handling
7. Check audit logs
8. Manage station assignments

### Key Powers
- **Case Management**: Create, assign, update, delete
- **User Management**: Create, edit, suspend, delete users
- **Station Management**: Create, edit stations
- **Evidence Oversight**: Full chain of custody access
- **Reporting**: Generate all report types
- **Audit Access**: View all system activities

### Important Notes
- Cannot broadcast city-wide alerts
- Cannot approve case closures (commander only)
- Responsible for case assignments
- Must maintain user accounts

---

## ⭐ Commander

### What They Do
Senior leadership providing strategic oversight and final approvals

### Key Responsibilities
- Strategic oversight
- Approve case closures
- Broadcast city-wide alerts
- Analyze crime trends
- Make final decisions

### Access
- ✅ **Complete System Access**
- ✅ Everything Admin can do, PLUS:
- ✅ City-wide alert broadcasting
- ✅ Case closure approval
- ✅ Advanced analytics
- ✅ Performance metrics
- ✅ Strategic dashboards

### Typical Day
1. Review city-wide dashboard
2. Analyze crime trends and hotspots
3. Review investigation reports
4. Approve case closures
5. Broadcast critical alerts
6. Monitor officer performance
7. Make strategic decisions
8. Review security audit logs

### Unique Powers
- **Alert Broadcasting**: Create city-wide emergency alerts
- **Case Closure**: Final approval authority
- **Strategic Analytics**: ML predictions, trend analysis
- **Performance Review**: Officer and station metrics
- **Security Oversight**: Complete audit log access

### Alert Types
- Crime alerts
- Missing person alerts
- Wanted person alerts
- Emergency notifications
- City-wide announcements

### Important Notes
- Highest authority in system
- Final decision on case closures
- Only role that can broadcast alerts
- Strategic, not operational focus

---

## 📊 Role Capabilities Matrix

| Capability | Public | CSO | Officer | Investigator | Admin | Commander |
|------------|--------|-----|---------|--------------|-------|-----------|
| **Report Crime** | ✅ | ✅ | ❌ | ❌ | ✅ | ✅ |
| **Create FIR** | ❌ | ✅ | ❌ | ❌ | ✅ | ✅ |
| **View Cases** | Own | Station | Assigned | Assigned | All | All |
| **Assign Cases** | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| **Investigate** | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |
| **Close Cases** | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| **Patrol** | ❌ | ❌ | ✅ | ❌ | ✅ | ✅ |
| **Collect Evidence** | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ |
| **Manage Users** | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| **Broadcast Alerts** | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| **View Audit Logs** | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| **Generate Reports** | ❌ | ✅ | ❌ | ❌ | ✅ | ✅ |
| **View Hotspots** | ✅ | ✅ | ❌ | ❌ | ✅ | ✅ |
| **Manage Stations** | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| **Criminal Records** | View | View/Edit | View | View/Edit | Full | Full |
| **Mobile App** | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ |

---

## 🔄 Case Workflow by Role

```
1. CITIZEN (Public)
   └─> Submits crime report via public portal

2. CSO (Customer Service Officer)
   └─> Reviews report
   └─> Validates information
   └─> Creates official FIR
   └─> Forwards to Admin

3. ADMINISTRATOR
   └─> Reviews FIR
   └─> Assigns to Investigator
   └─> Monitors progress

4. INVESTIGATOR
   └─> Receives assignment
   └─> Investigates case
   └─> Collects evidence
   └─> Links suspects
   └─> Submits for review

5. OFFICER (if needed)
   └─> Responds to alerts
   └─> Collects field evidence
   └─> Verifies IDs
   └─> Adds field notes

6. COMMANDER
   └─> Reviews investigation
   └─> Approves closure
   └─> Case archived
```

---

## 🎓 Training Recommendations

### For CSOs
- Report validation procedures
- FIR creation process
- Evidence documentation
- Communication with public

### For Officers
- Mobile app usage
- Evidence collection protocols
- ID verification procedures
- Patrol logging

### For Investigators
- Case management workflow
- Evidence chain of custody
- Suspect linking procedures
- Investigation documentation

### For Administrators
- User management
- Case assignment strategies
- Report generation
- System monitoring

### For Commanders
- Strategic dashboard usage
- Alert broadcasting protocols
- Case closure criteria
- Performance analysis

---

## 📞 Support & Resources

### Documentation
- Complete System Guide: `docs/COMPLETE-SYSTEM-GUIDE.md`
- API Documentation: `http://localhost:5000/api-docs`
- System Overview: `docs/00-System-Overview.md`

### Default Test Accounts
```
Commander:  CMD001 / password123
Admin:      ADM001 / password123
CSO:        CSO001 / password123
Investigator: INV001 / password123
Officer:    OFF001 / password123
```

### Access URLs
- Web Portal: http://localhost:5173
- Public Portal: http://localhost:5173/report
- API: http://localhost:5000
- ML Service: http://localhost:5001

---

## 🔐 Security Reminders

### All Roles
- ✅ Never share your badge number and password
- ✅ Log out when leaving workstation
- ✅ Report suspicious activity
- ✅ Follow data protection policies

### CSOs & Above
- ✅ Verify reporter identity before creating FIR
- ✅ Maintain confidentiality of case details
- ✅ Follow evidence handling procedures

### Administrators & Commanders
- ✅ Review audit logs regularly
- ✅ Monitor user activity
- ✅ Enforce security policies
- ✅ Manage user access appropriately

---

**Last Updated**: 2024  
**Version**: 1.0.0  
**System**: SafeNet Adama UPIIS
