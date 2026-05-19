# SafeNet Adama UPIIS — Complete System Guide

## 📋 Table of Contents
1. [System Overview](#system-overview)
2. [What is SafeNet?](#what-is-safenet)
3. [System Architecture](#system-architecture)
4. [User Roles & Responsibilities](#user-roles--responsibilities)
5. [Backend Service](#backend-service)
6. [Frontend Application](#frontend-application)
7. [ML Service](#ml-service)
8. [Technology Stack](#technology-stack)
9. [Getting Started](#getting-started)

---

## System Overview

**SafeNet Adama UPIIS** (Urban Police Integrated Information System) is a comprehensive digital platform designed for the Adama city police force. It replaces traditional paper-based processes with a modern, integrated digital ecosystem.

### Key Features
✅ **Crime Management** - Report, track, investigate, and close cases  
✅ **Evidence Tracking** - QR codes, chain of custody, media storage  
✅ **Criminal Database** - National ID lookup, wanted/missing persons  
✅ **Real-time Alerts** - Broadcast to officers with acknowledgment tracking  
✅ **Patrol Management** - GPS tracking, duty status, route logging  
✅ **Predictive Analytics** - ML-powered crime hotspot identification  
✅ **Role-based Access** - 6 user roles with granular permissions  
✅ **Audit Logging** - Immutable activity tracking for compliance  
✅ **Public Portal** - Citizens can report crimes and track cases  
✅ **Multi-language Support** - Internationalization ready  

---

## What is SafeNet?

SafeNet is a **three-tier microservices architecture** consisting of:

```
┌─────────────────────────────────────────────────────────────┐
│                    PRESENTATION LAYER                        │
│  Web Portal (React.js) | Mobile App (React Native) | Public  │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTPS/WebSocket
┌────────────────────────▼────────────────────────────────────┐
│              APPLICATION LAYER (Node.js/Express)             │
│  13 API Modules: Auth, Cases, Evidence, Alerts, Patrols...  │
│  Real-time: Socket.io | Security: JWT + RBAC               │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP
┌────────────────────────▼────────────────────────────────────┐
│                  AI/ML LAYER (Python/Flask)                  │
│  K-Means | DBSCAN | Random Forest | Crime Hotspot Prediction│
└────────────────────────┬────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────┐
│                    DATA LAYER                                │
│  MongoDB (Centralized) | File Storage | Trained Models      │
└─────────────────────────────────────────────────────────────┘
```

### Core Workflow
```
Citizen Report → CSO Review → FIR Creation → Admin Assignment → 
Investigation → Evidence Collection → Suspect Identification → 
Report Submission → Commander Approval → Case Closure
```

---

## System Architecture

### Three Main Services

#### 1. **Backend Service** (`/backend`)
- **Purpose**: RESTful API server handling all business logic
- **Technology**: Node.js + Express.js
- **Port**: 5000
- **Database**: MongoDB

#### 2. **Frontend Application** (`/frontend`)
- **Purpose**: Web-based user interface for police personnel
- **Technology**: React 19 + TypeScript + Vite
- **Port**: 5173 (development)
- **Styling**: Tailwind CSS 4

#### 3. **ML Service** (`/ml-service`)
- **Purpose**: Crime hotspot prediction and pattern analysis
- **Technology**: Python + Flask + scikit-learn
- **Port**: 5001
- **Features**: K-Means, DBSCAN, Random Forest

---

## User Roles & Responsibilities

SafeNet supports **6 distinct user roles**, each with specific permissions and responsibilities:

### 1. 👤 **Public User (Citizen)**
**Access**: Public Portal only (no authentication required)

**Capabilities**:
- ✅ Submit crime reports anonymously or with contact info
- ✅ Track case status using case number
- ✅ View wanted persons registry
- ✅ View missing persons registry
- ✅ View crime safety map (hotspots)
- ❌ No access to internal police systems

**Use Cases**:
- Report a crime incident
- Check if someone is wanted
- Search for missing persons
- View crime-prone areas for safety awareness

---

### 2. 🎧 **CSO (Customer Service Officer)**
**Access**: Web Portal

**Capabilities**:
- ✅ Review public crime reports
- ✅ Validate and verify report details
- ✅ Create official FIR (First Information Report)
- ✅ Forward cases to administrators
- ✅ Manage station-level cases
- ✅ Add case notes (CSO notes)
- ✅ View cases from their station
- ✅ Access stations management
- ✅ View criminal records
- ✅ View persons (victims/witnesses)
- ✅ Generate reports
- ✅ View hotspots
- ❌ Cannot assign cases to investigators
- ❌ Cannot manage users
- ❌ Cannot access audit logs

**Typical Workflow**:
1. Receive public crime report
2. Contact reporter for verification
3. Create official FIR with case number
4. Add initial notes and evidence
5. Forward to admin for assignment

**Pages Access**:
- Dashboard
- Cases (view/create)
- Stations
- Criminal Records
- Persons
- Reports
- Hotspots
- Profile

---

### 3. 👮 **Police Officer**
**Access**: Web Portal (limited) + Mobile App

**Capabilities**:
- ✅ View assigned cases only
- ✅ Patrol management (start/end patrol)
- ✅ GPS route tracking
- ✅ Field evidence collection
- ✅ ID verification (National ID lookup)
- ✅ Receive real-time alerts
- ✅ Acknowledge alerts
- ✅ View criminal records
- ✅ View evidence
- ✅ Add field notes to cases
- ❌ Cannot create new cases
- ❌ Cannot assign cases
- ❌ Cannot manage users
- ❌ Limited dashboard access

**Typical Workflow**:
1. Start patrol shift
2. Receive alert about incident
3. Respond to location
4. Collect evidence (photos, videos)
5. Verify suspect ID
6. Add field notes
7. End patrol shift

**Pages Access**:
- Dashboard (limited)
- Cases (assigned only)
- Evidence (view/create)
- Alerts
- Patrols
- Criminal Records
- Persons
- Profile

**Mobile App Features**:
- Patrol HUD (heads-up display)
- Quick ID verification
- Evidence capture
- Alert notifications
- GPS tracking

---

### 4. 🔍 **Investigator**
**Access**: Web Portal

**Capabilities**:
- ✅ View all assigned cases
- ✅ Full case file access
- ✅ Evidence management
- ✅ Link evidence to cases
- ✅ Add investigation notes
- ✅ Link suspects to cases
- ✅ Link victims/witnesses
- ✅ Update case status (investigating → under_review)
- ✅ View criminal records
- ✅ Search and link criminal records
- ✅ Access persons database
- ✅ View evidence chain of custody
- ❌ Cannot create new cases
- ❌ Cannot assign cases
- ❌ Cannot close cases
- ❌ Cannot manage users

**Typical Workflow**:
1. Receive case assignment
2. Review case details and evidence
3. Interview victims/witnesses
4. Search criminal database for suspects
5. Link suspects to case
6. Collect additional evidence
7. Add investigation updates
8. Submit case for review

**Pages Access**:
- Dashboard
- Cases (assigned + create)
- Evidence
- Alerts
- Criminal Records
- Persons
- Profile

---

### 5. 👔 **Administrator**
**Access**: Web Portal (full access)

**Capabilities**:
- ✅ **Full case management**
  - Create, view, edit, delete cases
  - Assign cases to investigators
  - Change case status
  - Manage case workflow
- ✅ **User management**
  - Create/edit/delete users
  - Assign roles
  - Manage user status (active/inactive/suspended)
  - Reset passwords
- ✅ **Station management**
  - Create/edit stations
  - Assign officers to stations
- ✅ **Evidence management**
  - Full evidence access
  - Chain of custody oversight
- ✅ **Criminal records**
  - Create/edit criminal records
  - Update wanted status
- ✅ **Persons management**
  - Manage victims/witnesses/complainants
- ✅ **Reports generation**
  - Daily/weekly/monthly reports
  - Analytics and statistics
- ✅ **Hotspots management**
  - View ML predictions
  - Trigger model retraining
- ✅ **Audit logs access**
  - View all system activities
  - Security event monitoring
- ❌ Cannot broadcast city-wide alerts (Commander only)

**Typical Workflow**:
1. Review new FIRs from CSOs
2. Assign cases to appropriate investigators
3. Monitor case progress
4. Manage user accounts
5. Generate reports for management
6. Oversee evidence handling
7. Review audit logs for compliance

**Pages Access**:
- Dashboard (full)
- Cases (all)
- Evidence (all)
- Alerts
- Users
- Stations
- Criminal Records
- Persons
- Reports
- Hotspots
- Audit Logs
- Profile

---

### 6. ⭐ **Commander**
**Access**: Web Portal (full access) + Alert monitoring

**Capabilities**:
- ✅ **Everything an Administrator can do, PLUS:**
- ✅ **Strategic oversight**
  - City-wide dashboard analytics
  - Crime trend analysis
  - Resource allocation insights
- ✅ **Alert broadcasting**
  - Create city-wide alerts
  - Emergency notifications
  - Missing person alerts
  - Wanted person alerts
- ✅ **Case approval**
  - Approve case closures
  - Review investigation reports
  - Final decision authority
- ✅ **Advanced analytics**
  - ML hotspot predictions
  - Crime pattern analysis
  - Performance metrics
- ✅ **Audit oversight**
  - Full audit log access
  - Security monitoring
  - Compliance review

**Typical Workflow**:
1. Review city-wide dashboard
2. Analyze crime trends and hotspots
3. Broadcast alerts for critical incidents
4. Review investigation reports
5. Approve case closures
6. Monitor officer performance
7. Make strategic decisions
8. Review audit logs for security

**Pages Access**:
- **All pages** (complete system access)
- Dashboard (full analytics)
- Cases (all)
- Evidence (all)
- Alerts (create/broadcast)
- Patrols
- Users
- Stations
- Criminal Records
- Persons
- Reports
- Hotspots
- Audit Logs
- Profile

---

## Role Comparison Matrix

| Feature | Public | CSO | Officer | Investigator | Admin | Commander |
|---------|--------|-----|---------|--------------|-------|-----------|
| Submit Crime Report | ✅ | ✅ | ❌ | ❌ | ✅ | ✅ |
| Create FIR | ❌ | ✅ | ❌ | ❌ | ✅ | ✅ |
| Assign Cases | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| Investigate Cases | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |
| Patrol Management | ❌ | ❌ | ✅ | ❌ | ✅ | ✅ |
| Evidence Collection | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ |
| User Management | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| Broadcast Alerts | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| Approve Closures | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| View Audit Logs | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| Generate Reports | ❌ | ✅ | ❌ | ❌ | ✅ | ✅ |
| View Hotspots | ✅ | ✅ | ❌ | ❌ | ✅ | ✅ |

---

## Backend Service

### Location
`/backend`

### Purpose
The backend is the **core API server** that handles all business logic, data management, authentication, and real-time communication.

### Technology Stack
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB (Mongoose ODM)
- **Authentication**: JWT (JSON Web Tokens)
- **Real-time**: Socket.io
- **File Upload**: Multer + Cloudinary
- **Email**: Nodemailer
- **Security**: Helmet, CORS, bcryptjs
- **Validation**: express-validator
- **API Documentation**: Swagger

### Key Features

#### 1. **Authentication & Authorization**
- JWT-based authentication
- Role-based access control (RBAC)
- 6 user roles with granular permissions
- Password hashing with bcryptjs (12 rounds)
- Refresh token support
- Password reset via email

#### 2. **13 API Modules**

| Module | Endpoint | Purpose |
|--------|----------|---------|
| Auth | `/api/auth` | Login, register, password reset |
| Public | `/api/public` | Public crime reporting, registries |
| Users | `/api/users` | User management (CRUD) |
| Stations | `/api/stations` | Police station management |
| Cases | `/api/cases` | Case/FIR management |
| Criminal Records | `/api/criminal-records` | Suspect database |
| Evidence | `/api/evidence` | Evidence tracking |
| Alerts | `/api/alerts` | Real-time notifications |
| Patrols | `/api/patrols` | Patrol tracking |
| Hotspots | `/api/hotspots` | ML predictions integration |
| Reports | `/api/reports` | Analytics and reporting |
| Persons | `/api/persons` | Victims/witnesses |
| Audit Logs | `/api/audit-logs` | Activity tracking |
| Fayda | `/api/fayda` | National ID integration |

#### 3. **Data Models (11 Collections)**

**Users**
- Badge number (unique identifier)
- Role (officer, investigator, admin, commander, cso)
- Station assignment
- Status (active, inactive, suspended)

**Cases**
- Auto-generated case number (FIR-YYYY-####)
- Crime type (13 types)
- Status workflow (8 states)
- Priority levels
- Location (GeoJSON)
- Assigned officers
- Evidence links
- Suspect links
- Notes timeline

**Evidence**
- QR code tracking
- Chain of custody
- Status tracking (9 states)
- Media attachments
- Case linkage

**Criminal Records**
- National ID lookup
- Wanted/missing status
- Criminal history
- Physical description
- Photo management

**Alerts**
- Type (crime, missing, wanted, emergency)
- Priority (low, medium, high)
- Recipients
- Acknowledgment tracking
- Expiration

**Patrol Logs**
- Officer assignment
- GPS route tracking
- Start/end times
- Vehicle assignment
- Status

**Hotspots**
- ML-generated zones
- Risk levels
- Crime type
- Confidence score
- Algorithm used

**Stations**
- Station code
- Geographic coordinates
- Officer roster
- Contact info

**Persons**
- Type (victim, witness, complainant, relative)
- Case associations
- Contact info
- Statements

**Reports**
- Report type
- Period (daily, weekly, monthly)
- Generated data
- Creator

**Audit Logs**
- User action tracking
- Entity changes
- Timestamp
- IP address
- Immutable records

#### 4. **Security Features**
- **Perimeter Security**
  - TLS 1.3 encryption
  - CORS policy
  - Rate limiting (100 req/15min)
  - Helmet security headers

- **Access Control**
  - JWT token authentication
  - Role-based authorization
  - Input validation
  - SQL injection prevention

- **Data Security**
  - Password hashing (bcryptjs)
  - Token blacklisting
  - Audit logging
  - Secure file uploads

#### 5. **Real-time Features**
- Socket.io integration
- Live case updates
- Alert broadcasting
- Patrol location tracking
- Notification delivery

### File Structure
```
backend/
├── src/
│   ├── config/          # Database, Socket.io, Swagger
│   ├── controllers/     # Business logic (13 modules)
│   ├── middleware/      # Auth, validation, error handling
│   ├── models/          # Mongoose schemas (11 models)
│   ├── routes/          # API endpoints (14 route files)
│   ├── services/        # External services (email, cloudinary)
│   ├── seeds/           # Database seeding
│   └── server.js        # Entry point
├── uploads/             # File storage
├── package.json
└── .env                 # Environment variables
```

### Environment Variables
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/safenet
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=24h
CORS_ORIGIN=http://localhost:5173
NODE_ENV=development
CLOUDINARY_CLOUD_NAME=your-cloud
CLOUDINARY_API_KEY=your-key
CLOUDINARY_API_SECRET=your-secret
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email
EMAIL_PASS=your-password
```

### Running the Backend
```bash
cd backend
npm install
npm run dev    # Development mode with nodemon
npm start      # Production mode
npm run seed   # Seed database with sample data
```

### API Documentation
Access Swagger docs at: `http://localhost:5000/api-docs`

---

## Frontend Application

### Location
`/frontend`

### Purpose
The frontend is a **modern web application** providing the user interface for police personnel to interact with the system.

### Technology Stack
- **Framework**: React 19
- **Language**: TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS 4
- **UI Components**: Radix UI (headless components)
- **Routing**: React Router v7
- **HTTP Client**: Axios
- **Real-time**: Socket.io client
- **Maps**: Leaflet.js + react-leaflet
- **Charts**: Recharts
- **i18n**: i18next
- **Animations**: Framer Motion

### Key Features

#### 1. **17 Page Groups**

**Public Pages** (no auth required)
- Landing Page
- Report Crime
- Wanted Persons
- Missing Persons
- Safety Map

**Auth Pages**
- Login
- Forgot Password
- Reset Password

**Protected Pages** (auth required)
- Dashboard
- Cases (list, detail, create)
- Evidence (list, detail)
- Alerts (list, detail)
- Patrols
- Users (admin/commander only)
- Stations
- Criminal Records (list, detail)
- Persons
- Reports
- Hotspots
- Audit Logs (admin/commander only)
- Profile

#### 2. **Role-Based Routing**
- Different pages accessible based on user role
- Automatic redirection for unauthorized access
- Protected routes with authentication check
- Public routes with redirect if authenticated

#### 3. **Real-time Updates**
- Socket.io integration
- Live case updates
- Alert notifications
- Patrol tracking
- Evidence updates

#### 4. **Responsive Design**
- Mobile-first approach
- Tailwind CSS utility classes
- Adaptive layouts
- Touch-friendly interfaces

#### 5. **Internationalization**
- Multi-language support via i18next
- Language switcher component
- RTL support ready

#### 6. **Map Visualization**
- Leaflet.js integration
- Crime hotspot display
- Patrol route tracking
- Station locations
- Case locations

#### 7. **Charts & Analytics**
- Recharts integration
- Dashboard visualizations
- Crime trend charts
- Performance metrics

### File Structure
```
frontend/
├── src/
│   ├── components/
│   │   ├── layout/      # Navbar, Sidebar, DashboardLayout
│   │   └── ui/          # Reusable UI components (25+)
│   ├── contexts/
│   │   ├── AuthContext.tsx    # Authentication state
│   │   └── ThemeContext.tsx   # Theme management
│   ├── lib/
│   │   ├── api.ts       # Axios API client
│   │   ├── socket.ts    # Socket.io client
│   │   └── utils.ts     # Utility functions
│   ├── pages/           # 17 page groups
│   ├── types/           # TypeScript types
│   ├── App.tsx          # Main app component
│   └── main.tsx         # Entry point
├── public/              # Static assets
├── package.json
└── .env.example
```

### Environment Variables
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

### Running the Frontend
```bash
cd frontend
npm install
npm run dev      # Development mode
npm run build    # Production build
npm run preview  # Preview production build
```

### UI Components (Radix UI)
- Alert Dialog
- Avatar
- Badge
- Button
- Card
- Checkbox
- Dialog
- Dropdown Menu
- Input
- Label
- Popover
- Progress
- Radio Group
- Scroll Area
- Select
- Separator
- Skeleton
- Switch
- Table
- Tabs
- Textarea
- Toast
- Tooltip

---

## ML Service

### Location
`/ml-service`

### Purpose
The ML service provides **AI-powered crime hotspot prediction** and pattern analysis using machine learning algorithms.

> **Role & scenario guide:** See [ML-SERVICE-ROLE-GUIDE.md](./ML-SERVICE-ROLE-GUIDE.md) for how each officer role consumes ML outputs (patrol geofencing, hotspots dashboard, public safety map).

### Technology Stack
- **Runtime**: Python 3
- **Framework**: Flask
- **ML Libraries**: scikit-learn, pandas, numpy, scipy
- **Database**: MongoDB (PyMongo)
- **Scheduling**: APScheduler
- **Model Persistence**: joblib

### Key Features

#### 1. **Three ML Algorithms**

**K-Means Clustering**
- Unsupervised spatial clustering
- Identifies crime concentration zones
- Configurable cluster count (default: 5)
- Silhouette score evaluation
- Convex hull polygon generation

**DBSCAN Clustering**
- Density-based clustering
- Identifies arbitrary-shaped zones
- Noise point detection
- Eps=0.3, min_samples=2
- Handles outliers

**Random Forest Classifier**
- Supervised crime type prediction
- 80/20 train/test split
- Hyperparameter tuning via RandomizedSearchCV
- Feature importance extraction
- Weighted F1 score optimization
- Confusion matrix analysis

#### 2. **Feature Engineering**
- **Spatial Features**
  - Latitude/longitude
  - Distance to center
  - Lat/lng interaction
  - Spatial binning

- **Temporal Features**
  - Hour of day
  - Day of week
  - Month
  - Weekend indicator

- **Case Features**
  - Priority level
  - Status
  - Crime type

#### 3. **Auto-Retraining**
- Scheduled retraining every 3 days (configurable)
- APScheduler background job
- Automatic model updates
- Training statistics tracking

#### 4. **Model Evaluation**
- Train/test split (80/20)
- Accuracy, precision, recall, F1 scores
- Confusion matrix
- Silhouette scores
- Feature importance
- Baseline comparison

#### 5. **Hotspot Generation**
- Converts clusters to precise polygons
- Risk level assignment (low, medium, high, critical)
- Confidence scoring
- Stores in MongoDB hotspots collection

### API Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/ml/health` | GET | Service health check |
| `/api/ml/model-info` | GET | Model status and stats |
| `/api/ml/predict` | POST | Generate hotspot predictions |
| `/api/ml/retrain` | POST | Manual model retraining |
| `/api/ml/schedule` | GET | Auto-retrain schedule info |
| `/api/ml/evaluation` | GET | Latest metrics |
| `/api/ml/crime-trends` | GET | Crime trend analysis |

### File Structure
```
ml-service/
├── app.py              # Flask application
├── pipeline.py         # ML pipeline logic
├── models/             # Saved models (.joblib)
├── requirements.txt    # Python dependencies
└── .env               # Environment variables
```

### Environment Variables
```env
MONGODB_URI=mongodb://localhost:27017/safenet
ML_PORT=5001
RETRAIN_INTERVAL_DAYS=3
FLASK_DEBUG=false
```

### Running the ML Service
```bash
cd ml-service
pip install -r requirements.txt
python app.py
```

### Model Files
- `kmeans.joblib` - K-Means model
- `scaler.joblib` - Feature scaler
- `classifier.joblib` - Random Forest model
- `rf.joblib` - Random Forest backup
- `feature_profile.joblib` - Feature defaults

### Training Process
1. Fetch geo-located cases from MongoDB
2. Split data 80/20 (train/test)
3. Train K-Means on spatial features
4. Train DBSCAN on spatial features
5. Engineer features for supervised learning
6. Hyperparameter tuning with RandomizedSearchCV
7. Train Random Forest classifier
8. Evaluate on test set
9. Save models and statistics
10. Generate hotspot polygons
11. Store in MongoDB

### Prediction Process
1. Fetch recent cases
2. Load trained models
3. Apply feature engineering
4. Generate predictions
5. Calculate confidence scores
6. Return hotspot zones

---

## Technology Stack

### Backend
| Technology | Version | Purpose |
|------------|---------|---------|
| Node.js | Latest | Runtime environment |
| Express.js | 4.21.2 | Web framework |
| MongoDB | 8.9.5 | Database |
| Mongoose | 8.9.5 | ODM |
| JWT | 9.0.2 | Authentication |
| bcryptjs | 2.4.3 | Password hashing |
| Socket.io | 4.8.3 | Real-time communication |
| Multer | 2.1.1 | File uploads |
| Cloudinary | 2.9.0 | Media storage |
| Nodemailer | 6.9.16 | Email service |
| Helmet | 8.0.0 | Security headers |
| CORS | 2.8.5 | Cross-origin requests |
| Morgan | 1.10.0 | Request logging |
| Swagger | 6.2.8 | API documentation |

### Frontend
| Technology | Version | Purpose |
|------------|---------|---------|
| React | 19.2.4 | UI framework |
| TypeScript | 5.9.3 | Type safety |
| Vite | 8.0.1 | Build tool |
| Tailwind CSS | 4.2.2 | Styling |
| Radix UI | Latest | UI components |
| React Router | 7.13.2 | Routing |
| Axios | 1.14.0 | HTTP client |
| Socket.io Client | 4.8.3 | Real-time |
| Leaflet | 1.9.4 | Maps |
| Recharts | 3.8.1 | Charts |
| i18next | 26.0.3 | Internationalization |
| Framer Motion | 12.38.0 | Animations |

### ML Service
| Technology | Version | Purpose |
|------------|---------|---------|
| Python | 3.x | Runtime |
| Flask | 3.1.0 | Web framework |
| scikit-learn | 1.6.1 | ML algorithms |
| pandas | 2.2.3 | Data manipulation |
| numpy | 2.2.4 | Numerical computing |
| scipy | 1.17.1 | Scientific computing |
| PyMongo | 4.11.3 | MongoDB client |
| joblib | 1.4.2 | Model persistence |
| APScheduler | 3.11.2 | Task scheduling |

---

## Getting Started

### Prerequisites
- Node.js 18+ and npm
- Python 3.8+
- MongoDB 6.0+
- Git

### Installation

#### 1. Clone Repository
```bash
git clone <repository-url>
cd safenet-upiis
```

#### 2. Setup Backend
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your configuration
npm run seed    # Seed database
npm run dev     # Start development server
```

#### 3. Setup Frontend
```bash
cd frontend
npm install
cp .env.example .env
# Edit .env with your configuration
npm run dev     # Start development server
```

#### 4. Setup ML Service
```bash
cd ml-service
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your configuration
python app.py   # Start ML service
```

### Default Credentials (after seeding)
```
Commander:
Badge: CMD001
Password: password123

Admin:
Badge: ADM001
Password: password123

CSO:
Badge: CSO001
Password: password123

Investigator:
Badge: INV001
Password: password123

Officer:
Badge: OFF001
Password: password123
```

### Access Points
- Frontend: http://localhost:5173
- Backend API: http://localhost:5000
- API Docs: http://localhost:5000/api-docs
- ML Service: http://localhost:5001

---

## Summary

SafeNet Adama UPIIS is a comprehensive police information system with:

✅ **3 Services**: Backend (Node.js), Frontend (React), ML (Python)  
✅ **6 User Roles**: Public, CSO, Officer, Investigator, Admin, Commander  
✅ **13 API Modules**: Complete crime management ecosystem  
✅ **11 Data Models**: Comprehensive data structure  
✅ **3 ML Algorithms**: Predictive crime analytics  
✅ **Real-time Features**: Socket.io integration  
✅ **Security**: JWT, RBAC, encryption, audit logging  
✅ **Modern Stack**: React 19, Node.js, Python, MongoDB  

Each role has specific responsibilities and access levels, ensuring proper workflow and security throughout the crime management lifecycle.
