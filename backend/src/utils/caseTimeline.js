const { AuditLog } = require('../models');

/** Audit actions that appear on a case investigation timeline */
const CASE_TIMELINE_ACTIONS = [
  'CASE_ASSIGNED',
  'CASE_STATUS_CHANGED',
  'PERSON_CREATED',
  'PERSON_UPDATED',
  'PERSON_DELETED',
  'SUSPECT_LINKED',
  'PERSON_LINKED',
  'PERSON_UNLINKED',
  'SUSPECT_PRIORITY_CHANGED',
  'SUSPECT_STATUS_CHANGED',
  'SUSPECT_MUGSHOT_UPLOADED',
  'CRIMINAL_RECORD_DRAFT_CREATED',
  'CRIMINAL_RECORD_DRAFT_APPROVED',
  'CRIMINAL_RECORD_DRAFT_REJECTED',
  'CRIMINAL_RECORD_OFFICIAL_CREATED',
  'EVIDENCE_COLLECTED',
];

function cap(str) {
  if (!str) return '';
  return str.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Map an audit log document to a timeline entry { _id, text, type, user, createdAt }.
 */
function auditToTimelineEntry(log) {
  const d = log.details || {};
  const name = d.fullName || d.citizenFaydaId || 'Unknown';
  let text;
  let type = 'investigation_update';

  switch (log.action) {
    case 'SUSPECT_LINKED':
      text = `Suspect linked from National ID: ${name} (${d.citizenFaydaId || 'N/A'}) — priority: ${d.suspectPriority || 'low'}`;
      type = 'suspect_linked';
      break;
    case 'PERSON_LINKED':
      text = `Person linked: ${name} as ${cap(d.relationshipType || 'linked person')}`;
      type = 'person_record';
      break;
    case 'PERSON_UNLINKED':
      text = `Person removed from case: ${name} (${cap(d.relationshipType || 'link')})`;
      type = 'person_record';
      break;
    case 'SUSPECT_PRIORITY_CHANGED':
      text = `Suspect priority updated: ${name} — ${cap(d.previousPriority)} → ${cap(d.newPriority)}`;
      type = 'suspect_classification';
      break;
    case 'SUSPECT_STATUS_CHANGED':
      text = `Suspect status updated: ${name} — ${cap(d.previousStatus)} → ${cap(d.newStatus)}`;
      type = 'suspect_classification';
      break;
    case 'SUSPECT_MUGSHOT_UPLOADED':
      text = `Investigation mugshot uploaded for suspect: ${name}`;
      type = 'suspect_mugshot';
      break;
    case 'CRIMINAL_RECORD_DRAFT_CREATED':
      text = `Criminal record draft submitted for ${name} (awaiting commander approval)`;
      type = 'criminal_draft';
      break;
    case 'CRIMINAL_RECORD_DRAFT_APPROVED':
      text = d.note?.includes('existing')
        ? `Criminal record draft approved for ${name} — linked to existing official record`
        : `Criminal record draft approved for ${name} — official criminal record created`;
      type = 'criminal_draft';
      break;
    case 'CRIMINAL_RECORD_DRAFT_REJECTED':
      text = `Criminal record draft rejected for ${name}${d.rejectionReason ? `: ${d.rejectionReason}` : ''}`;
      type = 'criminal_draft';
      break;
    case 'CRIMINAL_RECORD_OFFICIAL_CREATED':
      text = `Official criminal record created for ${name} (${d.nationalId || ''})`;
      type = 'criminal_record';
      break;
    case 'PERSON_CREATED':
      text = `Person registered: ${name}${d.type ? ` (${cap(d.type)})` : ''}`;
      type = 'person_record';
      break;
    case 'PERSON_DELETED':
      text = `Person record archived: ${name}`;
      type = 'person_record';
      break;
    case 'PERSON_UPDATED': {
      const linkChange = Array.isArray(d.updatedFields) && d.updatedFields.includes('caseIds');
      text = linkChange
        ? `Person case links updated: ${name}`
        : `Person record updated: ${name}`;
      type = 'person_record';
      break;
    }
    case 'CASE_ASSIGNED':
      text = d.text || 'Case officers assigned or updated';
      type = 'assignment';
      break;
    case 'CASE_STATUS_CHANGED':
      text = d.text || `Case status changed to ${cap(d.newStatus || d.status || 'updated')}`;
      type = 'status_change';
      break;
    case 'EVIDENCE_COLLECTED':
      text = d.text || `Evidence collected${d.qrCode ? `: ${d.qrCode}` : ''}`;
      type = 'evidence';
      break;
    default:
      text = `${cap(log.action)}: ${name}`;
      type = 'investigation_update';
  }

  if (d.notes && !text.includes(d.notes)) {
    text += ` — Note: ${d.notes}`;
  }

  return {
    _id: `audit-${log._id}`,
    text,
    type,
    user: log.userId,
    createdAt: log.timestamp,
  };
}

/**
 * Fetch all audit-based timeline entries for a case.
 */
async function fetchCaseAuditTimeline(caseId) {
  const caseIdStr = String(caseId);

  const logs = await AuditLog.find({
    $or: [
      { entityType: 'person', 'details.affectedCaseIds': caseIdStr },
      { entityType: 'case_person_link', 'details.caseId': caseIdStr },
      { entityType: 'criminal_record_draft', 'details.caseId': caseIdStr },
      { entityType: 'case', entityId: caseId },
      { entityType: 'criminal_record', 'details.caseId': caseIdStr },
      { entityType: 'evidence', 'details.caseId': caseIdStr },
      {
        action: { $in: CASE_TIMELINE_ACTIONS },
        'details.caseId': caseIdStr,
      },
    ],
  })
    .populate('userId', 'fullName badgeNumber')
    .sort({ timestamp: 1 })
    .lean();

  return logs.map(auditToTimelineEntry);
}

/**
 * Build full timeline: case notes + created + audit events.
 */
function buildCaseTimeline(caseDoc, auditEntries = []) {
  const noteEntries = (caseDoc.notes || []).map((n) => ({
    _id: n._id,
    text: n.text,
    type: n.type,
    user: n.addedBy,
    createdAt: n.createdAt,
  }));

  const createdEntry = {
    _id: `created-${caseDoc._id}`,
    text: `Case ${caseDoc.caseNumber} was created`,
    type: 'status_change',
    user: caseDoc.createdByUser || (typeof caseDoc.createdBy === 'object' ? caseDoc.createdBy : null),
    createdAt: caseDoc.createdAt,
  };

  return [...noteEntries, createdEntry, ...auditEntries].sort(
    (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
  );
}

module.exports = {
  CASE_TIMELINE_ACTIONS,
  auditToTimelineEntry,
  fetchCaseAuditTimeline,
  buildCaseTimeline,
};
