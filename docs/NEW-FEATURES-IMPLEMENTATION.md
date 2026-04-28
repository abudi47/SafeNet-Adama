# SafeNet UPIIS - New Features Implementation Guide

## Overview

This document describes the four new features implemented to enhance the SafeNet UPIIS system:

1. **Alert Escalation Timer** - Automatic escalation of unacknowledged alerts
2. **Patrol Hotspot Geofencing** - Automatic alerts when officers enter high-risk zones
3. **PDF/CSV Report Export** - Export reports in multiple formats
4. **SMS/Push Notifications** - Real-time notifications via SMS and mobile push

---

## 1. Alert Escalation Timer ✅

### Description
Automatically escalates unacknowledged alerts through a hierarchy of supervisors after 15-minute intervals.

### Escalation Levels
- **Level 0**: Initial alert to assigned officers
- **Level 1**: Escalate to station commanders (after 15 min)
- **Level 2**: Escalate to all commanders (after 30 min)
- **Level 3**: Escalate to system administrators (after 45 min)

### Implementation Files
- `backend/src/models/Alert.js` - Added escalation fields
- `backend/src/services/alertEscalation.service.js` - Escalation logic
- `backend/src/controllers/alerts.controller.js` - Manual escalation endpoint
- `backend/src/routes/alerts.routes.js` - Escalation route
- `backend/src/server.js` - Start escalation checker on boot

### New Alert Model Fields
```javascript
{
  escalationLevel: Number,        // 0-3
  escalatedAt: Date,              // Last escalation timestamp
  escalatedTo: [ObjectId],        // Users who received escalation
  requiresAcknowledgment: Boolean,// Whether alert needs acknowledgment
  acknowledgmentDeadline: Date,   // Auto-set to 15 min from creation
}
```

### API Endpoints

#### Manual Escalation
```http
POST /api/alerts/:id/escalate
Authorization: Bearer <token>
Roles: commander, admin
```

**Response:**
```json
{
  "success": true,
  "message": "Alert escalated successfully",
  "data": { ... }
}
```

### Socket.io Events
- `alert:escalated` - Sent to newly escalated recipients
- `alert:escalation_occurred` - Broadcast to commanders/admins

### Background Process
- Runs every 5 minutes
- Checks for alerts past their acknowledgment deadline
- Automatically escalates unacknowledged alerts
- Logs all escalations to audit trail

### Usage Example
```javascript
// Alert is created with automatic 15-minute deadline
const alert = await Alert.create({
  type: 'emergency',
  priority: 'high',
  title: 'Armed Robbery in Progress',
  message: 'Suspect armed with knife at Market Square',
  recipientIds: [officerId1, officerId2],
  requiresAcknowledgment: true, // Auto-set deadline
});

// After 15 minutes without full acknowledgment:
// - Escalates to station commanders
// - Sends SMS/Push notifications
// - Emits Socket.io events
// - Logs to audit trail
```

---

## 2. Patrol Hotspot Geofencing ✅

### Description
Monitors patrol GPS locations and automatically triggers alerts when officers enter high-risk crime hotspots.

### Implementation Files
- `backend/src/services/geofencing.service.js` - Geofencing logic
- `backend/src/controllers/patrols.controller.js` - Integrated into location updates
- `backend/src/models/PatrolLog.js` - Existing model (no changes)
- `backend/src/models/Hotspot.js` - Existing model (no changes)

### Features
- **Point-in-Polygon Detection**: Ray-casting algorithm to check if GPS point is inside hotspot
- **Entry Alerts**: Automatic alerts when entering high/critical risk zones
- **Exit Notifications**: Optional notifications when leaving hotspots
- **Cooldown Period**: 30-minute cooldown to prevent alert spam
- **Distance Calculation**: Haversine formula for accurate distance measurements

