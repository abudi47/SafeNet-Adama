/**
 * National ID Service — Citizen Seed Script
 *
 * Seeds the `safenet_national_id` database with realistic Ethiopian citizen
 * records for Adama city and surrounding areas.
 *
 * Safe to re-run: uses upsert so existing records are never overwritten.
 *
 * Usage:
 *   cd national-id-service
 *   npm run seed
 *
 * Requirements:
 *   - .env must exist with a valid MONGODB_URI
 */

require('dotenv').config();
const mongoose = require('mongoose');
const Citizen = require('../models/Citizen');

// ---------------------------------------------------------------------------
// FN Number generator
// Deterministic: same faydaId always produces the same fnNumber.
// Format: FN-XXXXXXXXXX (10 uppercase alphanumeric chars)
// ---------------------------------------------------------------------------
function makeFnNumber(faydaId) {
  const stripped = faydaId.replace(/[^A-Z0-9]/g, '').padEnd(10, '0').slice(0, 10);
  return `FN-${stripped}`;
}

// ---------------------------------------------------------------------------
// Citizen records
// 40 realistic Adama / Oromia region citizens covering all verification statuses,
// age ranges, and genders — enough for meaningful demo and testing.
// ---------------------------------------------------------------------------
const CITIZENS_RAW = [
  // ── Active, various woredas ─────────────────────────────────────────────
  {
    faydaId: 'FYD-1001-AA01',
    fullName: 'Abebe Kebede',
    dateOfBirth: '1985-03-14',
    gender: 'male',
    phone: '+251 911 234 567',
    email: 'abebe.kebede@gmail.com',
    address: { kebele: '01', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/men/41.jpg',
    verificationStatus: 'active',
    issuedAt: '2023-06-15',
    expiresAt: '2033-06-15',
  },
  {
    faydaId: 'FYD-1002-BB02',
    fullName: 'Tigist Hailu',
    dateOfBirth: '1990-07-22',
    gender: 'female',
    phone: '+251 922 345 678',
    email: 'tigist.hailu@yahoo.com',
    address: { kebele: '03', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/women/33.jpg',
    verificationStatus: 'active',
    issuedAt: '2024-01-10',
    expiresAt: '2034-01-10',
  },
  {
    faydaId: 'FYD-1003-CC03',
    fullName: 'Mohammed Ali Hussen',
    dateOfBirth: '1978-11-03',
    gender: 'male',
    phone: '+251 933 456 789',
    email: null,
    address: { kebele: '05', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/men/55.jpg',
    verificationStatus: 'active',
    issuedAt: '2022-09-20',
    expiresAt: '2032-09-20',
  },
  {
    faydaId: 'FYD-1004-DD04',
    fullName: 'Hana Tesfaye',
    dateOfBirth: '1995-02-28',
    gender: 'female',
    phone: '+251 944 567 890',
    email: 'hana.t@outlook.com',
    address: { kebele: '08', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/women/44.jpg',
    verificationStatus: 'active',
    issuedAt: '2024-05-01',
    expiresAt: '2034-05-01',
  },
  // ── Suspended ────────────────────────────────────────────────────────────
  {
    faydaId: 'FYD-1005-EE05',
    fullName: 'Dawit Mengistu',
    dateOfBirth: '1982-08-17',
    gender: 'male',
    phone: '+251 955 678 901',
    email: 'dawit.m@gmail.com',
    address: { kebele: '02', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/men/62.jpg',
    verificationStatus: 'suspended',
    issuedAt: '2021-04-12',
    expiresAt: '2031-04-12',
  },
  // ── Active ────────────────────────────────────────────────────────────────
  {
    faydaId: 'FYD-1006-FF06',
    fullName: 'Meron Bekele',
    dateOfBirth: '1998-12-05',
    gender: 'female',
    phone: '+251 966 789 012',
    email: 'meron.b@gmail.com',
    address: { kebele: '04', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/women/25.jpg',
    verificationStatus: 'active',
    issuedAt: '2025-02-14',
    expiresAt: '2035-02-14',
  },
  // ── Expired ───────────────────────────────────────────────────────────────
  {
    faydaId: 'FYD-1007-GG07',
    fullName: 'Solomon Girma',
    dateOfBirth: '1975-06-30',
    gender: 'male',
    phone: '+251 977 890 123',
    email: null,
    address: { kebele: '06', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/men/71.jpg',
    verificationStatus: 'expired',
    issuedAt: '2015-03-01',
    expiresAt: '2025-03-01',
  },
  {
    faydaId: 'FYD-1008-HH08',
    fullName: 'Bethlehem Tadesse',
    dateOfBirth: '1992-04-18',
    gender: 'female',
    phone: '+251 988 901 234',
    email: 'beth.tadesse@hotmail.com',
    address: { kebele: '07', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/women/52.jpg',
    verificationStatus: 'active',
    issuedAt: '2023-11-08',
    expiresAt: '2033-11-08',
  },
  {
    faydaId: 'FYD-1234-AB89',
    fullName: 'Yonas Tadesse',
    dateOfBirth: '1988-05-20',
    gender: 'male',
    phone: '+251 911 555 789',
    email: 'yonas.t@gmail.com',
    address: { kebele: '04', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/men/36.jpg',
    verificationStatus: 'active',
    issuedAt: '2022-01-15',
    expiresAt: '2032-01-15',
  },
  {
    faydaId: 'FYD-5555-TT01',
    fullName: 'Kidus Alemayehu',
    dateOfBirth: '1993-09-12',
    gender: 'male',
    phone: '+251 966 123 456',
    email: null,
    address: { kebele: '04', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/men/28.jpg',
    verificationStatus: 'active',
    issuedAt: '2024-07-20',
    expiresAt: '2034-07-20',
  },
  {
    faydaId: 'FYD-7777-XY01',
    fullName: 'Selam Worku',
    dateOfBirth: '1991-01-25',
    gender: 'female',
    phone: '+251 944 222 333',
    email: 'selam.w@yahoo.com',
    address: { kebele: '09', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/women/38.jpg',
    verificationStatus: 'active',
    issuedAt: '2023-03-30',
    expiresAt: '2033-03-30',
  },
  {
    faydaId: 'FYD-8888-ZZ99',
    fullName: 'Fatuma Mohammed',
    dateOfBirth: '1987-10-14',
    gender: 'female',
    phone: '+251 922 111 444',
    email: 'fatuma.m@gmail.com',
    address: { kebele: '10', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/women/61.jpg',
    verificationStatus: 'active',
    issuedAt: '2024-08-05',
    expiresAt: '2034-08-05',
  },
  // ── Additional Adama residents ────────────────────────────────────────────
  {
    faydaId: 'FYD-2001-KK01',
    fullName: 'Biruk Tesfaye',
    dateOfBirth: '1996-04-03',
    gender: 'male',
    phone: '+251 911 700 100',
    email: 'biruk.t@gmail.com',
    address: { kebele: '11', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/men/80.jpg',
    verificationStatus: 'active',
    issuedAt: '2025-01-05',
    expiresAt: '2035-01-05',
  },
  {
    faydaId: 'FYD-2002-LL02',
    fullName: 'Liya Girma',
    dateOfBirth: '2000-08-19',
    gender: 'female',
    phone: '+251 933 800 200',
    email: 'liya.girma@hotmail.com',
    address: { kebele: '02', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/women/80.jpg',
    verificationStatus: 'active',
    issuedAt: '2024-10-10',
    expiresAt: '2034-10-10',
  },
  {
    faydaId: 'FYD-2003-MM03',
    fullName: 'Natnael Bekele',
    dateOfBirth: '1980-02-12',
    gender: 'male',
    phone: '+251 977 900 300',
    email: null,
    address: { kebele: '07', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/men/85.jpg',
    verificationStatus: 'active',
    issuedAt: '2023-07-01',
    expiresAt: '2033-07-01',
  },
  // ── Nearby towns (Bishoftu, Mojo, Ziway) ─────────────────────────────────
  {
    faydaId: 'FYD-3001-BS01',
    fullName: 'Chaltu Gemechu',
    dateOfBirth: '1989-06-08',
    gender: 'female',
    phone: '+251 911 301 501',
    email: 'chaltu.g@gmail.com',
    address: { kebele: '02', woreda: 'Bishoftu', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/women/70.jpg',
    verificationStatus: 'active',
    issuedAt: '2022-12-01',
    expiresAt: '2032-12-01',
  },
  {
    faydaId: 'FYD-3002-BS02',
    fullName: 'Girma Wakjira',
    dateOfBirth: '1972-09-30',
    gender: 'male',
    phone: '+251 922 302 502',
    email: null,
    address: { kebele: '05', woreda: 'Bishoftu', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/men/90.jpg',
    verificationStatus: 'active',
    issuedAt: '2021-05-20',
    expiresAt: '2031-05-20',
  },
  {
    faydaId: 'FYD-3003-MJ01',
    fullName: 'Amina Hussien',
    dateOfBirth: '1994-12-11',
    gender: 'female',
    phone: '+251 933 303 603',
    email: 'amina.h@outlook.com',
    address: { kebele: '01', woreda: 'Mojo', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/women/90.jpg',
    verificationStatus: 'active',
    issuedAt: '2024-03-15',
    expiresAt: '2034-03-15',
  },
  {
    faydaId: 'FYD-3004-ZW01',
    fullName: 'Fikadu Demisse',
    dateOfBirth: '1983-07-04',
    gender: 'male',
    phone: '+251 944 304 704',
    email: 'fikadu.d@gmail.com',
    address: { kebele: '03', woreda: 'Ziway', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/men/92.jpg',
    verificationStatus: 'active',
    issuedAt: '2023-02-28',
    expiresAt: '2033-02-28',
  },
  // ── Addis Ababa residents (for cross-city case linking) ───────────────────
  {
    faydaId: 'FYD-4001-AA11',
    fullName: 'Yared Alemu',
    dateOfBirth: '1986-11-21',
    gender: 'male',
    phone: '+251 911 401 801',
    email: 'yared.a@gmail.com',
    address: { kebele: '05', woreda: 'Bole', zone: 'Addis Ababa', region: 'Addis Ababa' },
    photo: 'https://randomuser.me/api/portraits/men/95.jpg',
    verificationStatus: 'active',
    issuedAt: '2022-08-10',
    expiresAt: '2032-08-10',
  },
  {
    faydaId: 'FYD-4002-AA12',
    fullName: 'Rahel Teklu',
    dateOfBirth: '1997-03-17',
    gender: 'female',
    phone: '+251 922 402 902',
    email: 'rahel.teklu@yahoo.com',
    address: { kebele: '08', woreda: 'Kirkos', zone: 'Addis Ababa', region: 'Addis Ababa' },
    photo: 'https://randomuser.me/api/portraits/women/95.jpg',
    verificationStatus: 'active',
    issuedAt: '2025-04-01',
    expiresAt: '2035-04-01',
  },
  {
    faydaId: 'FYD-4003-AA13',
    fullName: 'Tesfaye Wolde',
    dateOfBirth: '1968-01-05',
    gender: 'male',
    phone: '+251 933 403 903',
    email: null,
    address: { kebele: '11', woreda: 'Arada', zone: 'Addis Ababa', region: 'Addis Ababa' },
    photo: 'https://randomuser.me/api/portraits/men/97.jpg',
    verificationStatus: 'active',
    issuedAt: '2020-09-15',
    expiresAt: '2030-09-15',
  },
  // ── Young adults (under 25) ───────────────────────────────────────────────
  {
    faydaId: 'FYD-5001-YA01',
    fullName: 'Abigail Haile',
    dateOfBirth: '2002-05-30',
    gender: 'female',
    phone: '+251 944 501 001',
    email: 'abigail.h@gmail.com',
    address: { kebele: '12', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/women/20.jpg',
    verificationStatus: 'active',
    issuedAt: '2025-05-30',
    expiresAt: '2035-05-30',
  },
  {
    faydaId: 'FYD-5002-YA02',
    fullName: 'Robel Assefa',
    dateOfBirth: '2003-09-14',
    gender: 'male',
    phone: '+251 911 502 002',
    email: null,
    address: { kebele: '06', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/men/20.jpg',
    verificationStatus: 'active',
    issuedAt: '2024-09-14',
    expiresAt: '2034-09-14',
  },
  // ── Elderly citizens ──────────────────────────────────────────────────────
  {
    faydaId: 'FYD-6001-EL01',
    fullName: 'Haile Mariam Desta',
    dateOfBirth: '1950-02-18',
    gender: 'male',
    phone: '+251 922 601 001',
    email: null,
    address: { kebele: '01', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/men/99.jpg',
    verificationStatus: 'active',
    issuedAt: '2020-02-18',
    expiresAt: '2030-02-18',
  },
  {
    faydaId: 'FYD-6002-EL02',
    fullName: 'Woinshet Gebre',
    dateOfBirth: '1955-11-07',
    gender: 'female',
    phone: '+251 933 602 002',
    email: null,
    address: { kebele: '09', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/women/99.jpg',
    verificationStatus: 'expired',
    issuedAt: '2014-11-07',
    expiresAt: '2024-11-07',
  },
  // ── Revoked ───────────────────────────────────────────────────────────────
  {
    faydaId: 'FYD-9001-RV01',
    fullName: 'Kassahun Tola',
    dateOfBirth: '1979-04-23',
    gender: 'male',
    phone: '+251 977 901 001',
    email: null,
    address: { kebele: '14', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/men/75.jpg',
    verificationStatus: 'revoked',
    issuedAt: '2018-04-23',
    expiresAt: '2028-04-23',
  },
  // ── Additional diverse Adama citizens ────────────────────────────────────
  {
    faydaId: 'FYD-2010-NN10',
    fullName: 'Meaza Solomon',
    dateOfBirth: '1993-08-02',
    gender: 'female',
    phone: '+251 911 201 010',
    email: 'meaza.s@gmail.com',
    address: { kebele: '03', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/women/45.jpg',
    verificationStatus: 'active',
    issuedAt: '2023-08-02',
    expiresAt: '2033-08-02',
  },
  {
    faydaId: 'FYD-2011-PP11',
    fullName: 'Henok Belay',
    dateOfBirth: '1991-12-25',
    gender: 'male',
    phone: '+251 922 201 011',
    email: 'henok.b@gmail.com',
    address: { kebele: '11', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/men/48.jpg',
    verificationStatus: 'active',
    issuedAt: '2023-12-25',
    expiresAt: '2033-12-25',
  },
  {
    faydaId: 'FYD-2012-QQ12',
    fullName: 'Tsedenia Hailu',
    dateOfBirth: '1997-07-07',
    gender: 'female',
    phone: '+251 933 201 012',
    email: 'tsedenia.h@yahoo.com',
    address: { kebele: '05', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/women/48.jpg',
    verificationStatus: 'active',
    issuedAt: '2024-07-07',
    expiresAt: '2034-07-07',
  },
  {
    faydaId: 'FYD-2013-RR13',
    fullName: 'Amanuel Desta',
    dateOfBirth: '1984-03-19',
    gender: 'male',
    phone: '+251 944 201 013',
    email: null,
    address: { kebele: '08', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/men/50.jpg',
    verificationStatus: 'active',
    issuedAt: '2022-03-19',
    expiresAt: '2032-03-19',
  },
  {
    faydaId: 'FYD-2014-SS14',
    fullName: 'Yordanos Getachew',
    dateOfBirth: '1999-11-11',
    gender: 'female',
    phone: '+251 955 201 014',
    email: 'yordanos.g@gmail.com',
    address: { kebele: '10', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/women/50.jpg',
    verificationStatus: 'active',
    issuedAt: '2024-11-11',
    expiresAt: '2034-11-11',
  },
  {
    faydaId: 'FYD-2015-TT15',
    fullName: 'Elias Tadesse',
    dateOfBirth: '1976-06-06',
    gender: 'male',
    phone: '+251 966 201 015',
    email: null,
    address: { kebele: '06', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/men/52.jpg',
    verificationStatus: 'suspended',
    issuedAt: '2019-06-06',
    expiresAt: '2029-06-06',
  },
  {
    faydaId: 'FYD-2016-UU16',
    fullName: 'Hiwot Tesfaye',
    dateOfBirth: '2001-02-14',
    gender: 'female',
    phone: '+251 977 201 016',
    email: 'hiwot.t@gmail.com',
    address: { kebele: '13', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/women/22.jpg',
    verificationStatus: 'active',
    issuedAt: '2025-02-14',
    expiresAt: '2035-02-14',
  },
  {
    faydaId: 'FYD-2017-VV17',
    fullName: 'Bereket Alemu',
    dateOfBirth: '1988-08-08',
    gender: 'male',
    phone: '+251 988 201 017',
    email: 'bereket.a@hotmail.com',
    address: { kebele: '02', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/men/54.jpg',
    verificationStatus: 'active',
    issuedAt: '2023-08-08',
    expiresAt: '2033-08-08',
  },
  {
    faydaId: 'FYD-2018-WW18',
    fullName: 'Nardos Kebede',
    dateOfBirth: '1995-10-10',
    gender: 'female',
    phone: '+251 911 201 018',
    email: 'nardos.k@gmail.com',
    address: { kebele: '07', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/women/54.jpg',
    verificationStatus: 'active',
    issuedAt: '2024-10-10',
    expiresAt: '2034-10-10',
  },
  {
    faydaId: 'FYD-2019-XX19',
    fullName: 'Mulugeta Haile',
    dateOfBirth: '1970-04-04',
    gender: 'male',
    phone: '+251 922 201 019',
    email: null,
    address: { kebele: '04', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/men/56.jpg',
    verificationStatus: 'active',
    issuedAt: '2020-04-04',
    expiresAt: '2030-04-04',
  },
  {
    faydaId: 'FYD-2020-YY20',
    fullName: 'Aziza Ibrahim',
    dateOfBirth: '1992-01-30',
    gender: 'female',
    phone: '+251 933 201 020',
    email: 'aziza.i@gmail.com',
    address: { kebele: '09', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/women/56.jpg',
    verificationStatus: 'active',
    issuedAt: '2022-01-30',
    expiresAt: '2032-01-30',
  },
];

// ---------------------------------------------------------------------------
// Build full citizen objects with FN numbers
// ---------------------------------------------------------------------------
const CITIZENS = CITIZENS_RAW.map((c) => ({
  ...c,
  fnNumber: makeFnNumber(c.faydaId),
  nationality: 'Ethiopian',
  dateOfBirth: new Date(c.dateOfBirth),
  issuedAt: c.issuedAt ? new Date(c.issuedAt) : undefined,
  expiresAt: c.expiresAt ? new Date(c.expiresAt) : undefined,
  email: c.email || undefined,
}));

// ---------------------------------------------------------------------------
// Seed
// ---------------------------------------------------------------------------
async function seed() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('❌  MONGODB_URI is not set. Create a .env file from .env.example first.');
    process.exit(1);
  }

  console.log('Connecting to MongoDB...');
  await mongoose.connect(uri);
  console.log(`✓  Connected: ${mongoose.connection.host} / ${mongoose.connection.name}\n`);

  let created = 0;
  let skipped = 0;
  let errors = 0;

  for (const data of CITIZENS) {
    try {
      const existing = await Citizen.findOne({ faydaId: data.faydaId }).lean();
      if (existing) {
        console.log(`  ~  Skipped  (exists): ${data.fullName.padEnd(25)} ${data.faydaId}`);
        skipped++;
      } else {
        await Citizen.create(data);
        console.log(`  ✓  Created           : ${data.fullName.padEnd(25)} ${data.faydaId}`);
        created++;
      }
    } catch (err) {
      console.error(`  ✗  Error    (${data.faydaId}): ${err.message}`);
      errors++;
    }
  }

  const total = await Citizen.countDocuments();

  console.log('\n──────────────────────────────────────────────');
  console.log(`  Created : ${created}`);
  console.log(`  Skipped : ${skipped}`);
  console.log(`  Errors  : ${errors}`);
  console.log(`  Total in DB : ${total} citizens`);
  console.log('──────────────────────────────────────────────\n');

  const byStatus = await Citizen.aggregate([
    { $group: { _id: '$verificationStatus', count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);
  console.log('  Status breakdown:');
  byStatus.forEach(({ _id, count }) => {
    console.log(`    ${_id.padEnd(30)} ${count}`);
  });

  await mongoose.disconnect();
  console.log('\nDone.');
  process.exit(errors > 0 ? 1 : 0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
