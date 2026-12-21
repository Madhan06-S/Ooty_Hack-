export type Region = 'SOUTH' | 'NORTH' | 'CENTRAL';

export type TrendLabel =
  | 'STABLE_OR_UNCERTAIN'
  | 'GENUINE_GAIN'
  | 'GENUINE_LOSS'
  | 'GHOST_POPULATION_MISLEADING_DROP';

export interface AuditSiteRow {
  rank: number;
  site_id: string;
  region: Region;
  elevation_m: number;
  initial_canopy: number;
  initial_isolation: number;
  audit_cost: number;
  priority_score: number;
  value_per_cost: number;
  selected_for_audit: boolean;
  reason: string;
}

export interface SiteSpeciesTrend {
  species_id: string;
  guild: string;
  audio_suitability: number;
  camera_suitability: number;
  conservation_weight: number;
  prob_start: number;
  prob_end: number;
  delta_prob: number;
  raw_start: number;
  raw_end: number;
  obs_w_start: number;
  obs_w_end: number;
  uncertainty_end: number;
  trend_label: TrendLabel;
}

export interface EcologicalTrendRow {
  site_id: string;
  species_id: string;
  prob_start: number;
  prob_end: number;
  raw_start: number;
  raw_end: number;
  obs_w_start: number;
  obs_w_end: number;
  uncertainty_end: number;
  conservation_weight: number;
  region: Region;
  delta_prob: number;
  obs_drop_ratio: number;
  trend_label: TrendLabel;
}

export interface WaveDiagnostic {
  wave: 'W0' | 'W1' | 'W2' | 'W3';
  surveys: number;
  zeroActiveSurveys: number;
  meanRain: number;
  meanNoise: number;
  meanObstruction: number;
  rawDetRate: number;
  meanOccProb: number;
  meanUncertainty: number;
  meanObsWeight: number;
}

export interface VerifiedSummary {
  dataset: {
    sites: number;
    species: number;
    waves: number;
    totalObservations: number;
    calLabelled: number;
    blindUnlabelled: number;
    totalPairs: number;
  };
  validation: {
    auroc: number;
    brier: number;
    macroF1: number;
    folds: number;
  };
  trends: {
    STABLE_OR_UNCERTAIN: number;
    GENUINE_GAIN: number;
    GENUINE_LOSS: number;
  };
  audit: {
    budgetLimit: number;
    budgetUsed: number;
    sitesSelected: number;
    minPerRegion: number;
    regions: Record<Region, number>;
  };
  cameraTrapValidation: {
    imagesStreamed: number;
    encoder: string;
    clustering: string;
    clustersFound: number;
    silhouetteScore: number;
    outliers: number;
    lowQualityFlagged: number;
  };
}
