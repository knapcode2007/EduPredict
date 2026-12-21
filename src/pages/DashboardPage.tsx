import React from 'react';
import {
  ArrowRight,
  BarChart2,
  Cpu,
  Database,
  FileCode2,
  SlidersHorizontal,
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
import type {
  DatasetStatsResponse,
  HealthResponse,
  ModelMetricsResponse,
  ModelStatusResponse,
  PageId,
} from '../types/api';

interface DashboardPageProps {
  health: HealthResponse | null;
  modelStatus: ModelStatusResponse | null;
  modelMetrics: ModelMetricsResponse | null;
  datasetStats: DatasetStatsResponse | null;
  loading: boolean;
  error: string | null;
  onNavigate: (page: PageId) => void;
}

const PLANNED_DISTRIBUTION_BANDS = [
  { band: '0–4 (At Risk)', count: 0 },
  { band: '5–9 (Below Pass)', count: 0 },
  { band: '10–13 (Satisfactory)', count: 0 },
  { band: '14–15 (Good)', count: 0 },
  { band: '16–20 (Excellent)', count: 0 },
];

export const DashboardPage: React.FC<DashboardPageProps> = ({
  health,
  modelStatus,
  modelMetrics,
  datasetStats,
  loading,
  error,
  onNavigate,
}) => {
  const trainedCount =
    modelStatus?.available_models.filter((m) => m.trained).length ?? 0;
  const totalModels = modelStatus?.available_models.length ?? 2;
  const mlReady = Boolean(modelStatus?.ml_ready);

  const hasGradeDistribution = Boolean(
    datasetStats?.grade_distribution_available &&
      datasetStats.grade_distribution.length > 0
  );

  return (
    <div className="space-y-6">
      {/* Overview Header */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-1.5">
            <p className="text-xs font-medium text-violet-700">
              Student Performance Prediction System
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 text-balance">
              Educational Analytics & Regression Architecture
            </h1>
            <p className="text-sm leading-relaxed text-slate-600">
              Full-stack analytics workspace designed for the UCI Student Performance
              dataset. Connect trained Scikit-learn regression models to evaluate
              academic risk and predict final examination grades (G3 out of 20).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('dataset')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <Database className="h-4 w-4 text-slate-500" />
              <span>Explore Dataset</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('predict')}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-950 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-900 transition-colors whitespace-nowrap"
            >
              <SlidersHorizontal className="h-4 w-4 text-violet-300" />
              <span>Open Predictor</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}
      </section>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Dataset Status</span>
            <Database className="h-4 w-4 text-blue-900" />
          </div>
          <div className="mt-3">
            {loading && !datasetStats ? (
              <div className="h-6 w-36 animate-pulse rounded bg-slate-100" />
            ) : (
              <p className="text-lg font-semibold text-slate-900 tabular-nums">
                {datasetStats?.status === 'ingested'
                  ? `${datasetStats.ingested_records.toLocaleString()} Records`
                  : 'Awaiting CSV Ingestion'}
              </p>
            )}
          </div>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            UCI Schema · {datasetStats?.planned_total_records ?? 1044} planned rows
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Model Training Status</span>
            <Cpu className="h-4 w-4 text-violet-700" />
          </div>
          <div className="mt-3">
            {loading && !modelStatus ? (
              <div className="h-6 w-40 animate-pulse rounded bg-slate-100" />
            ) : (
              <p className="text-lg font-semibold text-slate-900">
                {mlReady ? 'Models Ready' : 'Awaiting model training'}
              </p>
            )}
          </div>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {trainedCount} of {totalModels} serialized artifacts loaded
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Prediction Statistics</span>
            <BarChart2 className="h-4 w-4 text-blue-900" />
          </div>
          <div className="mt-3">
            {loading && !modelStatus ? (
              <div className="h-6 w-24 animate-pulse rounded bg-slate-100" />
            ) : (
              <p className="text-lg font-semibold text-slate-900 tabular-nums">
                {modelStatus?.prediction_stats.total_requests ?? 0} Requests
              </p>
            )}
          </div>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {modelStatus?.prediction_stats.successful_predictions ?? 0} scored ·{' '}
            {modelStatus?.prediction_stats.unavailable_responses ?? 0} unavailable
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Backend API Service</span>
            <FileCode2 className="h-4 w-4 text-violet-700" />
          </div>
          <div className="mt-3">
            {loading && !health ? (
              <div className="h-6 w-28 animate-pulse rounded bg-slate-100" />
            ) : (
              <StatusIndicator
                variant={health?.status === 'ok' ? 'ready' : 'error'}
                label={health?.status === 'ok' ? 'API Connected' : 'API Unreachable'}
              />
            )}
          </div>
          <p className="mt-2.5 text-xs text-slate-500">
            Target variable G3 · 0–20 scale
          </p>
        </div>
      </section>

      {/* Main Analytics Grid: Distribution Chart + Model Performance Summary */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Academic Performance Distribution (G3)
              </h2>
              <p className="text-xs text-slate-500">
                Final grade band distribution across the 0–20 grading scale
              </p>
            </div>
            <StatusIndicator
              variant={hasGradeDistribution ? 'ready' : 'pending'}
              label={
                hasGradeDistribution
                  ? 'Live CSV Distribution'
                  : 'Awaiting dataset ingestion'
              }
            />
          </div>

          <div className="mt-6 h-72 w-full">
            {hasGradeDistribution ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={datasetStats?.grade_distribution}
                  margin={{ top: 8, right: 16, left: -12, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="band"
                    tick={{ fill: '#475569', fontSize: 11 }}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#475569', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#e2e8f0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="Students" fill="#1e3a8a" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="relative h-full w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={PLANNED_DISTRIBUTION_BANDS}
                    margin={{ top: 8, right: 16, left: -12, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis
                      dataKey="band"
                      tick={{ fill: '#64748b', fontSize: 11 }}
                      axisLine={{ stroke: '#e2e8f0' }}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center rounded-lg bg-slate-50/85 px-6 text-center">
                  <p className="text-sm font-semibold text-slate-900">
                    Awaiting model training & dataset ingestion
                  </p>
                  <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-600">
                    No fabricated distributions are displayed. Place{' '}
                    <code className="font-mono text-slate-800">student-mat.csv</code> or{' '}
                    <code className="font-mono text-slate-800">student-por.csv</code> into{' '}
                    <code className="font-mono text-slate-800">backend/data/</code> to
                    populate verified G3 grade counts.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('dataset')}
                    className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-blue-950 hover:text-violet-700 transition-colors"
                  >
                    <span>View UCI Dataset Requirements</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Model Performance Section */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Model Performance Status
              </h2>
              <StatusIndicator
                variant={mlReady ? 'ready' : 'pending'}
                label={mlReady ? 'Trained' : 'Awaiting model training'}
              />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Scikit-learn regression pipelines configured in{' '}
              <code className="font-mono text-slate-700">backend/models/</code>
            </p>

            <div className="mt-5 divide-y divide-slate-200 border-t border-b border-slate-200">
              {(modelStatus?.available_models || []).map((model) => (
                <div key={model.id} className="py-4 first:pt-3 last:pb-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-slate-900">{model.name}</p>
                      <p className="text-xs text-slate-500">{model.family}</p>
                    </div>
                    <StatusIndicator
                      variant={model.trained ? 'ready' : 'pending'}
                      label={model.trained ? 'Trained' : 'Awaiting model training'}
                    />
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    <span>
                      Artifact:{' '}
                      <code className="font-mono text-slate-700">
                        {model.artifact_filename}
                      </code>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {model.last_trained_at
                        ? `Updated ${new Date(model.last_trained_at).toLocaleDateString()}`
                        : 'Not yet serialized'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between pt-2">
            <span className="text-xs text-slate-500">
              Evaluation target: G3 (0–20)
            </span>
            <button
              type="button"
              onClick={() => onNavigate('insights')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-950 hover:text-violet-700 transition-colors"
            >
              <span>Inspect Model Metrics</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Model Comparison Section */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Model Comparison Overview
            </h2>
            <p className="text-xs text-slate-500">
              {modelMetrics?.evaluation_split ||
                'Planned 80/20 Train-Test Split with 5-Fold Cross-Validation'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('insights')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-950 hover:text-violet-700 transition-colors self-start sm:self-auto"
          >
            <span>Open Full Comparison</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-3 pr-4">Algorithm</th>
                <th className="py-3 px-4">Training Status</th>
                <th className="py-3 px-4 text-right">MAE</th>
                <th className="py-3 px-4 text-right">RMSE</th>
                <th className="py-3 pl-4 text-right">R² Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {(modelMetrics?.models || []).map((model) => (
                <tr key={model.id} className="hover:bg-slate-50/75 transition-colors">
                  <td className="py-3.5 pr-4">
                    <p className="font-medium text-slate-900">{model.name}</p>
                    <p className="text-xs text-slate-500">{model.family}</p>
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusIndicator
                      variant={model.status === 'trained' ? 'ready' : 'pending'}
                      label={
                        model.status === 'trained'
                          ? 'Evaluated'
                          : 'Awaiting model training'
                      }
                    />
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-600 tabular-nums">
                    {model.metrics.mae !== null
                      ? model.metrics.mae.toFixed(3)
                      : 'Awaiting model training'}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-600 tabular-nums">
                    {model.metrics.rmse !== null
                      ? model.metrics.rmse.toFixed(3)
                      : 'Awaiting model training'}
                  </td>
                  <td className="py-3.5 pl-4 text-right font-mono text-xs text-slate-600 tabular-nums">
                    {model.metrics.r2 !== null
                      ? model.metrics.r2.toFixed(3)
                      : 'Awaiting model training'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
