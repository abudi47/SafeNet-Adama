# SafeNet UPIIS — Services Architecture Guide

## 🏗️ System Architecture Overview

SafeNet Adama UPIIS consists of **three independent microservices** that work together to provide a complete police information system:

```
┌─────────────────────────────────────────────────────────────┐
│                    FRONTEND SERVICE                          │
│              React 19 + TypeScript + Vite                    │
│                   Port: 5173 (dev)                           │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTPS/REST API
                         │ WebSocket (Socket.io)
┌────────────────────────▼────────────────────────────────────┐
│                    BACKEND SERVICE                           │
│              Node.js + Express + MongoDB                     │
│                      Port: 5000                              │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP REST API
┌────────────────────────▼────────────────────────────────────┐
│                    ML SERVICE                                │
│              Python + Flask + scikit-learn                   │
│                      Port: 5001                              │
└─────────────────────────────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────┐
│                    DATA LAYER                                │
│    MongoDB + File Storage + ML Models                        │
└─────────────────────────────────────────────────────────────┘
```

---

## 📦 Service 1: Backend Service

### Location
`/backend`

### Purpose
**Core API server** that handles all business logic, data management, authentication, and real-time communication.

### Technology Stack
```json
{
  "runtime": "Node.js",
  "framework": "Express.js 4.21.2",
  "database": "MongoDB 8.9.5",
  "odm": "Mongoose 8.9.5",
  "authentication": "JWT 9.0.2",
  "realtime": "Socket.io 4.8.3",
  "security": "Helmet, CORS, bcryptjs",
  "fileUpload": "Multer 2.1.1",
  "cloudStorage": "Cloudinary 2.9.0",
  "email": "Nodemailer 6.9.16",
  "validation": "express-validator 7.2.1",
  "documentation": "Swagger 6.2.8"
}
```

### Port
- **Development**: 5000
- **Production**: Configurable via `PORT` env variable

### Directory Structure
```
backend/
├── src/
│   ├── config/
│   │   ├── db.js              # MongoDB connection
│   │   ├── socket.js          # Socket.io setup
│   │   ├── swagger.js         # API documentation
│   │   └── upload.js          # File upload config
│   ├── controllers/           # Business logic (13 modules)
│   │   ├── auth.controller.js
│   │   ├── cases.controller.js
│   │   ├── evidence.controller.js
│   │   ├── alerts.controller.js
│   │   ├── patrols.controller.js
│   │   ├── users.controller.js
│   │   ├── stations.controller.js
│   │   ├── criminalRecords.controller.js
│   │   ├── persons.controller.js
│   │   ├── reports.controller.js
│   │   ├── hotspots.controller.js
│   │   ├── auditLogs.controller.js
│   │   ├── public.controller.js
│   │   └── fayda.controller.js
│   ├── middleware/
│   │   ├── auth.js            # JWT authentication
│   │   ├── auditLogger.js     # Activity logging
│   │   ├── errorHandler.js    # Error handling
│   │   ├── rateLimiter.js     # Rate limiting
│   │   └── validate.js        # Input validation
│   ├── models/                # Mongoose schemas (11 models)
│   │   ├── User.js
│   │   ├── Case.js
│   │   ├── Evidence.js
│   │   ├── Alert.js
│   │   ├── PatrolLog.js
│   │   ├── Station.js
│   │   ├── CriminalRecord.js
│   │   ├── Person.js
│   │   ├── Report.js
│   │   ├── Hotspot.js
│   │   ├── AuditLog.js
│   │   └── index.js
│   ├── routes/                # API endpoints (14 route files)
│   │   ├── auth.routes.js
│   │   ├── cases.routes.js
│   │   ├── evidence.routes.js
│   │   ├── alerts.routes.js
│   │   ├── patrols.routes.js
│   │   ├── users.routes.js
│   │   ├── stations.routes.js
│   │   ├── criminalRecords.routes.js
│   │   ├── persons.routes.js
│   │   ├── reports.routes.js
│   │   ├── hotspots.routes.js
│   │   ├── auditLogs.routes.js
│   │   ├── public.routes.js
│   │   └── fayda.routes.js
│   ├── services/
│   │   ├── cloudinary.service.js  # Image upload
│   │   ├── email.service.js       # Email notifications
│   │   └── fayda.service.js       # National ID integration
│   ├── seeds/
│   │   └── seed.js            # Database seeding
│   └── server.js              # Entry point
├── uploads/                   # Local file storage
│   ├── evidence/
│   └── photos/
├── package.json
├── .env                       # Environment variables
└── .env.example
```