### Geofencing Logic
```javascript
// When patrol location is updated:
1. Get all active hotspots from database
2. Check if new location is inside any hotspot polygon
3. If inside and no recent alert (30 min cooldown):
   - Create alert for officer
   - Notify station supervisors
   - Send SMS/Push for high/critical risk zones
   - Emit Socket.io events
   - Log to audit trail
```

### Socket.io Events
- `patrol:hotspot_entry` - Officer entered hotspot
- `patrol:hotspot_exit` - Officer exited hotspot

### API Integration
```http
PUT /api/patrols/:id/location
Authorization: Bearer <token>
Content-Type: application/json

{
  "lat": 8.5456,
  "lng": 39.2691
}
```

**Automatic Actions:**
- Checks for hotspot entry/exit
- Triggers alerts if in high-risk zone
- Sends notifications to officer and supervisors

### Alert Cooldown
- Prevents spam: Same officer + same hotspot = 30-minute cooldown
- Stored in memory (Map structure)
- Automatically cleaned up every hour

### Usage Example
```javascript
// Officer updates patrol location
await patrol.route.push({ lat: 8.5456, lng: 39.2691 });

// Geofencing service automatically:
// 1. Checks if location is in any hotspot
// 2. If in "HIGH" risk zone:
//    - Creates alert for officer
//    - Sends SMS: "You are entering Kebele 05 - HIGH risk zone"
//    - Sends push notification
//    - Notifies station commander
//    - Logs event to audit trail
```

---

## 3. PDF/CSV Report Export ✅

### Description
Export system reports in PDF, CSV, or JSON formats for offline analysis and record-keeping.

### Implementation Files
- `backend/src/services/reportExport.service.js` - Export logic
- `backend/src/controllers/reports.controller.js` - Enhanced export endpoint
- `backend/package.json` - Added `pdfkit` and `csv-stringify`

### Dependencies
```bash
npm install pdfkit csv-stringify
```

### Supported Report Types
1. **Case Statistics** - Cases by status, crime type, trends
2. **Crime Trends** - Monthly trends, crime type breakdown
3. **Patrol Summary** - Officer patrol hours, activity
4. **Alert Summary** - Alert response rates, priorities
5. **Officer Performance** - Case closure rates, avg days to close

### API Endpoint
```http
GET /api/reports/:id/export?format=pdf
Authorization: Bearer <token>
Roles: commander, admin

Query Parameters:
- format: pdf | csv | json (default: json)
```

### PDF Features
- Professional header with SafeNet branding
- Report title and generation timestamp
- Structured tables and sections
- Page numbers and footer
- Automatic pagination

### CSV Features
- Comma-separated values
- Proper quoting for special characters
- Header row included
- Compatible with Excel, Google Sheets

### Usage Example

#### Generate and Export PDF
```javascript
// 1. Generate report
POST /api/reports/generate
{
  "type": "case-statistics",
  "period": {
    "start": "2026-01-01",
    "end": "2026-04-30"
  },
  "station": "station_id_here"
}

// Response: { success: true, data: { _id: "report_id" } }

// 2. Export as PDF
GET /api/reports/report_id/export?format=pdf

// Response: PDF file download
// Filename: Station_case_statistics_Report_report_id.pdf
```

#### Export as CSV
```javascript
GET /api/reports/report_id/export?format=csv

// Response: CSV file download
// Content:
// Status,Count,Percentage
// pending,45,22.5%
// investigating,80,40.0%
// closed,75,37.5%
```

### Report Structure (PDF)
```
┌─────────────────────────────────────┐
│     SafeNet UPIIS Report            │
│   Case Statistics Report            │
│   Generated: Apr 30, 2026 10:30 AM │
├─────────────────────────────────────┤
│                                     │
│ Summary                             │
│ Total Cases: 200                    │
│ Date Range: Jan 1 - Apr 30, 2026   │
│                                     │
│ Cases by Status                     │
│ ┌────────────┬───────┬──────────┐  │
│ │ Status     │ Count │ Percent  │  │
│ ├────────────┼───────┼──────────┤  │
│ │ Pending    │ 45    │ 22.5%    │  │
│ │ Investigating│ 80  │ 40.0%    │  │
│ │ Closed     │ 75    │ 37.5%    │  │
│ └────────────┴───────┴──────────┘  │
│                                     │
│ Cases by Crime Type                 │
│ • Theft: 60 cases                   │
│ • Assault: 45 cases                 │
│ • Robbery: 30 cases                 │
│                                     │
├─────────────────────────────────────┤
│ Page 1 of 1 | SafeNet Adama UPIIS  │
└─────────────────────────────────────┘
```

