# SafeNet Mobile - Quick Start Guide

## 🚀 Get Started in 5 Minutes

### Step 1: Install Dependencies

```bash
cd mobile
npm install
```

### Step 2: Configure Backend URL

**IMPORTANT:** Update the API URLs in these files:

1. **mobile/src/lib/api.js** - Line 4:
```javascript
const API_URL = 'http://YOUR_IP:5000/api';
```

2. **mobile/src/lib/socket.js** - Line 3:
```javascript
const SOCKET_URL = 'http://YOUR_IP:5000';
```

**Finding Your IP Address:**

- **Windows:** Run `ipconfig` in CMD, look for IPv4 Address
- **Mac/Linux:** Run `ifconfig` or `ip addr`, look for inet address
- **Example:** `192.168.1.100`

**For Android Emulator:** Use `10.0.2.2` instead of `localhost`

### Step 3: Start Backend

Make sure your backend is running:

```bash
cd backend
npm install
npm run dev
```

Backend should show: `Server running on port 5000`

### Step 4: Run Mobile App

```bash
cd mobile
npm start
```

This opens Expo Dev Tools in your browser.

### Step 5: Run on Device

**Option A: Physical Device (Recommended)**
1. Install "Expo Go" app from Play Store or App Store
2. Scan QR code from Expo Dev Tools
3. App loads on your device

**Option B: Android Emulator**
```bash
npm run android
```

**Option C: iOS Simulator** (Mac only)
```bash
npm run ios
```

## 🔐 Test Login

Use these credentials:

- **Badge Number:** `POL-042`
- **Password:** `password123`

## ✅ Features to Test

### 1. Login
- Enter badge number and password
- Should see welcome message
- Navigate to main app

### 2. Patrol Tracking
- Tap "Patrol" tab
- Grant location permission
- Tap "START PATROL"
- Move around to see GPS tracking
- Tap "END PATROL" to stop

### 3. Alerts
- Tap "Alerts" tab
- View active alerts
- Tap "ACKNOWLEDGE" on any alert
- Create alert from web dashboard to test real-time

### 4. ID Lookup
- Tap "Lookup" tab
- Enter National ID: `ETH-12345`
- Tap "Search"
- View person/criminal records

### 5. Profile
- Tap "Profile" tab
- View your officer details
- Tap "Logout" to sign out

## 🐛 Troubleshooting

### "Network Error" when logging in

**Problem:** Can't connect to backend

**Fix:**
1. Check backend is running: Open `http://localhost:5000` in browser
2. Update IP in `api.js` and `socket.js` to your computer's IP
3. Ensure phone and computer are on same WiFi network
4. Check firewall isn't blocking port 5000

### Location not working

**Problem:** GPS tracking doesn't start

**Fix:**
1. Grant location permissions in device settings
2. For emulator: Enable location in emulator settings
3. Restart the app

### Alerts not appearing

**Problem:** Real-time alerts don't show

**Fix:**
1. Check socket connection in console logs
2. Verify SOCKET_URL is correct
3. Create alert from web dashboard to test

### App crashes on startup

**Fix:**
```bash
# Clear cache and reinstall
rm -rf node_modules
npm install
expo start -c
```

## 📱 App Structure

```
Tabs:
├── Patrol    - Start/end patrol, GPS tracking
├── Alerts    - View and acknowledge alerts
├── Lookup    - Search National IDs
└── Profile   - View details, logout
```

## 🔧 Development Tips

### View Console Logs
- Shake device to open dev menu
- Tap "Debug Remote JS"
- Open browser console to see logs

### Reload App
- Shake device → "Reload"
- Or press `r` in terminal

### Clear Cache
```bash
expo start -c
```

## 📞 Need Help?

Common issues:
1. **Can't connect:** Update IP addresses in api.js and socket.js
2. **Location error:** Grant permissions in device settings
3. **Build error:** Run `npm install` again

## 🎯 Next Steps

Once the app is working:
1. Test all features with real data
2. Create alerts from web dashboard
3. Test patrol tracking by moving around
4. Try ID lookup with different National IDs
5. Check profile information is correct

## 📝 Notes

- App requires active internet connection
- Backend must be running for app to work
- GPS tracking works best outdoors
- Socket.io provides real-time alerts
- All data syncs with backend database

---

**Ready to deploy?** See SETUP.md for production build instructions.
