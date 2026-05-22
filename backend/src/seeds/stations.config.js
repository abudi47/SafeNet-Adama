/**
 * Canonical Adama police stations (3 districts).
 * Used by seed scripts, backfill utilities, and district tester upserts.
 */
const STATIONS = [
  {
    stationCode: 'ADM-01',
    name: 'Adama Central Police Station',
    district: 'Central',
    coordinates: { type: 'Point', coordinates: [39.2680, 8.5440] },
    contactPhone: '+251 222 111 001',
  },
  {
    stationCode: 'ADM-02',
    name: 'Adama East Police Station',
    district: 'East',
    coordinates: { type: 'Point', coordinates: [39.2850, 8.5500] },
    contactPhone: '+251 222 111 002',
  },
  {
    stationCode: 'ADM-03',
    name: 'Adama West Police Station',
    district: 'West',
    coordinates: { type: 'Point', coordinates: [39.2500, 8.5380] },
    contactPhone: '+251 222 111 003',
  },
];

const STATION_COUNT = STATIONS.length;

module.exports = { STATIONS, STATION_COUNT };
