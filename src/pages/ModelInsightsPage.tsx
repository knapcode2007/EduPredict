import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { StatusIndicator } from '../components/StatusIndicator';
import type { ModelMetricsResponse } from '../types/api';

interface ModelInsightsPageProps {
  modelMetrics: ModelMetricsResponse | null;
  loading: boolean;
}

export const ModelInsightsPage: React.FC<ModelInsightsPageProps> = ({
  modelMetrics,
  loading,
}) => {
  const models = modelMetrics?.models ?? [];
  const mlReady = Boolean(modelMetrics?.ml_ready);

  const comparisonData = models.map((m) => ({
    name: m.name,
    MAE: m.metrics.mae ?? 0,
    RMSE: m.metrics.rmse ?? 0,
    R2: m.metrics.r2 ?? 0,
  }));

  const activeImportanceModel =
    models.find((m) => m.feature_importance && m.feature_importance.length > 0) || null;

  const placeholderImportance = (modelMetrics?.planned_feature_slots || []).map((feature) => ({
    feature,
    importance: 0,
  }));

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              Model Insights & Algorithm Comparison
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Evaluation workspace comparing{' '}
              <span className="font-medium text-slate-800">Linear Regression</span> and{' '}
              <span className="font-medium text-slate-800">Random Forest Regressor</span>{' '}
              on target variable G3 (0–20 scale).
            </p>
          </div>
          <StatusIndicator
            variant={mlReady ? 'ready' : 'pending'}
            label={mlReady ? 'Evaluation Metrics Loaded' : 'Pending model training'}
          />
        </div>
      </section>

      {/* Side-by-side Algorithm Cards */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {loading && models.length === 0 ? (
          <>
            <div className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white" />
            <div className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white" />
          </>
        ) : (
          models.map((model) => (
            <div
              key={model.id}
              className="rounded-xl border border-slate-200 bg-white p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    {model.name}
                  </h2>
                  <p className="text-xs text-slate-500">{model.family}</p>
                </div>
                <StatusIndicator
                  variant={model.status === 'trained' ? 'ready' : 'pending'}
                  label={
                    model.status === 'trained'
                      ? 'Trained'
                      : 'Pending model training'
                  }
                />
              </div>

              <div className="mt-5 grid grid-cols-3 gap-4 border-t border-slate-200 pt-5">
                <div>
                  <p className="text-xs font-medium text-slate-500">MAE</p>
                  <p className="mt-1.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {model.metrics.mae !== null
                      ? model.metrics.mae.toFixed(3)
                      : 'Pending'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Mean Absolute Error
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-500">RMSE</p>
                  <p className="mt-1.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {model.metrics.rmse !== null
                      ? model.metrics.rmse.toFixed(3)
                      : 'Pending'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Root Mean Sq. Error
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-500">R² Score</p>
                  <p className="mt-1.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {model.metrics.r2 !== null
                      ? model.metrics.r2.toFixed(3)
                      : 'Pending'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Coeff. of Determination
                  </p>
                </div>
              </div>
            </div>
          ))
        )}
      </section>

      {/* Comparison & Feature Importance Charts */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Regression Error & Fit Comparison
              </h2>
              <p className="text-xs text-slate-500">
                MAE, RMSE, and R² benchmark comparison
              </p>
            </div>
            <StatusIndicator
              variant={mlReady ? 'ready' : 'pending'}
              label={mlReady ? 'Verified' : 'Awaiting training'}
            />
          </div>

          <div className="relative mt-5 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={comparisonData}
                margin={{ top: 10, right: 16, left: -12, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#475569', fontSize: 12 }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  domain={mlReady ? ['auto', 'auto'] : [0, 4]}
                  tick={{ fill: '#475569', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                {mlReady && <Tooltip />}
                {mlReady && <Legend />}
                <Bar dataKey="MAE" fill="#1e3a8a" radius={[4, 4, 0, 0]} />
                <Bar dataKey="RMSE" fill="#6d28d9" radius={[4, 4, 0, 0]} />
                <Bar dataKey="R2" fill="#0f766e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>

            {!mlReady && (
              <div className="absolute inset-0 flex flex-col items-center justify-center rounded-lg bg-slate-50/85 px-6 text-center">
                <p className="text-sm font-semibold text-slate-900">
                  Comparison Chart Pending Model Training
                </p>
                <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-600">
                  Once Linear Regression and Random Forest models are evaluated and
                  saved to <code className="font-mono text-slate-800">metrics_summary.json</code>,
                  real MAE, RMSE, and R² bars will render here.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Feature Importance Ranking
              </h2>
              <p className="text-xs text-slate-500">
                Top predictive UCI features influencing final grade G3
              </p>
            </div>
            <StatusIndicator
              variant={activeImportanceModel ? 'ready' : 'pending'}
              label={activeImportanceModel ? activeImportanceModel.name : 'Pending training'}
            />
          </div>

          <div className="relative mt-5 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={
                  activeImportanceModel?.feature_importance || placeholderImportance
                }
                margin={{ top: 4, right: 16, left: 24, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis
                  type="number"
                  domain={activeImportanceModel ? [0, 'auto'] : [0, 1]}
                  tick={{ fill: '#475569', fontSize: 11 }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="feature"
                  width={76}
                  tick={{ fill: '#334155', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                {activeImportanceModel && <Tooltip />}
                <Bar dataKey="importance" fill="#6d28d9" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>

            {!activeImportanceModel && (
              <div className="absolute inset-0 flex flex-col items-center justify-center rounded-lg bg-slate-50/85 px-6 text-center">
                <p className="text-sm font-semibold text-slate-900">
                  Feature Importance Pending Model Training
                </p>
                <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-600">
                  Export <code className="font-mono text-slate-800">feature_importance</code>{' '}
                  weights from your Scikit-learn Random Forest regressor or regression
                  coefficients into <code className="font-mono text-slate-800">metrics_summary.json</code>.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
