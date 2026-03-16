const { Case, CriminalRecord, Hotspot, Person } = require('../models');
const { emitPublicReport } = require('../config/socket');
const { uploadFile } = require('../services/cloudinary.service');

exports.submitReport = async (req, res, next) => {
  try {
    const { crimeType, description, location, reporterInfo } = req.body;

    let sanitizedLocation = location;
    if (location) {
      const coords = location.coordinates?.coordinates;
      if (!Array.isArray(coords) || coords.length < 2 || coords.some((c) => c == null || c === '')) {
        sanitizedLocation = location.address ? { address: location.address } : undefined;
      }
    }

    const newCase = await Case.create({
      crimeType,
      description,
      location: sanitizedLocation,
      reporterInfo,
      status: 'pending',
      priority: 'medium',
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

    res.status(201).json({
      success: true,
      data: {
        caseNumber: newCase.caseNumber,
        status: newCase.status,
        message: 'Report submitted successfully. Save your case number to track progress.',
      },
    });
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

exports.getWanted = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const skip = (page - 1) * limit;

    const [records, total] = await Promise.all([
      CriminalRecord.find({ wantedStatus: 'wanted' })
        .select('fullName photo physicalDescription address createdAt')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      CriminalRecord.countDocuments({ wantedStatus: 'wanted' }),
    ]);

    res.json({ success: true, data: records, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (err) {
    next(err);
  }
};

exports.getMissing = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const skip = (page - 1) * limit;

    const [records, total] = await Promise.all([
      CriminalRecord.find({ wantedStatus: 'missing' })
        .select('fullName photo physicalDescription address dateOfBirth createdAt')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      CriminalRecord.countDocuments({ wantedStatus: 'missing' }),
    ]);

    res.json({ success: true, data: records, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (err) {
    next(err);
  }
};

exports.getHotspots = async (req, res, next) => {
  try {
    const hotspots = await Hotspot.find()
      .select('zoneName riskLevel geometry crimeType lastUpdated')
      .sort({ riskLevel: -1 })
      .lean();

    res.json({ success: true, data: hotspots });
  } catch (err) {
    next(err);
  }
};

exports.getStats = async (req, res, next) => {
  try {
    const [casesResolved, activeOfficers, wantedCount, missingCount] = await Promise.all([
      Case.countDocuments({ status: 'closed' }),
      // Approximate active officers — in production this would check patrol_logs
      require('../models').User.countDocuments({ role: 'officer', status: 'active' }),
      CriminalRecord.countDocuments({ wantedStatus: 'wanted' }),
      CriminalRecord.countDocuments({ wantedStatus: 'missing' }),
    ]);

    res.json({
      success: true,
      data: { casesResolved, activeOfficers, wantedPersons: wantedCount, missingPersons: missingCount },
    });
  } catch (err) {
    next(err);
  }
};
