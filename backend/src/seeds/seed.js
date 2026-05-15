/**
 * SafeNet UPIIS — Development Seed Script
 *
 * Seeds all 11 MongoDB collections with realistic sample data
 * for the Adama City Police system.
 *
 * Usage: npm run seed
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const mongoose = require('mongoose');
const {
  User,
  Station,
  Case,
  CriminalRecord,
  Evidence,
  Alert,
  Hotspot,
  PatrolLog,
  AuditLog,
  Report,
  Person,
} = require('../models');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/safenet_upiis';

async function clearAll() {
  console.log('Clearing existing data...');
  await Promise.all([
    User.deleteMany({}),
    Station.deleteMany({}),
    Case.deleteMany({}),
    CriminalRecord.deleteMany({}),
    Evidence.deleteMany({}),
    Alert.deleteMany({}),
    Hotspot.deleteMany({}),
    PatrolLog.deleteMany({}),
    Report.deleteMany({}),
    Person.deleteMany({}),
  ]);
  // AuditLog is immutable so we drop the collection directly
  await mongoose.connection.db.collection('audit_logs').drop().catch(() => {});
}

async function seedStations() {
  console.log('Seeding stations...');
  return Station.insertMany([
    {
      stationCode: 'ADA-01',
      name: 'Adama Central Police Station',
      district: 'Adama City',
      coordinates: { type: 'Point', coordinates: [39.2671, 8.5469] },
      contactPhone: '+251 221 100 100',
    },
    {
      stationCode: 'ADA-02',
      name: 'Adama East District Station',
      district: 'East Adama',
      coordinates: { type: 'Point', coordinates: [39.2805, 8.5520] },
      contactPhone: '+251 221 100 200',
    },
    {
      stationCode: 'ADA-03',
      name: 'Adama West District Station',
      district: 'West Adama',
      coordinates: { type: 'Point', coordinates: [39.2510, 8.5400] },
      contactPhone: '+251 221 100 300',
    },
    {
      stationCode: 'ADA-04',
      name: 'Adama North District Station',
      district: 'North Adama',
      coordinates: { type: 'Point', coordinates: [39.2650, 8.5600] },
      contactPhone: '+251 221 100 400',
    },
  ]);
}

async function seedUsers(stations) {
  console.log('Seeding users...');
  return User.create([
    {
      badgeNumber: 'POL-001',
      fullName: 'Admin Dawit Mengistu',
      email: 'dawit.admin@safenet.gov.et',
      passwordHash: 'Admin@2026',
      role: 'admin',
      stationId: stations[0]._id,
      phone: '+251 911 000 001',
      rank: 'Superintendent',
      status: 'active',
    },
    {
      badgeNumber: 'POL-002',
      fullName: 'Cmd. Ibrahim Hassan',
      email: 'ibrahim.cmd@safenet.gov.et',
      passwordHash: 'Commander@2026',
      role: 'commander',
      stationId: stations[0]._id,
      phone: '+251 911 000 002',
      rank: 'Deputy Commissioner',
      status: 'active',
    },
    {
      badgeNumber: 'POL-010',
      fullName: 'Meron Tadesse',
      email: 'meron.cso@safenet.gov.et',
      passwordHash: 'CsoUser@2026',
      role: 'cso',
      stationId: stations[0]._id,
      phone: '+251 911 000 010',
      rank: 'Sergeant',
      status: 'active',
    },
    {
      badgeNumber: 'POL-042',
      fullName: 'Inv. Sara Bekele',
      email: 'sara.inv@safenet.gov.et',
      passwordHash: 'Investigator@2026',
      role: 'investigator',
      stationId: stations[0]._id,
      phone: '+251 911 000 042',
      rank: 'Inspector',
      status: 'active',
    },
    {
      badgeNumber: 'POL-043',
      fullName: 'Inv. Teklu Abera',
      email: 'teklu.inv@safenet.gov.et',
      passwordHash: 'Investigator@2026',
      role: 'investigator',
      stationId: stations[1]._id,
      phone: '+251 911 000 043',
      rank: 'Inspector',
      status: 'active',
    },
    {
      badgeNumber: 'POL-067',
      fullName: 'Off. Alemu Worku',
      email: 'alemu.off@safenet.gov.et',
      passwordHash: 'Officer@2026',
      role: 'officer',
      stationId: stations[0]._id,
      phone: '+251 911 000 067',
      rank: 'Constable',
      status: 'active',
    },
    {
      badgeNumber: 'POL-068',
      fullName: 'Off. Hana Girma',
      email: 'hana.off@safenet.gov.et',
      passwordHash: 'Officer@2026',
      role: 'officer',
      stationId: stations[1]._id,
      phone: '+251 911 000 068',
      rank: 'Constable',
      status: 'active',
    },
    {
      badgeNumber: 'POL-069',
      fullName: 'Off. Yonas Tadesse',
      email: 'yonas.off@safenet.gov.et',
      passwordHash: 'Officer@2026',
      role: 'officer',
      stationId: stations[2]._id,
      phone: '+251 911 000 069',
      rank: 'Constable',
      status: 'active',
    },
    // One CSO per district — same password for quick multi-station QA (see LoginPage).
    {
      badgeNumber: 'TST-ADA01',
      fullName: 'Test CSO — Central (ADA-01)',
      email: 'district.test.ada01@safenet.gov.et',
      passwordHash: 'DistrictTest@2026',
      role: 'cso',
      stationId: stations[0]._id,
      phone: '+251 900 001 001',
      rank: 'Sergeant',
      status: 'active',
    },
    {
      badgeNumber: 'TST-ADA02',
      fullName: 'Test CSO — East (ADA-02)',
      email: 'district.test.ada02@safenet.gov.et',
      passwordHash: 'DistrictTest@2026',
      role: 'cso',
      stationId: stations[1]._id,
      phone: '+251 900 002 002',
      rank: 'Sergeant',
      status: 'active',
    },
    {
      badgeNumber: 'TST-ADA03',
      fullName: 'Test CSO — West (ADA-03)',
      email: 'district.test.ada03@safenet.gov.et',
      passwordHash: 'DistrictTest@2026',
      role: 'cso',
      stationId: stations[2]._id,
      phone: '+251 900 003 003',
      rank: 'Sergeant',
      status: 'active',
    },
    {
      badgeNumber: 'TST-ADA04',
      fullName: 'Test CSO — North (ADA-04)',
      email: 'district.test.ada04@safenet.gov.et',
      passwordHash: 'DistrictTest@2026',
      role: 'cso',
      stationId: stations[3]._id,
      phone: '+251 900 004 004',
      rank: 'Sergeant',
      status: 'active',
    },
  ]);
}

async function seedCriminalRecords() {
  console.log('Seeding criminal records...');
  return CriminalRecord.insertMany([
    {
      nationalId: 'FYD-1234-AB89',
      fullName: 'Abebe Kebede',
      dateOfBirth: new Date('1990-03-15'),
      gender: 'male',
      address: 'Kebele 05, Adama',
      wantedStatus: 'wanted',
      criminalHistory: [
        { crimeType: 'robbery', date: new Date('2024-06-10'), disposition: 'convicted', sentence: '3 years' },
        { crimeType: 'assault', date: new Date('2025-11-22'), disposition: 'pending' },
      ],
      physicalDescription: { height: '175cm', weight: '78kg', distinguishingMarks: 'Scar on left cheek' },
    },
    {
      nationalId: 'FYD-5678-CD12',
      fullName: 'Tesfaye Lemma',
      dateOfBirth: new Date('1985-08-22'),
      gender: 'male',
      address: 'Kebele 03, Adama',
      wantedStatus: 'wanted',
      criminalHistory: [
        { crimeType: 'theft', date: new Date('2023-01-15'), disposition: 'convicted', sentence: '1 year' },
      ],
      physicalDescription: { height: '180cm', weight: '82kg', distinguishingMarks: 'Tattoo on right arm' },
    },
    {
      nationalId: 'FYD-9012-EF34',
      fullName: 'Almaz Desta',
      dateOfBirth: new Date('2000-12-05'),
      gender: 'female',
      address: 'Kebele 07, Adama',
      wantedStatus: 'missing',
      criminalHistory: [],
      physicalDescription: { height: '162cm', weight: '55kg', distinguishingMarks: 'None' },
    },
    {
      nationalId: 'FYD-3456-GH56',
      fullName: 'Bekele Mulatu',
      dateOfBirth: new Date('1978-04-30'),
      gender: 'male',
      address: 'Kebele 02, Adama',
      wantedStatus: 'clear',
      criminalHistory: [
        { crimeType: 'fraud', date: new Date('2020-09-10'), disposition: 'acquitted' },
      ],
      physicalDescription: { height: '170cm', weight: '75kg', distinguishingMarks: 'None' },
    },
  ]);
}

async function seedCases(users, stations, criminalRecords) {
  console.log('Seeding cases...');
  const admin = users.find((u) => u.role === 'admin');
  const cso = users.find((u) => u.role === 'cso');
  const investigators = users.filter((u) => u.role === 'investigator');

  return Case.create([
    {
      caseNumber: 'FIR-2026-0042',
      crimeType: 'theft',
      description:
        'Victim reported theft of a motorcycle from a parking area near Merkato. Suspect fled on foot toward Kebele 03.',
      status: 'investigating',
      priority: 'high',
      location: {
        address: 'Kebele 03, near Merkato area',
        coordinates: { type: 'Point', coordinates: [39.2690, 8.5480] },
      },
      assignedOfficerIds: [investigators[0]._id],
      suspectIds: [criminalRecords[1]._id],
      notes: [
        { text: 'Citizen report received and verified.', addedBy: cso._id, type: 'cso_note' },
        { text: 'FIR created, forwarding to admin for assignment.', addedBy: cso._id, type: 'status_change' },
        { text: 'Assigned to Inv. Sara Bekele.', addedBy: admin._id, type: 'status_change' },
        { text: 'Witness identified near the scene. Following up.', addedBy: investigators[0]._id, type: 'investigation_update' },
      ],
      reporterInfo: { nationalId: 'FYD-7777-XY01', name: 'Abebe Tesfaye', phone: '+251 911 234 567' },
      createdBy: cso._id,
      stationId: stations[0]._id,
    },
    {
      caseNumber: 'FIR-2026-0043',
      crimeType: 'assault',
      description:
        'Physical altercation at a local bar in Kebele 05. Victim sustained injuries and was taken to hospital.',
      status: 'assigned',
      priority: 'medium',
      location: {
        address: 'Kebele 05, Main Road',
        coordinates: { type: 'Point', coordinates: [39.2720, 8.5510] },
      },
      assignedOfficerIds: [investigators[1]._id],
      suspectIds: [criminalRecords[0]._id],
      notes: [
        { text: 'Report submitted by bystander.', addedBy: cso._id, type: 'cso_note' },
      ],
      reporterInfo: { nationalId: 'FYD-8888-ZZ02', name: 'Fatuma Ahmed', phone: '+251 922 345 678' },
      createdBy: cso._id,
      stationId: stations[0]._id,
    },
    {
      caseNumber: 'FIR-2026-0044',
      crimeType: 'burglary',
      description: 'Residential break-in reported. Electronics and cash stolen from a home in Kebele 02.',
      status: 'pending',
      priority: 'medium',
      location: {
        address: 'Kebele 02, Residential Area',
        coordinates: { type: 'Point', coordinates: [39.2550, 8.5420] },
      },
      reporterInfo: { nationalId: 'FYD-9999-AA03', name: 'Daniel Getachew', phone: '+251 933 456 789' },
      stationId: stations[2]._id,
    },
    {
      caseNumber: 'FIR-2026-0045',
      crimeType: 'vehicle_theft',
      description: 'Blue Toyota Corolla (plate AA-12345) stolen from outside a restaurant.',
      status: 'closed',
      priority: 'high',
      location: {
        address: 'Kebele 01, Restaurant District',
        coordinates: { type: 'Point', coordinates: [39.2600, 8.5450] },
      },
      assignedOfficerIds: [investigators[0]._id, investigators[1]._id],
      notes: [
        { text: 'Vehicle recovered in Kebele 08.', addedBy: investigators[0]._id, type: 'investigation_update' },
        { text: 'Case closed — vehicle returned to owner.', addedBy: admin._id, type: 'status_change' },
      ],
      reporterInfo: { nationalId: 'FYD-1111-BB04', name: 'Samson Mulugeta', phone: '+251 944 567 890' },
      createdBy: cso._id,
      stationId: stations[0]._id,
    },
  ]);
}

async function seedEvidence(cases, users) {
  console.log('Seeding evidence...');
  const officer = users.find((u) => u.role === 'officer');
  const investigator = users.find((u) => u.role === 'investigator');

  return Evidence.create([
    {
      caseId: cases[0]._id,
      type: 'photo',
      description: 'Photograph of the crime scene showing broken parking barrier.',
      status: 'in_analysis',
      mediaUrls: ['https://res.cloudinary.com/safenet/evidence/ev001_scene.jpg'],
      location: { type: 'Point', coordinates: [39.2690, 8.5480] },
      collectedBy: officer._id,
      chainOfCustody: [
        { officerId: officer._id, action: 'collected', timestamp: new Date('2026-03-12T20:45:00'), notes: 'Collected at scene' },
        { officerId: investigator._id, action: 'received', timestamp: new Date('2026-03-13T09:00:00'), notes: 'Received for analysis' },
      ],
    },
    {
      caseId: cases[0]._id,
      type: 'physical',
      description: 'Broken padlock found at the scene near the motorcycle stand.',
      status: 'in_storage',
      collectedBy: officer._id,
      chainOfCustody: [
        { officerId: officer._id, action: 'collected', timestamp: new Date('2026-03-12T20:50:00'), notes: 'Bagged and tagged' },
        { officerId: investigator._id, action: 'transferred_to_lab', timestamp: new Date('2026-03-13T10:00:00'), notes: 'Sent for fingerprint analysis' },
        { officerId: investigator._id, action: 'returned_from_lab', timestamp: new Date('2026-03-14T15:00:00'), notes: 'Partial prints recovered' },
      ],
    },
    {
      caseId: cases[1]._id,
      type: 'photo',
      description: 'CCTV footage screenshot showing the altercation.',
      status: 'collected',
      mediaUrls: ['https://res.cloudinary.com/safenet/evidence/ev003_cctv.jpg'],
      collectedBy: officer._id,
    },
    {
      caseId: cases[3]._id,
      type: 'document',
      description: 'Vehicle registration document copy for the stolen Toyota.',
      status: 'archived',
      collectedBy: investigator._id,
    },
  ]);
}

async function seedPersons(cases) {
  console.log('Seeding persons...');
  return Person.insertMany([
    {
      nationalId: 'FYD-7777-XY01',
      fullName: 'Abebe Tesfaye',
      type: 'complainant',
      phone: '+251 911 234 567',
      address: 'Kebele 03, Adama',
      statement: 'I parked my motorcycle at the Merkato parking area around 6 PM. When I returned at 8:30 PM, it was gone.',
      caseIds: [cases[0]._id],
    },
    {
      nationalId: 'FYD-6666-WV05',
      fullName: 'Hirut Alemu',
      type: 'witness',
      phone: '+251 955 678 901',
      address: 'Kebele 03, Adama',
      statement: 'I saw a man in a dark jacket pushing a motorcycle away from the parking area around 7:45 PM.',
      caseIds: [cases[0]._id],
    },
    {
      nationalId: 'FYD-8888-ZZ02',
      fullName: 'Fatuma Ahmed',
      type: 'victim',
      phone: '+251 922 345 678',
      address: 'Kebele 05, Adama',
      caseIds: [cases[1]._id],
    },
    {
      nationalId: 'FYD-1111-BB04',
      fullName: 'Samson Mulugeta',
      type: 'complainant',
      phone: '+251 944 567 890',
      address: 'Kebele 01, Adama',
      caseIds: [cases[3]._id],
    },
  ]);
}

async function seedAlerts(users, cases) {
  console.log('Seeding alerts...');
  const commander = users.find((u) => u.role === 'commander');
  const officers = users.filter((u) => u.role === 'officer');
  const allFieldUsers = users.filter((u) => ['officer', 'investigator'].includes(u.role));

  return Alert.insertMany([
    {
      type: 'wanted',
      priority: 'high',
      title: 'Wanted: Abebe Kebede — Armed Robbery',
      message: 'Suspect Abebe Kebede is wanted for armed robbery. Last seen in Kebele 05. Do not approach alone.',
      recipientIds: allFieldUsers.map((u) => u._id),
      acknowledgedBy: [
        { officerId: officers[0]._id, acknowledgedAt: new Date('2026-03-13T10:15:00') },
      ],
      createdBy: commander._id,
      status: 'active',
      location: { type: 'Point', coordinates: [39.2720, 8.5510] },
    },
    {
      type: 'emergency',
      priority: 'high',
      title: 'Emergency: Traffic Accident on Main Highway',
      message: 'Multi-vehicle collision reported on the Addis-Adama highway near Km 95. Officers needed for traffic control.',
      recipientIds: officers.map((u) => u._id),
      acknowledgedBy: officers.map((u) => ({ officerId: u._id, acknowledgedAt: new Date() })),
      createdBy: commander._id,
      status: 'resolved',
    },
    {
      type: 'missing',
      priority: 'medium',
      title: 'Missing Person: Almaz Desta (Age 25)',
      message: 'Almaz Desta last seen in Kebele 07 on Feb 28. Height 162cm. Contact 991 with any information.',
      recipientIds: allFieldUsers.map((u) => u._id),
      caseId: cases[0]._id,
      createdBy: commander._id,
      status: 'active',
    },
  ]);
}

async function seedHotspots() {
  console.log('Seeding hotspots...');
  return Hotspot.insertMany([
    {
      zoneName: 'Merkato Market Area',
      riskLevel: 'high',
      geometry: {
        type: 'Polygon',
        coordinates: [[[39.265, 8.545], [39.273, 8.545], [39.273, 8.551], [39.265, 8.551], [39.265, 8.545]]],
      },
      crimeType: 'theft',
      confidenceScore: 0.87,
      predictedCount: 12,
      algorithm: 'K-Means',
    },
    {
      zoneName: 'Bus Terminal Zone',
      riskLevel: 'medium',
      geometry: {
        type: 'Polygon',
        coordinates: [[[39.260, 8.540], [39.268, 8.540], [39.268, 8.546], [39.260, 8.546], [39.260, 8.540]]],
      },
      crimeType: 'robbery',
      confidenceScore: 0.72,
      predictedCount: 6,
      algorithm: 'DBSCAN',
    },
    {
      zoneName: 'University District',
      riskLevel: 'low',
      geometry: {
        type: 'Polygon',
        coordinates: [[[39.275, 8.555], [39.285, 8.555], [39.285, 8.565], [39.275, 8.565], [39.275, 8.555]]],
      },
      crimeType: 'assault',
      confidenceScore: 0.55,
      predictedCount: 2,
      algorithm: 'Random Forest',
    },
    {
      zoneName: 'Industrial Zone',
      riskLevel: 'high',
      geometry: {
        type: 'Polygon',
        coordinates: [[[39.250, 8.535], [39.260, 8.535], [39.260, 8.542], [39.250, 8.542], [39.250, 8.535]]],
      },
      crimeType: 'burglary',
      confidenceScore: 0.81,
      predictedCount: 8,
      algorithm: 'K-Means',
    },
    {
      zoneName: 'Residential Kebele 01',
      riskLevel: 'low',
      geometry: {
        type: 'Polygon',
        coordinates: [[[39.258, 8.543], [39.264, 8.543], [39.264, 8.548], [39.258, 8.548], [39.258, 8.543]]],
      },
      crimeType: 'vandalism',
      confidenceScore: 0.45,
      predictedCount: 1,
      algorithm: 'Random Forest',
    },
    {
      zoneName: 'Nightlife District Kebele 05',
      riskLevel: 'high',
      geometry: {
        type: 'Polygon',
        coordinates: [[[39.270, 8.549], [39.278, 8.549], [39.278, 8.554], [39.270, 8.554], [39.270, 8.549]]],
      },
      crimeType: 'assault',
      confidenceScore: 0.91,
      predictedCount: 15,
      algorithm: 'DBSCAN',
    },
  ]);
}

async function seedPatrolLogs(users, stations) {
  console.log('Seeding patrol logs...');
  const officers = users.filter((u) => u.role === 'officer');

  return PatrolLog.insertMany([
    {
      officerId: officers[0]._id,
      status: 'active',
      route: [
        { lat: 8.5469, lng: 39.2671, timestamp: new Date('2026-03-14T08:00:00') },
        { lat: 8.5480, lng: 39.2690, timestamp: new Date('2026-03-14T08:30:00') },
        { lat: 8.5500, lng: 39.2710, timestamp: new Date('2026-03-14T09:00:00') },
        { lat: 8.5510, lng: 39.2720, timestamp: new Date('2026-03-14T09:30:00') },
      ],
      startTime: new Date('2026-03-14T08:00:00'),
      vehicleId: 'PAT-VH-012',
      stationId: stations[0]._id,
    },
    {
      officerId: officers[1]._id,
      status: 'completed',
      route: [
        { lat: 8.5520, lng: 39.2805, timestamp: new Date('2026-03-13T14:00:00') },
        { lat: 8.5530, lng: 39.2815, timestamp: new Date('2026-03-13T14:30:00') },
        { lat: 8.5540, lng: 39.2800, timestamp: new Date('2026-03-13T15:00:00') },
      ],
      startTime: new Date('2026-03-13T14:00:00'),
      endTime: new Date('2026-03-13T18:00:00'),
      vehicleId: 'PAT-VH-007',
      stationId: stations[1]._id,
    },
    {
      officerId: officers[2]._id,
      status: 'active',
      route: [
        { lat: 8.5400, lng: 39.2510, timestamp: new Date('2026-03-14T06:00:00') },
        { lat: 8.5410, lng: 39.2520, timestamp: new Date('2026-03-14T06:30:00') },
      ],
      startTime: new Date('2026-03-14T06:00:00'),
      stationId: stations[2]._id,
    },
  ]);
}

async function seedAuditLogs(users) {
  console.log('Seeding audit logs...');
  const admin = users.find((u) => u.role === 'admin');
  const cso = users.find((u) => u.role === 'cso');
  const investigator = users.find((u) => u.role === 'investigator');
  const officer = users.find((u) => u.role === 'officer');
  const commander = users.find((u) => u.role === 'commander');

  // Use direct insertMany to bypass immutability hooks
  await mongoose.connection.db.collection('audit_logs').insertMany([
    {
      userId: admin._id,
      action: 'USER_LOGIN',
      entityType: 'user',
      entityId: admin._id,
      details: { method: 'badge_password' },
      ipAddress: '192.168.1.10',
      userAgent: 'Mozilla/5.0',
      timestamp: new Date('2026-03-14T07:30:00'),
    },
    {
      userId: cso._id,
      action: 'CASE_CREATED',
      entityType: 'case',
      details: { caseNumber: 'FIR-2026-0042', crimeType: 'theft' },
      ipAddress: '192.168.1.15',
      timestamp: new Date('2026-03-13T09:15:00'),
    },
    {
      userId: admin._id,
      action: 'CASE_ASSIGNED',
      entityType: 'case',
      details: { caseNumber: 'FIR-2026-0042', assignedTo: ['POL-042'] },
      ipAddress: '192.168.1.10',
      timestamp: new Date('2026-03-13T10:00:00'),
    },
    {
      userId: officer._id,
      action: 'EVIDENCE_COLLECTED',
      entityType: 'evidence',
      details: { type: 'photo', description: 'Crime scene photo' },
      ipAddress: '10.0.0.50',
      timestamp: new Date('2026-03-12T20:45:00'),
    },
    {
      userId: investigator._id,
      action: 'EVIDENCE_TRANSFERRED',
      entityType: 'evidence',
      details: { action: 'transferred_to_lab' },
      ipAddress: '192.168.1.20',
      timestamp: new Date('2026-03-13T10:00:00'),
    },
    {
      userId: officer._id,
      action: 'ID_VERIFICATION',
      entityType: 'criminal_record',
      details: { nationalId: 'FYD-1234-AB89', result: 'WANTED' },
      ipAddress: '10.0.0.50',
      timestamp: new Date('2026-03-13T11:30:00'),
    },
    {
      userId: commander._id,
      action: 'ALERT_BROADCAST',
      entityType: 'alert',
      details: { type: 'wanted', priority: 'high', recipientCount: 4 },
      ipAddress: '192.168.1.5',
      timestamp: new Date('2026-03-13T10:10:00'),
    },
    {
      userId: admin._id,
      action: 'CASE_STATUS_CHANGED',
      entityType: 'case',
      details: { caseNumber: 'FIR-2026-0045', from: 'investigating', to: 'closed' },
      ipAddress: '192.168.1.10',
      timestamp: new Date('2026-03-12T16:00:00'),
    },
    {
      userId: null,
      action: 'USER_LOGIN_FAILED',
      entityType: 'user',
      details: { badgeNumber: 'POL-999', reason: 'invalid_credentials' },
      ipAddress: '203.0.113.42',
      userAgent: 'curl/7.68.0',
      timestamp: new Date('2026-03-14T03:22:00'),
    },
    {
      userId: null,
      action: 'TAMPER_ATTEMPT',
      entityType: 'evidence',
      details: { attemptedAction: 'delete', reason: 'Unauthorized modification blocked' },
      ipAddress: '203.0.113.99',
      timestamp: new Date('2026-03-14T04:15:00'),
    },
  ]);
}

async function seedReports(users, stations) {
  console.log('Seeding reports...');
  const admin = users.find((u) => u.role === 'admin');
  const commander = users.find((u) => u.role === 'commander');

  return Report.insertMany([
    {
      title: 'Adama Central — Weekly Report (Mar 3-9, 2026)',
      type: 'weekly',
      period: { start: new Date('2026-03-03'), end: new Date('2026-03-09') },
      data: {
        caseSummary: { total: 18, byStatus: { pending: 3, investigating: 8, closed: 7 }, byCrimeType: { theft: 6, assault: 4, burglary: 3, other: 5 }, averageResolutionDays: 4.2 },
        criminalRecords: { newRecords: 2, currentlyWanted: 12, currentlyMissing: 5 },
        patrolMetrics: { totalPatrolHours: 336, averagePerOfficer: 14, activeOfficers: 24 },
        alertSummary: { total: 5, byPriority: { high: 2, medium: 2, low: 1 }, averageAcknowledgmentTime: '8 min' },
      },
      generatedBy: admin._id,
      stationId: stations[0]._id,
    },
    {
      title: 'City-Wide — Monthly Report (February 2026)',
      type: 'monthly',
      period: { start: new Date('2026-02-01'), end: new Date('2026-02-28') },
      data: {
        caseSummary: { total: 142, byStatus: { pending: 7, investigating: 38, closed: 52, assigned: 45 }, averageResolutionDays: 6.8 },
        criminalRecords: { newRecords: 8, currentlyWanted: 12, currentlyMissing: 5 },
        patrolMetrics: { totalPatrolHours: 2880, activeOfficers: 60 },
      },
      generatedBy: commander._id,
      stationId: null,
    },
  ]);
}

// --- Link evidence and persons back to cases ---
async function linkCaseRelations(cases, evidence, persons) {
  console.log('Linking case relations...');
  const caseEvMap = {};
  for (const ev of evidence) {
    if (!caseEvMap[ev.caseId.toString()]) caseEvMap[ev.caseId.toString()] = [];
    caseEvMap[ev.caseId.toString()].push(ev._id);
  }

  const casePersonMap = {};
  for (const p of persons) {
    for (const cId of p.caseIds) {
      const key = cId.toString();
      if (!casePersonMap[key]) casePersonMap[key] = [];
      casePersonMap[key].push(p._id);
    }
  }

  for (const c of cases) {
    const updates = {};
    if (caseEvMap[c._id.toString()]) updates.evidenceIds = caseEvMap[c._id.toString()];
    if (casePersonMap[c._id.toString()]) updates.personIds = casePersonMap[c._id.toString()];
    if (Object.keys(updates).length) {
      await Case.updateOne({ _id: c._id }, { $set: updates });
    }
  }
}

// --- Main ---
async function seed() {
  try {
    console.log(`\nConnecting to MongoDB: ${MONGODB_URI}\n`);
    await mongoose.connect(MONGODB_URI);

    await clearAll();

    const stations = await seedStations();
    const users = await seedUsers(stations);
    const criminalRecords = await seedCriminalRecords();
    const cases = await seedCases(users, stations, criminalRecords);
    const evidence = await seedEvidence(cases, users);
    const persons = await seedPersons(cases);
    await seedAlerts(users, cases);
    await seedHotspots();
    await seedPatrolLogs(users, stations);
    await seedAuditLogs(users);
    await seedReports(users, stations);
    await linkCaseRelations(cases, evidence, persons);

    console.log('\n--- Seed Summary ---');
    console.log(`  Stations:         ${stations.length}`);
    console.log(`  Users:            ${users.length}`);
    console.log(`  Criminal Records: ${criminalRecords.length}`);
    console.log(`  Cases:            ${cases.length}`);
    console.log(`  Evidence:         ${evidence.length}`);
    console.log(`  Persons:          ${persons.length}`);
    console.log(`  Alerts:           3`);
    console.log(`  Hotspots:         6`);
    console.log(`  Patrol Logs:      3`);
    console.log(`  Audit Logs:       10`);
    console.log(`  Reports:          2`);
    console.log('\nDatabase seeded successfully!\n');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error);
    await mongoose.disconnect();
    process.exit(1);
  }
}

seed();
