import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  RotateCcw,
  Send,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { StatusIndicator } from '../components/StatusIndicator';
import { apiService, ApiClientError } from '../services/api';
import type {
  ModelId,
  ModelStatusResponse,
  PredictApiResponse,
  PredictSuccessResponse,
  PredictUnavailableResponse,
  StudentPredictionInput,
} from '../types/api';

interface PredictionPageProps {
  modelStatus: ModelStatusResponse | null;
  onPredictionCompleted: () => void;
}

const DEFAULT_FORM: StudentPredictionInput = {
  model_choice: 'random_forest',
  age: 17,
  Medu: 3,
  Fedu: 3,
  traveltime: 1,
  studytime: 2,
  failures: 0,
  absences: 4,
  G1: 12,
  G2: 13,
  freetime: 3,
  goout: 3,
  Dalc: 1,
  Walc: 2,
  health: 4,
  schoolsup: 'no',
  famsup: 'yes',
  paid: 'no',
  activities: 'yes',
  higher: 'yes',
  internet: 'yes',
  romantic: 'no',
};

const PRESET_STRONG: StudentPredictionInput = {
  ...DEFAULT_FORM,
  age: 17,
  Medu: 4,
  Fedu: 4,
  studytime: 3,
  failures: 0,
  absences: 2,
  G1: 16,
  G2: 17,
  higher: 'yes',
  internet: 'yes',
  goout: 2,
  Dalc: 1,
  Walc: 1,
};

const PRESET_AT_RISK: StudentPredictionInput = {
  ...DEFAULT_FORM,
  age: 18,
  Medu: 1,
  Fedu: 1,
  studytime: 1,
  failures: 2,
  absences: 18,
  G1: 7,
  G2: 6,
  schoolsup: 'yes',
  famsup: 'no',
  higher: 'no',
  goout: 4,
  Dalc: 2,
  Walc: 4,
};

type NumericField =
  | 'age'
  | 'Medu'
  | 'Fedu'
  | 'traveltime'
  | 'studytime'
  | 'failures'
  | 'absences'
  | 'G1'
  | 'G2'
  | 'freetime'
  | 'goout'
  | 'Dalc'
  | 'Walc'
  | 'health';

type PredictionFormState = Omit<StudentPredictionInput, NumericField> & {
  [K in NumericField]: number | '';
};

function validateClient(form: PredictionFormState): Record<string, string> {
  const errors: Record<string, string> = {};
  const checkInt = (field: NumericField, min: number, max: number, label: string) => {
    const raw = form[field];
    if (raw === '') {
      errors[field] = `${label} is required.`;
      return;
    }
    const val = Number(raw);
    if (!Number.isInteger(val) || val < min || val > max) {
      errors[field] = `${label} must be an integer between ${min} and ${max}.`;
    }
  };
  const checkGrade = (field: 'G1' | 'G2', label: string) => {
    const raw = form[field];
    if (raw === '') {
      errors[field] = `${label} is required.`;
      return;
    }
    const val = Number(raw);
    if (Number.isNaN(val) || val < 0 || val > 20) {
      errors[field] = `${label} must be between 0 and 20.`;
    }
  };

  checkInt('age', 15, 22, 'Age');
  checkInt('Medu', 0, 4, "Mother's education");
  checkInt('Fedu', 0, 4, "Father's education");
  checkInt('traveltime', 1, 4, 'Travel time');
  checkInt('studytime', 1, 4, 'Study time');
  checkInt('failures', 0, 4, 'Past failures');
  checkInt('absences', 0, 93, 'Absences');
  checkInt('freetime', 1, 5, 'Free time');
  checkInt('goout', 1, 5, 'Going out');
  checkInt('Dalc', 1, 5, 'Workday alcohol');
  checkInt('Walc', 1, 5, 'Weekend alcohol');
  checkInt('health', 1, 5, 'Health status');
  checkGrade('G1', 'First period grade (G1)');
  checkGrade('G2', 'Second period grade (G2)');

  return errors;
}

