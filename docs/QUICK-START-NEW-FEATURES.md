# Quick Start Guide - New Features

## 🚀 Getting Started

All four new features are ready to use! Here's how to get started quickly.

---

## 1. Alert Escalation Timer ⏰

### ✅ Already Working!
No setup needed - starts automatically when you run the server.

### How It Works
1. Create an alert with high priority
2. If not acknowledged within 15 minutes → Escalates to station commanders
3. After 30 minutes → Escalates to all commanders
4. After 45 minutes → Escalates to admins

### Try It Now
```bash
# Create a test alert
POST /api/alerts
{
  "type": "emergency",
  "priority": "high",
  "title": "Test Alert",
  "message": "This will auto-escalate if not acknowledged",
  "recipientIds": ["officer_id"]
}

# Or manually escalate (commanders/admins only)
POST /api/alerts/:id/escalate
```

### Check Logs
```bash
# Watch escalation in action
tail -f backend/logs/app.log | grep "Alert Escalation"
```

---

## 2. Patrol Hotspot Geofencing 📍

### ✅ Already Working!
Automatically monitors patrol locations.

### How It Works
1. Officer starts patrol
2. Updates location via GPS
3. System checks if location is in any hotspot
4. If in high-risk zone → Automatic alert sent

### Try It Now
```bash
# 1. Start patrol
POST /api/patrols/start
{
  "location": { "lat": 8.5400, "lng": 39.2600 }
}

# 2. Update location (if inside hotspot, alert triggers)
PUT /api/patrols/:id/location
{
  "lat": 8.5456,
  "lng": 39.2691
}
```

### Setup Hotspots
```bash
# Create a test hotspot
POST /api/hotspots
{
  "zoneName": "Test High Risk Zone",
  "riskLevel": "high",
  "geometry": {
    "type": "Polygon",
    "coordinates": [[[39.26, 8.54], [39.27, 8.54], [39.27, 8.55], [39.26, 8.55], [39.26, 8.54]]]
  }
}
```

---

## 3. PDF/CSV Report Export 📄

### ✅ Already Working!
Export any report in 3 formats.

### How It Works
1. Generate a report (as before)
2. Export in your preferred format: PDF, CSV, or JSON

### Try It Now
```bash
# 1. Generate report
POST /api/reports/generate
{
  "type": "case-statistics",
  "period": {
    "start": "2026-01-01",
    "end": "2026-04-30"
  }
}

# 2. Export as PDF
GET /api/reports/:id/export?format=pdf

# 3. Export as CSV
GET /api/reports/:id/export?format=csv

# 4. Export as JSON (default)
GET /api/reports/:id/export
```

### From Browser
```
http://localhost:5000/api/reports/REPORT_ID/export?format=pdf
```
File downloads automatically!

---

## 4. SMS/Push Notifications 📱

### ⚙️ Optional Setup Required

#### Option A: Skip Setup (System Still Works!)
- Notifications will be skipped gracefully
- Socket.io real-time updates still work
- No errors or crashes

#### Option B: Enable SMS (Twilio)
```bash
# 1. Sign up at https://www.twilio.com
# 2. Get credentials
# 3. Add to backend/.env:

TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=+251912345678

# 4. Restart server
npm run dev
```

#### Option C: Enable Push (Firebase)
```bash
# 1. Create project at https://console.firebase.google.com
# 2. Download service account JSON
# 3. Add to backend/.env:

FIREBASE_SERVICE_ACCOUNT_PATH=/path/to/serviceAccountKey.json

# 4. Restart server
npm run dev
```

### Try It Now (Mobile App)
```bash
# 1. Login from mobile app
POST /api/auth/login

# 2. Register device token
POST /api/auth/fcm-token
{
  "fcmToken": "firebase_device_token_from_app"
}

# 3. Create high-priority alert
# → User receives push notification automatically!
```

### Test SMS
```bash
# 1. Add phone number to user profile
PUT /api/users/:id
{
  "phoneNumber": "+251912345678"
}

# 2. Create high-priority alert
# → User receives SMS automatically!
```

---

## 🎯 Quick Test Scenarios

### Scenario 1: Emergency Alert with Escalation
```bash
# 1. Create emergency alert
POST /api/alerts
{
  "type": "emergency",
  "priority": "high",
  "title": "Armed Robbery in Progress",
  "message": "Suspect at Market Square",
  "recipientIds": ["officer_id"]
}

# Result:
# - Officer receives alert via Socket.io
# - If SMS/Push enabled: Officer receives SMS + Push
# - After 15 min: Escalates to commanders
# - Commanders receive SMS + Push
# - All logged to audit trail
```

