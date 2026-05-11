const { Hotspot } = require('../models');

const ML_SERVICE_URL = (process.env.ML_SERVICE_URL || 'http://localhost:5001').replace(
  /\/+$/,
  ''
);

async function callML(path, options = {}) {
  const url = `${ML_SERVICE_URL}${path}`;
  try {
    const res = await fetch(url, {
      method: options.method || 'GET',
      headers: { 'Content-Type': 'application/json' },
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: AbortSignal.timeout(30000),
    });
    let body;
    try {
      body = await res.json();
    } catch {
      return {
        success: false,
        mlOffline: true,
        message: `ML service at ${url} returned non-JSON (HTTP ${res.status})`,
      };
    }
    // Proxied errors (e.g. Render 502 while ML is waking) are not useful JSON from our Flask app.
    if (!res.ok && res.status >= 502) {
      return {
        success: false,
        mlOffline: true,
        message: `ML service unavailable (HTTP ${res.status})`,
      };
    }
    return body;
  } catch (err) {
    return {
      success: false,
      mlOffline: true,
      message: `ML service unreachable at ${url}: ${err.message}`,
    };
  }
}

exports.list = async (req, res, next) => {
  try {
    const { riskLevel, crimeType, page = 1, limit = 50 } = req.query;
    const filter = {};
    if (riskLevel) filter.riskLevel = riskLevel;
    if (crimeType) filter.crimeType = crimeType;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [hotspots, total] = await Promise.all([
      Hotspot.find(filter)
        .sort({ riskLevel: -1, confidenceScore: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Hotspot.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: hotspots,
      pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) }
    });
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const hotspot = await Hotspot.findById(req.params.id);
    if (!hotspot) return res.status(404).json({ success: false, message: 'Hotspot not found' });
    res.json({ success: true, data: hotspot });
  } catch (err) {
    next(err);
  }
};

exports.predict = async (req, res, next) => {
  try {
    const mlResult = await callML('/api/ml/predict', {
      method: 'POST',
      body: req.body || {},
    });

    if (mlResult.mlOffline) {
      const hotspots = await Hotspot.find().sort({ confidenceScore: -1 }).lean();
      return res.json({
        success: true,
        data: hotspots,
        meta: {
          source: 'database_fallback',
          note: 'ML service is offline — showing cached hotspot data',
        },
      });
    }

    res.json(mlResult);
  } catch (err) {
    next(err);
  }
};

exports.getModelStatus = async (req, res, next) => {
  try {
    const mlResult = await callML('/api/ml/model-info');

    if (mlResult.mlOffline) {
      const count = await Hotspot.countDocuments();
      return res.json({
        success: true,
        data: {
          totalZones: count,
          algorithms: ['K-Means', 'Random Forest'],
          status: 'ml_service_offline',
          note:
            'The API server could not reach the ML microservice. Running `python app.py` only helps if the API can open that URL.',
          hint:
            'Set ML_SERVICE_URL on the Node API host to the Flask base URL (e.g. http://127.0.0.1:5001). If the UI calls a remote API (Render) but ML runs on your PC, deploy ML or use a tunnel — remote servers cannot reach your laptop localhost.',
          lastError: mlResult.message,
          ...(process.env.NODE_ENV !== 'production' && { configuredMlBase: ML_SERVICE_URL }),
        },
      });
    }

    res.json(mlResult);
  } catch (err) {
    next(err);
  }
};

exports.retrain = async (req, res, next) => {
  try {
    const mlResult = await callML('/api/ml/retrain', { method: 'POST' });

    if (mlResult.mlOffline) {
      return res.status(503).json({
        success: false,
        message: 'ML service is offline. Start it with: cd ml-service && python app.py',
      });
    }

    res.json(mlResult);
  } catch (err) {
    next(err);
  }
};

exports.getCrimeTrends = async (req, res, next) => {
  try {
    const months = req.query.months || 6;
    const mlResult = await callML(`/api/ml/crime-trends?months=${months}`);

    if (mlResult.mlOffline) {
      return res.status(503).json({
        success: false,
        message: 'ML service is offline — crime trend analysis is unavailable',
      });
    }

    res.json(mlResult);
  } catch (err) {
    next(err);
  }
};