---

## 4. SMS/Push Notifications ✅

### Description
Send real-time notifications via SMS (Twilio) and mobile push notifications (Firebase Cloud Messaging).

### Implementation Files
- `backend/src/services/notification.service.js` - Notification logic
- `backend/src/models/User.js` - Added `phoneNumber` and `fcmToken` fields
- `backend/src/controllers/auth.controller.js` - FCM token registration
- `backend/src/routes/auth.routes.js` - FCM token endpoints
- `backend/package.json` - Added `twilio` and `firebase-admin`

### Dependencies
```bash
npm install twilio firebase-admin
```

### Environment Variables
```env
# Twilio SMS Configuration
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=+251912345678

# Firebase Push Notifications
FIREBASE_SERVICE_ACCOUNT_PATH=/path/to/serviceAccountKey.json
```

### User Model Updates
```javascript
{
  phoneNumber: String,  // E.164 format: +251912345678
  fcmToken: String,     // Firebase Cloud Messaging device token
}
```

### Notification Types

#### 1. Alert Notifications
```javascript
// High-priority alerts trigger SMS + Push
await sendAlertNotification(user, alert);

// SMS: "[SafeNet Alert] Armed Robbery in Progress\nSuspect at Market Square"
// Push: Title: "🚨 HIGH Priority Alert"
//       Body: "Armed Robbery in Progress"
//       Data: { alertId, type, priority, message }
```

#### 2. Case Assignment
```javascript
await sendCaseAssignmentNotification(user, caseDoc);

// SMS: "[SafeNet] You have been assigned to case CS-2026-001 (Theft)"
// Push: Title: "📋 New Case Assignment"
//       Body: "Case CS-2026-001: Theft"
```

#### 3. Hotspot Warnings
```javascript
await sendHotspotWarning(user, hotspot);

// SMS: "[SafeNet Warning] You are entering Kebele 05 - HIGH risk zone"
// Push: Title: "⚠️ HIGH Risk Zone"
//       Body: "Entering Kebele 05"
```

#### 4. Password Reset
```javascript
await sendPasswordResetNotification(user, resetToken);

// SMS: "[SafeNet] Your password reset code is: ABC123. Valid for 1 hour."
```

### API Endpoints

#### Register FCM Token
```http
POST /api/auth/fcm-token
Authorization: Bearer <token>
Content-Type: application/json

{
  "fcmToken": "firebase_device_token_here"
}
```

**Response:**
```json
{
  "success": true,
  "message": "FCM token registered successfully"
}
```

#### Remove FCM Token (Logout)
```http
DELETE /api/auth/fcm-token
Authorization: Bearer <token>
```

### Integration Points

#### Alert Escalation
```javascript
// In alertEscalation.service.js
const commanders = await User.find({ role: 'commander' })
  .select('phoneNumber fcmToken');

await sendBulkAlertNotifications(commanders, alert);
```

#### Geofencing
```javascript
// In geofencing.service.js
if (hotspot.riskLevel === 'high') {
  await sendHotspotWarning(officer, hotspot);
}
```

### Graceful Degradation
- If Twilio not configured: SMS silently skipped, logs warning
- If Firebase not configured: Push silently skipped, logs warning
- System continues to function with Socket.io real-time updates

### Phone Number Format
```javascript
// Auto-converts to E.164 format
"0912345678"  → "+251912345678"  // Ethiopia
"+251912345678" → "+251912345678" // Already formatted
```

