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

function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function appBaseUrl() {
  return (process.env.APP_PUBLIC_URL || process.env.FRONTEND_URL || '').replace(/\/+$/, '');
}

function trackingUrl() {
  const base = appBaseUrl();
  return base ? `${base}/track` : null;
}

function statusPalette(status) {
  const key = String(status || '').toLowerCase();
  const map = {
    pending:        { bg: '#FEF3C7', fg: '#92400E', dot: '#F59E0B' },
    open:           { bg: '#DBEAFE', fg: '#1E40AF', dot: '#2563EB' },
    received:       { bg: '#DBEAFE', fg: '#1E40AF', dot: '#2563EB' },
    assigned:       { bg: '#E0E7FF', fg: '#3730A3', dot: '#6366F1' },
    in_progress:    { bg: '#EDE9FE', fg: '#5B21B6', dot: '#8B5CF6' },
    investigating:  { bg: '#EDE9FE', fg: '#5B21B6', dot: '#8B5CF6' },
    resolved:       { bg: '#D1FAE5', fg: '#065F46', dot: '#10B981' },
    closed:         { bg: '#D1FAE5', fg: '#065F46', dot: '#10B981' },
    rejected:       { bg: '#FEE2E2', fg: '#991B1B', dot: '#EF4444' },
    cancelled:      { bg: '#FEE2E2', fg: '#991B1B', dot: '#EF4444' },
  };
  return map[key] || { bg: '#E5E7EB', fg: '#374151', dot: '#6B7280' };
}

function statusBadge(status) {
  const c = statusPalette(status);
  const label = humanizeStatus(status);
  return `<span style="display:inline-block;padding:6px 14px;border-radius:999px;background:${c.bg};color:${c.fg};font-size:13px;font-weight:700;font-family:Arial,Helvetica,sans-serif;letter-spacing:0.3px;">
    <span style="display:inline-block;width:8px;height:8px;border-radius:999px;background:${c.dot};margin-right:6px;vertical-align:middle;"></span>${escapeHtml(label)}
  </span>`;
}

function ctaButton(label, href, bg = '#2563EB') {
  if (!href) return '';
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 4px 0;">
    <tr><td align="center" bgcolor="${bg}" style="border-radius:8px;">
      <a href="${escapeHtml(href)}" style="display:inline-block;padding:13px 28px;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:8px;">
        ${escapeHtml(label)}
      </a>
    </td></tr>
  </table>`;
}

function caseNumberCard(caseNumber) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:20px 0;">
    <tr><td style="background:#F9FAFB;border:1px dashed #9CA3AF;border-radius:12px;padding:18px 20px;text-align:center;font-family:Arial,Helvetica,sans-serif;">
      <div style="font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#6B7280;font-weight:700;margin-bottom:6px;">Your Case Number</div>
      <div style="font-family:'Courier New',Courier,monospace;font-size:26px;font-weight:700;color:#111827;letter-spacing:1.5px;">${escapeHtml(caseNumber)}</div>
    </td></tr>
  </table>`;
}

