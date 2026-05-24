const { Case, CriminalRecord, Hotspot, Person, Station } = require('../models');
const { resolveCaseLocation } = require('../utils/caseLocation');
const { emitPublicReport } = require('../config/socket');
const { uploadFile } = require('../services/cloudinary.service');
const { sendReportSubmissionConfirmation } = require('../services/email.service');

async function resolveNearestStation(lng, lat) {
  return Station.findOne({
    isActive: true,
    coordinates: {
      $near: {
        $geometry: { type: 'Point', coordinates: [lng, lat] },
      },
    },
  })
    .select('_id stationCode name district coordinates contactPhone')
    .lean();
}

exports.submitReport = async (req, res, next) => {
  try {
    const { crimeType, description, location, reporterInfo } = req.body;
    const stationIdInput = req.body.stationId;
    const coordsInput = req.body.coordinates;

    let resolvedStationId = null;
    if (stationIdInput) {
      const station = await Station.findOne({ _id: stationIdInput, isActive: true }).select('_id').lean();
      if (!station) {
        return res.status(400).json({
          success: false,
          message: 'Selected station is invalid or inactive.',
        });
      }
      resolvedStationId = station._id;
    } else if (coordsInput && coordsInput.lng != null && coordsInput.lat != null) {
      const lng = parseFloat(coordsInput.lng);
      const lat = parseFloat(coordsInput.lat);
      if (Number.isFinite(lng) && Number.isFinite(lat)) {
        const nearest = await resolveNearestStation(lng, lat);
        if (nearest) resolvedStationId = nearest._id;
      }
    } else {
      const incidentCoords = location?.coordinates?.coordinates;
      if (Array.isArray(incidentCoords) && incidentCoords.length >= 2) {
        const [lng, lat] = incidentCoords.map((n) => parseFloat(n));
        if (Number.isFinite(lng) && Number.isFinite(lat)) {
          const nearest = await resolveNearestStation(lng, lat);
          if (nearest) resolvedStationId = nearest._id;
        }
      }
    }

    if (!resolvedStationId) {
      return res.status(400).json({
        success: false,
        message: 'Station is required. Pick a station or enable location to auto-route your report.',
      });
    }

    const stationDoc = await Station.findById(resolvedStationId)
      .select('name district coordinates')
      .lean();

    const { location: resolvedLocation } = resolveCaseLocation({
      location,
      coordinates: coordsInput,
      station: stationDoc,
    });

    const newCase = await Case.create({
      crimeType,
      description,
      location: resolvedLocation,
      reporterInfo,
      status: 'pending',
      priority: 'medium',
      stationId: resolvedStationId,
    });

    // Create person record for the reporter if nationalId is provided
    if (reporterInfo?.nationalId) {
      const existing = await Person.findOne({ nationalId: reporterInfo.nationalId });
      if (existing) {
        existing.caseIds.addToSet(newCase._id);
        await existing.save();
      } else {
        await Person.create({
          nationalId: reporterInfo.nationalId,
          fullName: reporterInfo.name,
          type: 'complainant',
          phone: reporterInfo.phone,
          caseIds: [newCase._id],
        });
      }
    }

    if (req.files && req.files.length > 0) {
      const photoUrls = [];
      for (const file of req.files) {
        const result = await uploadFile(file, { folder: 'safenet/reports' });
        photoUrls.push(result.url || `/uploads/photos/${file.filename}`);
      }
      newCase.mediaUrls = photoUrls;
      await newCase.save();
    }

    emitPublicReport(newCase);

    // Respond immediately so the user isn't blocked waiting for SMTP
    res.status(201).json({
      success: true,
      data: {
        caseNumber: newCase.caseNumber,
        status: newCase.status,
        message: 'Report submitted successfully. Save your case number to track progress.',
      },
    });

    // Fire confirmation email in the background after response is sent
    if (reporterInfo?.email) {
      sendReportSubmissionConfirmation({
        to: reporterInfo.email,
        reporterName: reporterInfo.name,
        caseNumber: newCase.caseNumber,
      })
        .then((emailResult) => {
          if (!emailResult.sent) {
            console.warn(
              `[Email] report confirmation not sent for ${newCase.caseNumber}: ${emailResult.reason || 'unknown-reason'}`
            );
          } else {
            console.log(`[Email] report confirmation sent for ${newCase.caseNumber} to ${reporterInfo.email}`);
          }
        })
        .catch((err) => {
          console.error(`[Email] report confirmation error for ${newCase.caseNumber}:`, err.message);
        });
    }
  } catch (err) {
    next(err);
  }
};

exports.trackCase = async (req, res, next) => {
  try {
    const { caseNumber } = req.params;

    const caseDoc = await Case.findOne({ caseNumber: caseNumber.toUpperCase() }).select(
      'caseNumber crimeType status priority createdAt updatedAt'
    );

    if (!caseDoc) {
      return res.status(404).json({ success: false, message: 'Case not found. Double-check your case number.' });
    }

    res.json({ success: true, data: caseDoc });
  } catch (err) {
    next(err);
  }
};

// Cache for wanted/missing persons lists (5 minutes TTL)
const WANTED_MISSING_TTL_MS = 5 * 60 * 1000;
const wantedCache = { value: null, expiresAt: 0, pagination: null };
const missingCache = { value: null, expiresAt: 0, pagination: null };

