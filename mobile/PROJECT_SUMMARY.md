# SafeNet Mobile - Project Summary

## 📱 Overview

A React Native mobile application for field officers in the SafeNet Urban Police Integrated Information System (UPIIS). Built with Expo for cross-platform deployment on iOS and Android.

## 🎯 Purpose

Provides field officers with mobile access to:
- Real-time patrol tracking with GPS
- Emergency alert notifications
- National ID verification
- Criminal record lookups
- Officer profile management

## 🏗️ Architecture

```
┌─────────────────────────────────────────┐
│         Mobile App (React Native)        │
│  ┌────────┬────────┬────────┬─────────┐ │
│  │ Patrol │ Alerts │ Lookup │ Profile │ │
│  └────────┴────────┴────────┴─────────┘ │
└──────────────┬──────────────────────────┘
               │
               ├─── HTTP/REST ───┐
               │                  │
               ├─── WebSocket ────┤
               │                  │
┌──────────────▼──────────────────▼────────┐
│         Backend API (Node.js)             │
│  ┌──────────────────────────────────┐    │
│  │  Auth │ Patrols │ Alerts │ etc.  │    │
│  └──────────────────────────────────┘    │
└──────────────┬────────────────────────────┘
               │
┌──────────────▼────────────────────────────┐
│         MongoDB Database                   │
└────────────────────────────────────────────┘
```

## 📂 Project Structure

```
mobile/
├── src/
│   ├── screens/              # App screens
│   │   ├── LoginScreen.js    # Authentication
│   │   ├── PatrolScreen.js   # GPS tracking
│   │   ├── AlertsScreen.js   # Real-time alerts
│   │   ├── LookupScreen.js   # ID verification
│   │   └── ProfileScreen.js  # User profile
│   ├── contexts/
│   │   └── AuthContext.js    # Auth state management
│   └── lib/
│       ├── api.js            # REST API client
│       └── socket.js         # Socket.io client
├── assets/                   # Images and icons
├── App.js                    # Main app component
├── app.json                  # Expo configuration
├── package.json              # Dependencies
├── .env                      # Environment variables
├── README.md                 # Full documentation
├── SETUP.md                  # Detailed setup guide
└── QUICKSTART.md             # Quick start guide
```

## 🔑 Key Features

### 1. Authentication
- Badge number + password login
- JWT token-based auth
- Secure token storage (AsyncStorage)
- Auto-login on app restart

### 2. Patrol Tracking
- Start/end patrol shifts
- Real-time GPS tracking (30s intervals)
- Route visualization on map
- Duration tracking
- Automatic location updates to server

### 3. Real-time Alerts
- Socket.io push notifications
- Priority-based alerts (high/medium/low)
- Alert acknowledgment
- Alert history
- Visual priority indicators

### 4. ID Lookup
- National ID search
- Person record lookup
- Criminal record check
- Wanted status verification
- Criminal history display

### 5. Profile Management
- View officer details
- Station assignment info
- Role and rank display
- Secure logout

## 🛠️ Tech Stack

| Category | Technology |
|----------|-----------|
| **Framework** | React Native (Expo) |
| **Navigation** | React Navigation v6 |
| **State Management** | React Context API |
| **HTTP Client** | Axios |
| **Real-time** | Socket.io Client |
| **Maps** | React Native Maps |
| **Location** | Expo Location |
| **Storage** | AsyncStorage |
| **UI** | React Native Components |

## 🔌 API Integration

### REST Endpoints Used

```javascript
// Authentication
POST   /api/auth/login
GET    /api/auth/me
POST   /api/auth/logout

// Patrols
POST   /api/patrols/start
PUT    /api/patrols/:id/location
PUT    /api/patrols/:id/end
GET    /api/patrols/active

// Alerts
GET    /api/alerts
PUT    /api/alerts/:id/acknowledge

// Lookups
GET    /api/persons/lookup/:nationalId
GET    /api/criminal-records/lookup/:nationalId
```

### Socket.io Events

```javascript
// Listen for
- alert_broadcast      // New alert received
- alert_acknowledged   // Alert acknowledged by someone
- patrol_started       // Patrol started
- patrol_ended         // Patrol ended

// Emit
- officer_location     // GPS location update
```