### API Modules (13 Total)

#### 1. Authentication (`/api/auth`)
- `POST /login` - User login
- `POST /register` - User registration
- `POST /logout` - User logout
- `GET /me` - Get current user
- `POST /refresh` - Refresh token
- `POST /forgot-password` - Request password reset
- `POST /reset-password/:token` - Reset password

#### 2. Public API (`/api/public`)
- `POST /report` - Submit crime report
- `GET /case/:caseNumber` - Track case status
- `GET /wanted` - View wanted persons
- `GET /missing` - View missing persons
- `GET /statistics` - Public statistics

#### 3. Users (`/api/users`)
- `GET /` - List users
- `GET /:id` - Get user details
- `POST /` - Create user
- `PUT /:id` - Update user
- `DELETE /:id` - Delete user
- `PATCH /:id/status` - Update user status

#### 4. Stations (`/api/stations`)
- `GET /` - List stations
- `GET /:id` - Get station details
- `POST /` - Create station
- `PUT /:id` - Update station
- `DELETE /:id` - Delete station
- `GET /:id/officers` - Get station officers

#### 5. Cases (`/api/cases`)
- `GET /` - List cases (filtered by role)
- `GET /:id` - Get case details
- `POST /` - Create case/FIR
- `PUT /:id` - Update case
- `DELETE /:id` - Soft delete case
- `PATCH /:id/status` - Update case status
- `POST /:id/assign` - Assign officers
- `POST /:id/notes` - Add case note
- `POST /:id/evidence` - Link evidence
- `POST /:id/suspects` - Link suspects

#### 6. Criminal Records (`/api/criminal-records`)
- `GET /` - List criminal records
- `GET /:id` - Get record details
- `GET /national-id/:id` - Lookup by National ID
- `POST /` - Create record
- `PUT /:id` - Update record
- `DELETE /:id` - Delete record
- `PATCH /:id/wanted-status` - Update wanted status

#### 7. Evidence (`/api/evidence`)
- `GET /` - List evidence
- `GET /:id` - Get evidence details
- `POST /` - Create evidence
- `PUT /:id` - Update evidence
- `DELETE /:id` - Delete evidence
- `POST /:id/custody` - Add custody entry
- `PATCH /:id/status` - Update evidence status
- `GET /:id/qr` - Get QR code

#### 8. Alerts (`/api/alerts`)
- `GET /` - List alerts
- `GET /:id` - Get alert details
- `POST /` - Create alert
- `POST /broadcast` - Broadcast alert
- `PATCH /:id/acknowledge` - Acknowledge alert
- `DELETE /:id` - Delete alert

#### 9. Patrols (`/api/patrols`)
- `GET /` - List patrols
- `GET /:id` - Get patrol details
- `POST /start` - Start patrol
- `POST /:id/end` - End patrol
- `PATCH /:id/location` - Update location
- `GET /active` - Get active patrols

#### 10. Hotspots (`/api/hotspots`)
- `GET /` - List hotspots
- `GET /:id` - Get hotspot details
- `POST /predict` - Trigger ML prediction
- `POST /retrain` - Retrain ML model
- `GET /trends` - Get crime trends

#### 11. Reports (`/api/reports`)
- `GET /` - List reports
- `POST /generate` - Generate report
- `GET /:id` - Get report details
- `GET /:id/export` - Export report

#### 12. Persons (`/api/persons`)
- `GET /` - List persons
- `GET /:id` - Get person details
- `POST /` - Create person
- `PUT /:id` - Update person
- `DELETE /:id` - Delete person

#### 13. Audit Logs (`/api/audit-logs`)
- `GET /` - List audit logs
- `GET /:id` - Get log details
- `GET /user/:userId` - Get user activity
- `GET /entity/:entityId` - Get entity history

