const Citizen = require('../../src/models/Citizen');

let seq = 0;

async function createCitizen(overrides = {}) {
  seq += 1;
  const n = String(seq).padStart(3, '0');
  return Citizen.create({
    faydaId: overrides.faydaId || `FYD-T${n}-A001`,
    fnNumber: overrides.fnNumber || `FN-TST${n.padStart(7, '0')}`,
    fullName: overrides.fullName || 'Abebe Kebede',
    dateOfBirth: overrides.dateOfBirth || new Date('1990-05-15'),
    gender: overrides.gender || 'male',
    nationality: overrides.nationality || 'Ethiopian',
    address: overrides.address || { region: 'Oromia', zone: 'East Shewa', woreda: 'Adama' },
    phone: overrides.phone || '+251911000000',
    verificationStatus: overrides.verificationStatus || 'active',
    ...overrides,
  });
}

module.exports = { createCitizen };
