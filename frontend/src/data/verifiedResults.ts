import generatedData from './generatedData.json';
import type {
  AuditSiteRow,
  SiteSpeciesTrend,
  VerifiedSummary,
  WaveDiagnostic,
} from '../types/data';

export const VERIFIED_SUMMARY: VerifiedSummary = {
  dataset: {
    sites: 120,
    species: 10,
    waves: 4,
    totalObservations: 9728,
    calLabelled: 2400,
    blindUnlabelled: 7328,
    totalPairs: 1200,
  },
  validation: {
    auroc: 0.9161,
    brier: 0.1138,
    macroF1: 0.8424,
    folds: 5,
  },
  trends: {
    STABLE_OR_UNCERTAIN: 1185,
    GENUINE_GAIN: 12,
    GENUINE_LOSS: 3,
  },
  audit: {
    budgetLimit: 30,
    budgetUsed: 30,
    sitesSelected: 26,
    minPerRegion: 2,
    regions: {
      SOUTH: 10,
      NORTH: 9,
      CENTRAL: 7,
    },
  },
  cameraTrapValidation: {
    imagesStreamed: 200,
    encoder: 'OpenCLIP ViT-B-32',
    clustering: 'UMAP + HDBSCAN',
    clustersFound: 3,
    silhouetteScore: 0.819,
    outliers: 0,
    lowQualityFlagged: 1,
  },
};

export const WAVE_DIAGNOSTICS: WaveDiagnostic[] = [
  {
    wave: 'W0',
    surveys: 1464,
    zeroActiveSurveys: 80,
    meanRain: 0.334,
    meanNoise: 0.331,
    meanObstruction: 0.403,
    rawDetRate: 0.3342,
    meanOccProb: 0.3401,
    meanUncertainty: 0.3917,
    meanObsWeight: 1.4434,
  },
  {
    wave: 'W1',
    surveys: 1468,
    zeroActiveSurveys: 80,
    meanRain: 0.476,
    meanNoise: 0.347,
    meanObstruction: 0.397,
    rawDetRate: 0.3365,
    meanOccProb: 0.3425,
    meanUncertainty: 0.4145,
    meanObsWeight: 1.3645,
  },
  {
    wave: 'W2',
    surveys: 1469,
    zeroActiveSurveys: 177,
    meanRain: 0.327,
    meanNoise: 0.406,
    meanObstruction: 0.427,
    rawDetRate: 0.6919,
    meanOccProb: 0.5352,
    meanUncertainty: 0.3357,
    meanObsWeight: 1.9644,
  },
  {
    wave: 'W3',
    surveys: 1463,
    zeroActiveSurveys: 190,
    meanRain: 0.483,
    meanNoise: 0.408,
    meanObstruction: 0.419,
    rawDetRate: 0.2188,
    meanOccProb: 0.2868,
    meanUncertainty: 0.4762,
    meanObsWeight: 0.6094,
  },
];

export const VERIFIED_AUDIT_SITES: AuditSiteRow[] =
  generatedData.auditSites as AuditSiteRow[];

export const VERIFIED_SITE074_SPECIES: SiteSpeciesTrend[] =
  generatedData.site074Species as SiteSpeciesTrend[];

export const VERIFIED_GENUINE_GAINS = generatedData.genuineGains as Array<{
  site_id: string;
  region: string;
  species_id: string;
  prob_start: number;
  prob_end: number;
  delta_prob: number;
}>;
