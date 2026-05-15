const nodemailer = require('nodemailer');

const isSmtpConfigured = !!(
  process.env.SMTP_HOST &&
  process.env.SMTP_PORT &&
  process.env.SMTP_USER &&
  process.env.SMTP_PASS
);

/** Brevo / Sendinblue HTTP API (port 443). Use on Render free tier — outbound SMTP 587/465 is blocked. */
const brevoApiKey = process.env.BREVO_API_KEY?.trim();

const isConfigured = !!(brevoApiKey || isSmtpConfigured);

let cachedTransport = null;

function getTransport() {
  if (!isSmtpConfigured) return null;
  if (cachedTransport) return cachedTransport;
  const port = parseInt(process.env.SMTP_PORT, 10);
  cachedTransport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    // 465 = implicit TLS, otherwise STARTTLS
    secure: port === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
    // Prevent hanging requests when SMTP is unreachable in production
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
  });
  return cachedTransport;
}

if (brevoApiKey) {
  console.log('[Email] Brevo transactional API configured (HTTPS — works on hosts that block SMTP)');
}
if (isSmtpConfigured) {
  console.log(`[Email] SMTP configured (${process.env.SMTP_HOST}:${process.env.SMTP_PORT})`);
}
if (!isConfigured) {
  console.log('[Email] No email channel — set BREVO_API_KEY or full SMTP_* — password reset URLs may log to console only');
}

function fromAddress() {
  return process.env.SMTP_FROM || `SafeNet <no-reply@${process.env.SMTP_HOST || 'localhost'}>`;
}

/** Parse "Name <email@domain>" for Brevo REST sender object */
function parseSenderForBrevo(fromStr) {
  const s = String(fromStr || '').trim();
  const inBrackets = s.match(/<\s*([^>\s]+)\s*>/);
  const email = inBrackets
    ? inBrackets[1]
    : s.includes('@')
      ? s.replace(/^["']|["']$/g, '').trim()
      : null;
  if (!email || !email.includes('@')) {
    throw new Error('SMTP_FROM must be "Name <email@domain>" or a bare email for Brevo API');
  }
  const beforeLt = s.split('<')[0].trim().replace(/^["']|["']$/g, '').trim();
  const name = beforeLt || 'SafeNet';
  return { name, email };
}

async function sendViaBrevoApi({ to, subject, text, html, logLabel }) {
  if (!brevoApiKey) {
    return { sent: false, reason: 'brevo-api-not-configured' };
  }
  let sender;
  try {
    sender = parseSenderForBrevo(fromAddress());
  } catch (err) {
    console.error(`[Email] ${logLabel} Brevo sender:`, err.message);
    return { sent: false, reason: 'invalid-from' };
  }

  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'api-key': brevoApiKey,
      },
      body: JSON.stringify({
        sender: { name: sender.name, email: sender.email },
        to: [{ email: to }],
        subject,
        htmlContent: html,
        textContent: text,
      }),
      signal: controller.signal,
    });
    clearTimeout(t);
    if (res.ok) {
      return { sent: true };
    }
    const errBody = await res.text();
    console.error(`[Email] ${logLabel} Brevo API HTTP ${res.status}:`, errBody.slice(0, 800));
    return { sent: false, reason: 'send-failed' };
  } catch (err) {
    clearTimeout(t);
    console.error(`[Email] ${logLabel} Brevo API failed:`, err.message);
    return { sent: false, reason: 'send-failed' };
  }
}