### Environment Variables
```env
# Server
PORT=5000
NODE_ENV=development

# Database
MONGODB_URI=mongodb://localhost:27017/safenet

# JWT
JWT_SECRET=your-secret-key-change-in-production
JWT_EXPIRES_IN=24h

# CORS
CORS_ORIGIN=http://localhost:5173

# Cloudinary
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# Email
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
EMAIL_FROM=SafeNet <noreply@safenet.com>

# ML Service
ML_SERVICE_URL=http://localhost:5001
```

### Running the Backend
```bash
# Install dependencies
cd backend
npm install

# Development mode (with nodemon)
npm run dev

# Production mode
npm start

# Seed database with sample data
npm run seed
```

### API Documentation
Access Swagger UI at: `http://localhost:5000/api-docs`

### Security Features
- **JWT Authentication**: Token-based auth with refresh tokens
- **RBAC**: Role-based access control (6 roles)
- **Rate Limiting**: 100 requests per 15 minutes per IP
- **Helmet**: Security headers
- **CORS**: Cross-origin resource sharing
- **bcryptjs**: Password hashing (12 rounds)
- **Input Validation**: express-validator
- **Audit Logging**: Immutable activity tracking

### Real-time Features (Socket.io)
- Case updates
- Alert broadcasting
- Patrol location tracking
- Evidence updates
- User notifications

---

## 🎨 Service 2: Frontend Service

### Location
`/frontend`

### Purpose
**Modern web application** providing the user interface for police personnel and public users.

### Technology Stack
```json
{
  "framework": "React 19.2.4",
  "language": "TypeScript 5.9.3",
  "buildTool": "Vite 8.0.1",
  "styling": "Tailwind CSS 4.2.2",
  "uiComponents": "Radix UI",
  "routing": "React Router 7.13.2",
  "httpClient": "Axios 1.14.0",
  "realtime": "Socket.io Client 4.8.3",
  "maps": "Leaflet 1.9.4",
  "charts": "Recharts 3.8.1",
  "i18n": "i18next 26.0.3",
  "animations": "Framer Motion 12.38.0"
}
```

### Port
- **Development**: 5173
- **Production**: Static build served by web server

### Directory Structure
```
frontend/
├── src/
│   ├── components/
│   │   ├── layout/
│   │   │   ├── DashboardLayout.tsx
│   │   │   ├── Navbar.tsx
│   │   │   └── Sidebar.tsx
│   │   └── ui/                # 25+ Radix UI components
│   │       ├── button.tsx
│   │       ├── card.tsx
│   │       ├── dialog.tsx
│   │       ├── input.tsx
│   │       ├── table.tsx
│   │       └── ...
│   ├── contexts/
│   │   ├── AuthContext.tsx    # Authentication state
│   │   └── ThemeContext.tsx   # Theme management
│   ├── lib/
│   │   ├── api.ts             # Axios API client
│   │   ├── socket.ts          # Socket.io client
│   │   └── utils.ts           # Utility functions
│   ├── pages/                 # 17 page groups
│   │   ├── auth/
│   │   │   ├── LoginPage.tsx
│   │   │   ├── ForgotPasswordPage.tsx
│   │   │   └── ResetPasswordPage.tsx
│   │   ├── dashboard/
│   │   │   └── DashboardPage.tsx
│   │   ├── cases/
│   │   │   ├── CasesPage.tsx
│   │   │   ├── CaseDetailPage.tsx
│   │   │   └── CaseCreatePage.tsx
│   │   ├── evidence/
│   │   ├── alerts/
│   │   ├── patrols/
│   │   ├── users/
│   │   ├── stations/
│   │   ├── criminal-records/
│   │   ├── persons/
│   │   ├── reports/
│   │   ├── hotspots/
│   │   ├── audit-logs/
│   │   ├── profile/
│   │   ├── landing/
│   │   └── public/
│   │       ├── ReportCrimePage.tsx
│   │       ├── WantedPersonsPage.tsx
│   │       ├── MissingPersonsPage.tsx
│   │       └── SafetyMapPage.tsx
│   ├── types/
│   │   └── index.ts           # TypeScript types
│   ├── App.tsx                # Main app component
│   └── main.tsx               # Entry point
├── public/
│   ├── favicon.svg
│   ├── icons.svg
│   └── logo.png
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
└── .env.example
```

