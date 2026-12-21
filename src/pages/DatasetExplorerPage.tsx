import React, { useMemo, useState } from 'react';
import { ExternalLink, Search } from 'lucide-react';
import { StatusIndicator } from '../components/StatusIndicator';
import type { DatasetStatsResponse } from '../types/api';

interface DatasetExplorerPageProps {
  datasetStats: DatasetStatsResponse | null;
  loading: boolean;
}

type RoleFilter = 'all' | 'Input Feature' | 'Intermediate Grade' | 'Target Variable';

export const DatasetExplorerPage: React.FC<DatasetExplorerPageProps> = ({
  datasetStats,
  loading,
}) => {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');

  const filteredFeatures = useMemo(() => {
    const items = datasetStats?.features ?? [];
    const q = search.trim().toLowerCase();
    return items.filter((f) => {
      const matchesRole = roleFilter === 'all' || f.role === roleFilter;
      const matchesSearch =
        !q ||
        f.name.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q) ||
        f.type.toLowerCase().includes(q);
      return matchesRole && matchesSearch;
    });
  }, [datasetStats, search, roleFilter]);

  const ingested = datasetStats?.status === 'ingested';

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              {datasetStats?.dataset_name || 'UCI Student Performance Dataset'}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {datasetStats?.source_citation ||
                'P. Cortez and A. Silva (2008), University of Minho, UCI Machine Learning Repository'}
            </p>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <StatusIndicator
              variant={ingested ? 'ready' : 'pending'}
              label={ingested ? 'CSV Files Ingested' : 'Awaiting CSV Ingestion'}
            />
            {datasetStats?.source_url && (
              <a
                href={datasetStats.source_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <span>UCI Repository</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </section>

      {/* Dataset Summary Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Planned Records</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
            {datasetStats?.planned_total_records.toLocaleString() ?? '1,044'}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            395 Math · 649 Portuguese
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Ingested Local Records</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
            {loading && !datasetStats
              ? '—'
              : (datasetStats?.ingested_records ?? 0).toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Checked in <code className="font-mono">backend/data/</code>
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Available Features</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
            {datasetStats?.total_attributes ?? 33} Attributes
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {datasetStats?.input_feature_count ?? 32} predictors + 1 target
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Target Variable</p>
          <p className="mt-2 text-2xl font-semibold text-blue-950 font-mono">
            {datasetStats?.target_variable.name || 'G3'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {datasetStats?.target_variable.task_type || 'Supervised Regression'} · 0–20
          </p>
        </div>
      </section>

      {/* Local Data Files Check */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">
          Dataset File Status
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Place original semicolon-delimited CSV files from UCI inside{' '}
          <code className="font-mono text-slate-700">backend/data/</code> before training models.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {Object.entries(datasetStats?.files || {}).map(([filename, fileInfo]) => (
            <div
              key={filename}
              className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3.5"
            >
              <div>
                <p className="font-mono text-sm font-medium text-slate-900">{filename}</p>
                <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                  {fileInfo.present
                    ? `${fileInfo.actual_records} records detected`
                    : `${fileInfo.planned_records} planned records`}
                </p>
              </div>
              <StatusIndicator
                variant={fileInfo.present ? 'ready' : 'pending'}
                label={fileInfo.present ? 'Present' : 'Not yet placed'}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Feature Catalog Table */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Attribute Schema & Feature Descriptions
            </h2>
            <p className="text-xs text-slate-500 tabular-nums">
              Showing {filteredFeatures.length} of {datasetStats?.total_attributes ?? 33} UCI
              attributes
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter feature name or description..."
                className="w-full sm:w-64 rounded-lg border border-slate-200 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-950 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 overflow-x-auto">
              {(
                ['all', 'Input Feature', 'Intermediate Grade', 'Target Variable'] as RoleFilter[]
              ).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setRoleFilter(role)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    roleFilter === role
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {role === 'all' ? 'All' : role}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-3 pr-4">Feature</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Valid Range / Domain</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 pl-4">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredFeatures.map((feat) => (
                <tr key={feat.name} className="hover:bg-slate-50/75 transition-colors">
                  <td className="py-3 pr-4 font-mono text-xs font-semibold text-blue-950 whitespace-nowrap">
                    {feat.name}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 capitalize whitespace-nowrap">
                    {feat.type}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                    {feat.range}
                  </td>
                  <td className="py-3 px-4 text-xs whitespace-nowrap">
                    <span
                      className={
                        feat.role === 'Target Variable'
                          ? 'font-semibold text-violet-700'
                          : feat.role === 'Intermediate Grade'
                          ? 'font-medium text-blue-900'
                          : 'text-slate-600'
                      }
                    >
                      {feat.role}
                    </span>
                  </td>
                  <td className="py-3 pl-4 text-xs text-slate-600 min-w-[260px]">
                    {feat.description}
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
