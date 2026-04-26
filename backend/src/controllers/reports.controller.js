const { Report, Case, CriminalRecord, PatrolLog, Alert } = require('../models');
const { logAudit } = require('../middleware/auditLogger');
const { generatePDF, generateCSV } = require('../services/reportExport.service');

const STATION_BOUND_ROLES = ['cso', 'officer', 'investigator'];

function getUserStationId(user) {
  if (!user?.stationId) return null;
  return (user.stationId._id || user.stationId).toString();
}

// Resolve which stationId an analytics request should be scoped to.
// Admin and commander get cross-station read-only access; others are pinned to their station.
function resolveAnalyticsStation(req, requestedStationId) {
  const role = req.user.role;
  const requested = requestedStationId || null;

  if (role === 'admin' || role === 'commander') {
    return requested && requested !== 'all' ? requested : null; // null = city-wide
  }

  if (STATION_BOUND_ROLES.includes(role)) {
    return getUserStationId(req.user);
  }

  return requested && requested !== 'all' ? requested : null;
}

exports.list = async (req, res, next) => {
  try {
    const { type, page = 1, limit = 20 } = req.query;
    const requestedStation = req.query.stationId ?? req.query.station;
    const filter = {};
    if (type) filter.type = type;

    const scopedStation = resolveAnalyticsStation(req, requestedStation);
    if (scopedStation) filter.stationId = scopedStation;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [reports, total] = await Promise.all([
      Report.find(filter)
        .populate('generatedBy', 'fullName badgeNumber')
        .populate('stationId', 'name stationCode')
        .select('-data')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Report.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: reports,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const report = await Report.findById(req.params.id)
      .populate('generatedBy', 'fullName badgeNumber')
      .populate('stationId', 'name stationCode');

    if (!report) return res.status(404).json({ success: false, message: 'Report not found' });
    res.json({ success: true, data: report });
  } catch (err) {
    next(err);
  }
};

exports.generate = async (req, res, next) => {
  try {
    const { type, period } = req.body;
    const requestedStation = req.body.stationId ?? req.body.station;
    const station = resolveAnalyticsStation(req, requestedStation);
    const dateFilter = { createdAt: { $gte: new Date(period.start), $lte: new Date(period.end) } };

    const stationObjectId = station
      ? require('mongoose').Types.ObjectId.createFromHexString(station)
      : null;
    const stationMatch = stationObjectId ? { stationId: stationObjectId } : {};
    const caseMatchFilter = { isDeleted: { $ne: true }, ...dateFilter, ...stationMatch };

    // Cases: one aggregation, two facets (status + crime type) — saves a full
    // collection scan vs. running the two pipelines separately.
    const caseFacetPromise = Case.aggregate([
      { $match: caseMatchFilter },
      {
        $facet: {
          byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
          byCrimeType: [{ $group: { _id: '$crimeType', count: { $sum: 1 } } }],
        },
      },
    ]);

    // Criminal records: one collection, two filters — combine into a single
    // grouped aggregation to halve the round trips.
    const criminalRecordFacetPromise = CriminalRecord.aggregate([
      { $match: { wantedStatus: { $in: ['wanted', 'missing'] } } },
      { $group: { _id: '$wantedStatus', count: { $sum: 1 } } },
    ]);

    const [caseFacet, criminalCounts, patrolHours, alertStats] = await Promise.all([
      caseFacetPromise,
      criminalRecordFacetPromise,
      PatrolLog.aggregate([
        { $match: { ...dateFilter, ...stationMatch } },
        {
          $group: {
            _id: null,
            totalMs: { $sum: { $subtract: [{ $ifNull: ['$endTime', new Date()] }, '$startTime'] } },
            count: { $sum: 1 },
          },
        },
      ]),
      Alert.aggregate([
        { $match: { ...dateFilter, ...stationMatch } },
        { $group: { _id: '$priority', count: { $sum: 1 } } },
      ]),
    ]);

    const facet = caseFacet[0] || { byStatus: [], byCrimeType: [] };
    const byStatus = {};
    let totalCases = 0;
    for (const s of facet.byStatus) {
      byStatus[s._id] = s.count;
      totalCases += s.count;
    }
    const byCrimeType = {};
    for (const t of facet.byCrimeType) {
      byCrimeType[t._id] = t.count;
    }

    let wantedCount = 0;
    let missingCount = 0;
    for (const r of criminalCounts) {
      if (r._id === 'wanted') wantedCount = r.count;
      else if (r._id === 'missing') missingCount = r.count;
    }

    const byPriority = {};
    alertStats.forEach((a) => { byPriority[a._id] = a.count; });
    const totalPatrolHours = patrolHours[0] ? Math.round(patrolHours[0].totalMs / 3600000) : 0;

    const data = {
      caseSummary: { total: totalCases, byStatus, byCrimeType },
      criminalRecords: { currentlyWanted: wantedCount, currentlyMissing: missingCount },
      patrolMetrics: { totalPatrolHours, patrolCount: patrolHours[0]?.count || 0 },
      alertSummary: { total: alertStats.reduce((s, a) => s + a.count, 0), byPriority },
    };

    const title = `${station ? 'Station' : 'City-Wide'} — ${type.charAt(0).toUpperCase() + type.slice(1)} Report`;
    const report = await Report.create({
      title,
      type,
      period: { start: new Date(period.start), end: new Date(period.end) },
      data,
      generatedBy: req.user._id,
      stationId: station || null,
    });

    await logAudit({
      userId: req.user._id,
      action: 'REPORT_GENERATED',
      entityType: 'report',
      entityId: report._id,
      details: { type, period },
      req,
    });

    res.status(201).json({ success: true, data: report });
  } catch (err) {
    next(err);
  }
};

exports.exportReport = async (req, res, next) => {
  try {
    const format = req.query.format || 'json';

    const report = await Report.findById(req.params.id)
      .populate('generatedBy', 'fullName badgeNumber')
      .populate('stationId', 'name stationCode');

    if (!report) return res.status(404).json({ success: false, message: 'Report not found' });

    const filename = `${report.title.replace(/[^a-zA-Z0-9]/g, '_')}_${report._id}`;

    if (format === 'pdf') {
      try {
        const pdfBuffer = await generatePDF(report.data, report.type);
        
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}.pdf"`);
        res.setHeader('Content-Length', pdfBuffer.length);
        
        await logAudit({
          userId: req.user._id,
          action: 'REPORT_EXPORTED',
          entityType: 'report',
          entityId: report._id,
          details: { format: 'pdf' },
          req,
        });
        
        return res.send(pdfBuffer);
      } catch (error) {
        console.error('[Report Export] PDF generation error:', error);
        return res.status(500).json({ success: false, message: 'Failed to generate PDF' });
      }
    }

    if (format === 'csv') {
      try {
        const csvString = generateCSV(report.data, report.type);
        
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}.csv"`);
        
        await logAudit({
          userId: req.user._id,
          action: 'REPORT_EXPORTED',
          entityType: 'report',
          entityId: report._id,
          details: { format: 'csv' },
          req,
        });
        
        return res.send(csvString);
      } catch (error) {
        console.error('[Report Export] CSV generation error:', error);
        return res.status(500).json({ success: false, message: 'Failed to generate CSV' });
      }
    }

    // Default: JSON download
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}.json"`);
    
    await logAudit({
      userId: req.user._id,
      action: 'REPORT_EXPORTED',
      entityType: 'report',
      entityId: report._id,
      details: { format: 'json' },
      req,
    });
    
    res.json({
      title: report.title,
      type: report.type,
      period: report.period,
      generatedBy: report.generatedBy,
      station: report.stationId,
      generatedAt: report.createdAt,
      data: report.data,
    });
  } catch (err) {
    next(err);
  }
};

