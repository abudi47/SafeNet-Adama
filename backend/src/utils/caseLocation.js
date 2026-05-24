/**
 * Normalize case location so ML always receives location.coordinates (GeoJSON Point).
 *
 * Priority:
 *   1. Explicit incident coordinates (location.coordinates or body.coordinates)
 *   2. Station centroid (when station is known — approximate but geo-valid for ML)
 */

function parseLngLatPair(pair) {
  if (!Array.isArray(pair) || pair.length < 2) return null;
  const lng = parseFloat(pair[0]);
  const lat = parseFloat(pair[1]);
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lng, lat };
}

function parseCoordsInput(coordsInput) {
  if (!coordsInput || typeof coordsInput !== 'object') return null;
  const lng = parseFloat(coordsInput.lng ?? coordsInput.longitude);
  const lat = parseFloat(coordsInput.lat ?? coordsInput.latitude);
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lng, lat };
}

function stationCentroid(station) {
  if (!station?.coordinates?.coordinates) return null;
  return parseLngLatPair(station.coordinates.coordinates);
}

/**
 * @param {object} opts
 * @param {object} [opts.location] - { address, coordinates? }
 * @param {object} [opts.coordinates] - { lng, lat } from public form
 * @param {object} [opts.station] - Station doc with coordinates
 * @returns {{ location: object|undefined, coordinateSource: string|null }}
 */
function resolveCaseLocation({ location, coordinates, station } = {}) {
  const address =
    typeof location?.address === 'string' && location.address.trim()
      ? location.address.trim()
      : undefined;

  let lngLat =
    parseLngLatPair(location?.coordinates?.coordinates) ||
    parseCoordsInput(coordinates) ||
    stationCentroid(station);

  let coordinateSource = null;
  if (parseLngLatPair(location?.coordinates?.coordinates) || parseCoordsInput(coordinates)) {
    coordinateSource = 'incident';
  } else if (lngLat && station) {
    coordinateSource = 'station_fallback';
  }

  if (!lngLat && !address) {
    return { location: undefined, coordinateSource: null };
  }

  if (!lngLat) {
    return { location: address ? { address } : undefined, coordinateSource: null };
  }

  const resolvedAddress =
    address || (station?.name ? `${station.name}, ${station.district || 'Adama'}` : 'Adama');

  return {
    location: {
      address: resolvedAddress,
      coordinates: {
        type: 'Point',
        coordinates: [lngLat.lng, lngLat.lat],
      },
    },
    coordinateSource,
  };
}

module.exports = {
  resolveCaseLocation,
  parseLngLatPair,
};
