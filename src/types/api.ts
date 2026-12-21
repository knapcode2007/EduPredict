export type PageId = 'dashboard' | 'predict' | 'insights' | 'dataset' | 'about';

export type ModelId = 'linear_regression' | 'random_forest';

export interface HealthResponse {
  status: string;
  service: string;
  timestamp: string;
  environment: string;
  ml_ready: boolean;
}

export interface AvailableModelInfo {
  id: ModelId;
  name: string;
  family: string;
  artifact_filename: string;
  artifact_present: boolean;
  trained: boolean;
  status: 'trained' | 'awaiting_training';
  last_trained_at: string | null;
}

export interface PredictionStats {
  total_requests: number;
  successful_predictions: number;
  unavailable_responses: number;
  last_request_at: string | null;
}

export interface ModelStatusResponse {
  status: 'ready' | 'awaiting_training';
  ml_ready: boolean;
  models_directory: string;
  available_models: AvailableModelInfo[];
  prediction_stats: PredictionStats;
}

export interface ModelEvaluationMetrics {
  mae: number | null;
  rmse: number | null;
  r2: number | null;
}

export interface FeatureImportanceItem {
  feature: string;
  importance: number;
}

export interface ModelMetricEntry {
  id: ModelId;
  name: string;
  family: string;
  status: 'trained' | 'awaiting_training';
  metrics: ModelEvaluationMetrics;
  feature_importance: FeatureImportanceItem[] | null;
}

export interface ModelMetricsResponse {
  status: 'ready' | 'awaiting_training';
  ml_ready: boolean;
  target_variable: string;
  target_scale: string;
  evaluation_split: string;
  models: ModelMetricEntry[];
  planned_feature_slots: string[];
}

export interface DatasetFileStatus {
  present: boolean;
  planned_records: number;
  actual_records: number;
}

export interface DatasetFeatureSpec {
  name: string;
  type: 'categorical' | 'binary' | 'numeric' | 'ordinal';
  range: string;
  role: 'Input Feature' | 'Intermediate Grade' | 'Target Variable';
  description: string;
}

export interface GradeBandCount {
  band: string;
  count: number;
}

export interface DatasetStatsResponse {
  dataset_name: string;
  source_citation: string;
  source_url: string;
  status: 'ingested' | 'awaiting_ingestion';
  data_directory: string;
  files: Record<string, DatasetFileStatus>;
  planned_total_records: number;
  ingested_records: number;
  total_attributes: number;
  input_feature_count: number;
  target_variable: {
    name: string;
    description: string;
    scale: string;
    task_type: string;
  };
  grade_distribution_available: boolean;
  grade_distribution: GradeBandCount[];
  features: DatasetFeatureSpec[];
}

export interface StudentPredictionInput {
  model_choice: ModelId;
  age: number;
  Medu: number;
  Fedu: number;
  traveltime: number;
  studytime: number;
  failures: number;
  absences: number;
  G1: number;
  G2: number;
  freetime: number;
  goout: number;
  Dalc: number;
  Walc: number;
  health: number;
  schoolsup: 'yes' | 'no';
  famsup: 'yes' | 'no';
  paid: 'yes' | 'no';
  activities: 'yes' | 'no';
  higher: 'yes' | 'no';
  internet: 'yes' | 'no';
  romantic: 'yes' | 'no';
}

export interface PredictSuccessResponse {
  status: 'success';
  model_used: ModelId;
  model_name: string;
  predicted_grade: number;
  scale_max: number;
  performance_category: string;
  validated_input: StudentPredictionInput;
}

export interface PredictUnavailableResponse {
  status: 'unavailable';
  code: 'MODEL_NOT_TRAINED';
  message: string;
  requested_model: ModelId;
  validated_input: StudentPredictionInput;
  next_step: string;
}

export interface PredictValidationErrorResponse {
  status: 'validation_error';
  code: 'INVALID_INPUT';
  message: string;
  errors: Record<string, string>;
}

export type PredictApiResponse =
  | PredictSuccessResponse
  | PredictUnavailableResponse
  | PredictValidationErrorResponse;
