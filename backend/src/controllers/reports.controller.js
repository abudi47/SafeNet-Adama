const { Report, Case, CriminalRecord, PatrolLog, Alert } = require('../models');
const { logAudit } = require('../middleware/auditLogger');

exports.list = async (req, res, next) => {
  try {
    const { type, station, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (type) filter.type = type;
    if (station) filter.stationId = station;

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
    const { type, period, station } = req.body;
    const dateFilter = { createdAt: { $gte: new Date(period.start), $lte: new Date(period.end) } };
    const stationFilter = station ? { stationId: station } : {};

    const [caseStats, crimeTypes, wantedCount, missingCount, patrolHours, alertStats] = await Promise.all([
      Case.aggregate([
        { $match: { ...dateFilter, ...stationFilter } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Case.aggregate([
        { $match: { ...dateFilter, ...stationFilter } },
        { $group: { _id: '$crimeType', count: { $sum: 1 } } },
      ]),
      CriminalRecord.countDocuments({ wantedStatus: 'wanted' }),
      CriminalRecord.countDocuments({ wantedStatus: 'missing' }),
      PatrolLog.aggregate([
        { $match: { ...dateFilter, ...(station ? { stationId: require('mongoose').Types.ObjectId.createFromHexString(station) } : {}) } },
        {
          $group: {
            _id: null,
            totalMs: { $sum: { $subtract: [{ $ifNull: ['$endTime', new Date()] }, '$startTime'] } },
            count: { $sum: 1 },
          },
        },
      ]),
      Alert.aggregate([
        { $match: dateFilter },
        { $group: { _id: '$priority', count: { $sum: 1 } } },
      ]),
    ]);

    const byStatus = {};
    caseStats.forEach((s) => { byStatus[s._id] = s.count; });
    const byCrimeType = {};
    crimeTypes.forEach((t) => { byCrimeType[t._id] = t.count; });
    const totalCases = caseStats.reduce((sum, s) => sum + s.count, 0);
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

    if (format === 'csv') {
      const rows = [];
      rows.push('Section,Metric,Value');

      const { caseSummary, criminalRecords, patrolMetrics, alertSummary } = report.data || {};

      if (caseSummary) {
        rows.push(`Cases,Total,${caseSummary.total || 0}`);
        if (caseSummary.byStatus) {
          for (const [status, count] of Object.entries(caseSummary.byStatus)) {
            rows.push(`Cases - By Status,${status},${count}`);
          }
        }
        if (caseSummary.byCrimeType) {
          for (const [type, count] of Object.entries(caseSummary.byCrimeType)) {
            rows.push(`Cases - By Crime Type,${type},${count}`);
          }
        }
      }

      if (criminalRecords) {
        rows.push(`Criminal Records,Currently Wanted,${criminalRecords.currentlyWanted || 0}`);
        rows.push(`Criminal Records,Currently Missing,${criminalRecords.currentlyMissing || 0}`);
      }

      if (patrolMetrics) {
        rows.push(`Patrols,Total Hours,${patrolMetrics.totalPatrolHours || 0}`);
        rows.push(`Patrols,Patrol Count,${patrolMetrics.patrolCount || 0}`);
      }

      if (alertSummary) {
        rows.push(`Alerts,Total,${alertSummary.total || 0}`);
        if (alertSummary.byPriority) {
          for (const [priority, count] of Object.entries(alertSummary.byPriority)) {
            rows.push(`Alerts - By Priority,${priority},${count}`);
          }
        }
      }

      const csv = rows.join('\n');
      const filename = `${report.title.replace(/[^a-zA-Z0-9]/g, '_')}_${report._id}.csv`;

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      return res.send(csv);
    }

    // Default: JSON download
    const filename = `${report.title.replace(/[^a-zA-Z0-9]/g, '_')}_${report._id}.json`;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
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

    const [totalCases, openCases, closedThisMonth, activeOfficers, activePatrols, activeAlerts] = await Promise.all([
      CaseModel.countDocuments(),
      CaseModel.countDocuments({ status: { $nin: ['closed', 'rejected'] } }),
      CaseModel.countDocuments({
        status: 'closed',
        updatedAt: { $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) },
      }),
      User.countDocuments({ status: 'active', role: { $in: ['officer', 'investigator'] } }),
      PL.countDocuments({ status: 'active' }),
      AlertModel.countDocuments({ status: 'active' }),
    ]);

    res.json({
      success: true,
      data: { totalCases, openCases, closedThisMonth, activeOfficers, activePatrols, activeAlerts },
    });
  } catch (err) {
    next(err);
  }
};
