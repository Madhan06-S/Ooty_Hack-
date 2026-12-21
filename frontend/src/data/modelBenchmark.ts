export interface ModelBenchmarkRow {
  model: string;
  family: string;
  auroc: number;
  accuracy: number;
  macro_f1: number;
  brier: number;
  notes: string;
}

export const MODEL_LEADERBOARD: ModelBenchmarkRow[] = [
  {
    model: 'LogisticRegression (Normalized + Temporal)',
    family: 'Linear Calibrated',
    auroc: 0.9645,
    accuracy: 0.9017,
    macro_f1: 0.9016,
    brier: 0.072,
    notes: 'Highest 5-fold GroupKFold accuracy (90.17%) & calibration',
  },
  {
    model: 'Calibrated Ensemble (ENS5)',
    family: 'XGB + LGBM + GBDT + HGB + ET',
    auroc: 0.9624,
    accuracy: 0.8917,
    macro_f1: 0.8917,
    brier: 0.075,
    notes: '5-model tree ensemble used for isolated dataset solving',
  },
  {
    model: 'XGBoost',
    family: 'Gradient Boosted Trees',
    auroc: 0.9607,
    accuracy: 0.8921,
    macro_f1: 0.8921,
    brier: 0.0771,
    notes: 'Depth-4 regularized boosted trees (300 estimators)',
  },
  {
    model: 'LightGBM',
    family: 'Histogram GBDT',
    auroc: 0.9603,
    accuracy: 0.8912,
    macro_f1: 0.8912,
    brier: 0.0787,
    notes: 'Leaf-wise gradient boosting (num_leaves=20)',
  },
  {
    model: 'ExtraTrees',
    family: 'Randomized Forest',
    auroc: 0.9603,
    accuracy: 0.895,
    macro_f1: 0.895,
    brier: 0.0807,
    notes: '350 randomized trees · 89.50% unseen-site accuracy',
  },
  {
    model: 'GradientBoosting',
    family: 'Sklearn GBDT',
    auroc: 0.9601,
    accuracy: 0.8908,
    macro_f1: 0.8908,
    brier: 0.0776,
    notes: '250 depth-3 shrinkage stages',
  },
  {
    model: 'HistGradientBoosting',
    family: 'Sklearn HistGBDT',
    auroc: 0.9599,
    accuracy: 0.8892,
    macro_f1: 0.8891,
    brier: 0.0784,
    notes: 'Fast binned histogram boosting',
  },
  {
    model: 'RandomForest',
    family: 'Bagged Trees',
    auroc: 0.9534,
    accuracy: 0.8838,
    macro_f1: 0.8837,
    brier: 0.0851,
    notes: '350 depth-12 decision trees',
  },
  {
    model: 'Mission 02 Official Baseline',
    family: 'LogisticRegression (raw keys)',
    auroc: 0.9161,
    accuracy: 0.8424,
    macro_f1: 0.8424,
    brier: 0.1138,
    notes: 'Baseline train_ghost_population.py output (1,185/12/3 trends)',
  },
];