### Usage Example

#### Mobile App Integration
```javascript
// 1. User logs in on mobile app
POST /api/auth/login
{
  "badgeNumber": "POL-001",
  "password": "password"
}

// 2. Register FCM token
POST /api/auth/fcm-token
{
  "fcmToken": "firebase_token_from_device"
}

// 3. User receives push notifications automatically
// - High-priority alerts
// - Case assignments
// - Hotspot warnings
// - System announcements

// 4. On logout, remove token
DELETE /api/auth/fcm-token
```

---

## Configuration Guide

### 1. Alert Escalation
No configuration needed - starts automatically with server.

### 2. Geofencing
Requires hotspots to be defined in database:
```javascript
POST /api/hotspots
{
  "zoneName": "Kebele 05 Market Area",
  "riskLevel": "high",
  "geometry": {
    "type": "Polygon",
    "coordinates": [[[lng1, lat1], [lng2, lat2], ...]]
  }
}
```

### 3. Report Export
No configuration needed - works out of the box.

### 4. SMS/Push Notifications

#### Twilio Setup
1. Sign up at https://www.twilio.com
2. Get Account SID and Auth Token
3. Purchase a phone number
4. Add to `.env`:
```env
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=+251912345678
```

#### Firebase Setup
1. Create Firebase project at https://console.firebase.google.com
2. Enable Cloud Messaging
3. Download service account key JSON
4. Add to `.env`:
```env
FIREBASE_SERVICE_ACCOUNT_PATH=/path/to/serviceAccountKey.json
```

---

## Testing

### Alert Escalation
```bash
# 1. Create high-priority alert
POST /api/alerts
{
  "type": "emergency",
  "priority": "high",
  "title": "Test Alert",
  "message": "Testing escalation",
  "recipientIds": ["officer_id"],
  "requiresAcknowledgment": true
}

# 2. Wait 15 minutes (or modify ESCALATION_INTERVAL for testing)
# 3. Check escalation in audit logs
GET /api/audit-logs?action=ALERT_ESCALATED

# 4. Manually trigger escalation
POST /api/alerts/:id/escalate
```

### Geofencing
```bash
# 1. Start patrol
POST /api/patrols/start
{
  "location": { "lat": 8.5400, "lng": 39.2600 }
}

# 2. Update location to inside hotspot
PUT /api/patrols/:id/location
{
  "lat": 8.5456,  # Inside hotspot coordinates
  "lng": 39.2691
}

# 3. Check for hotspot entry alert
GET /api/alerts?type=crime

# 4. Check audit logs
GET /api/audit-logs?action=PATROL_HOTSPOT_ENTRY
```

### Report Export
```bash
# 1. Generate report
POST /api/reports/generate
{
  "type": "case-statistics",
  "period": { "start": "2026-01-01", "end": "2026-04-30" }
}

# 2. Export as PDF
GET /api/reports/:id/export?format=pdf

# 3. Export as CSV
GET /api/reports/:id/export?format=csv

# 4. Export as JSON
GET /api/reports/:id/export?format=json
```

### SMS/Push Notifications
```bash
# 1. Register FCM token
POST /api/auth/fcm-token
{
  "fcmToken": "test_token"
}

# 2. Create high-priority alert (triggers SMS/Push)
POST /api/alerts
{
  "type": "emergency",
  "priority": "high",
  "title": "Test Notification",
  "message": "Testing SMS and Push",
  "recipientIds": ["user_id_with_phone_and_fcm"]
}

# 3. Check server logs for notification status
# [SMS] Sent to +251912345678: SMxxxxx
# [Push] Sent to 1 devices: 1 successful, 0 failed
```

---

## Monitoring & Logs

### Alert Escalation Logs
```
[Alert Escalation] Starting escalation checker...
[Alert Escalation] Found 3 alerts to check
[Alert Escalation] Escalating alert 507f1f77bcf86cd799439011 to level 1
[Alert Escalation] Successfully escalated alert 507f1f77bcf86cd799439011 to level 1
```