export const PredictionPage: React.FC<PredictionPageProps> = ({
  modelStatus,
  onPredictionCompleted,
}) => {
  const [form, setForm] = useState<PredictionFormState>(DEFAULT_FORM);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [networkError, setNetworkError] = useState<string | null>(null);
  const [apiResult, setApiResult] = useState<PredictApiResponse | null>(null);

  const updateNumeric = (field: NumericField, value: string) => {
    if (value === '') {
      setForm((prev) => ({ ...prev, [field]: '' }));
    } else {
      const parsed = Number(value);
      setForm((prev) => ({ ...prev, [field]: Number.isNaN(parsed) ? '' : parsed }));
    }
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  };

  const updateBinary = (
    field: 'schoolsup' | 'famsup' | 'paid' | 'activities' | 'higher' | 'internet' | 'romantic',
    value: 'yes' | 'no'
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNetworkError(null);

    const clientErrors = validateClient(form);
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const { body } = await apiService.submitPrediction(form as StudentPredictionInput);
      setApiResult(body);

      if (body.status === 'validation_error') {
        setFieldErrors(body.errors);
      }

      onPredictionCompleted();
    } catch (err) {
      setApiResult(null);
      setNetworkError(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to submit prediction request.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setForm(DEFAULT_FORM);
    setFieldErrors({});
    setNetworkError(null);
    setApiResult(null);
  };

  const successResult: PredictSuccessResponse | null =
    apiResult?.status === 'success' ? apiResult : null;
  const unavailableResult: PredictUnavailableResponse | null =
    apiResult?.status === 'unavailable' ? apiResult : null;

  const trajectoryChartData = successResult
    ? [
        { period: 'G1 (Period 1)', grade: successResult.validated_input.G1 },
        { period: 'G2 (Period 2)', grade: successResult.validated_input.G2 },
        { period: 'G3 (Predicted)', grade: successResult.predicted_grade },
      ]
    : [];

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              Student Performance Prediction
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Submit UCI Student Performance features to{' '}
              <code className="font-mono text-xs text-slate-800">POST /api/predict</code>{' '}
              to estimate final grade <span className="font-medium text-slate-800">G3 (0–20)</span>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setForm(PRESET_STRONG);
                setFieldErrors({});
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              Sample: Strong Profile
            </button>
            <button
              type="button"
              onClick={() => {
                setForm(PRESET_AT_RISK);
                setFieldErrors({});
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              Sample: At-Risk Profile
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        {/* Form Column */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-6"
          noValidate
        >
          {/* Algorithm Choice */}
          <div>
            <label className="block text-sm font-medium text-slate-900">
              Regression Model Selection
            </label>
            <p className="mt-0.5 text-xs text-slate-500">
              Choose which trained Scikit-learn model pipeline should run inference.
            </p>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(['random_forest', 'linear_regression'] as ModelId[]).map((modelId) => {
                const info = modelStatus?.available_models.find((m) => m.id === modelId);
                const selected = form.model_choice === modelId;
                return (
                  <button
                    key={modelId}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, model_choice: modelId }))}
                    className={`flex flex-col items-start rounded-lg border p-3.5 text-left transition-colors ${
                      selected
                        ? 'border-blue-950 bg-blue-950/[0.03]'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate-900">
                        {modelId === 'random_forest'
                          ? 'Random Forest Regressor'
                          : 'Linear Regression'}
                      </span>
                      <StatusIndicator
                        variant={info?.trained ? 'ready' : 'pending'}
                        label={info?.trained ? 'Ready' : 'Untrained'}
                      />
                    </div>
                    <span className="mt-1 font-mono text-[11px] text-slate-500">
                      {info?.artifact_filename || `${modelId}_g3.joblib`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-slate-200 pt-5">
            <h2 className="text-sm font-semibold text-slate-900">
              Academic Performance & Study Habits
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label htmlFor="G1" className="block text-xs font-medium text-slate-700">
                  First Period Grade (G1) · 0–20
                </label>
                <input
                  id="G1"
                  type="number"
                  min={0}
                  max={20}
                  step="0.5"
                  value={form.G1}
                  onChange={(e) => updateNumeric('G1', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-blue-950 focus:outline-none"
                />
                {fieldErrors.G1 && (
                  <p className="mt-1 text-xs text-rose-600">{fieldErrors.G1}</p>
                )}
              </div>

              <div>
                <label htmlFor="G2" className="block text-xs font-medium text-slate-700">
                  Second Period Grade (G2) · 0–20
                </label>
                <input
                  id="G2"
                  type="number"
                  min={0}
                  max={20}
                  step="0.5"
                  value={form.G2}
                  onChange={(e) => updateNumeric('G2', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-blue-950 focus:outline-none"
                />
                {fieldErrors.G2 && (
                  <p className="mt-1 text-xs text-rose-600">{fieldErrors.G2}</p>
                )}
              </div>

              <div>
                <label htmlFor="studytime" className="block text-xs font-medium text-slate-700">
                  Weekly Study Time (1–4)
                </label>
                <select
                  id="studytime"
                  value={form.studytime}
                  onChange={(e) => updateNumeric('studytime', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-950 focus:outline-none"
                >
                  <option value={1}>1 — &lt; 2 hours</option>
                  <option value={2}>2 — 2 to 5 hours</option>
                  <option value={3}>3 — 5 to 10 hours</option>
                  <option value={4}>4 — &gt; 10 hours</option>
                </select>
                {fieldErrors.studytime && (
                  <p className="mt-1 text-xs text-rose-600">{fieldErrors.studytime}</p>
                )}
              </div>

              <div>
                <label htmlFor="failures" className="block text-xs font-medium text-slate-700">
                  Past Class Failures (0–4)
                </label>
                <input
                  id="failures"
                  type="number"
                  min={0}
                  max={4}
                  value={form.failures}
                  onChange={(e) => updateNumeric('failures', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-blue-950 focus:outline-none"
                />
                {fieldErrors.failures && (
                  <p className="mt-1 text-xs text-rose-600">{fieldErrors.failures}</p>
                )}
              </div>

              <div>
                <label htmlFor="absences" className="block text-xs font-medium text-slate-700">
                  School Absences (0–93)
                </label>
                <input
                  id="absences"
                  type="number"
                  min={0}
                  max={93}
                  value={form.absences}
                  onChange={(e) => updateNumeric('absences', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-blue-950 focus:outline-none"
                />
                {fieldErrors.absences && (
                  <p className="mt-1 text-xs text-rose-600">{fieldErrors.absences}</p>
                )}
              </div>

              <div>
                <label htmlFor="age" className="block text-xs font-medium text-slate-700">
                  Student Age (15–22)
                </label>
                <input
                  id="age"
                  type="number"
                  min={15}
                  max={22}
                  value={form.age}
                  onChange={(e) => updateNumeric('age', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-blue-950 focus:outline-none"
                />
                {fieldErrors.age && (
                  <p className="mt-1 text-xs text-rose-600">{fieldErrors.age}</p>
                )}
              </div>
            </div>
          </div>

          {/* Family & Travel Context */}
          <div className="border-t border-slate-200 pt-5">
            <h2 className="text-sm font-semibold text-slate-900">
              Family Education & Lifestyle Factors
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor="Medu" className="block text-xs font-medium text-slate-700">
                  Mother Education (0–4)
                </label>
                <select
                  id="Medu"
                  value={form.Medu}
                  onChange={(e) => updateNumeric('Medu', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-950 focus:outline-none"
                >
                  <option value={0}>0 — None</option>
                  <option value={1}>1 — Primary (4th)</option>
                  <option value={2}>2 — 5th to 9th</option>
                  <option value={3}>3 — Secondary</option>
                  <option value={4}>4 — Higher Ed</option>
                </select>
                {fieldErrors.Medu && (
                  <p className="mt-1 text-xs text-rose-600">{fieldErrors.Medu}</p>
                )}
              </div>

              <div>
                <label htmlFor="Fedu" className="block text-xs font-medium text-slate-700">
                  Father Education (0–4)
                </label>
                <select
                  id="Fedu"
                  value={form.Fedu}
                  onChange={(e) => updateNumeric('Fedu', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-950 focus:outline-none"
                >
                  <option value={0}>0 — None</option>
                  <option value={1}>1 — Primary (4th)</option>
                  <option value={2}>2 — 5th to 9th</option>
                  <option value={3}>3 — Secondary</option>
                  <option value={4}>4 — Higher Ed</option>
                </select>
                {fieldErrors.Fedu && (
                  <p className="mt-1 text-xs text-rose-600">{fieldErrors.Fedu}</p>
                )}
              </div>

              <div>
                <label htmlFor="traveltime" className="block text-xs font-medium text-slate-700">
                  Travel Time (1–4)
                </label>
                <select
                  id="traveltime"
                  value={form.traveltime}
                  onChange={(e) => updateNumeric('traveltime', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-950 focus:outline-none"
                >
                  <option value={1}>1 — &lt; 15 min</option>
                  <option value={2}>2 — 15 to 30 min</option>
                  <option value={3}>3 — 30 min to 1 hr</option>
                  <option value={4}>4 — &gt; 1 hr</option>
                </select>
                {fieldErrors.traveltime && (
                  <p className="mt-1 text-xs text-rose-600">{fieldErrors.traveltime}</p>
                )}
              </div>

              <div>
                <label htmlFor="health" className="block text-xs font-medium text-slate-700">
                  Health Status (1–5)
                </label>
                <input
                  id="health"
                  type="number"
                  min={1}
                  max={5}
                  value={form.health}
                  onChange={(e) => updateNumeric('health', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-blue-950 focus:outline-none"
                />
                {fieldErrors.health && (
                  <p className="mt-1 text-xs text-rose-600">{fieldErrors.health}</p>
                )}
              </div>

              <div>
                <label htmlFor="freetime" className="block text-xs font-medium text-slate-700">
                  Free Time (1–5)
                </label>
                <input
                  id="freetime"
                  type="number"
                  min={1}
                  max={5}
                  value={form.freetime}
                  onChange={(e) => updateNumeric('freetime', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-blue-950 focus:outline-none"
                />
                {fieldErrors.freetime && (
                  <p className="mt-1 text-xs text-rose-600">{fieldErrors.freetime}</p>
                )}
              </div>

              <div>
                <label htmlFor="goout" className="block text-xs font-medium text-slate-700">
                  Going Out (1–5)
                </label>
                <input
                  id="goout"
                  type="number"
                  min={1}
                  max={5}
                  value={form.goout}
                  onChange={(e) => updateNumeric('goout', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-blue-950 focus:outline-none"
                />
                {fieldErrors.goout && (
                  <p className="mt-1 text-xs text-rose-600">{fieldErrors.goout}</p>
                )}
              </div>

              <div>
                <label htmlFor="Dalc" className="block text-xs font-medium text-slate-700">
                  Workday Alcohol (1–5)
                </label>
                <input
                  id="Dalc"
                  type="number"
                  min={1}
                  max={5}
                  value={form.Dalc}
                  onChange={(e) => updateNumeric('Dalc', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-blue-950 focus:outline-none"
                />
                {fieldErrors.Dalc && (
                  <p className="mt-1 text-xs text-rose-600">{fieldErrors.Dalc}</p>
                )}
              </div>

              <div>
                <label htmlFor="Walc" className="block text-xs font-medium text-slate-700">
                  Weekend Alcohol (1–5)
                </label>
                <input
                  id="Walc"
                  type="number"
                  min={1}
                  max={5}
                  value={form.Walc}
                  onChange={(e) => updateNumeric('Walc', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-blue-950 focus:outline-none"
                />
                {fieldErrors.Walc && (
                  <p className="mt-1 text-xs text-rose-600">{fieldErrors.Walc}</p>
                )}
              </div>
            </div>
          </div>

          {/* Binary Educational Indicators */}
          <div className="border-t border-slate-200 pt-5">
            <h2 className="text-sm font-semibold text-slate-900">
              Support & Engagement Indicators
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {(
                [
                  ['higher', 'Higher Ed Goal'],
                  ['schoolsup', 'School Support'],
                  ['famsup', 'Family Support'],
                  ['paid', 'Extra Paid Classes'],
                  ['activities', 'Extracurriculars'],
                  ['internet', 'Home Internet'],
                  ['romantic', 'Romantic Relationship'],
                ] as Array<[keyof StudentPredictionInput, string]>
              ).map(([key, label]) => {
                const binaryKey = key as
                  | 'schoolsup'
                  | 'famsup'
                  | 'paid'
                  | 'activities'
                  | 'higher'
                  | 'internet'
                  | 'romantic';
                const val = form[binaryKey];
                return (
                  <div
                    key={binaryKey}
                    className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2"
                  >
                    <span className="text-xs font-medium text-slate-700">{label}</span>
                    <div className="flex items-center gap-1 rounded-md bg-slate-100 p-0.5">
                      {(['yes', 'no'] as const).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => updateBinary(binaryKey, opt)}
                          className={`rounded px-2 py-0.5 text-xs font-medium transition-colors ${
                            val === opt
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-500 hover:text-slate-900'
                          }`}
                        >
                          {opt === 'yes' ? 'Yes' : 'No'}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-5">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-950 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-900 disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              <Send className="h-4 w-4 text-violet-300" />
              <span>{submitting ? 'Submitting to API...' : 'Predict Final Grade'}</span>
            </button>
          </div>
        </form>

        {/* Prediction Output Column */}
        <div className="xl:col-span-5 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Prediction Result
              </h2>
              <StatusIndicator
                variant={
                  successResult
                    ? 'ready'
                    : unavailableResult
                    ? 'pending'
                    : networkError
                    ? 'error'
                    : 'pending'
                }
                label={
                  successResult
                    ? 'Model Output Ready'
                    : unavailableResult
                    ? 'Awaiting model training'
                    : networkError
                    ? 'Request Failed'
                    : 'Ready to Submit'
                }
              />
            </div>

            {networkError && (
              <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <p className="font-medium">Backend Communication Error</p>
                    <p className="mt-1 text-xs">{networkError}</p>
                  </div>
                </div>
              </div>
            )}

            {!apiResult && !networkError && (
              <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-5 text-center">
                <Clock className="mx-auto h-6 w-6 text-violet-700" />
                <p className="mt-3 text-sm font-medium text-slate-900">
                  Submit Student Profile
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Complete the academic inputs and submit to send a real{' '}
                  <code className="font-mono text-slate-800">POST /api/predict</code>{' '}
                  request to the backend API.
                </p>
              </div>
            )}

            {unavailableResult && (
              <div className="mt-5 space-y-4">
                <div className="rounded-lg border border-violet-200 bg-violet-50/60 p-4">
                  <div className="flex items-start gap-2.5">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-violet-700" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Prediction Currently Unavailable
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-700">
                        {unavailableResult.message}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 border-t border-b border-slate-200 text-xs">
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-slate-500">Response Code</span>
                    <span className="font-mono font-medium text-slate-900">
                      {unavailableResult.code}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-slate-500">Requested Model</span>
                    <span className="font-mono text-slate-900">
                      {unavailableResult.requested_model}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-slate-500">Input Validation</span>
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Passed Backend Schema
                    </span>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-slate-600">
                  <span className="font-medium text-slate-900">Integration Next Step: </span>
                  {unavailableResult.next_step}
                </p>
              </div>
            )}

            {successResult && (
              <div className="mt-5 space-y-5">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-5">
                  <p className="text-xs font-medium text-slate-500">
                    Predicted Final Examination Grade (G3)
                  </p>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-4xl font-bold tracking-tight text-blue-950 tabular-nums">
                      {successResult.predicted_grade.toFixed(1)}
                    </span>
                    <span className="text-base font-medium text-slate-500 tabular-nums">
                      / {successResult.scale_max}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-2 text-xs text-slate-600">
                    <span>Performance Category:</span>
                    <span className="font-semibold text-violet-700">
                      {successResult.performance_category}
                    </span>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-medium text-slate-700">
                    Grade Trajectory (G1 → G2 → Predicted G3)
                  </h3>
                  <div className="mt-3 h-48 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={trajectoryChartData}
                        margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis
                          dataKey="period"
                          tick={{ fill: '#475569', fontSize: 11 }}
                          axisLine={{ stroke: '#cbd5e1' }}
                          tickLine={false}
                        />
                        <YAxis
                          domain={[0, 20]}
                          tick={{ fill: '#475569', fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip />
                        <Bar dataKey="grade" fill="#1e3a8a" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 border-t border-slate-200 text-xs">
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-slate-500">Model Used</span>
                    <span className="font-medium text-slate-900">
                      {successResult.model_name}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-slate-500">Scale</span>
                    <span className="font-mono text-slate-900 tabular-nums">0 – 20</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Expected Output Contract Reference */}
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="text-sm font-semibold text-slate-900">
              Grading Scale Reference (UCI G3)
            </h3>
            <div className="mt-3 divide-y divide-slate-100 text-xs">
              <div className="flex items-center justify-between py-2">
                <span className="font-medium text-slate-900">Excellent</span>
                <span className="font-mono text-slate-600 tabular-nums">16.0 – 20.0</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="font-medium text-slate-900">Good</span>
                <span className="font-mono text-slate-600 tabular-nums">14.0 – 15.9</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="font-medium text-slate-900">Satisfactory</span>
                <span className="font-mono text-slate-600 tabular-nums">10.0 – 13.9</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="font-medium text-slate-900">At Risk</span>
                <span className="font-mono text-slate-600 tabular-nums">0.0 – 9.9</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
