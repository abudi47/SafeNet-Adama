# Case Assignment Optimization - Solving the Admin Bottleneck

## Problem Statement

**Current Workflow Issue**: 
If admins must manually review and assign ALL cases from ALL stations, they will be overwhelmed with workload, causing:
- Delayed case assignments
- Bottleneck in the system
- Reduced response times
- Admin burnout

## 🎯 Recommended Solutions

---

## Solution 1: **Station-Level Assignment (Recommended)**

### Concept
Distribute assignment authority to **Station Commanders** instead of centralizing it with admins.

### Updated Workflow

```
Public → Crime Report Submitted
   ↓
CSO → Verification & FIR Creation (Status: pending → registered)
   ↓
Station Commander → Case Assignment (Status: registered → assigned)
   ↓
Officer → Field Response
   ↓
Investigator → Investigation
   ↓
Station Commander → Closure Approval (Status: → closed)
```

### Benefits
✅ **Distributed workload** - Each station handles its own cases
✅ **Faster assignments** - Commanders know their team's availability
✅ **Better context** - Commanders understand local crime patterns
✅ **Scalability** - System scales with number of stations
✅ **Admin oversight** - Admins monitor but don't micromanage

### Role Changes

#### Station Commander (Enhanced Role)
- **Can assign cases** within their station
- **Can reassign cases** if needed
- **Approves case closure**
- **Monitors station performance**

#### Admin (Strategic Role)
- **Monitors all stations** via dashboard
- **Handles cross-station cases** (crimes spanning multiple jurisdictions)
- **Reassigns cases** if station is overwhelmed
- **Reviews performance metrics**
- **Intervenes only when needed**

### Implementation

#### Already Supported in Your System! ✅
Your current codebase already supports this:

```javascript
// In cases.controller.js - assign method
// Commanders can already assign cases!
authorize('admin', 'commander')  // ← Commander has permission
```

#### What Needs to Change

**1. Update Documentation/Training**
- Clarify that commanders handle routine assignments
- Admins handle exceptions and oversight

**2. Add Station-Scoped Dashboard for Commanders**
```javascript
// Commander sees only their station's cases
GET /api/cases?stationId=<commander_station>&status=registered
```

**3. Add Workload Balancing Indicators**
```javascript
// Show officer workload to help commanders decide
GET /api/users?stationId=<id>&role=investigator
// Response includes: activeCases, avgCaseLoad, availability
```

---

## Solution 2: **Auto-Assignment with ML (Advanced)**

### Concept
Automatically assign cases based on:
- Officer workload
- Officer expertise (crime type specialization)
- Officer location (proximity to crime scene)
- Historical performance (case closure rate)

### Workflow

```
CSO → Creates FIR (Status: pending → registered)
   ↓
System → Auto-assigns to best available officer
   ↓
Commander → Reviews and approves auto-assignment (or reassigns)
   ↓
Officer → Receives notification and starts work
```

### Auto-Assignment Algorithm

```javascript
function autoAssignCase(caseDoc) {
  // 1. Get available investigators at the station
  const investigators = await User.find({
    stationId: caseDoc.stationId,
    role: 'investigator',
    status: 'active'
  });

  // 2. Calculate score for each investigator
  const scores = investigators.map(inv => {
    let score = 100;
    
    // Factor 1: Current workload (lower is better)
    const activeCases = inv.activeCaseCount || 0;
    score -= activeCases * 10;
    
    // Factor 2: Expertise match (crime type)
    if (inv.specializations?.includes(caseDoc.crimeType)) {
      score += 30;
    }
    
    // Factor 3: Proximity to crime scene
    const distance = calculateDistance(inv.lastKnownLocation, caseDoc.location);
    score -= distance * 0.1; // Closer is better
    
    // Factor 4: Performance (case closure rate)
    score += (inv.closureRate || 0.5) * 20;
    
    return { investigator: inv, score };
  });

  // 3. Select investigator with highest score
  const best = scores.sort((a, b) => b.score - a.score)[0];
  
  return best.investigator;
}
```

### Benefits
✅ **Instant assignment** - No waiting for manual review
✅ **Fair distribution** - Balances workload automatically
✅ **Optimal matching** - Considers expertise and location
✅ **Commander oversight** - Can override if needed

### Implementation Status
⚠️ **Not yet implemented** - Would require new service

---

## Solution 3: **Hybrid Approach (Best of Both Worlds)**

### Concept
Combine auto-assignment with human oversight.

### Workflow

```
CSO → Creates FIR (Status: pending → registered)
   ↓
System → Auto-suggests 3 best officers (with scores)
   ↓
Commander → Reviews suggestions and assigns (1-click)
   ↓
Officer → Receives notification
```