### Pages (17 Groups)

#### Public Pages (No Auth)
1. **Landing Page** (`/`)
2. **Report Crime** (`/report`)
3. **Wanted Persons** (`/wanted`)
4. **Missing Persons** (`/missing`)
5. **Safety Map** (`/safety`)

#### Auth Pages
6. **Login** (`/login`)
7. **Forgot Password** (`/forgot-password`)
8. **Reset Password** (`/reset-password/:token`)

#### Protected Pages (Auth Required)
9. **Dashboard** (`/dashboard`)
10. **Cases** (`/cases`, `/cases/:id`, `/cases/new`)
11. **Evidence** (`/evidence`, `/evidence/:id`)
12. **Alerts** (`/alerts`, `/alerts/:id`)
13. **Patrols** (`/patrols`)
14. **Users** (`/users`) - Admin/Commander only
15. **Stations** (`/stations`)
16. **Criminal Records** (`/criminal-records`, `/criminal-records/:id`)
17. **Persons** (`/persons`)
18. **Reports** (`/reports`)
19. **Hotspots** (`/hotspots`)
20. **Audit Logs** (`/audit-logs`) - Admin/Commander only
21. **Profile** (`/profile`)

### Environment Variables
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

### Running the Frontend
```bash
# Install dependencies
cd frontend
npm install

# Development mode
npm run dev

# Production build
npm run build

# Preview production build
npm run preview

# Lint code
npm run lint
```

### Key Features

#### 1. Role-Based Routing
```typescript
// Example from App.tsx
<Route path="/users" element={
  <RoleRoute allowed={["admin","commander"]}>
    <UsersPage />
  </RoleRoute>
} />
```

#### 2. Real-time Updates
```typescript
// Socket.io integration
socket.on('case:updated', (data) => {
  // Update UI in real-time
});

socket.on('alert:new', (alert) => {
  // Show notification
});
```

#### 3. Responsive Design
- Mobile-first Tailwind CSS
- Adaptive layouts
- Touch-friendly interfaces
- Responsive tables and cards

#### 4. Map Visualization
- Leaflet.js integration
- Crime hotspot display
- Patrol route tracking
- Station locations
- Case locations

#### 5. Charts & Analytics
- Recharts integration
- Dashboard visualizations
- Crime trend charts
- Performance metrics

### UI Components (25+)
- Alert Dialog
- Avatar
- Badge
- Button
- Card
- Checkbox
- Collapsible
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

## 🤖 Service 3: ML Service

### Location
`/ml-service`

### Purpose
**AI-powered crime hotspot prediction** and pattern analysis using machine learning algorithms.

### Technology Stack
```json
{
  "runtime": "Python 3.x",
  "framework": "Flask 3.1.0",
  "mlLibrary": "scikit-learn 1.6.1",
  "dataProcessing": "pandas 2.2.3",
  "numericalComputing": "numpy 2.2.4",
  "scientificComputing": "scipy 1.17.1",
  "database": "PyMongo 4.11.3",
  "modelPersistence": "joblib 1.4.2",
  "scheduling": "APScheduler 3.11.2",
  "cors": "Flask-CORS 5.0.1"
}
```

### Port
- **Development**: 5001
- **Production**: Configurable via `ML_PORT` env variable

### Directory Structure
```
ml-service/
├── app.py                 # Flask application
├── pipeline.py            # ML pipeline logic
├── models/                # Saved models (.joblib)
│   ├── kmeans.joblib
│   ├── scaler.joblib
│   ├── classifier.joblib
│   ├── rf.joblib
│   └── feature_profile.joblib
├── requirements.txt       # Python dependencies
├── .env                   # Environment variables
└── .env.example
```

### ML Algorithms

#### 1. K-Means Clustering
**Purpose**: Unsupervised spatial clustering to identify crime concentration zones

**Features**:
- Configurable cluster count (default: 5)
- Silhouette score evaluation
- Convex hull polygon generation
- Risk level assignment

**Output**:
```json
{
  "algorithm": "K-Means",
  "clusters": [
    {
      "clusterId": 0,
      "center": {"lat": 8.5456, "lng": 39.2691},
      "caseCount": 15,
      "dominantCrime": "theft",
      "riskScore": 0.75
    }
  ]
}
```