### Scenario 2: Officer Enters Hotspot
```bash
# 1. Officer updates patrol location
PUT /api/patrols/:id/location
{
  "lat": 8.5456,  # Inside high-risk hotspot
  "lng": 39.2691
}

# Result:
# - Officer receives hotspot entry alert
# - If high-risk: Officer receives SMS + Push warning
# - Station commander notified
# - Event logged to audit trail
# - 30-minute cooldown starts
```

### Scenario 3: Generate and Export Report
```bash
# 1. Generate monthly report
POST /api/reports/generate
{
  "type": "case-statistics",
  "period": {
    "start": "2026-04-01",
    "end": "2026-04-30"
  }
}

# 2. Export as PDF for presentation
GET /api/reports/:id/export?format=pdf

# 3. Export as CSV for Excel analysis
GET /api/reports/:id/export?format=csv

# Result:
# - Professional PDF with charts and tables
# - CSV compatible with Excel/Google Sheets
# - All exports logged to audit trail
```

---

## 📊 Monitoring

### Check Feature Status
```bash
# Server startup logs
npm run dev

# Look for:
# ✅ Alert escalation checker started
# ✅ Twilio SMS initialized (if configured)
# ✅ Firebase Cloud Messaging initialized (if configured)
```

### Monitor Activity
```bash
# Alert escalations
GET /api/audit-logs?action=ALERT_ESCALATED

# Hotspot entries
GET /api/audit-logs?action=PATROL_HOTSPOT_ENTRY

# Report exports
GET /api/audit-logs?action=REPORT_EXPORTED

# Notifications
GET /api/audit-logs?action=FCM_TOKEN_REGISTERED
```

### Real-time Logs
```bash
# Watch all activity
tail -f backend/logs/app.log

# Filter by feature
tail -f backend/logs/app.log | grep "Alert Escalation"
tail -f backend/logs/app.log | grep "Geofencing"
tail -f backend/logs/app.log | grep "SMS"
tail -f backend/logs/app.log | grep "Push"
```

---

## 🔧 Configuration Summary

### Required (None!)
All features work out of the box with graceful degradation.

### Optional
```env
# SMS Notifications (Optional)
TWILIO_ACCOUNT_SID=your_sid
TWILIO_AUTH_TOKEN=your_token
TWILIO_PHONE_NUMBER=+251912345678

# Push Notifications (Optional)
FIREBASE_SERVICE_ACCOUNT_PATH=/path/to/key.json
```

---

## 🎓 Learn More

### Full Documentation
- `docs/NEW-FEATURES-IMPLEMENTATION.md` - Complete feature guide
- `docs/IMPLEMENTATION-SUMMARY.md` - Implementation details
- `docs/codebase-analysis.md` - Full system analysis

### API Documentation
- Swagger UI: http://localhost:5000/api-docs
- All new endpoints documented

---

## 🆘 Troubleshooting

### Alert Escalation Not Working?
```bash
# Check if checker is running
tail -f backend/logs/app.log | grep "escalation checker"

# Should see: "Alert escalation checker started"
```

### Geofencing Not Triggering?
```bash
# 1. Verify hotspots exist
GET /api/hotspots

# 2. Check hotspot coordinates match patrol location
# 3. Verify 30-minute cooldown hasn't been triggered
```

### PDF Export Fails?
```bash
# Check dependencies
npm list pdfkit csv-stringify

# Should show both installed
```

### SMS/Push Not Sending?
```bash
# Check configuration
cat backend/.env | grep TWILIO
cat backend/.env | grep FIREBASE

# Check logs
tail -f backend/logs/app.log | grep "Notification Service"

# Should see initialization messages
```

---

## ✅ Verification Checklist

- [ ] Server starts without errors
- [ ] Alert escalation checker logs appear
- [ ] Can create alerts
- [ ] Can update patrol locations
- [ ] Can export reports as PDF
- [ ] Can export reports as CSV
- [ ] (Optional) SMS notifications working
- [ ] (Optional) Push notifications working

---

## 🎉 You're Ready!

All features are now active and ready to use. Start with the test scenarios above to see them in action!

**Need Help?**
- Check full documentation in `docs/NEW-FEATURES-IMPLEMENTATION.md`
- Review server logs for detailed information
- Test with Postman/Insomnia collections

---

**Quick Start Version**: 1.0  
**Last Updated**: April 30, 2026
