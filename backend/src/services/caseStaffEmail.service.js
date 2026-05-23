const { User } = require('../models');
const email = require('./email.service');

function portalCaseLink(caseId) {
  const base = (process.env.APP_PUBLIC_URL || process.env.FRONTEND_URL || '').replace(/\/$/, '');
  if (!base || !caseId) return null;
  return `${base}/cases/${caseId}`;
}

function excludeActor(recipients, actingUser) {
  if (!actingUser?._id) return recipients;
  const id = actingUser._id.toString();
  return recipients.filter((u) => u._id.toString() !== id);
}

async function loadStationLeadsAndAdmins(stationId) {
  if (!stationId) return [];
  const sid = stationId._id || stationId;
  const [leads, admins] = await Promise.all([
    User.find({ stationId: sid, role: { $in: ['commander', 'cso'] }, status: 'active' })
      .select('_id email fullName')
      .lean(),
    User.find({ role: 'admin', status: 'active' }).select('_id email fullName').lean(),
  ]);
  return [...leads, ...admins];
}

function dedupeById(users) {
  const map = new Map();
  for (const u of users) {
    if (u?.email && u._id) map.set(u._id.toString(), u);
  }
  return [...map.values()];
}

/**
 * After case assignment: email each assignee; email station leads + admins (deduped) with a summary.
 */
async function notifyStaffAssignment(caseDoc, officerIds, notes, actingUser) {
  if (!email.isConfigured || !Array.isArray(officerIds) || officerIds.length === 0) return;

  const assignees = await User.find({ _id: { $in: officerIds }, status: 'active' })
    .select('_id email fullName badgeNumber')
    .lean();

  const assignerLabel = actingUser?.fullName
    ? `${actingUser.fullName}${actingUser.badgeNumber ? ` (${actingUser.badgeNumber})` : ''}`
    : 'A supervisor';

  const assigneeSummary = assignees.map((o) => `${o.fullName} (${o.badgeNumber})`).join(', ');
  const link = portalCaseLink(caseDoc._id);

  const assigneeIdSet = new Set(assignees.map((a) => a._id.toString()));

  const assigneeSends = assignees
    .filter((officer) => officer.email)
    .map((officer) =>
      email
        .sendStaffCaseAssignedToOfficer({
          to: officer.email,
          staffName: officer.fullName,
          caseNumber: caseDoc.caseNumber,
          crimeType: caseDoc.crimeType,
          notes,
          assignerLabel,
          link,
        })
        .then((result) => {
          if (!result.sent) {
            console.warn(
              `[Email] staff assignment (officer) not sent for ${caseDoc.caseNumber} → ${officer.email}: ${result.reason || 'unknown'}`
            );
          }
        })
    );

  const broadcastPool = await loadStationLeadsAndAdmins(caseDoc.stationId);
  const broadcastRecipients = excludeActor(
    dedupeById(broadcastPool.filter((u) => !assigneeIdSet.has(u._id.toString()))),
    actingUser
  );

  const noticeSends = broadcastRecipients
    .filter((u) => u.email)
    .map((u) =>
      email
        .sendStaffCaseAssignmentNotice({
          to: u.email,
          staffName: u.fullName,
          caseNumber: caseDoc.caseNumber,
          crimeType: caseDoc.crimeType,
          assigneeSummary,
          notes,
          assignerLabel,
          link,
        })
        .then((result) => {
          if (!result.sent) {
            console.warn(
              `[Email] staff assignment (notice) not sent for ${caseDoc.caseNumber} → ${u.email}: ${result.reason || 'unknown'}`
            );
          }
        })
    );

  await Promise.allSettled([...assigneeSends, ...noticeSends]);
}

/**
 * On case status change: email assigned staff + station leads + admins (deduped), excluding the actor.
 */
async function notifyStaffStatusChange(caseDoc, { previousStatus, newStatus, reason, actingUser }) {
  if (!email.isConfigured) return;

  const assigned =
    caseDoc.assignedOfficerIds?.length > 0
      ? await User.find({ _id: { $in: caseDoc.assignedOfficerIds }, status: 'active' })
          .select('_id email fullName')
          .lean()
      : [];

  const others = await loadStationLeadsAndAdmins(caseDoc.stationId);
  const recipients = excludeActor(dedupeById([...assigned, ...others]), actingUser);

  const link = portalCaseLink(caseDoc._id);

  const sends = recipients
    .filter((u) => u.email)
    .map((u) =>
      email
        .sendStaffCaseStatusChanged({
          to: u.email,
          staffName: u.fullName,
          caseNumber: caseDoc.caseNumber,
          crimeType: caseDoc.crimeType,
          previousStatus,
          newStatus,
          reason,
          link,
        })
        .then((result) => {
          if (!result.sent) {
            console.warn(
              `[Email] staff status change not sent for ${caseDoc.caseNumber} → ${u.email}: ${result.reason || 'unknown'}`
            );
          }
        })
    );

  await Promise.allSettled(sends);
}

module.exports = {
  notifyStaffAssignment,
  notifyStaffStatusChange,
};