exports.getDashboard = async (req, res, next) => {
  try {
    const { Case: CaseModel, User, PatrolLog: PL, Alert: AlertModel } = require('../models');
    const mongoose = require('mongoose');

    const requestedStation = req.query.stationId ?? req.query.station;
    const scopedStation = resolveAnalyticsStation(req, requestedStation);
    const stationFilter = scopedStation ? { stationId: scopedStation } : {};
    const stationObjectIdFilter = scopedStation
      ? { stationId: new mongoose.Types.ObjectId(scopedStation) }
      : {};

    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

    // Soft-deleted / trimmed cases must never inflate dashboard totals (same as list endpoints).
    const caseMatch = { isDeleted: { $ne: true }, ...stationObjectIdFilter };

    // Roll the 3 Case counts into a single $facet — one collection scan instead
    // of three. The compound stationId+status indexes cover each branch.
    const casesFacetPromise = CaseModel.aggregate([
      { $match: caseMatch },
      {
        $facet: {
          total: [{ $count: 'count' }],
          open: [
            { $match: { status: { $nin: ['closed', 'rejected'] } } },
            { $count: 'count' },
          ],
          closedThisMonth: [
            { $match: { status: 'closed', updatedAt: { $gte: monthStart } } },
            { $count: 'count' },
          ],
        },
      },
    ]);

    const [casesFacet, activeOfficers, activePatrols, activeAlerts] = await Promise.all([
      casesFacetPromise,
      User.countDocuments({
        ...stationFilter,
        status: 'active',
        role: { $in: ['officer', 'investigator'] },
      }),
      PL.countDocuments({ ...stationFilter, status: 'active' }),
      AlertModel.countDocuments({ ...stationFilter, status: 'active' }),
    ]);

    const facet = casesFacet[0] || {};
    const totalCases = facet.total?.[0]?.count || 0;
    const openCases = facet.open?.[0]?.count || 0;
    const closedThisMonth = facet.closedThisMonth?.[0]?.count || 0;

    res.json({
      success: true,
      data: {
        totalCases,
        openCases,
        closedThisMonth,
        activeOfficers,
        activePatrols,
        activeAlerts,
        scope: scopedStation ? { stationId: scopedStation } : { stationId: null, allStations: true },
      },
    });
  } catch (err) {
    next(err);
  }
};