## 🔐 Security Features

- JWT token authentication
- Secure token storage
- Auto-logout on 401 errors
- Token refresh on app restart
- HTTPS communication (production)
- Role-based access control

## 📊 Data Flow

### Login Flow
```
User enters credentials
    ↓
POST /api/auth/login
    ↓
Receive JWT token + user data
    ↓
Store in AsyncStorage
    ↓
Initialize Socket.io connection
    ↓
Navigate to main app
```

### Patrol Flow
```
Officer taps "Start Patrol"
    ↓
Request location permission
    ↓
POST /api/patrols/start
    ↓
Start GPS tracking (30s intervals)
    ↓
PUT /api/patrols/:id/location (every 30s)
    ↓
Officer taps "End Patrol"
    ↓
PUT /api/patrols/:id/end
    ↓
Stop GPS tracking
```

### Alert Flow
```
Commander creates alert (web)
    ↓
Backend emits 'alert_broadcast'
    ↓
Mobile app receives via Socket.io
    ↓
Show push notification
    ↓
Display in Alerts tab
    ↓
Officer taps "Acknowledge"
    ↓
PUT /api/alerts/:id/acknowledge
    ↓
Update UI
```

## 🎨 UI/UX Design

### Color Scheme
- **Primary:** #1e40af (Blue)
- **Success:** #16a34a (Green)
- **Warning:** #d97706 (Orange)
- **Danger:** #dc2626 (Red)
- **Background:** #f9fafb (Light Gray)

### Navigation
- Bottom tab navigation (4 tabs)
- Stack navigation for auth flow
- Smooth transitions
- Native feel

## 📱 Permissions Required

| Permission | Purpose | When Requested |
|------------|---------|----------------|
| Location (Foreground) | GPS tracking during patrol | On patrol start |
| Location (Background) | Continue tracking when app minimized | On patrol start |
| Notifications | Alert push notifications | On app launch |

## 🚀 Deployment

### Development
```bash
npm start          # Start Expo dev server
npm run android    # Run on Android
npm run ios        # Run on iOS
```

### Production
```bash
expo build:android  # Build APK/AAB
expo build:ios      # Build IPA
```

## 📈 Performance

- **App Size:** ~50MB (with dependencies)
- **Startup Time:** <3 seconds
- **GPS Update Interval:** 30 seconds
- **API Timeout:** 10 seconds
- **Socket Reconnection:** 5 attempts

## 🧪 Testing

### Test Credentials
- Badge: `POL-042`
- Password: `password123`

### Test Data
- National ID: `ETH-12345`
- Criminal ID: `ETH-98765`

## 🔄 Future Enhancements

- [ ] Offline mode with local storage
- [ ] Photo capture for evidence
- [ ] Voice notes
- [ ] Biometric authentication
- [ ] Push notification badges
- [ ] Dark mode
- [ ] Multi-language support (Amharic, Oromo)
- [ ] Case quick actions
- [ ] Emergency SOS button

## 📝 Development Notes

### Environment Variables
Update these in `src/lib/api.js` and `src/lib/socket.js`:
- `API_URL`: Backend REST API endpoint
- `SOCKET_URL`: Backend Socket.io endpoint

### Common Issues
1. **Network errors:** Update IP addresses to your local IP
2. **Location errors:** Grant permissions in device settings
3. **Socket errors:** Check backend Socket.io is running
4. **Build errors:** Clear cache with `expo start -c`

## 👥 User Roles Supported

- **Officer:** Full mobile access (primary user)
- **Investigator:** Can use for field work
- **Admin:** Can use for monitoring
- **Commander:** Can use for oversight

## 📞 Support

For issues:
1. Check QUICKSTART.md for common solutions
2. Review SETUP.md for detailed configuration
3. Check backend logs for API errors
4. Verify network connectivity

## 📄 License

Part of SafeNet UPIIS - Adama City Police Force

---

**Version:** 1.0.0  
**Last Updated:** 2026  
**Platform:** iOS & Android  
**Framework:** React Native (Expo)
