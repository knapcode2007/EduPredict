import { useCallback, useEffect, useState } from 'react';
import { apiService, ApiClientError } from '../services/api';
import type {
  DatasetStatsResponse,
  HealthResponse,
  ModelMetricsResponse,
  ModelStatusResponse,
} from '../types/api';

export interface SystemState {
  health: HealthResponse | null;
  modelStatus: ModelStatusResponse | null;
  modelMetrics: ModelMetricsResponse | null;
  datasetStats: DatasetStatsResponse | null;
  loading: boolean;
  error: string | null;
  lastSyncedAt: string | null;
}

export function useDashboardData() {
  const [state, setState] = useState<SystemState>({
    health: null,
    modelStatus: null,
    modelMetrics: null,
    datasetStats: null,
    loading: true,
    error: null,
    lastSyncedAt: null,
  });

  const refresh = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const [health, modelStatus, modelMetrics, datasetStats] = await Promise.all([
        apiService.getHealth(),
        apiService.getModelStatus(),
        apiService.getModelMetrics(),
        apiService.getDatasetStats(),
      ]);

      setState({
        health,
        modelStatus,
        modelMetrics,
        datasetStats,
        loading: false,
        error: null,
        lastSyncedAt: new Date().toISOString(),
      });
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : 'Failed to load system status from the backend API.';
      setState((prev) => ({
        ...prev,
        loading: false,
        error: message,
      }));
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { ...state, refresh };
}
