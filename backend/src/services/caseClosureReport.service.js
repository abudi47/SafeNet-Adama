/* eslint-disable no-await-in-loop */
'use strict';
const PDFDocument = require('pdfkit');
const https = require('https');
const http  = require('http');
const path  = require('path');
const fs    = require('fs');

// ─── Image fetcher ────────────────────────────────────────────────────────────
function fetchImageBuffer(url) {
  return new Promise((resolve) => {
    const mod = url.startsWith('https') ? https : http;
    mod.get(url, (res) => {
      if (res.statusCode !== 200) { res.resume(); return resolve(null); }
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end',  () => resolve(Buffer.concat(chunks)));
      res.on('error', () => resolve(null));
    }).on('error', () => resolve(null));
  });
}

// ─── Logo ─────────────────────────────────────────────────────────────────────
const LOGO_PATH = path.resolve(__dirname, '../../../frontend/public/logo.png');
const HAS_LOGO  = fs.existsSync(LOGO_PATH);

// ─── Colour palette (limited: navy · green · red · grays) ────────────────────
const C = {
  navy:    '#1a2a4a',
  navyDk:  '#111d33',
  navyMd:  '#243755',
  green:   '#15803d',
  greenLt: '#dcfce7',
  red:     '#b91c1c',
  redLt:   '#fee2e2',
  white:   '#ffffff',
  text:    '#1e293b',
  muted:   '#64748b',
  light:   '#f8fafc',
  xlight:  '#f1f5f9',
  border:  '#e2e8f0',
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
function fmt(date) {
  if (!date) return 'N/A';
  return new Date(date).toLocaleString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}
function fmtDate(date) {
  if (!date) return 'N/A';
  return new Date(date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}
function cap(str) {
  if (!str) return 'N/A';
  return str.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
function priorityBg(p) {
  return (p === 'critical' || p === 'high') ? C.red : C.navy;
}
function wantedBg(w) {
  return w === 'wanted' ? C.red : (w === 'missing' ? C.navyMd : C.green);
}
function noteTypeBg(t) {
  if (t === 'status_change') return C.navy;
  if (t === 'person_record') return C.navyMd;
  if (t === 'suspect_linked' || t === 'suspect_classification' || t === 'suspect_mugshot') return C.red;
  if (t === 'criminal_draft' || t === 'criminal_record') return C.red;
  if (t === 'evidence') return C.navyMd;
  if (t === 'assignment') return C.green;
  return C.navyDk;
}

function resolveMediaUrl(url) {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const base = (process.env.API_PUBLIC_URL || process.env.BACKEND_PUBLIC_URL || 'http://127.0.0.1:5000').replace(/\/$/, '');
  return `${base}${url.startsWith('/') ? url : `/${url}`}`;
}

function suspectPhotoUrl(link) {
  return resolveMediaUrl(link.mugshotUrl) || resolveMediaUrl(link.citizenSnapshot?.photo);
}

// ─── Page constants ───────────────────────────────────────────────────────────
const PAGE_W   = 595.28;
const PAGE_H   = 841.89;
const MARGIN   = 45;
const CONTENT_W = PAGE_W - MARGIN * 2;

// ─── Layout helpers ───────────────────────────────────────────────────────────
function ensureSpace(doc, needed) {
  if (doc.y + needed > PAGE_H - 60) {
    doc.addPage();
    doc.y = MARGIN + 10;
  }
}

function sectionHeader(doc, title, color) {
  const bg = color || C.navy;
  ensureSpace(doc, 30);
  const y = doc.y;
  doc.rect(MARGIN, y, CONTENT_W, 24).fill(bg);
  doc.rect(MARGIN, y, 4, 24).fill(C.navyDk);
  doc.fillColor(C.white).fontSize(9.5).font('Helvetica-Bold')
     .text(title.toUpperCase(), MARGIN + 12, y + 8, { width: CONTENT_W - 20, lineBreak: false });
  doc.y = y + 28;
}

function infoRow(doc, label, value) {
  ensureSpace(doc, 18);
  const y = doc.y;
  doc.fontSize(8.5).font('Helvetica-Bold').fillColor(C.muted)
     .text(label + ':', MARGIN + 6, y, { width: 130, lineBreak: false });
  doc.fontSize(8.5).font('Helvetica').fillColor(C.text)
     .text(value || 'N/A', MARGIN + 140, y, { width: CONTENT_W - 150, lineBreak: false });
  doc.y = y + 15;
}

function twoCol(doc, items) {
  const colW = (CONTENT_W - 10) / 2;
  let col = 0, rowY = doc.y;
  for (const [label, value] of items) {
    ensureSpace(doc, 22);
    if (col === 0) rowY = doc.y;
    const x = MARGIN + col * (colW + 10);
    doc.fontSize(7.5).font('Helvetica-Bold').fillColor(C.muted)
       .text(label + ':', x + 4, rowY, { width: colW - 8, lineBreak: false });
    doc.fontSize(8.5).font('Helvetica').fillColor(C.text)
       .text(value || 'N/A', x + 4, rowY + 11, { width: colW - 8, lineBreak: false });
    if (col === 1) { doc.y = rowY + 28; col = 0; } else col = 1;
  }
  if (col === 1) doc.y = rowY + 28;
}

function chip(doc, text, bg, fg, x, y, w) {
  const cw = w || 88;
  doc.roundedRect(x, y, cw, 14, 2).fill(bg);
  doc.fontSize(7).font('Helvetica-Bold').fillColor(fg)
     .text((text || '').toUpperCase().slice(0, 14), x + 3, y + 4, { width: cw - 6, lineBreak: false });
}

function divider(doc) {
  ensureSpace(doc, 8);
  doc.moveTo(MARGIN, doc.y).lineTo(MARGIN + CONTENT_W, doc.y)
     .lineWidth(0.4).strokeColor(C.border).stroke();
  doc.y += 5;
}

// ─── Cover page ───────────────────────────────────────────────────────────────
// NOTE: Uses only ABSOLUTE y coordinates — no doc.y reads on purpose.
//       All doc.text() calls use { lineBreak: false } to prevent auto-advance.
function drawCover(doc, c) {
  const station   = typeof c.stationId  === 'object' ? c.stationId  : null;
  const createdBy = typeof c.createdBy  === 'object' ? c.createdBy  : null;
  const officers  = (c.assignedOfficerIds || []).filter((o) => typeof o === 'object');

  // ── Double border ────────────────────────────────────────────────────────
  doc.rect(15, 15, PAGE_W - 30, PAGE_H - 30).lineWidth(2).strokeColor(C.navy).stroke();
  doc.rect(19, 19, PAGE_W - 38, PAGE_H - 38).lineWidth(0.6).strokeColor(C.border).stroke();

  // ── Navy header band (y 15 → 143) ────────────────────────────────────────
  const HDR_Y = 15, HDR_H = 128;
  doc.rect(15, HDR_Y, PAGE_W - 30, HDR_H).fill(C.navy);

  // Police logo or fallback circle badge
  const LOGO_X = 28, LOGO_Y = HDR_Y + 14, LOGO_SZ = 98;
  if (HAS_LOGO) {
    try {
      doc.image(LOGO_PATH, LOGO_X, LOGO_Y, { width: LOGO_SZ, height: LOGO_SZ });
    } catch (_) {
      drawFallbackBadge(doc, LOGO_X + LOGO_SZ / 2, LOGO_Y + LOGO_SZ / 2, 44);
    }
  } else {
    drawFallbackBadge(doc, LOGO_X + LOGO_SZ / 2, LOGO_Y + LOGO_SZ / 2, 44);
  }

  // Vertical separator after logo
  const SEP_X = LOGO_X + LOGO_SZ + 12;
  doc.moveTo(SEP_X, HDR_Y + 14).lineTo(SEP_X, HDR_Y + HDR_H - 14)
     .lineWidth(0.7).strokeColor('#3d5a80').stroke();

  // Organisation text (absolute x,y with lineBreak:false)
  const TXT_X = SEP_X + 14;
  doc.fontSize(20).font('Helvetica-Bold').fillColor(C.white)
     .text('SAFENET ADAMA', TXT_X, HDR_Y + 18, { width: 380, lineBreak: false });
  doc.fontSize(10).font('Helvetica').fillColor('#a5b8d0')
     .text('Urban Police Integrated Information System', TXT_X, HDR_Y + 48, { width: 380, lineBreak: false });
  doc.fontSize(8.5).font('Helvetica-Bold').fillColor('#ccd9e8')
     .text('OFFICIAL CASE CLOSURE REPORT', TXT_X, HDR_Y + 68, { width: 380, lineBreak: false });

  if (station) {
    const stTxt = `Station: ${station.name}  |  Code: ${station.stationCode || 'N/A'}` +
      (station.district ? `  |  District: ${station.district}` : '');
    doc.fontSize(8).font('Helvetica').fillColor('#7a9bbf')
       .text(stTxt, TXT_X, HDR_Y + 88, { width: 380, lineBreak: false });
  }

  // Generated timestamp — top-right inside header
  doc.fontSize(7).font('Helvetica').fillColor('#6b86a0')
     .text(`Generated: ${fmt(new Date())}`, PAGE_W - 200, HDR_Y + 20, { width: 175, align: 'right', lineBreak: false });

  // ── Green CASE CLOSED banner (y 143 → 175) ───────────────────────────────
  const BAN_Y = HDR_Y + HDR_H, BAN_H = 32;
  doc.rect(15, BAN_Y, PAGE_W - 30, BAN_H).fill(C.green);
  doc.rect(15, BAN_Y, 10, BAN_H).fill('#14532d');
  doc.rect(PAGE_W - 25, BAN_Y, 10, BAN_H).fill('#14532d');
  doc.fontSize(13).font('Helvetica-Bold').fillColor(C.white)
     .text('CASE  CLOSED', 25, BAN_Y + 9, { width: PAGE_W - 50, align: 'center', lineBreak: false, characterSpacing: 5 });

  // ── Body starts at y=175 ─────────────────────────────────────────────────
  let y = BAN_Y + BAN_H + 28;

  // Case number
  doc.fontSize(30).font('Helvetica-Bold').fillColor(C.navy)
     .text(c.caseNumber, MARGIN, y, { width: CONTENT_W, align: 'center', lineBreak: false });
  y += 42;

  // Decorative rule + crime type
  doc.moveTo(MARGIN + 80, y - 5).lineTo(MARGIN + CONTENT_W - 80, y - 5)
     .lineWidth(0.6).strokeColor(C.border).stroke();
  doc.fontSize(11).font('Helvetica').fillColor(C.muted)
     .text(cap(c.crimeType) + ' Case', MARGIN, y, { width: CONTENT_W, align: 'center', lineBreak: false });
  y += 26;

  // Priority + Status pills
  const PILL_W = 132, PILL_H = 26, GAP = 18;
  const px1 = PAGE_W / 2 - PILL_W - GAP / 2;
  const px2 = PAGE_W / 2 + GAP / 2;

  doc.roundedRect(px1, y, PILL_W, PILL_H, 13).fill(
    (c.priority === 'critical' || c.priority === 'high') ? C.red : C.navy
  );
  doc.fontSize(9.5).font('Helvetica-Bold').fillColor(C.white)
     .text(`Priority: ${cap(c.priority)}`, px1 + 4, y + 8, { width: PILL_W - 8, align: 'center', lineBreak: false });

  doc.roundedRect(px2, y, PILL_W, PILL_H, 13).fill(C.green);
  doc.fontSize(9.5).font('Helvetica-Bold').fillColor(C.white)
     .text(`Status: ${cap(c.status)}`, px2 + 4, y + 8, { width: PILL_W - 8, align: 'center', lineBreak: false });
  y += PILL_H + 20;

  // ── 4-column metadata grid ───────────────────────────────────────────────
  const GRID_H = 60;
  const metaItems = [
    ['FIR Number',  c.caseNumber],
    ['Crime Type',  cap(c.crimeType)],
    ['Reported On', fmtDate(c.createdAt)],
    ['Closed On',   fmtDate(c.updatedAt)],
  ];
  const cellW = CONTENT_W / 4;

  doc.rect(MARGIN, y, CONTENT_W, GRID_H).fill(C.xlight);
  doc.rect(MARGIN, y, CONTENT_W, GRID_H).lineWidth(0.8).strokeColor(C.border).stroke();

  metaItems.forEach(([lbl, val], i) => {
    const cx = MARGIN + i * cellW;
    if (i > 0) {
      doc.moveTo(cx, y + 8).lineTo(cx, y + GRID_H - 8)
         .lineWidth(0.4).strokeColor(C.border).stroke();
    }
    doc.rect(cx + 10, y, cellW - 20, 3).fill(C.navy);
    doc.fontSize(7.5).font('Helvetica').fillColor(C.muted)
       .text(lbl, cx + 4, y + 10, { width: cellW - 8, align: 'center', lineBreak: false });
    doc.fontSize(10).font('Helvetica-Bold').fillColor(C.navy)
       .text(val, cx + 4, y + 26, { width: cellW - 8, align: 'center', lineBreak: false });
  });
  y += GRID_H + 12;

  // ── Secondary info strip ─────────────────────────────────────────────────
  const SEC_H = 46;
  const officerNames = officers.length
    ? officers.slice(0, 2).map((o) => o.fullName).join(', ') + (officers.length > 2 ? ` +${officers.length - 2}` : '')
    : 'N/A';
  const secItems = [
    ['Lead Officer(s)',  officerNames],
    ['Registered By',   createdBy ? createdBy.fullName : 'N/A'],
    ['Evidence Items',  String((c.evidenceIds || []).length)],
    ['Suspects Linked', String((c.suspectIds || []).length)],
  ];
  const secW = CONTENT_W / 4;

  doc.rect(MARGIN, y, CONTENT_W, SEC_H).fill(C.light);
  doc.rect(MARGIN, y, CONTENT_W, SEC_H).lineWidth(0.5).strokeColor(C.border).stroke();
  secItems.forEach(([lbl, val], i) => {
    const cx = MARGIN + i * secW;
    if (i > 0) {
      doc.moveTo(cx, y + 6).lineTo(cx, y + SEC_H - 6)
         .lineWidth(0.4).strokeColor(C.border).stroke();
    }
    doc.fontSize(7).font('Helvetica').fillColor(C.muted)
       .text(lbl, cx + 4, y + 8, { width: secW - 8, align: 'center', lineBreak: false });
    const short = val.length > 22 ? val.slice(0, 20) + '..' : val;
    doc.fontSize(9).font('Helvetica-Bold').fillColor(C.text)
       .text(short, cx + 4, y + 22, { width: secW - 8, align: 'center', lineBreak: false });
  });
  y += SEC_H + 12;

  // ── Confidential notice ──────────────────────────────────────────────────
  const CONF_H = 30;
  doc.rect(MARGIN, y, CONTENT_W, CONF_H).fill(C.redLt);
  doc.rect(MARGIN, y, 5, CONF_H).fill(C.red);
  doc.rect(MARGIN + CONTENT_W - 5, y, 5, CONF_H).fill(C.red);
  doc.fontSize(8.5).font('Helvetica-Bold').fillColor(C.red)
     .text('CONFIDENTIAL  -  FOR AUTHORIZED LAW ENFORCEMENT PERSONNEL ONLY',
           MARGIN + 12, y + 11, { width: CONTENT_W - 24, align: 'center', lineBreak: false });

  // ── Bottom bar (rect only — no text here to avoid crossing PDFKit's margin
  //   threshold which auto-inserts a blank page; footer handles page 2+) ─────
  doc.rect(15, PAGE_H - 35, PAGE_W - 30, 20).fill(C.navy);
}

// Simple fallback badge (no rotate transforms)
function drawFallbackBadge(doc, cx, cy, r) {
  doc.save();
  doc.circle(cx, cy, r).lineWidth(2).strokeColor(C.white).stroke();
  doc.circle(cx, cy, r - 6).fill(C.navyMd);
  doc.moveTo(cx, cy - r + 10).lineTo(cx, cy + r - 10).lineWidth(1.2).strokeColor(C.white).stroke();
  doc.moveTo(cx - r + 10, cy).lineTo(cx + r - 10, cy).lineWidth(1.2).strokeColor(C.white).stroke();
  doc.circle(cx, cy, 10).fill(C.white);
  doc.circle(cx, cy, 10).fill(C.navyDk);
  doc.fontSize(6).font('Helvetica-Bold').fillColor(C.white)
     .text('SAP', cx - 9, cy - 4, { width: 18, align: 'center', lineBreak: false });
  doc.restore();
}

// ─── Section renderers ────────────────────────────────────────────────────────

function renderCaseOverview(doc, c) {
  sectionHeader(doc, '1.  Case Overview');
  const station   = typeof c.stationId === 'object' ? c.stationId : null;
  const createdBy = typeof c.createdBy === 'object' ? c.createdBy : null;
  doc.moveDown(0.3);
  twoCol(doc, [
    ['Case Number',   c.caseNumber],
    ['Crime Type',    cap(c.crimeType)],
    ['Priority',      cap(c.priority)],
    ['Final Status',  cap(c.status)],
    ['Registered On', fmtDate(c.createdAt)],
    ['Closed On',     fmtDate(c.updatedAt)],
    ['Station',       station ? `${station.name} (${station.stationCode || 'N/A'})` : 'N/A'],
    ['District',      station ? (station.district || 'N/A') : 'N/A'],
    ['Registered By', createdBy ? `${createdBy.fullName} — Badge ${createdBy.badgeNumber || 'N/A'}` : 'N/A'],
  ]);
  doc.moveDown(0.3);
  divider(doc);
  doc.fontSize(8.5).font('Helvetica-Bold').fillColor(C.muted)
     .text('Description:', MARGIN + 6, doc.y, { lineBreak: false });
  doc.y += 13;
  doc.fontSize(8.5).font('Helvetica').fillColor(C.text)
     .text(c.description || 'No description provided.', MARGIN + 6, doc.y, { width: CONTENT_W - 12, lineGap: 3 });
  doc.moveDown(0.8);
}

function renderReporterInfo(doc, c) {
  const r = c.reporterInfo;
  if (!r || (!r.name && !r.phone && !r.nationalId && !r.email)) return;
  sectionHeader(doc, '2.  Reporter Information');
  doc.moveDown(0.3);
  twoCol(doc, [
    ['Full Name',   r.name],
    ['Phone',       r.phone],
    ['National ID', r.nationalId],
    ['Email',       r.email],
  ]);
  doc.moveDown(0.5);
}

function renderLocation(doc, c) {
  if (!c.location) return;
  if (!c.location.address && !c.location.coordinates?.coordinates?.length) return;
  sectionHeader(doc, '3.  Incident Location');
  doc.moveDown(0.3);
  if (c.location.address) infoRow(doc, 'Address', c.location.address);
  if (c.location.coordinates?.coordinates?.length >= 2) {
    const [lng, lat] = c.location.coordinates.coordinates;
    infoRow(doc, 'GPS Coordinates', `Lat ${lat.toFixed(6)},  Lng ${lng.toFixed(6)}`);
    infoRow(doc, 'Google Maps', `https://maps.google.com/?q=${lat},${lng}`);
  }
  doc.moveDown(0.5);
}

function renderOfficers(doc, c) {
  const officers = (c.assignedOfficerIds || []).filter((o) => typeof o === 'object');
  sectionHeader(doc, `4.  Assigned Officers / Investigators  (${officers.length})`);
  doc.moveDown(0.3);
  if (officers.length === 0) {
    doc.fontSize(8.5).font('Helvetica').fillColor(C.muted)
       .text('No officers assigned.', MARGIN + 6, doc.y);
    doc.moveDown(0.5);
    return;
  }
  officers.forEach((o, i) => {
    ensureSpace(doc, 24);
    const y = doc.y;
    doc.rect(MARGIN, y, CONTENT_W, 20).fill(i % 2 === 0 ? C.xlight : C.white);
    doc.fontSize(8.5).font('Helvetica-Bold').fillColor(C.navy)
       .text(`${i + 1}.`, MARGIN + 6, y + 6, { width: 22, lineBreak: false });
    doc.fontSize(8.5).font('Helvetica-Bold').fillColor(C.text)
       .text(o.fullName || 'N/A', MARGIN + 30, y + 6, { width: 180, lineBreak: false });
    doc.fontSize(8).font('Helvetica').fillColor(C.muted)
       .text(`Badge: ${o.badgeNumber || 'N/A'}`, MARGIN + 215, y + 6, { width: 140, lineBreak: false });
    doc.fontSize(8).font('Helvetica').fillColor(C.muted)
       .text(`Role: ${cap(o.role || 'N/A')}`, MARGIN + 360, y + 6, { width: 120, lineBreak: false });
    doc.y = y + 24;
  });
  doc.moveDown(0.5);
}

function renderEvidence(doc, c) {
  const items = (c.evidenceIds || []).filter((e) => typeof e === 'object');
  sectionHeader(doc, `5.  Evidence Items  (${items.length})`);
  doc.moveDown(0.3);
  if (items.length === 0) {
    doc.fontSize(8.5).font('Helvetica').fillColor(C.muted)
       .text('No evidence items linked to this case.', MARGIN + 6, doc.y);
    doc.moveDown(0.5);
    return;
  }
  items.forEach((ev, i) => {
    ensureSpace(doc, 56);
    const y = doc.y;
    const bg = i % 2 === 0 ? C.xlight : C.white;
    doc.rect(MARGIN, y, CONTENT_W, 50).fill(bg);
    doc.rect(MARGIN, y, 4, 50).fill(C.navy);

    doc.fontSize(8.5).font('Helvetica-Bold').fillColor(C.navy)
       .text(`#${i + 1}  ${ev.qrCode || 'N/A'}`, MARGIN + 12, y + 6, { width: 180, lineBreak: false });
    chip(doc, cap(ev.type || 'unknown'), C.navy, C.white, MARGIN + 200, y + 5, 84);
    chip(doc, cap(ev.status || 'N/A'), ev.status === 'archived' ? C.green : C.navyMd, C.white, MARGIN + 292, y + 5, 84);

    doc.fontSize(8).font('Helvetica').fillColor(C.text)
       .text(ev.description || 'No description.', MARGIN + 12, y + 22, { width: CONTENT_W - 24, lineBreak: false });
    doc.fontSize(7.5).font('Helvetica').fillColor(C.muted)
       .text(`Collected: ${fmtDate(ev.createdAt)}`, MARGIN + 12, y + 36, { width: 200, lineBreak: false });
    if (ev.mediaUrls && ev.mediaUrls.length > 0) {
      doc.fontSize(7.5).font('Helvetica').fillColor(C.green)
         .text(`${ev.mediaUrls.length} media file(s) attached`, MARGIN + 220, y + 36, { width: 220, lineBreak: false });
    }
    doc.y = y + 54;
  });
  doc.moveDown(0.5);
}

function renderInvestigationSuspects(doc, personLinks, imageCache) {
  const suspects = (personLinks || []).filter((l) => l.relationshipType === 'suspect');
  sectionHeader(doc, `6.  Investigation Suspects (National ID)  (${suspects.length})`, C.red);
  doc.moveDown(0.3);
  if (suspects.length === 0) {
    doc.fontSize(8.5).font('Helvetica').fillColor(C.muted)
       .text('No suspects linked via the National ID registry for this case.', MARGIN + 6, doc.y);
    doc.moveDown(0.5);
    return;
  }
  suspects.forEach((link, i) => {
    const snap = link.citizenSnapshot || {};
    const name = snap.fullName || link.citizenFaydaId || 'Unknown';
    const rowH = 96;
    ensureSpace(doc, rowH);
    const y = doc.y;
    doc.rect(MARGIN, y, CONTENT_W, rowH - 4).fill(C.redLt);
    doc.rect(MARGIN, y, 4, rowH - 4).fill(C.red);

    const photoUrl = suspectPhotoUrl(link);
    const imgX = MARGIN + 10;
    const imgY = y + 8;
    const imgSize = 52;
    if (photoUrl && imageCache[photoUrl]) {
      try {
        doc.image(imageCache[photoUrl], imgX, imgY, { fit: [imgSize, imgSize] });
      } catch (_) {
        doc.rect(imgX, imgY, imgSize, imgSize).fill(C.light);
      }
    } else {
      doc.rect(imgX, imgY, imgSize, imgSize).fill(C.light);
      doc.fontSize(7).font('Helvetica').fillColor(C.muted)
         .text('No photo', imgX, imgY + 20, { width: imgSize, align: 'center', lineBreak: false });
    }

    const textX = MARGIN + 72;
    doc.fontSize(10).font('Helvetica-Bold').fillColor(C.red)
       .text(`Suspect ${i + 1}:  ${name}`, textX, y + 8, { width: 280, lineBreak: false });
    chip(doc, cap(link.suspectPriority || 'low'), C.red, C.white, MARGIN + CONTENT_W - 92, y + 7, 82);
    chip(doc, cap(link.suspectStatus || 'under_investigation'), C.navyMd, C.white, MARGIN + CONTENT_W - 92, y + 28, 82);

    const addr = [snap.address?.woreda, snap.address?.region].filter(Boolean).join(', ');
    const info = [
      ['Fayda ID', link.citizenFaydaId],
      ['FN Number', link.citizenFnNumber],
      ['Gender', cap(snap.gender)],
      ['Phone', snap.phone],
      ['Address', addr],
    ];
    info.forEach(([lbl, val], ci) => {
      const cx = textX + (ci % 2) * (CONTENT_W / 2 - 40);
      const cy = y + 28 + Math.floor(ci / 2) * 14;
      doc.fontSize(7).font('Helvetica-Bold').fillColor(C.muted)
         .text(`${lbl}:`, cx, cy, { width: 52, lineBreak: false });
      doc.fontSize(7).font('Helvetica').fillColor(C.text)
         .text(val || 'N/A', cx + 54, cy, { width: (CONTENT_W / 2) - 70, lineBreak: false });
    });
    if (link.notes) {
      doc.fontSize(7).font('Helvetica-Oblique').fillColor(C.muted)
         .text(`Notes: ${link.notes.slice(0, 120)}`, textX, y + 72, { width: CONTENT_W - 82, lineBreak: false });
    }
    if (link.evidenceReferences?.length) {
      doc.fontSize(7).font('Helvetica').fillColor(C.text)
         .text(`Evidence refs: ${link.evidenceReferences.join(', ')}`, textX, y + 82, { width: CONTENT_W - 82, lineBreak: false });
    }
    doc.y = y + rowH;
  });
  doc.moveDown(0.5);
}

function renderOfficialCriminalRecords(doc, c) {
  const suspects = (c.suspectIds || []).filter((s) => typeof s === 'object');
  sectionHeader(doc, `7.  Official Criminal Records  (${suspects.length})`, C.red);
  doc.moveDown(0.3);
  if (suspects.length === 0) {
    doc.fontSize(8.5).font('Helvetica').fillColor(C.muted)
       .text('No official criminal records linked (records are created after commander approves a draft).', MARGIN + 6, doc.y);
    doc.moveDown(0.5);
    return;
  }
  suspects.forEach((s, i) => {
    ensureSpace(doc, 100);
    const y = doc.y;
    doc.rect(MARGIN, y, CONTENT_W, 94).fill(C.redLt);
    doc.rect(MARGIN, y, 4, 94).fill(C.red);

    doc.fontSize(10).font('Helvetica-Bold').fillColor(C.red)
       .text(`Record ${i + 1}:  ${s.fullName || 'Unknown'}`, MARGIN + 12, y + 7, { width: 290, lineBreak: false });
    chip(doc, cap(s.wantedStatus || 'unknown'), wantedBg(s.wantedStatus), C.white, MARGIN + CONTENT_W - 88, y + 6, 80);

    const cols = [
      ['National ID', s.nationalId || s.fnNumber],
      ['Gender', cap(s.gender)],
      ['Date of Birth', s.dateOfBirth ? fmtDate(s.dateOfBirth) : 'N/A'],
      ['Conviction', cap(s.convictionStatus)],
      ['Sentence', cap(s.sentenceStatus)],
      ['Address', s.address],
    ];
    cols.forEach(([lbl, val], ci) => {
      const cx = MARGIN + 12 + (ci % 2) * (CONTENT_W / 2 - 8);
      const cy = y + 26 + Math.floor(ci / 2) * 16;
      doc.fontSize(7.5).font('Helvetica-Bold').fillColor(C.muted)
         .text(lbl + ':', cx, cy, { width: 80, lineBreak: false });
      doc.fontSize(7.5).font('Helvetica').fillColor(C.text)
         .text(val || 'N/A', cx + 82, cy, { width: (CONTENT_W / 2) - 102, lineBreak: false });
    });
    if (s.charges?.length) {
      doc.fontSize(7.5).font('Helvetica').fillColor(C.text)
         .text(`Charges: ${s.charges.join(', ')}`, MARGIN + 12, y + 72, { width: CONTENT_W - 24, lineBreak: false });
    }
    if (s.criminalHistory?.length) {
      doc.fontSize(7.5).font('Helvetica').fillColor(C.muted)
         .text(`Prior offenses on record: ${s.criminalHistory.length}`, MARGIN + 12, y + 84, { width: CONTENT_W - 24, lineBreak: false });
    }
    doc.y = y + 100;
  });
  doc.moveDown(0.5);
}

function renderCriminalRecordDrafts(doc, drafts) {
  const all = drafts || [];
  sectionHeader(doc, `8.  Criminal Record Draft Workflow  (${all.length})`, C.navyMd);
  doc.moveDown(0.3);
  if (all.length === 0) {
    doc.fontSize(8.5).font('Helvetica').fillColor(C.muted)
       .text('No criminal record drafts were submitted for this case.', MARGIN + 6, doc.y);
    doc.moveDown(0.5);
    return;
  }
  all.forEach((draft, i) => {
    const snap = draft.citizenSnapshot || {};
    const name = snap.fullName || draft.citizenFaydaId;
    ensureSpace(doc, 72);
    const y = doc.y;
    const bg = draft.status === 'approved' ? C.greenLt : draft.status === 'rejected' ? C.redLt : C.xlight;
    doc.rect(MARGIN, y, CONTENT_W, 66).fill(bg);
    doc.rect(MARGIN, y, 4, 66).fill(draft.status === 'approved' ? C.green : draft.status === 'rejected' ? C.red : C.navy);

    doc.fontSize(9).font('Helvetica-Bold').fillColor(C.text)
       .text(`${i + 1}.  ${name}`, MARGIN + 12, y + 6, { width: 300, lineBreak: false });
    chip(doc, cap(draft.status), draft.status === 'approved' ? C.green : draft.status === 'rejected' ? C.red : C.navy, C.white, MARGIN + CONTENT_W - 84, y + 5, 76);

    const recommender = typeof draft.recommendedByOfficerId === 'object'
      ? draft.recommendedByOfficerId.fullName : null;
    doc.fontSize(7.5).font('Helvetica').fillColor(C.text)
       .text(`Charges: ${(draft.charges || []).join(', ') || 'N/A'}`, MARGIN + 12, y + 24, { width: CONTENT_W - 24, lineBreak: false });
    doc.fontSize(7.5).font('Helvetica').fillColor(C.muted)
       .text(`Recommended by: ${recommender || 'N/A'}  |  ${fmt(draft.createdAt)}`, MARGIN + 12, y + 38, { width: CONTENT_W - 24, lineBreak: false });
    if (draft.evidenceSummary) {
      doc.fontSize(7.5).font('Helvetica').fillColor(C.text)
         .text(`Evidence: ${draft.evidenceSummary.slice(0, 100)}`, MARGIN + 12, y + 50, { width: CONTENT_W - 24, lineBreak: false });
    }
    if (draft.status === 'rejected' && draft.rejectionReason) {
      doc.fontSize(7.5).font('Helvetica').fillColor(C.red)
         .text(`Rejection: ${draft.rejectionReason}`, MARGIN + 12, y + 56, { width: CONTENT_W - 24, lineBreak: false });
    }
    doc.y = y + 72;
  });
  doc.moveDown(0.5);
}

function renderPersons(doc, c, persons, personLinks) {
  const linkAsPerson = (personLinks || [])
    .filter((l) => l.relationshipType !== 'suspect')
    .map((l) => ({
      _id: l._id,
      fullName: l.citizenSnapshot?.fullName || l.citizenFaydaId,
      type: l.relationshipType,
      nationalId: l.citizenFaydaId,
      phone: l.citizenSnapshot?.phone,
      address: [l.citizenSnapshot?.address?.woreda, l.citizenSnapshot?.address?.region].filter(Boolean).join(', '),
      statement: l.notes,
    }));

  const all = [
    ...(persons || []),
    ...(c.personIds || []).filter((p) => typeof p === 'object'),
    ...linkAsPerson,
  ];
  const seen = new Set();
  const deduped = all.filter((p) => {
    const k = p._id?.toString();
    if (seen.has(k)) return false;
    seen.add(k); return true;
  });

  sectionHeader(doc, `9.  Involved Persons — Victims, Witnesses & Others  (${deduped.length})`);
  doc.moveDown(0.3);
  if (deduped.length === 0) {
    doc.fontSize(8.5).font('Helvetica').fillColor(C.muted)
       .text('No persons recorded for this case.', MARGIN + 6, doc.y);
    doc.moveDown(0.5);
    return;
  }

  const typeBg = { victim: C.red, witness: C.navyMd, complainant: C.navyDk, relative: C.green };

  deduped.forEach((p, i) => {
    ensureSpace(doc, 60);
    const y = doc.y;
    doc.rect(MARGIN, y, CONTENT_W, 54).fill(i % 2 === 0 ? C.xlight : C.white);
    const accent = typeBg[p.type] || C.navy;
    doc.rect(MARGIN, y, 4, 54).fill(accent);

    doc.fontSize(9).font('Helvetica-Bold').fillColor(C.text)
       .text(`${i + 1}.  ${p.fullName || 'Unknown'}`, MARGIN + 12, y + 6, { width: 260, lineBreak: false });
    chip(doc, cap(p.type || 'N/A'), accent, C.white, MARGIN + CONTENT_W - 84, y + 5, 76);

    // inline two-col
    const infoCols = [['NID', p.nationalId], ['Phone', p.phone], ['Address', p.address]];
    infoCols.forEach(([lbl, val], ci) => {
      const cx = MARGIN + 12 + (ci % 2) * (CONTENT_W / 2 - 8);
      const cy = y + 22 + Math.floor(ci / 2) * 14;
      doc.fontSize(7.5).font('Helvetica-Bold').fillColor(C.muted)
         .text(lbl + ':', cx, cy, { width: 50, lineBreak: false });
      doc.fontSize(7.5).font('Helvetica').fillColor(C.text)
         .text(val || 'N/A', cx + 52, cy, { width: (CONTENT_W / 2) - 72, lineBreak: false });
    });
    if (p.statement) {
      doc.fontSize(7.5).font('Helvetica').fillColor(C.muted)
         .text(`Statement: ${p.statement.slice(0, 110)}${p.statement.length > 110 ? '...' : ''}`,
               MARGIN + 12, y + 40, { width: CONTENT_W - 24, lineBreak: false });
    }
    doc.y = y + 58;
  });
  doc.moveDown(0.5);
}

function renderTimeline(doc, c, timelineEntries) {
  const allNotes = (timelineEntries && timelineEntries.length > 0)
    ? timelineEntries
    : [
        {
          _id: `open-${c._id}`,
          text: `Case ${c.caseNumber} was created and registered in the system`,
          type: 'status_change',
          user: typeof c.createdBy === 'object' ? c.createdBy : null,
          createdAt: c.createdAt,
        },
        ...(c.notes || []).map((n) => ({
          _id: n._id?.toString(),
          text: n.text,
          type: n.type,
          user: typeof n.addedBy === 'object' ? n.addedBy : null,
          createdAt: n.createdAt,
        })),
      ].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  sectionHeader(doc, `10.  Investigation Timeline  (${allNotes.length} entries)`);
  doc.moveDown(0.3);
  if (allNotes.length === 0) {
    doc.fontSize(8.5).font('Helvetica').fillColor(C.muted).text('No timeline entries.', MARGIN + 6, doc.y);
    doc.moveDown(0.5);
    return;
  }

  allNotes.forEach((entry) => {
    const textH = doc.heightOfString(entry.text || '', { width: CONTENT_W - 52, fontSize: 8.5 });
    const rowH  = Math.max(42, textH + 28);
    ensureSpace(doc, rowH + 5);
    const y = doc.y;
    const bg = (entry.type === 'status_change') ? C.xlight : C.light;
    const accent = noteTypeBg(entry.type);

    doc.rect(MARGIN, y, CONTENT_W, rowH).fill(bg);
    doc.rect(MARGIN, y, 4, rowH).fill(accent);
    doc.circle(MARGIN + 14, y + rowH / 2, 4).fill(accent);

    // Badge row
    chip(doc, cap(entry.type || 'note').slice(0, 14), accent, C.white, MARGIN + 24, y + 5, 92);
    const byStr = entry.user ? `  —  ${entry.user.fullName}` : '';
    doc.fontSize(7.5).font('Helvetica').fillColor(C.muted)
       .text(`${fmt(entry.createdAt)}${byStr}`, MARGIN + 124, y + 6, { width: CONTENT_W - 132, lineBreak: false });

    // Thin separator between badge row and body text
    doc.moveTo(MARGIN + 24, y + 22).lineTo(MARGIN + CONTENT_W - 4, y + 22)
       .lineWidth(0.3).strokeColor(C.border).stroke();

    // Body text — starts well below the badge (y+25)
    doc.fontSize(8.5).font('Helvetica').fillColor(C.text)
       .text(entry.text || '', MARGIN + 24, y + 25, { width: CONTENT_W - 34, lineGap: 2 });
    doc.y = y + rowH + 4;
  });
  doc.moveDown(0.5);
}

function renderClosureSummary(doc, c, extras = {}) {
  sectionHeader(doc, '11.  Closure Summary', C.green);
  doc.moveDown(0.3);

  const nidSuspectCount = (extras.personLinks || []).filter((l) => l.relationshipType === 'suspect').length;
  const draftCount = (extras.criminalDrafts || []).length;
  const approvedDrafts = (extras.criminalDrafts || []).filter((d) => d.status === 'approved').length;

  const stats = [
    ['Officers Involved',   (c.assignedOfficerIds || []).length],
    ['Evidence Items',      (c.evidenceIds  || []).length],
    ['NID Suspects',        nidSuspectCount],
    ['Official Records',    (c.suspectIds   || []).length],
    ['Record Drafts',       `${approvedDrafts}/${draftCount}`],
    ['Timeline Events',     (extras.timelineCount || (c.notes || []).length)],
  ];
  const sW = CONTENT_W / stats.length;
  ensureSpace(doc, 52);
  const sy = doc.y;
  stats.forEach(([lbl, val], i) => {
    const x = MARGIN + i * sW;
    doc.rect(x + 2, sy, sW - 4, 46).fill(C.greenLt);
    doc.rect(x + 2, sy, sW - 4, 3).fill(C.green);
    doc.fontSize(22).font('Helvetica-Bold').fillColor(C.green)
       .text(String(val), x + 4, sy + 5, { width: sW - 12, align: 'center', lineBreak: false });
    doc.fontSize(7.5).font('Helvetica').fillColor(C.muted)
       .text(lbl, x + 4, sy + 30, { width: sW - 12, align: 'center', lineBreak: false });
  });
  doc.y = sy + 54;
  doc.moveDown(0.4);

  // Closure note
  const closureNote = (c.notes || []).slice().reverse().find(
    (n) => n.type === 'status_change' && n.text?.toLowerCase().includes('closed')
  );
  if (closureNote) {
    ensureSpace(doc, 34);
    const y = doc.y;
    doc.rect(MARGIN, y, CONTENT_W, 28).fill(C.greenLt);
    doc.rect(MARGIN, y, 4, 28).fill(C.green);
    doc.fontSize(8.5).font('Helvetica-Bold').fillColor(C.green)
       .text('Closure Note:', MARGIN + 10, y + 9, { width: 95, lineBreak: false });
    doc.fontSize(8.5).font('Helvetica').fillColor(C.text)
       .text(closureNote.text, MARGIN + 110, y + 9, { width: CONTENT_W - 120, lineBreak: false });
    doc.y = y + 34;
  }

  doc.moveDown(0.8);

  // Signature block
  ensureSpace(doc, 70);
  const sigY = doc.y;
  doc.rect(MARGIN, sigY, CONTENT_W, 62).fill(C.xlight);
  doc.rect(MARGIN, sigY, CONTENT_W, 62).lineWidth(0.5).strokeColor(C.border).stroke();
  doc.fontSize(9).font('Helvetica-Bold').fillColor(C.navy)
     .text('This report was generated automatically by SafeNet Adama UPIIS upon case closure.',
           MARGIN + 10, sigY + 8, { width: CONTENT_W - 20, align: 'center', lineBreak: false });
  doc.fontSize(8).font('Helvetica').fillColor(C.muted)
     .text('Reproduction or distribution outside authorised law enforcement channels is strictly prohibited.',
           MARGIN + 10, sigY + 22, { width: CONTENT_W - 20, align: 'center', lineBreak: false });

  const sbW = 180;
  const sbX = MARGIN + (CONTENT_W - sbW * 2 - 36) / 2;
  [0, 1].forEach((i) => {
    const bx = sbX + i * (sbW + 36);
    doc.rect(bx, sigY + 36, sbW, 20).lineWidth(0.5).strokeColor(C.border).stroke();
    doc.fontSize(7.5).font('Helvetica').fillColor(C.muted)
       .text(i === 0 ? 'Reporting Officer Signature' : 'Commanding Officer Signature',
             bx + 4, sigY + 41, { width: sbW - 8, align: 'center', lineBreak: false });
  });
  doc.y = sigY + 68;
}

// ─── Footer on every page ─────────────────────────────────────────────────────
function addFooters(doc, caseNumber, totalPages) {
  const range = doc.bufferedPageRange();
  for (let i = 0; i < range.count; i++) {
    doc.switchToPage(range.start + i);
    const pn = range.start + i + 1;
    // Skip cover (page 1) — it has its own bottom bar
    if (pn === 1) continue;
    doc.rect(0, PAGE_H - 30, PAGE_W, 30).fill(C.navy);
    doc.fontSize(7.5).font('Helvetica').fillColor(C.white)
       .text(`SafeNet Adama UPIIS  |  Case: ${caseNumber}  |  CONFIDENTIAL`,
             MARGIN, PAGE_H - 19, { width: 340, lineBreak: false });
    doc.fontSize(7.5).font('Helvetica').fillColor(C.white)
       .text(`Page ${pn} of ${totalPages}`,
             PAGE_W - MARGIN - 60, PAGE_H - 19, { width: 58, align: 'right', lineBreak: false });
  }
}

// ─── Main export ──────────────────────────────────────────────────────────────

/**
 * Generate a colorised case closure PDF report.
 * @param {Object} caseDoc   Populated case document
 * @param {Array}  persons   Person records linked to this case
 * @param {Array}  timeline  Full timeline entries (notes + audit events)
 * @param {Object} extras    { personLinks, criminalDrafts }
 * @returns {Promise<Buffer>}
 */
async function generateCaseClosureReport(caseDoc, persons = [], timeline = [], extras = {}) {
  const { personLinks = [], criminalDrafts = [] } = extras;

  const allMediaUrls = [
    ...(caseDoc.mediaUrls || []),
    ...(caseDoc.evidenceIds || [])
      .filter((e) => typeof e === 'object')
      .flatMap((ev) => ev.mediaUrls || []),
    ...(caseDoc.suspectIds || [])
      .filter((s) => typeof s === 'object')
      .map((s) => resolveMediaUrl(s.photo)),
    ...(personLinks || [])
      .filter((l) => l.relationshipType === 'suspect')
      .map((l) => suspectPhotoUrl(l)),
  ].filter(Boolean);

  const imageCache = {};
  await Promise.all(allMediaUrls.map(async (url) => {
    imageCache[url] = await fetchImageBuffer(url);
  }));

  return new Promise((resolve, reject) => {
    // Media section renderer (uses imageCache closure)
    function renderMedia(doc) {
      const allUrls = [];
      (caseDoc.mediaUrls || []).forEach((url) => {
        if (url) allUrls.push({ url, label: 'Case attachment', src: 'Case file' });
      });
      (caseDoc.evidenceIds || []).filter((e) => typeof e === 'object').forEach((ev) => {
        (ev.mediaUrls || []).forEach((url) => {
          if (url) allUrls.push({ url, label: `Evidence ${ev.qrCode || ''}`, src: ev.description || 'Evidence' });
        });
      });

      sectionHeader(doc, `12.  Attached Photos & Media  (${allUrls.length} file${allUrls.length !== 1 ? 's' : ''})`);
      doc.moveDown(0.3);

      if (allUrls.length === 0) {
        doc.fontSize(8.5).font('Helvetica').fillColor(C.muted)
           .text('No media files attached to this case.', MARGIN + 6, doc.y);
        doc.moveDown(0.5);
        return;
      }

      const IMG_W = 152, IMG_H = 114, COLS = 3, CELL_W = IMG_W + 8;
      let col = 0, rowStartY = doc.y;

      allUrls.forEach(({ url, label, src }, idx) => {
        if (col === 0) { ensureSpace(doc, IMG_H + 42); rowStartY = doc.y; }
        const x      = MARGIN + col * CELL_W;
        const cellH  = IMG_H + 32;
        const buf    = imageCache[url] || null;

        // Card
        doc.rect(x, rowStartY, IMG_W, cellH).fill(C.xlight);
        doc.rect(x, rowStartY, IMG_W, cellH).lineWidth(0.5).strokeColor(C.border).stroke();

        // Image or placeholder
        if (buf) {
          try {
            doc.image(buf, x + 3, rowStartY + 3, { fit: [IMG_W - 6, IMG_H - 6], align: 'center', valign: 'center' });
          } catch (_) {
            doc.rect(x + 3, rowStartY + 3, IMG_W - 6, IMG_H - 6).fill(C.light);
            doc.fontSize(7.5).font('Helvetica').fillColor(C.muted)
               .text('[Unsupported format]', x + 3, rowStartY + IMG_H / 2 - 5, { width: IMG_W - 6, align: 'center', lineBreak: false });
          }
        } else {
          doc.rect(x + 3, rowStartY + 3, IMG_W - 6, IMG_H - 6).fill(C.light);
          doc.fontSize(7.5).font('Helvetica').fillColor(C.muted)
             .text('[Media unavailable]', x + 3, rowStartY + IMG_H / 2 - 5, { width: IMG_W - 6, align: 'center', lineBreak: false });
        }

        // Caption
        doc.rect(x, rowStartY + IMG_H, IMG_W, 32).fill(C.navy);
        doc.fontSize(7).font('Helvetica-Bold').fillColor(C.white)
           .text(`#${idx + 1}  ${label}`, x + 4, rowStartY + IMG_H + 4, { width: IMG_W - 8, lineBreak: false });
        doc.fontSize(6.5).font('Helvetica').fillColor('#94a3b8')
           .text(src.length > 28 ? src.slice(0, 26) + '..' : src,
                 x + 4, rowStartY + IMG_H + 17, { width: IMG_W - 8, lineBreak: false });

        col++;
        if (col >= COLS) { col = 0; doc.y = rowStartY + cellH + 8; }
      });
      if (col > 0) doc.y = rowStartY + IMG_H + 32 + 10;
      doc.moveDown(0.5);
    }

    // Build PDF
    const doc = new PDFDocument({
      margin: MARGIN,
      size: 'A4',
      bufferPages: true,
      info: {
        Title:   `Case Closure Report - ${caseDoc.caseNumber}`,
        Author:  'SafeNet Adama UPIIS',
        Subject: 'Official Case Closure Report',
      },
    });

    const buffers = [];
    doc.on('data', (chunk) => buffers.push(chunk));
    doc.on('error', reject);

    (async () => {
      try {
        // Page 1: Cover
        drawCover(doc, caseDoc);

        // Pages 2+: Report body
        doc.addPage();
        doc.y = MARGIN + 10;

        renderCaseOverview(doc, caseDoc);
        renderReporterInfo(doc, caseDoc);
        renderLocation(doc, caseDoc);
        renderOfficers(doc, caseDoc);
        renderEvidence(doc, caseDoc);
        renderInvestigationSuspects(doc, personLinks, imageCache);
        renderOfficialCriminalRecords(doc, caseDoc);
        renderCriminalRecordDrafts(doc, criminalDrafts);
        renderPersons(doc, caseDoc, persons, personLinks);
        renderTimeline(doc, caseDoc, timeline);
        renderClosureSummary(doc, caseDoc, {
          personLinks,
          criminalDrafts,
          timelineCount: timeline.length,
        });
        renderMedia(doc);

        // Footers
        doc.flushPages();
        const totalPages = doc.bufferedPageRange().count;
        addFooters(doc, caseDoc.caseNumber, totalPages);

        doc.on('end', () => resolve(Buffer.concat(buffers)));
        doc.end();
      } catch (err) {
        reject(err);
      }
    })();
  });
}

module.exports = { generateCaseClosureReport };

