# Action Center - Quick User Guide 🎯

## What is the Action Center?

The **Action Center** is your personal task manager that shows exactly what needs your attention right now, organized by priority.

---

## Where to Find It

### 1. Dashboard Widget
**Location**: Top of your dashboard page  
**Updates**: Every 2 minutes automatically

```
http://localhost:3000/dashboard
         ↓
┌─────────────────────────────────────────────┐
│ 🎯 Action Required                     [8]  │
│ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ │
│ 🔴 5 Unassigned Cases                       │
│    → Assign officers now    [Assign Now]    │
│                                             │
│ ⚠️  2 Critical Priority Cases               │
│    → Review immediately     [Review]        │
└─────────────────────────────────────────────┘
```

### 2. Notification Bell
**Location**: Top-right corner of every page  
**Updates**: Every 1 minute automatically

```
Top Navigation Bar
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
[Language] [Theme] 🔔[8] [Profile ▼]
                    ↑
                 Click here!
```

---

## Priority Levels

### 🔴 CRITICAL (Red)
**What it means**: Needs immediate attention NOW  
**Examples**:
- Unassigned cases waiting > 2 hours
- Critical priority cases
- System alerts
- Overdue updates > 3 days

**Visual**: Red background, pulsing dot, red button

### ⚠️ URGENT (Orange)
**What it means**: Important, handle today  
**Examples**:
- Multiple unassigned cases
- Pending reviews
- High workload warnings
- Cases needing updates

**Visual**: Orange background, solid indicator

### ℹ️ INFO (Blue)
**What it means**: Normal priority, handle when possible  
**Examples**:
- Pending FIRs
- Rejected cases to review
- Cases needing more information
- Ready for review

**Visual**: Blue background, outline button

---

## What You'll See (By Role)

### 👔 Admin
```
🎯 Action Required (12 items)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🔴 15 Unassigned Cases
   → Cases awaiting officer assignment
   [Assign Now]

🔴 3 Critical Alerts
   → Immediate attention required
   [View Alerts]

⚠️  5 Cases Pending Closure
   → Final review needed
   [Review]

⚠️  2 Stations Overwhelmed
   → Consider redistributing resources
   [View Stations]
```

### 🎖️ Commander
```
🎯 Action Required (8 items)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🔴 5 Unassigned Cases
   → Assign officers now
   [Assign Now]

🔴 2 Critical Priority Cases
   → Review immediately
   [Review]

⚠️  3 Cases Pending Review
   → Approve or send back
   [Review]

ℹ️  Station at 85% Capacity
   → Consider workload balancing
   [View Workload]
```

### 📋 CSO (Customer Service Officer)
```
🎯 Action Required (7 items)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⚠️  4 Pending FIRs
   → Complete registration
   [Complete]

ℹ️  2 Cases Need More Info
   → Contact reporters
   [Contact]

ℹ️  1 Case Rejected
   → Review and resubmit
   [Review]
```

### 🔍 Investigator
```
🎯 Action Required (6 items)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⚠️  3 Cases Assigned to You
   → Start investigation
   [View Cases]

🔴 2 Cases Overdue for Update
   → Add progress note
   [Update]

ℹ️  1 Case Ready for Review
   → Submit for commander review
   [Submit]
```

### 👮 Officer
```
🎯 Action Required (5 items)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⚠️  2 New Assignments
   → Acknowledge and start
   [View]

🔴 1 High Priority Case
   → Requires immediate attention
   [View]

ℹ️  2 Cases Need Status Update
   → Update progress
   [Update]
```

---

## How to Use

### Step 1: Check Your Dashboard
1. Login to SafeNet
2. Go to Dashboard (automatic after login)
3. Look at the Action Center widget at the top
4. See your pending actions organized by priority

### Step 2: Take Action
1. **Critical items** (red) - Handle immediately
2. **Urgent items** (orange) - Handle today
3. **Info items** (blue) - Handle when possible

### Step 3: Click to Navigate
- Click any action button (e.g., "Assign Now")
- You'll be taken directly to the relevant page
- Complete the action
- Return to dashboard to see updated count

### Step 4: Monitor Progress
- Watch the badge counter decrease as you complete actions
- Refresh manually by clicking the "Refresh" button
- Or wait for auto-refresh (every 2 minutes)

---

## Notification Bell Features

### Badge Counter
```
🔔 [8]  ← Total pending actions
```

### Dropdown Menu
Click the bell to see:
```
┌─────────────────────────────────────────────┐
│ Notifications                      8 pending │
├─────────────────────────────────────────────┤
│ 🔴 CRITICAL (2)                             │
│   • 5 Unassigned Cases                      │
│   • 2 Critical Priority Cases               │
│                                             │
│ ⚠️  URGENT (3)                              │
│   • 3 Cases Pending Review                  │
│   • Station at 85% capacity                 │
│                                             │
│ ℹ️  INFO (3)                                │
│   • 4 Pending FIRs                          │
│   • 1 Case Rejected                         │
│                                             │
│ [View All Actions]                          │
└─────────────────────────────────────────────┘
```

