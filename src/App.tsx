import { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { useDashboardData } from './hooks/useDashboardData';
import { AboutProjectPage } from './pages/AboutProjectPage';
import { DashboardPage } from './pages/DashboardPage';
import { DatasetExplorerPage } from './pages/DatasetExplorerPage';
import { ModelInsightsPage } from './pages/ModelInsightsPage';
import { PredictionPage } from './pages/PredictionPage';
import type { PageId } from './types/api';

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const {
    health,
    modelStatus,
    modelMetrics,
    datasetStats,
    loading,
    error,
    refresh,
  } = useDashboardData();

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex flex-1 flex-col min-w-0">
        <TopBar
          activePage={activePage}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNavigatePredict={() => setActivePage('predict')}
          onRefresh={refresh}
          refreshing={loading}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[1360px]">
            {activePage === 'dashboard' && (
              <DashboardPage
                health={health}
                modelStatus={modelStatus}
                modelMetrics={modelMetrics}
                datasetStats={datasetStats}
                loading={loading}
                error={error}
                onNavigate={setActivePage}
              />
            )}

            {activePage === 'predict' && (
              <PredictionPage
                modelStatus={modelStatus}
                onPredictionCompleted={() => void refresh()}
              />
            )}

            {activePage === 'insights' && (
              <ModelInsightsPage modelMetrics={modelMetrics} loading={loading} />
            )}

            {activePage === 'dataset' && (
              <DatasetExplorerPage datasetStats={datasetStats} loading={loading} />
            )}

            {activePage === 'about' && <AboutProjectPage />}
          </div>
        </main>
      </div>
    </div>
  );
}
