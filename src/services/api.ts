import type {
  DatasetStatsResponse,
  HealthResponse,
  ModelMetricsResponse,
  ModelStatusResponse,
  PredictApiResponse,
  StudentPredictionInput,
} from '../types/api';

const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
const API_BASE = RAW_API_BASE.replace(/\/api$/i, '');

function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE}${normalizedPath}`;
}

export class ApiClientError extends Error {
  statusCode: number;
  payload?: unknown;

  constructor(message: string, statusCode: number, payload?: unknown) {
    super(message);
    this.name = 'ApiClientError';
    this.statusCode = statusCode;
    this.payload = payload;
  }
}

async function requestJson<T>(path: string, options?: RequestInit): Promise<T> {
  const url = buildApiUrl(path);
  let response: Response;

  try {
    response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers || {}),
      },
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Network error';
    throw new ApiClientError(
      `Unable to reach the backend API (${detail}). Ensure the server is running.`,
      0
    );
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    throw new ApiClientError(
      `Received invalid JSON response from ${path} (HTTP ${response.status}).`,
      response.status
    );
  }

  if (!response.ok) {
    const message =
      typeof data === 'object' && data !== null && 'message' in data
        ? String((data as { message: unknown }).message)
        : `Request failed with HTTP ${response.status}`;
    throw new ApiClientError(message, response.status, data);
  }

  return data as T;
}

export const apiService = {
  getApiBaseUrl(): string {
    return API_BASE || window.location.origin;
  },

  getHealth(): Promise<HealthResponse> {
    return requestJson<HealthResponse>('/api/health');
  },

  getModelStatus(): Promise<ModelStatusResponse> {
    return requestJson<ModelStatusResponse>('/api/model-status');
  },

  getModelMetrics(): Promise<ModelMetricsResponse> {
    return requestJson<ModelMetricsResponse>('/api/model-metrics');
  },

  getDatasetStats(): Promise<DatasetStatsResponse> {
    return requestJson<DatasetStatsResponse>('/api/dataset-stats');
  },

  async submitPrediction(
    payload: StudentPredictionInput
  ): Promise<{ httpStatus: number; body: PredictApiResponse }> {
    const url = buildApiUrl('/api/predict');
    let response: Response;

    try {
      response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Network error';
      throw new ApiClientError(
        `Unable to reach prediction endpoint (${detail}).`,
        0
      );
    }

    let body: PredictApiResponse;
    try {
      body = (await response.json()) as PredictApiResponse;
    } catch {
      throw new ApiClientError(
        `Received invalid JSON response from /api/predict (HTTP ${response.status}).`,
        response.status
      );
    }

    if (response.status === 200 || response.status === 400 || response.status === 503) {
      return { httpStatus: response.status, body };
    }

    const message =
      typeof body === 'object' && body !== null && 'message' in body
        ? String((body as { message: unknown }).message)
        : `Unexpected server status ${response.status}`;

    throw new ApiClientError(message, response.status, body);
  },
};
