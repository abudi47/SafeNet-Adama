/**
 * Fayda National ID Verification Service (Mock)
 *
 * Simulates Ethiopia's Fayda digital ID verification system.
 * Contains realistic mock citizen data for Adama city residents.
 * When the real Fayda API becomes available, replace verifyNationalId()
 * with an HTTP call — the interface stays the same.
 */

const MOCK_CITIZENS = new Map([
  ['FYD-1001-AA01', {
    nationalId: 'FYD-1001-AA01',
    fullName: 'Abebe Kebede',
    dateOfBirth: '1985-03-14',
    gender: 'male',
    phone: '+251 911 234 567',
    email: 'abebe.kebede@gmail.com',
    address: { kebele: '01', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/men/41.jpg',
    status: 'active',
    issuedAt: '2023-06-15',
    expiresAt: '2033-06-15',
  }],
  ['FYD-1002-BB02', {
    nationalId: 'FYD-1002-BB02',
    fullName: 'Tigist Hailu',
    dateOfBirth: '1990-07-22',
    gender: 'female',
    phone: '+251 922 345 678',
    email: 'tigist.hailu@yahoo.com',
    address: { kebele: '03', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/women/33.jpg',
    status: 'active',
    issuedAt: '2024-01-10',
    expiresAt: '2034-01-10',
  }],
  ['FYD-1003-CC03', {
    nationalId: 'FYD-1003-CC03',
    fullName: 'Mohammed Ali Hussen',
    dateOfBirth: '1978-11-03',
    gender: 'male',
    phone: '+251 933 456 789',
    email: null,
    address: { kebele: '05', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/men/55.jpg',
    status: 'active',
    issuedAt: '2022-09-20',
    expiresAt: '2032-09-20',
  }],
  ['FYD-1004-DD04', {
    nationalId: 'FYD-1004-DD04',
    fullName: 'Hana Tesfaye',
    dateOfBirth: '1995-02-28',
    gender: 'female',
    phone: '+251 944 567 890',
    email: 'hana.t@outlook.com',
    address: { kebele: '08', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/women/44.jpg',
    status: 'active',
    issuedAt: '2024-05-01',
    expiresAt: '2034-05-01',
  }],
  ['FYD-1005-EE05', {
    nationalId: 'FYD-1005-EE05',
    fullName: 'Dawit Mengistu',
    dateOfBirth: '1982-08-17',
    gender: 'male',
    phone: '+251 955 678 901',
    email: 'dawit.m@gmail.com',
    address: { kebele: '02', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/men/62.jpg',
    status: 'suspended',
    issuedAt: '2021-04-12',
    expiresAt: '2031-04-12',
  }],
  ['FYD-1006-FF06', {
    nationalId: 'FYD-1006-FF06',
    fullName: 'Meron Bekele',
    dateOfBirth: '1998-12-05',
    gender: 'female',
    phone: '+251 966 789 012',
    email: 'meron.b@gmail.com',
    address: { kebele: '04', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/women/25.jpg',
    status: 'active',
    issuedAt: '2025-02-14',
    expiresAt: '2035-02-14',
  }],
  ['FYD-1007-GG07', {
    nationalId: 'FYD-1007-GG07',
    fullName: 'Solomon Girma',
    dateOfBirth: '1975-06-30',
    gender: 'male',
    phone: '+251 977 890 123',
    email: null,
    address: { kebele: '06', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/men/71.jpg',
    status: 'expired',
    issuedAt: '2015-03-01',
    expiresAt: '2025-03-01',
  }],
  ['FYD-1008-HH08', {
    nationalId: 'FYD-1008-HH08',
    fullName: 'Bethlehem Tadesse',
    dateOfBirth: '1992-04-18',
    gender: 'female',
    phone: '+251 988 901 234',
    email: 'beth.tadesse@hotmail.com',
    address: { kebele: '07', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/women/52.jpg',
    status: 'active',
    issuedAt: '2023-11-08',
    expiresAt: '2033-11-08',
  }],
  ['FYD-1234-AB89', {
    nationalId: 'FYD-1234-AB89',
    fullName: 'Yonas Tadesse',
    dateOfBirth: '1988-05-20',
    gender: 'male',
    phone: '+251 911 555 789',
    email: 'yonas.t@gmail.com',
    address: { kebele: '04', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/men/36.jpg',
    status: 'active',
    issuedAt: '2022-01-15',
    expiresAt: '2032-01-15',
  }],
  ['FYD-5555-TT01', {
    nationalId: 'FYD-5555-TT01',
    fullName: 'Kidus Alemayehu',
    dateOfBirth: '1993-09-12',
    gender: 'male',
    phone: '+251 966 123 456',
    email: null,
    address: { kebele: '04', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/men/28.jpg',
    status: 'active',
    issuedAt: '2024-07-20',
    expiresAt: '2034-07-20',
  }],
  ['FYD-7777-XY01', {
    nationalId: 'FYD-7777-XY01',
    fullName: 'Selam Worku',
    dateOfBirth: '1991-01-25',
    gender: 'female',
    phone: '+251 944 222 333',
    email: 'selam.w@yahoo.com',
    address: { kebele: '09', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/women/38.jpg',
    status: 'active',
    issuedAt: '2023-03-30',
    expiresAt: '2033-03-30',
  }],
  ['FYD-8888-ZZ99', {
    nationalId: 'FYD-8888-ZZ99',
    fullName: 'Fatuma Mohammed',
    dateOfBirth: '1987-10-14',
    gender: 'female',
    phone: '+251 922 111 444',
    email: 'fatuma.m@gmail.com',
    address: { kebele: '10', woreda: 'Adama', zone: 'East Shewa', region: 'Oromia' },
    photo: 'https://randomuser.me/api/portraits/women/61.jpg',
    status: 'active',
    issuedAt: '2024-08-05',
    expiresAt: '2034-08-05',
  }],
]);

/**
 * Verify a Fayda national ID.
 * Returns citizen data or null if not found.
 *
 * @param {string} nationalId - e.g. "FYD-1001-AA01"
 * @returns {Promise<{verified: boolean, citizen: Object|null, idStatus: string}>}
 */
async function verifyNationalId(nationalId) {
  // Simulate network latency (200-600ms)
  await new Promise((r) => setTimeout(r, 200 + Math.random() * 400));

  const id = nationalId.toUpperCase().trim();
  const citizen = MOCK_CITIZENS.get(id);

  if (!citizen) {
    return {
      verified: false,
      citizen: null,
      idStatus: 'not_found',
      message: 'No Fayda record found for this national ID.',
    };
  }

  if (citizen.status === 'suspended') {
    return {
      verified: false,
      citizen: { nationalId: citizen.nationalId, fullName: citizen.fullName, photo: citizen.photo },
      idStatus: 'suspended',
      message: 'This Fayda ID has been suspended.',
    };
  }

  if (citizen.status === 'expired') {
    return {
      verified: false,
      citizen: { nationalId: citizen.nationalId, fullName: citizen.fullName, photo: citizen.photo },
      idStatus: 'expired',
      message: 'This Fayda ID has expired and needs renewal.',
    };
  }

  return {
    verified: true,
    citizen: {
      nationalId: citizen.nationalId,
      fullName: citizen.fullName,
      dateOfBirth: citizen.dateOfBirth,
      gender: citizen.gender,
      phone: citizen.phone,
      email: citizen.email,
      address: citizen.address,
      photo: citizen.photo,
    },
    idStatus: 'active',
    message: 'Identity verified successfully.',
  };
}

/**
 * Search citizens by name (partial match).
 * @param {string} query
 * @returns {Promise<Object[]>}
 */
async function searchCitizens(query) {
  await new Promise((r) => setTimeout(r, 100 + Math.random() * 200));

  const q = query.toLowerCase();
  const results = [];
  for (const citizen of MOCK_CITIZENS.values()) {
    if (citizen.fullName.toLowerCase().includes(q)) {
      results.push({
        nationalId: citizen.nationalId,
        fullName: citizen.fullName,
        dateOfBirth: citizen.dateOfBirth,
        gender: citizen.gender,
        photo: citizen.photo,
        status: citizen.status,
      });
    }
  }
  return results;
}

module.exports = { verifyNationalId, searchCitizens, MOCK_CITIZENS };