exports.getWanted = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const skip = (page - 1) * limit;

    // Check cache for this specific page
    const now = Date.now();
    const cacheKey = `${page}-${limit}`;
    if (wantedCache.value && wantedCache.expiresAt > now && wantedCache.pagination?.key === cacheKey) {
      return res.json({ 
        success: true, 
        data: wantedCache.value, 
        pagination: wantedCache.pagination.data,
        cached: true 
      });
    }

    const [records, total] = await Promise.all([
      CriminalRecord.find({ wantedStatus: 'wanted' })
        .select('fullName photo physicalDescription address createdAt')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      CriminalRecord.countDocuments({ wantedStatus: 'wanted' }),
    ]);

    const paginationData = { page, limit, total, pages: Math.ceil(total / limit) };
    
    // Cache the result
    wantedCache.value = records;
    wantedCache.expiresAt = now + WANTED_MISSING_TTL_MS;
    wantedCache.pagination = { key: cacheKey, data: paginationData };

    res.json({ success: true, data: records, pagination: paginationData });
  } catch (err) {
    next(err);
  }
};

exports.getMissing = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const skip = (page - 1) * limit;

    // Check cache for this specific page
    const now = Date.now();
    const cacheKey = `${page}-${limit}`;
    if (missingCache.value && missingCache.expiresAt > now && missingCache.pagination?.key === cacheKey) {
      return res.json({ 
        success: true, 
        data: missingCache.value, 
        pagination: missingCache.pagination.data,
        cached: true 
      });
    }

    const [records, total] = await Promise.all([
      CriminalRecord.find({ wantedStatus: 'missing' })
        .select('fullName photo physicalDescription address dateOfBirth createdAt')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      CriminalRecord.countDocuments({ wantedStatus: 'missing' }),
    ]);

    const paginationData = { page, limit, total, pages: Math.ceil(total / limit) };
    
    // Cache the result
    missingCache.value = records;
    missingCache.expiresAt = now + WANTED_MISSING_TTL_MS;
    missingCache.pagination = { key: cacheKey, data: paginationData };

    res.json({ success: true, data: records, pagination: paginationData });
  } catch (err) {
    next(err);
  }
};

exports.getHotspots = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const [hotspots, total] = await Promise.all([
      Hotspot.find()
        .select('zoneName riskLevel geometry crimeType confidenceScore predictedCount algorithm lastUpdated')
        .sort({ riskLevel: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Hotspot.countDocuments()
    ]);

    res.json({ 
      success: true, 
      data: hotspots,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) }
    });
  } catch (err) {
    next(err);
  }
};

// Stations rarely change. Cache the public list for 5 minutes.
const STATIONS_TTL_MS = 5 * 60 * 1000;
let stationsCache = { value: null, expiresAt: 0 };

exports.listStations = async (req, res, next) => {
  try {
    const now = Date.now();
    if (stationsCache.value && stationsCache.expiresAt > now) {
      return res.json({ success: true, data: stationsCache.value, cached: true });
    }

    const stations = await Station.find({ isActive: true })
      .select('_id stationCode name district coordinates contactPhone')
      .sort({ name: 1 })
      .lean();

    stationsCache = { value: stations, expiresAt: now + STATIONS_TTL_MS };
    res.json({ success: true, data: stations });
  } catch (err) {
    next(err);
  }
};

exports.getNearestStation = async (req, res, next) => {
  try {
    const lng = parseFloat(req.query.lng);
    const lat = parseFloat(req.query.lat);

    if (!Number.isFinite(lng) || !Number.isFinite(lat)) {
      return res.status(400).json({
        success: false,
        message: 'Valid lng and lat query parameters are required.',
      });
    }

    const station = await resolveNearestStation(lng, lat);

    if (!station) {
      return res.status(404).json({ success: false, message: 'No active stations available' });
    }

    res.json({ success: true, data: station });
  } catch (err) {
    next(err);
  }
};

// Cache the public stats payload for 60s. The landing page polls this on every
// visit so re-counting the whole collection on each call is wasteful — accuracy
// to within a minute is fine for a public counter.
const PUBLIC_STATS_TTL_MS = 60 * 1000;
let publicStatsCache = { value: null, expiresAt: 0 };

exports.getStats = async (req, res, next) => {
  try {
    const now = Date.now();
    if (publicStatsCache.value && publicStatsCache.expiresAt > now) {
      return res.json({ success: true, data: publicStatsCache.value, cached: true });
    }

    // Combine wanted + missing into a single grouped aggregation (one collection scan).
    const [casesResolved, activeOfficers, criminalCounts] = await Promise.all([
      Case.countDocuments({ status: 'closed', isDeleted: { $ne: true } }),
      require('../models').User.countDocuments({ role: 'officer', status: 'active' }),
      CriminalRecord.aggregate([
        { $match: { wantedStatus: { $in: ['wanted', 'missing'] } } },
        { $group: { _id: '$wantedStatus', count: { $sum: 1 } } },
      ]),
    ]);

    let wantedCount = 0;
    let missingCount = 0;
    for (const r of criminalCounts) {
      if (r._id === 'wanted') wantedCount = r.count;
      else if (r._id === 'missing') missingCount = r.count;
    }

    const data = { casesResolved, activeOfficers, wantedPersons: wantedCount, missingPersons: missingCount };
    publicStatsCache = { value: data, expiresAt: now + PUBLIC_STATS_TTL_MS };

    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};
