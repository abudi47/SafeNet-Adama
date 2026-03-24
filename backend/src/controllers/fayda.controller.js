const { verifyNationalId, searchCitizens } = require('../services/fayda.service');
const { CriminalRecord } = require('../models');
const { logAudit } = require('../middleware/auditLogger');

exports.verify = async (req, res, next) => {
  try {
    const { nationalId } = req.params;

    const faydaResult = await verifyNationalId(nationalId);

    let criminalRecord = null;
    if (faydaResult.verified || faydaResult.citizen) {
      criminalRecord = await CriminalRecord.findOne({ nationalId: nationalId.toUpperCase() })
        .select('fullName wantedStatus photo nationalId')
        .lean();
    }

    await logAudit({
      userId: req.user?._id,
      action: 'FAYDA_VERIFICATION',
      entityType: 'criminal_record',
      details: {
        nationalId,
        faydaStatus: faydaResult.idStatus,
        hasCriminalRecord: !!criminalRecord,
        wantedStatus: criminalRecord?.wantedStatus || 'N/A',
      },
      req,
    });

    res.json({
      success: true,
      data: {
        fayda: faydaResult,
        criminalRecord: criminalRecord
          ? { found: true, wantedStatus: criminalRecord.wantedStatus, fullName: criminalRecord.fullName }
          : { found: false },
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.search = async (req, res, next) => {
  try {
    const { q } = req.query;
    if (!q || q.length < 2) {
      return res.status(400).json({ success: false, message: 'Search query must be at least 2 characters' });
    }

    const citizens = await searchCitizens(q);

    res.json({ success: true, data: citizens, total: citizens.length });
  } catch (err) {
    next(err);
  }
};

/**
 * Public verification — lighter version for citizen report forms.
 * Only confirms identity without exposing criminal record details.
 */
exports.publicVerify = async (req, res, next) => {
  try {
    const { nationalId } = req.params;

    const faydaResult = await verifyNationalId(nationalId);

    res.json({
      success: true,
      data: {
        verified: faydaResult.verified,
        idStatus: faydaResult.idStatus,
        message: faydaResult.message,
        citizen: faydaResult.citizen
          ? { fullName: faydaResult.citizen.fullName, photo: faydaResult.citizen.photo }
          : null,
      },
    });
  } catch (err) {
    next(err);
  }
};