#### 2. DBSCAN Clustering
**Purpose**: Density-based clustering for arbitrary-shaped crime zones

**Features**:
- Eps=0.3, min_samples=2
- Noise point detection
- Handles outliers
- No predefined cluster count

**Output**:
```json
{
  "algorithm": "DBSCAN",
  "clusters": [...],
  "noisePoints": 5
}
```

#### 3. Random Forest Classifier
**Purpose**: Supervised crime type prediction

**Features**:
- 80/20 train/test split
- Hyperparameter tuning via RandomizedSearchCV
- Feature importance extraction
- Weighted F1 score optimization
- Confusion matrix analysis

**Output**:
```json
{
  "algorithm": "RandomForest",
  "riskGrid": [
    {
      "lat": 8.5456,
      "lng": 39.2691,
      "predictedCrime": "theft",
      "confidence": 0.85
    }
  ]
}
```

### API Endpoints

#### 1. Health Check
```http
GET /api/ml/health
```
Response:
```json
{
  "status": "ok",
  "service": "safenet-ml",
  "version": "1.0.0"
}
```

#### 2. Model Info
```http
GET /api/ml/model-info
```
Response:
```json
{
  "success": true,
  "data": {
    "status": "trained",
    "lastTrained": "2024-01-15T10:30:00Z",
    "trainingStats": {...},
    "algorithms": ["K-Means", "DBSCAN", "Random Forest"],
    "autoRetrain": {
      "enabled": true,
      "intervalDays": 3,
      "nextRun": "2024-01-18T10:30:00Z"
    }
  }
}
```

#### 3. Predict Hotspots
```http
POST /api/ml/predict
Content-Type: application/json

{
  "crimeType": "theft",
  "algorithm": "all",
  "nClusters": 5
}
```

#### 4. Retrain Model
```http
POST /api/ml/retrain
```

#### 5. Schedule Info
```http
GET /api/ml/schedule
```

#### 6. Evaluation Metrics
```http
GET /api/ml/evaluation
```

#### 7. Crime Trends
```http
GET /api/ml/crime-trends?months=6
```

### Feature Engineering

#### Spatial Features
- Latitude
- Longitude
- Lat × Lng interaction
- Distance to center
- Spatial binning (lat_bin, lng_bin)

#### Temporal Features
- Hour of day (0-23)
- Day of week (0-6)
- Month (1-12)
- Weekend indicator (0/1)

#### Case Features
- Priority (low, medium, high, critical)
- Status (pending, registered, assigned, etc.)
- Crime type (13 types)

### Training Process

1. **Data Collection**
   - Fetch geo-located cases from MongoDB
   - Filter by crime type (optional)
   - Minimum 10 cases required

2. **Data Split**
   - 80% training set
   - 20% test set
   - Stratified by crime type

3. **K-Means Training**
   - Fit on training coordinates
   - Evaluate with silhouette score
   - Generate cluster labels

4. **DBSCAN Training**
   - Fit on training coordinates
   - Identify noise points
   - Count clusters

5. **Random Forest Training**
   - Engineer features
   - Hyperparameter tuning (RandomizedSearchCV)
   - Train best model
   - Evaluate on test set

6. **Model Persistence**
   - Save models as .joblib files
   - Store training statistics
   - Update last trained timestamp

7. **Hotspot Generation**
   - Convert clusters to polygons
   - Assign risk levels
   - Store in MongoDB

### Auto-Retraining

**Scheduler**: APScheduler  
**Interval**: Every 3 days (configurable)  
**Trigger**: Background job  
**Process**: Automatic model retraining with latest case data

```python
scheduler.add_job(
    scheduled_retrain,
    trigger="interval",
    days=RETRAIN_INTERVAL_DAYS,
    id="auto_retrain"
)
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
# Install dependencies
cd ml-service
pip install -r requirements.txt

# Run service
python app.py
```

### Model Files
- `kmeans.joblib` - K-Means clustering model
- `scaler.joblib` - Feature scaler (StandardScaler)
- `classifier.joblib` - Random Forest classifier
- `rf.joblib` - Random Forest backup
- `feature_profile.joblib` - Feature defaults

