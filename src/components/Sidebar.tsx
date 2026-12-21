import React from 'react';
import {
  BarChart3,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Database,
  GraduationCap,
  LayoutDashboard,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { PageId } from '../types/api';

interface SidebarProps {
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: PageId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'predict', label: 'Performance Prediction', icon: SlidersHorizontal },
  { id: 'insights', label: 'Model Insights', icon: BarChart3 },
  { id: 'dataset', label: 'Dataset Explorer', icon: Database },
  { id: 'about', label: 'About Project', icon: BookOpen },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  onSelectPage,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const handleNavigate = (page: PageId) => {
    onSelectPage(page);
    onCloseMobile();
  };

  const navContent = (isMobile: boolean) => (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      <div
        className={`flex items-center border-b border-slate-200 h-16 px-4 ${
          !isMobile && collapsed ? 'justify-center' : 'justify-between'
        }`}
      >
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-950 text-white">
            <GraduationCap className="h-4 w-4" />
          </div>
          {(isMobile || !collapsed) && (
            <span className="font-semibold tracking-tight text-slate-900 whitespace-nowrap">
              EduPredict ML
            </span>
          )}
        </div>

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1 p-3" aria-label="Primary Navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              title={!isMobile && collapsed ? item.label : undefined}
              className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-blue-950 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              } ${!isMobile && collapsed ? 'justify-center px-2' : ''}`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive ? 'text-violet-300' : 'text-slate-500 group-hover:text-slate-900'
                }`}
              />
              {(isMobile || !collapsed) && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {(isMobile || !collapsed) && (
        <div className="border-t border-slate-200 px-4 py-3.5">
          <p className="text-xs font-medium text-slate-700">UCI Dataset Pipeline</p>
          <p className="mt-0.5 text-xs text-slate-500">
            Target G3 · Scale 0–20 · Regression
          </p>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside
        className={`hidden lg:block shrink-0 transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{navContent(false)}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-50 w-72 max-w-[85vw] h-full">{navContent(true)}</div>
        </div>
      )}
    </>
  );
};