### Benefits
✅ **Speed** - Auto-suggestion is instant
✅ **Control** - Commander makes final decision
✅ **Transparency** - Shows reasoning (scores)
✅ **Learning** - System improves over time

---

## Solution 4: **Priority-Based Routing**

### Concept
Route cases based on priority and complexity.

### Routing Rules

| Case Priority | Crime Type | Assignment Method |
|---------------|------------|-------------------|
| **Low** | Petty theft, vandalism | Auto-assign to available officer |
| **Medium** | Burglary, assault | Commander assigns from suggestions |
| **High** | Armed robbery, murder | Commander assigns + Admin notified |
| **Critical** | Terrorism, kidnapping | Admin assigns + Multi-station coordination |

### Benefits
✅ **Efficient** - Routine cases handled automatically
✅ **Focused** - Commanders handle important cases
✅ **Escalation** - Admins handle critical cases only

---

## 📊 Comparison Matrix

| Solution | Speed | Workload Reduction | Complexity | Recommended For |
|----------|-------|-------------------|------------|-----------------|
| **Station-Level Assignment** | Fast | High | Low | ✅ **Immediate implementation** |
| **Auto-Assignment (ML)** | Instant | Very High | High | Future enhancement |
| **Hybrid Approach** | Fast | High | Medium | Best long-term solution |
| **Priority-Based Routing** | Fast | High | Medium | Large-scale deployments |

---

## 🚀 Recommended Implementation Plan

### Phase 1: **Immediate** (Already Supported!)
**Enable Station-Level Assignment**

1. **Update Role Documentation**
   - Clarify commanders handle routine assignments
   - Admins handle exceptions and oversight

2. **Add Commander Dashboard View**
   ```javascript
   // Show unassigned cases at commander's station
   GET /api/cases?stationId=<commander_station>&status=registered
   ```

3. **Add Officer Workload Indicators**
   ```javascript
   // Show active case count per officer
   GET /api/users/:id/workload
   ```

### Phase 2: **Short-Term** (1-2 weeks)
**Add Auto-Suggestion System**

1. **Create Assignment Suggestion Service**
   ```javascript
   // backend/src/services/caseAssignment.service.js
   async function suggestOfficers(caseDoc) {
     // Calculate scores based on workload, expertise, location
     // Return top 3 candidates with reasoning
   }
   ```

2. **Add Suggestion Endpoint**
   ```javascript
   GET /api/cases/:id/assignment-suggestions
   // Returns: [
   //   { officer: {...}, score: 85, reason: "Low workload, expertise match" },
   //   { officer: {...}, score: 78, reason: "Nearby location" },
   //   { officer: {...}, score: 72, reason: "High closure rate" }
   // ]
   ```

3. **Update Frontend**
   - Show suggestions when commander assigns case
   - Display scores and reasoning
   - Allow 1-click assignment

### Phase 3: **Medium-Term** (1-2 months)
**Add Full Auto-Assignment**

1. **Implement Auto-Assignment Logic**
2. **Add Commander Override**
3. **Add Performance Tracking**
4. **Refine Algorithm Based on Data**

---

## 🔧 Quick Implementation: Station-Level Assignment

### Step 1: Update Case Assignment Controller

```javascript
// backend/src/controllers/cases.controller.js

exports.assign = async (req, res, next) => {
  try {
    const { assignedOfficerIds } = req.body;
    const caseDoc = await Case.findById(req.params.id);

    if (!caseDoc) {
      return res.status(404).json({ success: false, message: 'Case not found' });
    }

    // Authorization check
    if (req.user.role === 'commander') {
      // Commanders can only assign cases in their station
      if (caseDoc.stationId.toString() !== req.user.stationId.toString()) {
        return res.status(403).json({ 
          success: false, 
          message: 'You can only assign cases in your station' 
        });
      }
    }
    // Admins can assign any case (no restriction)

    // Verify officers are from the same station
    const officers = await User.find({ 
      _id: { $in: assignedOfficerIds },
      stationId: caseDoc.stationId 
    });

    if (officers.length !== assignedOfficerIds.length) {
      return res.status(400).json({ 
        success: false, 
        message: 'All assigned officers must be from the case station' 
      });
    }

    caseDoc.assignedOfficerIds = assignedOfficerIds;
    caseDoc.status = 'assigned';
    await caseDoc.save();

    // Send notifications to assigned officers
    // ... existing notification code ...

    res.json({ success: true, data: caseDoc });
  } catch (err) {
    next(err);
  }
};
```