function infoTable(rows) {
  const filtered = rows.filter(([, v]) => v !== null && v !== undefined && v !== '');
  if (!filtered.length) return '';
  const body = filtered
    .map(
      ([label, value]) => `
      <tr>
        <td style="padding:10px 14px;background:#F9FAFB;border-bottom:1px solid #E5E7EB;font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#6B7280;font-weight:600;width:38%;">${escapeHtml(label)}</td>
        <td style="padding:10px 14px;border-bottom:1px solid #E5E7EB;font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#111827;">${value}</td>
      </tr>`
    )
    .join('');
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:16px 0;border:1px solid #E5E7EB;border-radius:10px;border-collapse:separate;overflow:hidden;">
    ${body}
  </table>`;
}

/**
 * Wrap email content in a branded, responsive layout that renders consistently
 * across Gmail, Outlook, Apple Mail, and mobile clients.
 */
function renderEmailLayout({ preheader, headline, accent = '#2563EB', icon = '🛡️', bodyHtml }) {
  const safeHeadline = escapeHtml(headline || 'SafeNet');
  const safePreheader = escapeHtml(preheader || '');
  const year = new Date().getFullYear();
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<meta name="x-apple-disable-message-reformatting" />
<title>${safeHeadline}</title>
</head>
<body style="margin:0;padding:0;background:#F3F4F6;font-family:Arial,Helvetica,sans-serif;color:#111827;-webkit-font-smoothing:antialiased;">
  <span style="display:none!important;visibility:hidden;opacity:0;color:transparent;height:0;width:0;overflow:hidden;mso-hide:all;">${safePreheader}</span>
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#F3F4F6;padding:32px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="600" style="max-width:600px;width:100%;background:#FFFFFF;border-radius:16px;overflow:hidden;box-shadow:0 4px 14px rgba(15,23,42,0.06);">
          <tr>
            <td style="background:${accent};background-image:linear-gradient(135deg, ${accent} 0%, #1E3A8A 100%);padding:28px 32px;text-align:left;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                <tr>
                  <td style="font-family:Arial,Helvetica,sans-serif;color:#FFFFFF;font-size:13px;font-weight:700;letter-spacing:2px;text-transform:uppercase;opacity:0.85;">
                    <span style="display:inline-block;width:30px;height:30px;line-height:30px;text-align:center;border-radius:8px;background:rgba(255,255,255,0.18);font-size:16px;margin-right:10px;vertical-align:middle;">${icon}</span>
                    SafeNet Adama
                  </td>
                </tr>
                <tr>
                  <td style="padding-top:14px;font-family:Arial,Helvetica,sans-serif;color:#FFFFFF;font-size:24px;font-weight:700;line-height:1.3;">
                    ${safeHeadline}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;font-family:Arial,Helvetica,sans-serif;color:#1F2937;font-size:15px;line-height:1.6;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background:#F9FAFB;border-top:1px solid #E5E7EB;padding:22px 32px;font-family:Arial,Helvetica,sans-serif;color:#6B7280;font-size:12px;line-height:1.6;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                <tr>
                  <td>
                    <strong style="color:#374151;">SafeNet Adama</strong> &middot; Community Crime Reporting<br/>
                    This is an automated message — please do not reply directly.
                  </td>
                </tr>
                <tr>
                  <td style="padding-top:10px;color:#9CA3AF;">
                    &copy; ${year} SafeNet Adama. All rights reserved.
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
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

  const bodyHtml = `
    <p style="margin:0 0 14px 0;font-size:16px;color:#111827;">${escapeHtml(greeting)}</p>
    <p style="margin:0 0 8px 0;color:#374151;">We received a request to reset your <strong>SafeNet</strong> account password.</p>
    <p style="margin:0 0 8px 0;color:#374151;">Click the button below to choose a new password. This link expires in <strong style="color:#B91C1C;">30 minutes</strong>.</p>
    ${ctaButton('Reset my password', resetUrl, '#2563EB')}
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:18px 0;background:#FEF2F2;border-left:4px solid #EF4444;border-radius:8px;">
      <tr><td style="padding:14px 16px;font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#7F1D1D;line-height:1.55;">
        <strong>Didn't request this?</strong> You can safely ignore this email — your password will not change.
      </td></tr>
    </table>
    <p style="margin:18px 0 6px 0;font-size:12px;color:#6B7280;">If the button doesn't work, copy and paste this URL into your browser:</p>
    <p style="margin:0;font-size:12px;color:#2563EB;word-break:break-all;"><a href="${escapeHtml(resetUrl)}" style="color:#2563EB;">${escapeHtml(resetUrl)}</a></p>
  `;
  const html = renderEmailLayout({
    preheader: 'Reset your SafeNet account password — link expires in 30 minutes.',
    headline: 'Password reset request',
    accent: '#2563EB',
    icon: '🔒',
    bodyHtml,
  });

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

  const track = trackingUrl();
  const bodyHtml = `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 18px 0;">
      <tr><td align="center" style="padding:6px 0 14px 0;">
        <span style="display:inline-block;width:64px;height:64px;line-height:64px;text-align:center;border-radius:999px;background:#D1FAE5;color:#065F46;font-size:30px;">✓</span>
      </td></tr>
    </table>
    <p style="margin:0 0 10px 0;font-size:16px;color:#111827;">${escapeHtml(greeting)}</p>
    <p style="margin:0 0 6px 0;color:#374151;">Thank you for helping keep our community safe. Your report has been received by <strong>SafeNet</strong> and is now in our system.</p>
    ${caseNumberCard(caseNumber)}
    <p style="margin:0 0 10px 0;color:#374151;"><strong>What happens next?</strong></p>
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:8px 0 18px 0;">
      <tr>
        <td valign="top" width="32" style="padding:6px 10px 6px 0;font-family:Arial,Helvetica,sans-serif;">
          <span style="display:inline-block;width:26px;height:26px;line-height:26px;text-align:center;border-radius:999px;background:#DBEAFE;color:#1E40AF;font-weight:700;font-size:13px;">1</span>
        </td>
        <td valign="top" style="padding:6px 0;font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#374151;line-height:1.55;">
          A SafeNet officer will review your report.
        </td>
      </tr>
      <tr>
        <td valign="top" width="32" style="padding:6px 10px 6px 0;font-family:Arial,Helvetica,sans-serif;">
          <span style="display:inline-block;width:26px;height:26px;line-height:26px;text-align:center;border-radius:999px;background:#E0E7FF;color:#3730A3;font-weight:700;font-size:13px;">2</span>
        </td>
        <td valign="top" style="padding:6px 0;font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#374151;line-height:1.55;">
          The case will be assigned and investigated.
        </td>
      </tr>
      <tr>
        <td valign="top" width="32" style="padding:6px 10px 6px 0;font-family:Arial,Helvetica,sans-serif;">
          <span style="display:inline-block;width:26px;height:26px;line-height:26px;text-align:center;border-radius:999px;background:#D1FAE5;color:#065F46;font-weight:700;font-size:13px;">3</span>
        </td>
        <td valign="top" style="padding:6px 0;font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#374151;line-height:1.55;">
          You'll receive an email update whenever the status changes.
        </td>
      </tr>
    </table>
    ${track ? ctaButton('Track my case', `${track}?caseNumber=${encodeURIComponent(caseNumber)}`, '#2563EB') : ''}
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:18px 0 0 0;background:#EFF6FF;border-left:4px solid #2563EB;border-radius:8px;">
      <tr><td style="padding:14px 16px;font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#1E3A8A;line-height:1.55;">
        <strong>💡 Tip:</strong> Save your case number — you'll need it to check the status of your report at any time.
      </td></tr>
    </table>
  `;
  const html = renderEmailLayout({
    preheader: `Report received — your case number is ${caseNumber}.`,
    headline: 'Report submitted successfully',
    accent: '#2563EB',
    icon: '🛡️',
    bodyHtml,
  });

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

  const newPalette = statusPalette(newStatus);
  const track = trackingUrl();
  const bodyHtml = `
    <p style="margin:0 0 14px 0;font-size:16px;color:#111827;">${escapeHtml(greeting)}</p>
    <p style="margin:0 0 6px 0;color:#374151;">There's an update on your case <strong>${escapeHtml(caseNumber)}</strong>.</p>

    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:22px 0;">
      <tr>
        <td align="center" width="42%" style="padding:14px;background:#F9FAFB;border:1px solid #E5E7EB;border-radius:12px;">
          <div style="font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#9CA3AF;font-weight:700;font-family:Arial,Helvetica,sans-serif;margin-bottom:8px;">Previous</div>
          ${statusBadge(previousStatus)}
        </td>
        <td align="center" width="16%" style="font-family:Arial,Helvetica,sans-serif;font-size:22px;color:#9CA3AF;font-weight:700;">→</td>
        <td align="center" width="42%" style="padding:14px;background:${newPalette.bg};border:1px solid ${newPalette.dot};border-radius:12px;">
          <div style="font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:${newPalette.fg};font-weight:700;font-family:Arial,Helvetica,sans-serif;margin-bottom:8px;opacity:0.8;">Current</div>
          ${statusBadge(newStatus)}
        </td>
      </tr>
    </table>

    ${
      reason
        ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:18px 0;background:#FFFBEB;border-left:4px solid #F59E0B;border-radius:8px;">
            <tr><td style="padding:14px 16px;font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#78350F;line-height:1.55;">
              <strong>Note from the team:</strong><br/>${escapeHtml(reason)}
            </td></tr>
          </table>`
        : ''
    }

    ${caseNumberCard(caseNumber)}
    ${track ? ctaButton('View case progress', `${track}?caseNumber=${encodeURIComponent(caseNumber)}`, '#2563EB') : ''}
  `;
  const html = renderEmailLayout({
    preheader: `Case ${caseNumber} is now ${newLabel}.`,
    headline: `Case status: ${newLabel}`,
    accent: newPalette.dot,
    icon: '📋',
    bodyHtml,
  });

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

  const bodyHtml = `
    <p style="margin:0 0 14px 0;font-size:16px;color:#111827;">${escapeHtml(greeting)}</p>
    <p style="margin:0 0 6px 0;color:#374151;"><strong>${escapeHtml(assignerLabel || 'A supervisor')}</strong> has assigned you to a new case.</p>
    ${infoTable([
      ['Case Number', `<strong style="font-family:'Courier New',Courier,monospace;color:#111827;">${escapeHtml(caseNumber)}</strong>`],
      ['Crime Type', escapeHtml(crimeType || '')],
      ['Assigned By', escapeHtml(assignerLabel || '')],
      ['Notes', notes ? escapeHtml(notes) : ''],
    ])}
    ${ctaButton('Open case in SafeNet', link, '#2563EB')}
    <p style="margin:16px 0 0 0;font-size:13px;color:#6B7280;">Please review the case details and begin your investigation when ready.</p>
  `;
  const html = renderEmailLayout({
    preheader: `You were assigned to case ${caseNumber}.`,
    headline: 'New case assignment',
    accent: '#6366F1',
    icon: '👮',
    bodyHtml,
  });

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

  const bodyHtml = `
    <p style="margin:0 0 14px 0;font-size:16px;color:#111827;">${escapeHtml(greeting)}</p>
    <p style="margin:0 0 6px 0;color:#374151;">A case in your station has been assigned.</p>
    ${infoTable([
      ['Case Number', `<strong style="font-family:'Courier New',Courier,monospace;color:#111827;">${escapeHtml(caseNumber)}</strong>`],
      ['Assigned To', escapeHtml(assigneeSummary || 'staff')],
      ['Assigned By', escapeHtml(assignerLabel || 'A supervisor')],
      ['Crime Type', escapeHtml(crimeType || '')],
      ['Notes', notes ? escapeHtml(notes) : ''],
    ])}
    ${ctaButton('Open case in SafeNet', link, '#2563EB')}
  `;
  const html = renderEmailLayout({
    preheader: `Case ${caseNumber} was assigned.`,
    headline: 'Case assignment update',
    accent: '#2563EB',
    icon: '📌',
    bodyHtml,
  });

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

  const newPalette = statusPalette(newStatus);
  const bodyHtml = `
    <p style="margin:0 0 14px 0;font-size:16px;color:#111827;">${escapeHtml(greeting)}</p>
    <p style="margin:0 0 6px 0;color:#374151;">The status of case <strong>${escapeHtml(caseNumber)}</strong> has been updated.</p>

    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:22px 0;">
      <tr>
        <td align="center" width="42%" style="padding:14px;background:#F9FAFB;border:1px solid #E5E7EB;border-radius:12px;">
          <div style="font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#9CA3AF;font-weight:700;font-family:Arial,Helvetica,sans-serif;margin-bottom:8px;">Previous</div>
          ${statusBadge(previousStatus)}
        </td>
        <td align="center" width="16%" style="font-family:Arial,Helvetica,sans-serif;font-size:22px;color:#9CA3AF;font-weight:700;">→</td>
        <td align="center" width="42%" style="padding:14px;background:${newPalette.bg};border:1px solid ${newPalette.dot};border-radius:12px;">
          <div style="font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:${newPalette.fg};font-weight:700;font-family:Arial,Helvetica,sans-serif;margin-bottom:8px;opacity:0.8;">Current</div>
          ${statusBadge(newStatus)}
        </td>
      </tr>
    </table>

    ${infoTable([
      ['Case Number', `<strong style="font-family:'Courier New',Courier,monospace;color:#111827;">${escapeHtml(caseNumber)}</strong>`],
      ['Crime Type', escapeHtml(crimeType || '')],
      ['Reason', reason ? escapeHtml(reason) : ''],
    ])}
    ${ctaButton('Open case in SafeNet', link, '#2563EB')}
  `;
  const html = renderEmailLayout({
    preheader: `Case ${caseNumber} is now ${newLabel}.`,
    headline: `Case status: ${newLabel}`,
    accent: newPalette.dot,
    icon: '📋',
    bodyHtml,
  });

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
