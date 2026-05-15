# SafeNet Mobile - Setup Guide

## Prerequisites

- Node.js 18+ installed
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)
- Android Studio (for Android) or Xcode (for iOS)
- Physical device or emulator

## Installation Steps

### 1. Install Dependencies

```bash
cd mobile
npm install
```

### 2. Configure Environment

Create `.env` file in the mobile directory:

```bash
cp .env.example .env
```

Update the API URLs to point to your backend server:

```env
API_URL=http://YOUR_BACKEND_IP:5000/api
SOCKET_URL=http://YOUR_BACKEND_IP:5000
```

**Important Notes:**
- Replace `YOUR_BACKEND_IP` with your actual backend server IP
- If testing on physical device, use your computer's local IP (not localhost)
- If using emulator:
  - Android: Use `10.0.2.2` instead of `localhost`
  - iOS: Use `localhost` or your computer's IP

### 3. Start Backend Server

Make sure your backend is running:

```bash
cd backend
npm install
npm run dev
```

Backend should be running on `http://localhost:5000`

### 4. Run Mobile App

```bash
cd mobile
npm start
```

This will open Expo Dev Tools in your browser.

### 5. Run on Device/Emulator

**Option A: Physical Device**
1. Install Expo Go app from Play Store (Android) or App Store (iOS)
2. Scan the QR code from Expo Dev Tools
3. App will load on your device

**Option B: Android Emulator**
```bash
npm run android
```

**Option C: iOS Simulator** (Mac only)
```bash
npm run ios
```

## Testing

### Test Credentials

Use these credentials from the backend seed data:

**Officer Account:**
- Badge Number: `POL-042`
- Password: `password123`

**Admin Account:**
- Badge Number: `ADM-001`
- Password: `password123`

### Test Features

1. **Login**: Use test credentials above
2. **Patrol**: 
   - Grant location permissions
   - Start patrol to begin GPS tracking
   - Move around to see route tracking
   - End patrol to stop tracking

3. **Alerts**:
   - Create an alert from web dashboard
   - Should appear in mobile app
   - Acknowledge the alert

4. **Lookup**:
   - Search for National ID: `ETH-12345`
   - Should return person/criminal records

## Troubleshooting

### Cannot Connect to Backend

**Problem**: API requests fail with network error

**Solutions**:
1. Check backend is running: `curl http://localhost:5000/api/health`
2. Update `.env` with correct IP address
3. Ensure firewall allows connections
4. For Android emulator, use `10.0.2.2` instead of `localhost`

### Location Not Working

**Problem**: GPS tracking doesn't work

**Solutions**:
1. Grant location permissions in device settings
2. For emulator, simulate location in emulator settings
3. Check Expo Location package is installed

### Socket Connection Fails

**Problem**: Real-time alerts not received

**Solutions**:
1. Check SOCKET_URL in `.env`
2. Verify backend Socket.io is running
3. Check network allows WebSocket connections

### Build Errors

**Problem**: npm install fails or build errors

**Solutions**:
```bash
# Clear cache and reinstall
rm -rf node_modules
rm package-lock.json
npm install

# Clear Expo cache
expo start -c
```

## Network Configuration

### Finding Your Local IP

**Windows:**
```bash
ipconfig
```
Look for "IPv4 Address" under your active network adapter

**Mac/Linux:**
```bash
ifconfig
```
Look for "inet" address under your active network interface

### Backend CORS Configuration

Ensure backend allows mobile app origin. In `backend/src/server.js`:

```javascript
const cors = require('cors');
app.use(cors({
  origin: '*', // For development only
  credentials: true
}));
```

## Production Build

### Android APK

```bash
expo build:android
```

### iOS IPA

```bash
expo build:ios
```

## Project Structure

```
mobile/
├── src/
│   ├── screens/          # All app screens
│   │   ├── LoginScreen.js
│   │   ├── PatrolScreen.js
│   │   ├── AlertsScreen.js
│   │   ├── LookupScreen.js
│   │   └── ProfileScreen.js
│   ├── contexts/         # React contexts
│   │   └── AuthContext.js
│   └── lib/             # Utilities
│       ├── api.js       # API client
│       └── socket.js    # Socket.io client
├── assets/              # Images and icons
├── App.js              # Main app component
├── app.json            # Expo configuration
├── package.json        # Dependencies
└── .env                # Environment variables
```

## Support

For issues or questions:
1. Check backend logs for API errors
2. Check mobile console for client errors
3. Verify network connectivity
4. Ensure all dependencies are installed