### Step 2: Add Workload Endpoint

```javascript
// backend/src/controllers/users.controller.js

exports.getWorkload = async (req, res, next) => {
  try {
    const userId = req.params.id;
    
    // Get active cases assigned to this officer
    const activeCases = await Case.countDocuments({
      assignedOfficerIds: userId,
      status: { $nin: ['closed', 'rejected'] }
    });

    // Get average case closure time
    const closedCases = await Case.find({
      assignedOfficerIds: userId,
      status: 'closed'
    }).select('createdAt updatedAt');

    let avgDaysToClose = 0;
    if (closedCases.length > 0) {
      const totalDays = closedCases.reduce((sum, c) => {
        const days = (c.updatedAt - c.createdAt) / (1000 * 60 * 60 * 24);
        return sum + days;
      }, 0);
      avgDaysToClose = totalDays / closedCases.length;
    }

    // Calculate workload status
    let workloadStatus = 'available';
    if (activeCases >= 10) workloadStatus = 'overloaded';
    else if (activeCases >= 5) workloadStatus = 'busy';

    res.json({
      success: true,
      data: {
        userId,
        activeCases,
        closedCases: closedCases.length,
        avgDaysToClose: avgDaysToClose.toFixed(1),
        workloadStatus
      }
    });
  } catch (err) {
    next(err);
  }
};
```

### Step 3: Add Route

```javascript
// backend/src/routes/users.routes.js

router.get('/:id/workload', authenticate, authorize('commander', 'admin'), ctrl.getWorkload);
```

### Step 4: Update Frontend (Commander Dashboard)

```typescript
// frontend/src/pages/commander/CaseAssignment.tsx

function CaseAssignmentPage() {
  const [unassignedCases, setUnassignedCases] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [workloads, setWorkloads] = useState({});

  useEffect(() => {
    // Load unassigned cases for this station
    api.get('/cases?status=registered').then(res => {
      setUnassignedCases(res.data.data);
    });

    // Load officers with workload
    api.get('/users?role=investigator').then(res => {
      const officers = res.data.data;
      setOfficers(officers);

      // Load workload for each officer
      officers.forEach(officer => {
        api.get(`/users/${officer._id}/workload`).then(res => {
          setWorkloads(prev => ({
            ...prev,
            [officer._id]: res.data.data
          }));
        });
      });
    });
  }, []);

  const assignCase = async (caseId, officerId) => {
    await api.put(`/cases/${caseId}/assign`, {
      assignedOfficerIds: [officerId]
    });
    // Refresh list
  };

  return (
    <div>
      <h1>Unassigned Cases</h1>
      {unassignedCases.map(case => (
        <div key={case._id}>
          <h3>{case.caseNumber} - {case.crimeType}</h3>
          <p>Priority: {case.priority}</p>
          
          <h4>Assign to:</h4>
          {officers.map(officer => {
            const workload = workloads[officer._id];
            return (
              <button 
                key={officer._id}
                onClick={() => assignCase(case._id, officer._id)}
                className={workload?.workloadStatus === 'overloaded' ? 'disabled' : ''}
              >
                {officer.fullName}
                {workload && (
                  <span>
                    ({workload.activeCases} active cases - {workload.workloadStatus})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
```

---

## 📈 Expected Impact

### Before (Centralized Admin Assignment)
- **Admin workload**: 100+ cases/day across all stations
- **Assignment time**: 5-10 minutes per case
- **Daily time**: 8-16 hours (impossible!)
- **Bottleneck**: Severe

### After (Station-Level Assignment)
- **Commander workload**: 10-20 cases/day per station
- **Assignment time**: 2-3 minutes per case (knows team)
- **Daily time**: 30-60 minutes per commander
- **Bottleneck**: Eliminated ✅

### With Auto-Suggestion (Phase 2)
- **Assignment time**: 30 seconds per case (1-click)
- **Daily time**: 10-15 minutes per commander
- **Accuracy**: 85%+ (learns over time)

---

## 🎯 Conclusion

**Recommended Approach**: 

1. **Immediate**: Enable station-level assignment (already supported!)
2. **Short-term**: Add auto-suggestion system
3. **Long-term**: Full auto-assignment with ML

This approach:
- ✅ Eliminates admin bottleneck
- ✅ Scales with system growth
- ✅ Maintains human oversight
- ✅ Improves response times
- ✅ Balances workload fairly

**Your system already supports distributed assignment - just update the workflow documentation and add workload indicators!**

---

**Document Version**: 1.0  
**Date**: April 30, 2026  
**Status**: Ready for Implementation
