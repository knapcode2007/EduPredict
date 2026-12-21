import React from 'react';
import { Menu, RefreshCw, SlidersHorizontal } from 'lucide-react';
import type { PageId } from '../types/api';

interface TopBarProps {
  activePage: PageId;
  onOpenMobileMenu: () => void;
  onNavigatePredict: () => void;
  onRefresh: () => void;
  refreshing: boolean;
}

const PAGE_TITLES: Record<PageId, string> = {
  dashboard: 'Dashboard',
  predict: 'Student Performance Prediction',
  insights: 'Model Insights',
  dataset: 'Dataset Explorer',
  about: 'About Project',
};

export const TopBar: React.FC<TopBarProps> = ({
  activePage,
  onOpenMobileMenu,
  onNavigatePredict,
  onRefresh,
  refreshing,
}) => {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-6 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex items-center justify-center rounded-md p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden sm:inline text-slate-500 whitespace-nowrap">EduPredict ML</span>
          <span className="hidden sm:inline text-slate-300" aria-hidden="true">
            /
          </span>
          <span className="font-semibold text-slate-900 truncate">
            {PAGE_TITLES[activePage]}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>Sync Status</span>
        </button>

        {activePage !== 'predict' && (
          <button
            type="button"
            onClick={onNavigatePredict}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-950 px-4 py-2 text-xs font-medium text-white hover:bg-blue-900 transition-colors whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-violet-300" />
            <span>Predict Grade</span>
          </button>
        )}
      </div>
    </header>
  );
};