### Quick Navigation
- Click any item in the dropdown
- Navigate directly to that action
- Dropdown closes automatically

---

## Tips & Best Practices

### 🎯 Prioritize Effectively
1. **Start with Critical** (red items) - These are time-sensitive
2. **Then Urgent** (orange items) - Handle same day
3. **Finally Info** (blue items) - When you have time

### ⏰ Check Regularly
- **Morning**: Check Action Center when you start work
- **Midday**: Quick check after lunch
- **End of Day**: Clear remaining items

### 🔔 Use the Bell
- Click the bell for quick overview
- No need to go to dashboard every time
- See all actions in one place

### ✅ Complete Actions
- Don't just view - take action!
- Complete the task fully
- Watch your counter go down

### 📊 Monitor Trends
- Notice patterns in your actions
- If always overwhelmed, discuss with supervisor
- Use data to improve workflow

---

## Common Scenarios

### Scenario 1: "I have too many actions!"
**Solution**:
1. Focus on CRITICAL items first
2. Delegate if possible (commanders/admin)
3. Discuss workload with supervisor
4. Complete quick wins to reduce count

### Scenario 2: "I don't see any actions"
**Possible Reasons**:
- ✅ Great! You're all caught up
- Check if you're assigned to a station
- Verify your role permissions
- Refresh the page

### Scenario 3: "Action count not updating"
**Solutions**:
1. Click "Refresh" button manually
2. Wait for auto-refresh (2 minutes)
3. Complete the action fully
4. Check internet connection

### Scenario 4: "Wrong actions showing"
**Check**:
- Logged in with correct account?
- Correct station selected?
- Role permissions correct?
- Contact admin if issue persists

---

## Keyboard Shortcuts (Coming Soon)

Future enhancements will include:
- `Ctrl/Cmd + K` - Open Action Center
- `Ctrl/Cmd + N` - Open Notifications
- `1-9` - Quick navigate to action #1-9
- `R` - Refresh actions
- `Esc` - Close dropdown

---

## Mobile Usage

### On Mobile Devices
- Action Center widget is fully responsive
- Notification bell accessible from top bar
- Touch-friendly buttons
- Swipe to refresh (coming soon)

### Best Practices
- Check notifications on the go
- Complete quick actions from mobile
- Use desktop for complex tasks

---

## Troubleshooting

### Problem: "Action Center not loading"
**Solutions**:
1. Check internet connection
2. Refresh the page (F5)
3. Clear browser cache
4. Try different browser
5. Contact IT support

### Problem: "Notification bell shows wrong count"
**Solutions**:
1. Click refresh button
2. Wait for auto-refresh
3. Logout and login again
4. Clear browser cache

### Problem: "Can't click action buttons"
**Solutions**:
1. Check if page fully loaded
2. Disable browser extensions
3. Try different browser
4. Report to IT support

---

## FAQ

**Q: How often does it update?**  
A: Dashboard widget updates every 2 minutes, notification bell every 1 minute.

**Q: Can I customize priorities?**  
A: Not yet, but coming in future update!

**Q: Can I snooze actions?**  
A: Not yet, but planned for Phase 3.

**Q: Does it work offline?**  
A: No, requires internet connection for real-time data.

**Q: Can I see completed actions?**  
A: Not yet, but action history is planned for Phase 3.

**Q: Why don't I see certain actions?**  
A: Actions are role-specific. You only see actions relevant to your role.

**Q: Can I get desktop notifications?**  
A: Not yet, but planned for Phase 3.

**Q: How do I report a bug?**  
A: Contact your system administrator or IT support.

---

## Getting Help

### Support Channels
1. **System Administrator** - For account/permission issues
2. **IT Support** - For technical problems
3. **Supervisor** - For workflow questions
4. **User Manual** - For detailed documentation

### Feedback
We want to hear from you!
- What actions are most useful?
- What's missing?
- How can we improve?

Contact your administrator to provide feedback.

---

## Summary

✅ **Action Center** shows what needs your attention  
✅ **Organized by priority** (Critical, Urgent, Info)  
✅ **One-click navigation** to relevant pages  
✅ **Auto-updates** every 1-2 minutes  
✅ **Role-specific** actions for your job  
✅ **Mobile-friendly** for on-the-go access  

**Start using it today to boost your productivity!** 🚀

---

**Last Updated**: May 1, 2026  
**Version**: 1.0  
**Status**: Active  
