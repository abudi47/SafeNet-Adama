# SafeNet Mobile - Field Officer App

<div align="center">

![SafeNet Mobile](https://img.shields.io/badge/Platform-iOS%20%7C%20Android-blue)
![React Native](https://img.shields.io/badge/React%20Native-Expo-61dafb)
![Version](https://img.shields.io/badge/Version-1.0.0-green)

**Mobile companion app for field officers in the SafeNet Urban Police Integrated Information System**

[Quick Start](#-quick-start) • [Features](#-features) • [Documentation](#-documentation) • [Support](#-support)

</div>

---

## 📱 Overview

SafeNet Mobile is a React Native application that provides field officers with real-time access to critical police operations including GPS patrol tracking, emergency alerts, ID verification, and criminal record lookups.

## ✨ Features

### 🔐 Authentication
- Secure login with badge number and password
- JWT token-based authentication
- Auto-login on app restart
- Secure logout

### 🚓 Patrol Tracking
- Start/end patrol shifts with one tap
- Real-time GPS route tracking (30-second intervals)
- Live route visualization on map
- Duration tracking
- Automatic sync with command center

### 🚨 Real-time Alerts
- Instant push notifications via Socket.io
- Priority-based alerts (High/Medium/Low)
- One-tap acknowledgment
- Alert history and status
- Emergency broadcast reception

### 🔍 ID Lookup
- National ID verification
- Person record search
- Criminal record checks
- Wanted status verification
- Criminal history display with warnings

### 👤 Profile Management
- View officer details
- Station assignment info
- Role and rank display
- Secure session management

## 🚀 Quick Start

### Option 1: Automated Installation (Recommended)

**Windows:**
```bash
cd mobile
install.bat
```

**Mac/Linux:**
```bash
cd mobile
chmod +x install.sh
./install.sh
```

### Option 2: Manual Installation

1. **Install dependencies:**
```bash
cd mobile
npm install
```

2. **Configure API URLs:**

Edit `src/lib/api.js` (line 4):
```javascript
const API_URL = 'http://YOUR_IP:5000/api';
```

Edit `src/lib/socket.js` (line 3):
```javascript
const SOCKET_URL = 'http://YOUR_IP:5000';
```

Replace `YOUR_IP` with your computer's local IP address.

3. **Start backend server:**
```bash
cd backend
npm run dev
```

4. **Start mobile app:**
```bash
cd mobile
npm start
```

5. **Run on device:**
- Install "Expo Go" from Play Store or App Store
- Scan QR code from terminal
- App loads on your device

## 🔐 Test Credentials

```
Badge Number: POL-042
Password: password123
```

## 📖 Documentation

| Document | Description |
|----------|-------------|
| [QUICKSTART.md](QUICKSTART.md) | 5-minute setup guide |
| [SETUP.md](SETUP.md) | Detailed installation and configuration |
| [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md) | Technical architecture and design |

## 🛠️ Tech Stack

| Category | Technology |
|----------|-----------|
| Framework | React Native (Expo) |
| Navigation | React Navigation v6 |
| State | React Context API |
| HTTP | Axios |
| Real-time | Socket.io Client |
| Maps | React Native Maps |
| Location | Expo Location |
| Storage | AsyncStorage |

## 📂 Project Structure

```
mobile/
├── src/
│   ├── screens/              # Application screens
│   │   ├── LoginScreen.js    # Authentication
│   │   ├── PatrolScreen.js   # GPS tracking & maps
│   │   ├── AlertsScreen.js   # Real-time alerts
│   │   ├── LookupScreen.js   # ID verification
│   │   └── ProfileScreen.js  # User profile
│   ├── contexts/
│   │   └── AuthContext.js    # Authentication state
│   └── lib/
│       ├── api.js            # REST API client
│       └── socket.js         # Socket.io client
├── assets/                   # Images and icons
├── App.js                    # Main app component
├── app.json                  # Expo configuration
├── package.json              # Dependencies
├── QUICKSTART.md             # Quick start guide
├── SETUP.md                  # Setup documentation
└── PROJECT_SUMMARY.md        # Technical overview
```

## 🔌 API Integration

### REST Endpoints
```
POST   /api/auth/login              # Login
GET    /api/auth/me                 # Get profile
POST   /api/patrols/start           # Start patrol
PUT    /api/patrols/:id/location    # Update GPS
PUT    /api/patrols/:id/end         # End patrol
GET    /api/alerts                  # Get alerts
PUT    /api/alerts/:id/acknowledge  # Acknowledge alert
GET    /api/persons/lookup/:id      # Person lookup
GET    /api/criminal-records/lookup/:id  # Criminal lookup
```

### Socket.io Events
```javascript
// Receive
alert_broadcast      // New alert
alert_acknowledged   // Alert acknowledged
patrol_started       // Patrol started
patrol_ended         // Patrol ended

// Send
officer_location     // GPS update
```

## 📱 Permissions

| Permission | Purpose | Required |
|------------|---------|----------|
| Location (Foreground) | GPS tracking during patrol | Yes |
| Location (Background) | Continue tracking when minimized | Yes |
| Notifications | Alert push notifications | Recommended |

## 🧪 Testing

### Test Data
- **Officer Badge:** POL-042
- **Password:** password123
- **National ID:** ETH-12345
- **Criminal ID:** ETH-98765

### Test Scenarios
1. ✅ Login with test credentials
2. ✅ Start patrol and move around
3. ✅ Receive and acknowledge alerts
4. ✅ Search for National IDs
5. ✅ View profile and logout

## 🐛 Troubleshooting

### Cannot connect to backend
**Problem:** Network error when logging in

**Solution:**
1. Check backend is running: `curl http://localhost:5000`
2. Update IP in `api.js` and `socket.js` to your local IP
3. Ensure phone and computer on same WiFi
4. Check firewall allows port 5000

### Location not working
**Problem:** GPS tracking doesn't start

**Solution:**
1. Grant location permissions in device settings
2. For emulator: Enable location in settings
3. Restart the app

### Alerts not appearing
**Problem:** Real-time alerts don't show

**Solution:**
1. Check socket connection in console
2. Verify SOCKET_URL is correct
3. Test by creating alert from web dashboard

### Build errors
**Solution:**
```bash
rm -rf node_modules
npm install
expo start -c
```

## 🚀 Deployment

### Development
```bash
npm start          # Start dev server
npm run android    # Run on Android
npm run ios        # Run on iOS
```

### Production Build
```bash
expo build:android  # Build APK/AAB
expo build:ios      # Build IPA
```

## 📊 Performance

- **App Size:** ~50MB
- **Startup Time:** <3 seconds
- **GPS Update:** Every 30 seconds
- **API Timeout:** 10 seconds
- **Offline Support:** Coming soon

## 🔄 Roadmap

- [ ] Offline mode with local storage
- [ ] Photo capture for evidence
- [ ] Voice notes
- [ ] Biometric authentication
- [ ] Dark mode
- [ ] Multi-language (Amharic, Oromo)
- [ ] Emergency SOS button
- [ ] Case quick actions

## 💡 Tips

### Finding Your IP Address

**Windows:**
```bash
ipconfig
```
Look for "IPv4 Address"

**Mac/Linux:**
```bash
ifconfig
```
Look for "inet" address

**For Android Emulator:** Use `10.0.2.2` instead of `localhost`

### View Console Logs
- Shake device → "Debug Remote JS"
- Open browser console

### Reload App
- Shake device → "Reload"
- Or press `r` in terminal

## 🤝 Support

Need help? Check these resources:

1. **Quick Issues:** See [QUICKSTART.md](QUICKSTART.md)
2. **Setup Problems:** See [SETUP.md](SETUP.md)
3. **Technical Details:** See [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md)
4. **Backend Logs:** Check `backend/` console output

## 📄 License

Part of SafeNet UPIIS - Adama City Police Force

---

<div align="center">

**Built with ❤️ for field officers**

[Report Bug](https://github.com/your-repo/issues) • [Request Feature](https://github.com/your-repo/issues)

</div>