function humanizeStatus(status) {
  if (!status) return 'Updated';
  return String(status)
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

async function sendEmail({ to, subject, text, html, logLabel }) {
  if (brevoApiKey) {
    return sendViaBrevoApi({ to, subject, text, html, logLabel });
  }

  const transport = getTransport();
  if (!transport) {
    console.warn(`[Email] ${logLabel} skipped — no BREVO_API_KEY and SMTP not fully configured`);
    return { sent: false, reason: 'smtp-not-configured' };
  }

  try {
    await transport.sendMail({
      from: fromAddress(),
      to,
      subject,
      text,
      html,
    });
    return { sent: true };
  } catch (err) {
    console.error(`[Email] ${logLabel} failed:`, err.message);
    return { sent: false, reason: 'send-failed' };
  }
}

/**
 * Send a password reset email. Returns { sent: true } on success, { sent: false, reason }
 * when SMTP is not configured or the send fails. Callers MUST NOT change their response
 * based on the return value (we do not reveal whether email exists).
 */
async function sendPasswordReset(to, resetUrl, fullName) {
  if (!to) {
    return { sent: false, reason: 'missing-recipient' };
  }

  const subject = 'SafeNet — Password reset request';
  const greeting = fullName ? `Hello ${fullName},` : 'Hello,';
  const text = [
    greeting,
    '',
    'We received a request to reset your SafeNet account password.',
    'Use the link below to set a new password. This link expires in 30 minutes.',
    '',
    resetUrl,
    '',
    'If you did not request this, you can safely ignore this email.',
    '',
    '— SafeNet Adama',
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: auto; padding: 24px; color: #1f2937;">
      <h2 style="color: #1f2937; margin-bottom: 8px;">Password reset request</h2>
      <p>${greeting}</p>
      <p>We received a request to reset your <strong>SafeNet</strong> account password.</p>
      <p>Use the button below to set a new password. This link expires in <strong>30 minutes</strong>.</p>
      <p style="margin: 24px 0;">
        <a href="${resetUrl}"
           style="background:#2563eb; color:#fff; padding:10px 18px; border-radius:6px; text-decoration:none; font-weight:600; display:inline-block;">
          Reset password
        </a>
      </p>
      <p style="font-size: 12px; color:#6b7280;">
        If the button doesn't work, copy and paste this URL into your browser:<br/>
        <a href="${resetUrl}">${resetUrl}</a>
      </p>
      <hr style="border:none; border-top:1px solid #e5e7eb; margin: 24px 0;" />
      <p style="font-size: 12px; color:#6b7280;">
        If you did not request this, you can safely ignore this email — your password will not change.
      </p>
      <p style="font-size: 12px; color:#9ca3af;">— SafeNet Adama</p>
    </div>
  `;

  const outcome = await sendEmail({
    to,
    subject,
    text,
    html,
    logLabel: 'sendPasswordReset',
  });
  if (
    !outcome.sent &&
    (outcome.reason === 'smtp-not-configured' ||
      outcome.reason === 'brevo-api-not-configured' ||
      outcome.reason === 'invalid-from')
  ) {
    console.warn(`[Email] sendPasswordReset URL for ${to}: ${resetUrl}`);
  }
  return outcome;
}

async function sendReportSubmissionConfirmation({ to, reporterName, caseNumber }) {
  if (!to || !caseNumber) {
    return { sent: false, reason: 'missing-recipient' };
  }

  const subject = `SafeNet — Report received (${caseNumber})`;
  const greeting = reporterName ? `Hello ${reporterName},` : 'Hello,';
  const text = [
    greeting,
    '',
    'Your report has been submitted successfully.',
    `Case number: ${caseNumber}`,
    'Keep this case number so you can track progress from the report tracking page.',
    '',
    'You will receive another email if your case status changes.',
    '',
    '— SafeNet Adama',
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: auto; padding: 24px; color: #1f2937;">
      <h2 style="color: #1f2937; margin-bottom: 8px;">Report submitted successfully</h2>
      <p>${greeting}</p>
      <p>Your report has been received by <strong>SafeNet</strong>.</p>
      <p style="font-size: 16px;"><strong>Case Number:</strong> ${caseNumber}</p>
      <p>Please keep this number to track your case from the public tracking page.</p>
      <hr style="border:none; border-top:1px solid #e5e7eb; margin: 24px 0;" />
      <p style="font-size: 12px; color:#6b7280;">
        We will send another email update when your case status changes.
      </p>
      <p style="font-size: 12px; color:#9ca3af;">— SafeNet Adama</p>
    </div>
  `;

  return sendEmail({
    to,
    subject,
    text,
    html,
    logLabel: 'sendReportSubmissionConfirmation',
  });
}

async function sendCaseStatusUpdate({
  to,
  reporterName,
  caseNumber,
  previousStatus,
  newStatus,
  reason,
}) {
  if (!to || !caseNumber || !newStatus) {
    return { sent: false, reason: 'missing-recipient' };
  }

  const prevLabel = humanizeStatus(previousStatus);
  const newLabel = humanizeStatus(newStatus);
  const greeting = reporterName ? `Hello ${reporterName},` : 'Hello,';
  const reasonLine = reason ? `Reason: ${reason}` : null;
  const subject = `SafeNet — Case ${caseNumber} status updated`;

  const textParts = [
    greeting,
    '',
    `Your case status has changed for case ${caseNumber}.`,
    `Previous status: ${prevLabel}`,
    `Current status: ${newLabel}`,
  ];
  if (reasonLine) textParts.push(reasonLine);
  textParts.push('', 'Track your case using your case number on the public tracking page.', '', '— SafeNet Adama');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: auto; padding: 24px; color: #1f2937;">
      <h2 style="color: #1f2937; margin-bottom: 8px;">Case status updated</h2>
      <p>${greeting}</p>
      <p>Your case <strong>${caseNumber}</strong> has a new status.</p>
      <p><strong>Previous status:</strong> ${prevLabel}</p>
      <p><strong>Current status:</strong> ${newLabel}</p>
      ${reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ''}
      <hr style="border:none; border-top:1px solid #e5e7eb; margin: 24px 0;" />
      <p style="font-size: 12px; color:#6b7280;">
        You can track case progress from the public tracking page using your case number.
      </p>
      <p style="font-size: 12px; color:#9ca3af;">— SafeNet Adama</p>
    </div>
  `;

  return sendEmail({
    to,
    subject,
    text: textParts.join('\n'),
    html,
    logLabel: 'sendCaseStatusUpdate',
  });
}

function portalParagraph(link) {
  if (!link) return '';
  return `<p style="margin: 16px 0;"><a href="${link}" style="color:#2563eb; font-weight:600;">Open case in SafeNet</a></p>`;
}

function portalTextLine(link) {
  if (!link) return '';
  return ['', `Open in SafeNet: ${link}`, ''];
}

async function sendStaffCaseAssignedToOfficer({
  to,
  staffName,
  caseNumber,
  crimeType,
  notes,
  assignerLabel,
  link,
}) {
  if (!to || !caseNumber) {
    return { sent: false, reason: 'missing-recipient' };
  }

  const greeting = staffName ? `Hello ${staffName},` : 'Hello,';
  const subject = `SafeNet — You were assigned case ${caseNumber}`;
  const noteBlock = notes ? `Notes: ${notes}` : null;
  const text = [
    greeting,
    '',
    `${assignerLabel || 'A supervisor'} assigned you to case ${caseNumber}.`,
    crimeType ? `Crime type: ${crimeType}` : null,
    noteBlock,
    ...portalTextLine(link),
    '— SafeNet Adama',
  ]
    .filter(Boolean)
    .join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: auto; padding: 24px; color: #1f2937;">
      <h2 style="color: #1f2937; margin-bottom: 8px;">New case assignment</h2>
      <p>${greeting}</p>
      <p><strong>${assignerLabel || 'A supervisor'}</strong> assigned you to case <strong>${caseNumber}</strong>.</p>
      ${crimeType ? `<p><strong>Crime type:</strong> ${crimeType}</p>` : ''}
      ${notes ? `<p><strong>Notes:</strong> ${notes}</p>` : ''}
      ${portalParagraph(link)}
      <p style="font-size: 12px; color:#9ca3af;">— SafeNet Adama</p>
    </div>
  `;

  return sendEmail({ to, subject, text, html, logLabel: 'sendStaffCaseAssignedToOfficer' });
}

async function sendStaffCaseAssignmentNotice({
  to,
  staffName,
  caseNumber,
  crimeType,
  assigneeSummary,
  notes,
  assignerLabel,
  link,
}) {
  if (!to || !caseNumber) {
    return { sent: false, reason: 'missing-recipient' };
  }

  const greeting = staffName ? `Hello ${staffName},` : 'Hello,';
  const subject = `SafeNet — Case ${caseNumber} assigned`;
  const text = [
    greeting,
    '',
    `Case ${caseNumber} was assigned to: ${assigneeSummary || 'staff'}.`,
    `${assignerLabel || 'A supervisor'} made this assignment.`,
    crimeType ? `Crime type: ${crimeType}` : null,
    notes ? `Notes: ${notes}` : null,
    ...portalTextLine(link),
    '— SafeNet Adama',
  ]
    .filter(Boolean)
    .join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: auto; padding: 24px; color: #1f2937;">
      <h2 style="color: #1f2937; margin-bottom: 8px;">Case assignment</h2>
      <p>${greeting}</p>
      <p>Case <strong>${caseNumber}</strong> was assigned to: <strong>${assigneeSummary || 'staff'}</strong>.</p>
      <p><strong>Assigned by:</strong> ${assignerLabel || 'A supervisor'}</p>
      ${crimeType ? `<p><strong>Crime type:</strong> ${crimeType}</p>` : ''}
      ${notes ? `<p><strong>Notes:</strong> ${notes}</p>` : ''}
      ${portalParagraph(link)}
      <p style="font-size: 12px; color:#9ca3af;">— SafeNet Adama</p>
    </div>
  `;

  return sendEmail({ to, subject, text, html, logLabel: 'sendStaffCaseAssignmentNotice' });
}

async function sendStaffCaseStatusChanged({
  to,
  staffName,
  caseNumber,
  crimeType,
  previousStatus,
  newStatus,
  reason,
  link,
}) {
  if (!to || !caseNumber || !newStatus) {
    return { sent: false, reason: 'missing-recipient' };
  }

  const prevLabel = humanizeStatus(previousStatus);
  const newLabel = humanizeStatus(newStatus);
  const greeting = staffName ? `Hello ${staffName},` : 'Hello,';
  const subject = `SafeNet — Case ${caseNumber} status: ${newLabel}`;

  const text = [
    greeting,
    '',
    `Case ${caseNumber} status changed.`,
    `Previous: ${prevLabel}`,
    `Current: ${newLabel}`,
    crimeType ? `Crime type: ${crimeType}` : null,
    reason ? `Reason: ${reason}` : null,
    ...portalTextLine(link),
    '— SafeNet Adama',
  ]
    .filter(Boolean)
    .join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: auto; padding: 24px; color: #1f2937;">
      <h2 style="color: #1f2937; margin-bottom: 8px;">Case status updated</h2>
      <p>${greeting}</p>
      <p>Case <strong>${caseNumber}</strong> has a new status.</p>
      <p><strong>Previous:</strong> ${prevLabel}</p>
      <p><strong>Current:</strong> ${newLabel}</p>
      ${crimeType ? `<p><strong>Crime type:</strong> ${crimeType}</p>` : ''}
      ${reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ''}
      ${portalParagraph(link)}
      <p style="font-size: 12px; color:#9ca3af;">— SafeNet Adama</p>
    </div>
  `;

  return sendEmail({ to, subject, text, html, logLabel: 'sendStaffCaseStatusChanged' });
}

module.exports = {
  sendPasswordReset,
  sendReportSubmissionConfirmation,
  sendCaseStatusUpdate,
  sendStaffCaseAssignedToOfficer,
  sendStaffCaseAssignmentNotice,
  sendStaffCaseStatusChanged,
  isConfigured,
};