### Geofencing Logs
```
[Geofencing] Alert triggered: Officer POL-001 entered Kebele 05 (high risk)
[Geofencing] Officer POL-001 exited Kebele 05
```

### Notification Logs
```
[Notification Service] Twilio SMS initialized
[Notification Service] Firebase Cloud Messaging initialized
[SMS] Sent to +251912345678: SM1234567890abcdef
[Push] Sent to 5 devices: 4 successful, 1 failed
[Push] Failed token abc123: Invalid registration token
```

### Report Export Logs
```
[Report Export] Generating PDF for case-statistics
[Report Export] PDF generation completed: 45KB
[Report Export] CSV generation completed: 2.3KB
```

---

## Performance Considerations

### Alert Escalation
- Runs every 5 minutes (configurable)
- Processes only active, unacknowledged alerts
- Minimal database queries with proper indexing

### Geofencing
- Point-in-polygon check: O(n) where n = polygon vertices
- Cooldown cache in memory (Map structure)
- Automatic cleanup every hour

### Report Export
- PDF generation: ~100-500ms for typical reports
- CSV generation: ~10-50ms
- Streams large files to prevent memory issues

### Notifications
- SMS: ~1-3 seconds per message (Twilio API)
- Push: ~100-500ms for batch (Firebase API)
- Async processing - doesn't block main thread

---

## Security Considerations

1. **Alert Escalation**: Only commanders/admins can manually escalate
2. **Geofencing**: Officers can only update their own patrol locations
3. **Report Export**: Only commanders/admins can export reports
4. **Notifications**: FCM tokens stored securely, not exposed in API responses
5. **Phone Numbers**: Validated and formatted to E.164 standard
6. **Audit Trail**: All actions logged with user ID and timestamp

---

## Future Enhancements

### Alert Escalation
- [ ] Configurable escalation intervals per alert type
- [ ] Custom escalation chains per station
- [ ] Email notifications for escalations

### Geofencing
- [ ] Proximity alerts (approaching hotspot)
- [ ] Historical hotspot entry analytics
- [ ] Custom geofence shapes (circles, routes)

### Report Export
- [ ] Excel (.xlsx) format support
- [ ] Scheduled report generation
- [ ] Email delivery of reports
- [ ] Custom report templates

### Notifications
- [ ] WhatsApp integration
- [ ] Telegram bot integration
- [ ] Voice call alerts for critical situations
- [ ] Notification preferences per user

---

## Troubleshooting

### Alert Escalation Not Working
1. Check server logs for escalation checker startup
2. Verify alerts have `requiresAcknowledgment: true`
3. Check `acknowledgmentDeadline` is in the past
4. Verify escalation level < 3

### Geofencing Not Triggering
1. Verify hotspots exist in database
2. Check hotspot geometry is valid GeoJSON Polygon
3. Verify patrol location is inside hotspot coordinates
4. Check 30-minute cooldown hasn't been triggered

### PDF Export Fails
1. Check `pdfkit` is installed: `npm list pdfkit`
2. Verify report data structure matches expected format
3. Check server has write permissions (for temp files)

### SMS Not Sending
1. Verify Twilio credentials in `.env`
2. Check phone number format (+251...)
3. Verify Twilio account has credits
4. Check server logs for Twilio errors

### Push Notifications Not Working
1. Verify Firebase service account JSON path
2. Check FCM token is registered for user
3. Verify mobile app has Firebase SDK configured
4. Check server logs for Firebase errors

---

## Support

For issues or questions:
1. Check server logs: `tail -f backend/logs/app.log`
2. Review audit logs: `GET /api/audit-logs`
3. Test with Postman/Insomnia collections
4. Contact system administrator

---

**Document Version**: 1.0  
**Last Updated**: April 30, 2026  
**Author**: SafeNet Development Team