### Evaluation Metrics

#### K-Means
- Silhouette score (train/test)
- Inertia
- Number of clusters

#### DBSCAN
- Clusters found
- Noise points
- Noise ratio
- Silhouette score

#### Random Forest
- Accuracy (train/test)
- Precision (weighted)
- Recall (weighted)
- F1 score (weighted/macro)
- Confusion matrix
- Feature importances
- Classification report

---

## 🔄 Service Communication

### Frontend → Backend
**Protocol**: HTTPS REST API + WebSocket (Socket.io)

**REST API Calls**:
```typescript
// Example: Fetch cases
const response = await axios.get('/api/cases', {
  headers: {
    Authorization: `Bearer ${token}`
  }
});
```

**WebSocket Events**:
```typescript
// Example: Listen for case updates
socket.on('case:updated', (data) => {
  console.log('Case updated:', data);
});
```

### Backend → ML Service
**Protocol**: HTTP REST API

**Example**:
```javascript
// Backend calls ML service
const response = await axios.post(
  `${ML_SERVICE_URL}/api/ml/predict`,
  { crimeType: 'theft', algorithm: 'all' }
);
```

### Backend → MongoDB
**Protocol**: MongoDB Wire Protocol (via Mongoose)

**Example**:
```javascript
// Query cases
const cases = await Case.find({ status: 'pending' })
  .populate('assignedOfficerIds')
  .sort({ createdAt: -1 });
```

### ML Service → MongoDB
**Protocol**: MongoDB Wire Protocol (via PyMongo)

**Example**:
```python
# Fetch cases
cases = list(db.cases.find({
    "location.coordinates.coordinates": {"$exists": True}
}))
```

---

## 🚀 Deployment

### Development
```bash
# Terminal 1: Backend
cd backend
npm run dev

# Terminal 2: Frontend
cd frontend
npm run dev

# Terminal 3: ML Service
cd ml-service
python app.py
```

### Production (Docker)
```yaml
# docker-compose.yml
version: '3.8'
services:
  mongodb:
    image: mongo:6.0
    ports:
      - "27017:27017"
    volumes:
      - mongo-data:/data/db

  backend:
    build: ./backend
    ports:
      - "5000:5000"
    environment:
      - MONGODB_URI=mongodb://mongodb:27017/safenet
    depends_on:
      - mongodb

  frontend:
    build: ./frontend
    ports:
      - "80:80"
    depends_on:
      - backend

  ml-service:
    build: ./ml-service
    ports:
      - "5001:5001"
    environment:
      - MONGODB_URI=mongodb://mongodb:27017/safenet
    depends_on:
      - mongodb

volumes:
  mongo-data:
```

---

## 📊 Service Comparison

| Aspect | Backend | Frontend | ML Service |
|--------|---------|----------|------------|
| **Language** | JavaScript | TypeScript | Python |
| **Runtime** | Node.js | Browser | Python |
| **Framework** | Express.js | React 19 | Flask |
| **Port** | 5000 | 5173 | 5001 |
| **Database** | MongoDB | - | MongoDB |
| **Purpose** | API Server | UI | ML Predictions |
| **Real-time** | Socket.io Server | Socket.io Client | - |
| **Authentication** | JWT Provider | JWT Consumer | - |
| **File Storage** | Multer + Cloudinary | - | joblib |
| **Testing** | - | - | 80/20 split |

---

## 🔐 Security Considerations

### Backend
- JWT authentication
- RBAC authorization
- Rate limiting
- Input validation
- Password hashing
- Audit logging

### Frontend
- Token storage (localStorage)
- Protected routes
- Role-based rendering
- XSS prevention
- CSRF protection

### ML Service
- No authentication (internal only)
- Should be behind firewall
- Only accessible from backend
- No public exposure

---

## 📈 Monitoring & Logging

### Backend
- Morgan request logging
- Audit log middleware
- Error tracking
- Performance monitoring

### Frontend
- Console logging (dev)
- Error boundaries
- Performance metrics
- User analytics

### ML Service
- Training statistics
- Model performance metrics
- Prediction logging
- Scheduler logs

---

**Last Updated**: 2024  
**Version**: 1.0.0  
**System**: SafeNet Adama UPIIS
