import express from 'express';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const FLASK_BACKEND_URL = process.env.FLASK_BACKEND_URL?.trim();

const MODELS_DIR = path.resolve(process.cwd(), 'backend', 'models');
const DATA_DIR = path.resolve(process.cwd(), 'backend', 'data');

const MODEL_SPECS = [
  {
    id: 'linear_regression',
    name: 'Linear Regression',
    family: 'Linear Model (Ordinary Least Squares)',
    artifact_filename: 'linear_regression_g3.joblib',
  },
  {
    id: 'random_forest',
    name: 'Random Forest Regressor',
    family: 'Ensemble Tree Regressor',
    artifact_filename: 'random_forest_g3.joblib',
  },
];

const UCI_FEATURES = [
  { name: 'school', type: 'categorical', range: 'GP | MS', role: 'Input Feature', description: "Student's school (Gabriel Pereira or Mousinho da Silveira)" },
  { name: 'sex', type: 'binary', range: 'F | M', role: 'Input Feature', description: "Student's sex" },
  { name: 'age', type: 'numeric', range: '15 – 22', role: 'Input Feature', description: "Student's age in years" },
  { name: 'address', type: 'binary', range: 'U | R', role: 'Input Feature', description: 'Home address type (Urban or Rural)' },
  { name: 'famsize', type: 'binary', range: 'LE3 | GT3', role: 'Input Feature', description: 'Family size (<=3 or >3)' },
  { name: 'Pstatus', type: 'binary', range: 'T | A', role: 'Input Feature', description: "Parent's cohabitation status (Together or Apart)" },
  { name: 'Medu', type: 'ordinal', range: '0 – 4', role: 'Input Feature', description: "Mother's education (0: none, 1: primary, 2: 5th-9th, 3: secondary, 4: higher)" },
  { name: 'Fedu', type: 'ordinal', range: '0 – 4', role: 'Input Feature', description: "Father's education (0: none, 1: primary, 2: 5th-9th, 3: secondary, 4: higher)" },
  { name: 'Mjob', type: 'categorical', range: 'teacher | health | services | at_home | other', role: 'Input Feature', description: "Mother's job sector" },
  { name: 'Fjob', type: 'categorical', range: 'teacher | health | services | at_home | other', role: 'Input Feature', description: "Father's job sector" },
  { name: 'reason', type: 'categorical', range: 'home | reputation | course | other', role: 'Input Feature', description: 'Reason to choose this school' },
  { name: 'guardian', type: 'categorical', range: 'mother | father | other', role: 'Input Feature', description: "Student's primary guardian" },
  { name: 'traveltime', type: 'ordinal', range: '1 – 4', role: 'Input Feature', description: 'Home to school travel time (1: <15m, 2: 15-30m, 3: 30m-1h, 4: >1h)' },
  { name: 'studytime', type: 'ordinal', range: '1 – 4', role: 'Input Feature', description: 'Weekly study time (1: <2h, 2: 2-5h, 3: 5-10h, 4: >10h)' },
  { name: 'failures', type: 'numeric', range: '0 – 4', role: 'Input Feature', description: 'Number of past class failures (n if 1<=n<3, else 4)' },
  { name: 'schoolsup', type: 'binary', range: 'yes | no', role: 'Input Feature', description: 'Extra educational school support' },
  { name: 'famsup', type: 'binary', range: 'yes | no', role: 'Input Feature', description: 'Family educational support' },
  { name: 'paid', type: 'binary', range: 'yes | no', role: 'Input Feature', description: 'Extra paid classes within the course subject' },
  { name: 'activities', type: 'binary', range: 'yes | no', role: 'Input Feature', description: 'Extra-curricular activities participation' },
  { name: 'nursery', type: 'binary', range: 'yes | no', role: 'Input Feature', description: 'Attended nursery school' },
  { name: 'higher', type: 'binary', range: 'yes | no', role: 'Input Feature', description: 'Wants to take higher education' },
  { name: 'internet', type: 'binary', range: 'yes | no', role: 'Input Feature', description: 'Internet access at home' },
  { name: 'romantic', type: 'binary', range: 'yes | no', role: 'Input Feature', description: 'In a romantic relationship' },
  { name: 'famrel', type: 'ordinal', range: '1 – 5', role: 'Input Feature', description: 'Quality of family relationships (1: very bad to 5: excellent)' },
  { name: 'freetime', type: 'ordinal', range: '1 – 5', role: 'Input Feature', description: 'Free time after school (1: very low to 5: very high)' },
  { name: 'goout', type: 'ordinal', range: '1 – 5', role: 'Input Feature', description: 'Going out with friends (1: very low to 5: very high)' },
  { name: 'Dalc', type: 'ordinal', range: '1 – 5', role: 'Input Feature', description: 'Workday alcohol consumption (1: very low to 5: very high)' },
  { name: 'Walc', type: 'ordinal', range: '1 – 5', role: 'Input Feature', description: 'Weekend alcohol consumption (1: very low to 5: very high)' },
  { name: 'health', type: 'ordinal', range: '1 – 5', role: 'Input Feature', description: 'Current health status (1: very bad to 5: very good)' },
  { name: 'absences', type: 'numeric', range: '0 – 93', role: 'Input Feature', description: 'Number of school absences' },
  { name: 'G1', type: 'numeric', range: '0 – 20', role: 'Intermediate Grade', description: 'First period examination grade' },
  { name: 'G2', type: 'numeric', range: '0 – 20', role: 'Intermediate Grade', description: 'Second period examination grade' },
  { name: 'G3', type: 'numeric', range: '0 – 20', role: 'Target Variable', description: 'Final examination grade (prediction target)' },
];

const predictionStats = {
  total_requests: 0,
  successful_predictions: 0,
  unavailable_responses: 0,
  last_request_at: null as string | null,
};

function hasArtifact(filename: string): { present: boolean; mtime: string | null } {
  const fullPath = path.join(MODELS_DIR, filename);
  try {
    const stat = fs.statSync(fullPath);
    if (stat.isFile() && stat.size > 0) {
      return { present: true, mtime: stat.mtime.toISOString() };
    }
  } catch {
    // Artifact does not exist yet
  }
  return { present: false, mtime: null };
}

function readMetricsSummary(): Record<string, any> {
  const summaryPath = path.join(MODELS_DIR, 'metrics_summary.json');
  try {
    if (fs.existsSync(summaryPath)) {
      return JSON.parse(fs.readFileSync(summaryPath, 'utf-8'));
    }
  } catch {
    // Ignore malformed or missing summary
  }
  return {};
}

function inspectCsv(filename: string) {
  const filePath = path.join(DATA_DIR, filename);
  try {
    if (!fs.existsSync(filePath)) {
      return { present: false, rows: 0, bins: [] as Array<{ band: string; count: number }> };
    }
    const raw = fs.readFileSync(filePath, 'utf-8').trim();
    const lines = raw.split(/\r?\n/);
    if (lines.length < 2) {
      return { present: true, rows: 0, bins: [] };
    }
    const headers = lines[0].split(';').map((h) => h.replace(/"/g, '').trim());
    const g3Idx = headers.indexOf('G3');
    const counts: Record<string, number> = {
      '0-4 (At Risk)': 0,
      '5-9 (Below Pass)': 0,
      '10-13 (Satisfactory)': 0,
      '14-15 (Good)': 0,
      '16-20 (Excellent)': 0,
    };
    let rows = 0;
    for (let i = 1; i < lines.length; i++) {
      if (!lines[i].trim()) continue;
      rows += 1;
      if (g3Idx >= 0) {
        const cols = lines[i].split(';');
        const val = Number(cols[g3Idx]);
        if (!Number.isNaN(val)) {
          if (val < 5) counts['0-4 (At Risk)'] += 1;
          else if (val < 10) counts['5-9 (Below Pass)'] += 1;
          else if (val < 14) counts['10-13 (Satisfactory)'] += 1;
          else if (val < 16) counts['14-15 (Good)'] += 1;
          else counts['16-20 (Excellent)'] += 1;
        }
      }
    }
    return {
      present: true,
      rows,
      bins: Object.entries(counts).map(([band, count]) => ({ band, count })),
    };
  } catch {
    return { present: false, rows: 0, bins: [] };
  }
}

const NUMERIC_BOUNDS: Record<string, [number, number, string, boolean]> = {
  age: [15, 22, 'Age must be between 15 and 22.', true],
  Medu: [0, 4, "Mother's education (Medu) must be between 0 and 4.", true],
  Fedu: [0, 4, "Father's education (Fedu) must be between 0 and 4.", true],
  traveltime: [1, 4, 'Travel time must be between 1 and 4.', true],
  studytime: [1, 4, 'Study time must be between 1 and 4.', true],
  failures: [0, 4, 'Past class failures must be between 0 and 4.', true],
  freetime: [1, 5, 'Free time must be between 1 and 5.', true],
  goout: [1, 5, 'Going out frequency must be between 1 and 5.', true],
  Dalc: [1, 5, 'Workday alcohol consumption must be between 1 and 5.', true],
  Walc: [1, 5, 'Weekend alcohol consumption must be between 1 and 5.', true],
  health: [1, 5, 'Health status must be between 1 and 5.', true],
  absences: [0, 93, 'Absences must be between 0 and 93.', true],
  G1: [0, 20, 'First period grade (G1) must be between 0 and 20.', false],
  G2: [0, 20, 'Second period grade (G2) must be between 0 and 20.', false],
};

const BINARY_FIELDS = ['schoolsup', 'famsup', 'paid', 'activities', 'higher', 'internet', 'romantic'];

async function proxyToFlaskIfConfigured(req: express.Request, res: express.Response): Promise<boolean> {
  if (!FLASK_BACKEND_URL) return false;
  try {
    const targetUrl = `${FLASK_BACKEND_URL.replace(/\/$/, '')}${req.originalUrl}`;
    const response = await fetch(targetUrl, {
      method: req.method,
      headers: { 'Content-Type': 'application/json' },
      body: req.method !== 'GET' && req.method !== 'HEAD' ? JSON.stringify(req.body) : undefined,
    });
    const text = await response.text();
    res.status(response.status);
    res.setHeader('Content-Type', response.headers.get('content-type') || 'application/json');
    res.send(text);
    return true;
  } catch {
    return false;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.use('/api', async (req, res, next) => {
    if (await proxyToFlaskIfConfigured(req, res)) {
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    const mlReady = MODEL_SPECS.some((spec) => hasArtifact(spec.artifact_filename).present);
    res.json({
      status: 'ok',
      service: 'EduPredict ML API',
      timestamp: new Date().toISOString(),
      environment: FLASK_BACKEND_URL ? 'flask-proxy' : 'api-bridge',
      ml_ready: mlReady,
    });
  });

  app.get('/api/model-status', (_req, res) => {
    const availableModels = MODEL_SPECS.map((spec) => {
      const check = hasArtifact(spec.artifact_filename);
      return {
        id: spec.id,
        name: spec.name,
        family: spec.family,
        artifact_filename: spec.artifact_filename,
        artifact_present: check.present,
        trained: check.present,
        status: check.present ? 'trained' : 'awaiting_training',
        last_trained_at: check.mtime,
      };
    });
    const mlReady = availableModels.some((m) => m.trained);
    res.json({
      status: mlReady ? 'ready' : 'awaiting_training',
      ml_ready: mlReady,
      models_directory: 'backend/models',
      available_models: availableModels,
      prediction_stats: { ...predictionStats },
    });
  });

  app.get('/api/model-metrics', (_req, res) => {
    const summary = readMetricsSummary();
    const savedModels = summary?.models && typeof summary.models === 'object' ? summary.models : {};
    const models = MODEL_SPECS.map((spec) => {
      const check = hasArtifact(spec.artifact_filename);
      const savedEntry = savedModels[spec.id] || {};
      const metrics = savedEntry.metrics || {};
      return {
        id: spec.id,
        name: spec.name,
        family: spec.family,
        status: check.present ? 'trained' : 'awaiting_training',
        metrics: {
          mae: check.present ? (metrics.mae ?? null) : null,
          rmse: check.present ? (metrics.rmse ?? null) : null,
          r2: check.present ? (metrics.r2 ?? null) : null,
        },
        feature_importance: check.present ? (savedEntry.feature_importance ?? null) : null,
      };
    });
    const mlReady = models.some((m) => m.status === 'trained');
    res.json({
      status: mlReady ? 'ready' : 'awaiting_training',
      ml_ready: mlReady,
      target_variable: 'G3',
      target_scale: '0-20',
      evaluation_split:
        summary?.evaluation_split || 'Planned 80/20 Train-Test Split with 5-Fold Cross-Validation',
      models,
      planned_feature_slots: ['G2', 'G1', 'failures', 'absences', 'studytime', 'age', 'Medu', 'Fedu', 'higher', 'goout'],
    });
  });

  app.get('/api/dataset-stats', (_req, res) => {
    const matInfo = inspectCsv('student-mat.csv');
    const porInfo = inspectCsv('student-por.csv');
    const ingested = matInfo.present || porInfo.present;
    const ingestedRecords = matInfo.rows + porInfo.rows;

    const bandMap: Record<string, number> = {};
    if (ingested) {
      for (const item of [...matInfo.bins, ...porInfo.bins]) {
        bandMap[item.band] = (bandMap[item.band] || 0) + item.count;
      }
    }

    res.json({
      dataset_name: 'UCI Student Performance Dataset',
      source_citation: 'P. Cortez and A. Silva (2008), University of Minho, UCI Machine Learning Repository',
      source_url: 'https://archive.ics.uci.edu/dataset/320/student+performance',
      status: ingested ? 'ingested' : 'awaiting_ingestion',
      data_directory: 'backend/data',
      files: {
        'student-mat.csv': { present: matInfo.present, planned_records: 395, actual_records: matInfo.rows },
        'student-por.csv': { present: porInfo.present, planned_records: 649, actual_records: porInfo.rows },
      },
      planned_total_records: 1044,
      ingested_records: ingestedRecords,
      total_attributes: UCI_FEATURES.length,
      input_feature_count: UCI_FEATURES.filter((f) => f.role !== 'Target Variable').length,
      target_variable: {
        name: 'G3',
        description: 'Final academic year grade on a 0–20 numeric scale',
        scale: '0 to 20',
        task_type: 'Supervised Regression',
      },
      grade_distribution_available: ingested,
      grade_distribution: Object.entries(bandMap).map(([band, count]) => ({ band, count })),
      features: UCI_FEATURES,
    });
  });

  app.post('/api/predict', (req, res) => {
    const payload = req.body;
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      res.status(400).json({
        status: 'validation_error',
        code: 'INVALID_INPUT',
        message: 'Request body must be a JSON object.',
        errors: { _root: 'Request body must be a JSON object.' },
      });
      return;
    }

    const errors: Record<string, string> = {};
    const validated: Record<string, number | string> = {};

    for (const [field, [minVal, maxVal, msg, isInt]] of Object.entries(NUMERIC_BOUNDS)) {
      const raw = payload[field];
      if (raw === undefined || raw === null || raw === '') {
        errors[field] = `${field} is required.`;
        continue;
      }
      const num = Number(raw);
      if (Number.isNaN(num) || (isInt && !Number.isInteger(num))) {
        errors[field] = `${field} must be a valid ${isInt ? 'integer' : 'number'}.`;
        continue;
      }
      if (num < minVal || num > maxVal) {
        errors[field] = msg;
        continue;
      }
      validated[field] = num;
    }

    for (const field of BINARY_FIELDS) {
      const raw = payload[field];
      if (raw !== 'yes' && raw !== 'no') {
        errors[field] = `${field} must be 'yes' or 'no'.`;
      } else {
        validated[field] = raw;
      }
    }

    const modelChoice = String(payload.model_choice || 'random_forest');
    if (modelChoice !== 'linear_regression' && modelChoice !== 'random_forest') {
      errors.model_choice = "model_choice must be 'linear_regression' or 'random_forest'.";
    }

    if (Object.keys(errors).length > 0) {
      res.status(400).json({
        status: 'validation_error',
        code: 'INVALID_INPUT',
        message: 'One or more student academic features are invalid.',
        errors,
      });
      return;
    }

    predictionStats.total_requests += 1;
    predictionStats.unavailable_responses += 1;
    predictionStats.last_request_at = new Date().toISOString();

    const spec = MODEL_SPECS.find((m) => m.id === modelChoice) || MODEL_SPECS[1];
    res.status(503).json({
      status: 'unavailable',
      code: 'MODEL_NOT_TRAINED',
      message: `Prediction is currently unavailable because '${spec.artifact_filename}' has not been trained and saved in backend/models/.`,
      requested_model: modelChoice,
      validated_input: validated,
      next_step:
        'Start the Python Flask backend (backend/app.py) after training and exporting Scikit-learn .joblib models via ML_GUIDE.md.',
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EduPredict ML server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
