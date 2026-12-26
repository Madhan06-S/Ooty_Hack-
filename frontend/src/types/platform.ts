export type PlatformRoute =
  | 'overview'
  | 'audio'
  | 'image'
  | 'unknown'
  | 'fusion'
  | 'map'
  | 'evaluation'
  | 'workspace'
  | 'datasets'
  | 'settings';

export type OpenSetStatus =
  | 'KNOWN_SPECIES'
  | 'UNKNOWN_CANDIDATE'
  | 'ENVIRONMENTAL_NOISE'
  | 'AMBIGUOUS';

export type HumanReviewStatus =
  | 'Team Dispatched'
  | 'Pending Audit'
  | 'Verified'
  | 'Needs Review'
  | 'Confirmed'
  | 'Audit Scheduled'
  | 'Needs review'
  | 'Under investigation'
  | 'Confirmed known species'
  | 'Unresolved'
  | 'Rejected as noise';

export interface PlatformSettings {
  knownConfidenceThreshold: number;
  unknownNoveltyThreshold: number;
  ambiguousMargin: number;
  noiseSnrMinDb: number;
  localOnly: boolean;
}

export interface UploadedAudioItem {
  id: string;
  filename: string;
  url: string;
  durationSec: number;
  sampleRate: number;
  snrDb: number;
  rmsDb: number;
  peakFreqHz: number;
  clippedPct: number;
  qualityScore: number;
  predictedSpecies: string;
  confidence: number;
  noveltyScore: number;
  status: OpenSetStatus;
  challenges: string[];
  waveform: number[];
  spectrogram: number[][];
  events: Array<{ timeSec: number; label: string; strength: number }>;
  embedding: number[];
  umap: { x: number; y: number };
}

export interface BoundingBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  conf: number;
  label: string;
}

export interface UploadedImageItem {
  id: string;
  filename: string;
  previewUrl: string;
  width: number;
  height: number;
  blurScore: number;
  brightness: number;
  qualityScore: number;
  predictedSpecies: string;
  confidence: number;
  noveltyScore: number;
  status: OpenSetStatus;
  challenges: string[];
  bboxes: BoundingBox[];
  featureVec: number[];
  umap: { x: number; y: number };
}

export interface ModelLeaderboardRow {
  model: string;
  auroc: number | null;
  accuracy: number | null;
  macro_f1: number | null;
  brier: number | null;
  notes?: string;
}

export interface EvaluationBundle {
  modelVersion: string;
  datasetName: string;
  lastEvaluatedAt: string;
  macro_f1: number;
  precision: number;
  recall: number;
  accuracy: number;
  auroc: number;
  brier: number;
  ece: number;
  unknownRecall: number | null;
  unknownFpr: number | null;
  inferenceLatencyMs: number;
  rocCurve: Array<{ fpr: number; tpr: number }>;
  calibrationCurve: Array<{
    bin: string;
    predicted: number;
    observed: number;
    count: number;
  }>;
  confusionLabels: string[];
  confusionMatrix: number[][];
  modalityComparison: Array<{
    modality: string;
    auroc: number | null;
    macroF1: number | null;
    brier: number | null;
    samples: number;
  }>;
  lossCurve: Array<{ step: string; trainLoss: number; valLoss: number }>;
  clusterStability: Array<{ cluster: string; stability: number; size: number }>;
}

export interface SpeciesSummaryItem {
  species_id: string;
  guild: string;
  conservation_weight: number;
  audio_suitability: number;
  camera_suitability: number;
  dominantModality: 'Audio' | 'Camera' | 'Multimodal' | 'Unspecified';
  rawDetections: number;
  rawDetectionRate: number;
  meanOccProb: number;
  meanUncertainty: number;
  genuineLosses: number;
  genuineGains: number;
  ghostDrops: number;
  stableCount: number;
}

export interface DatasetChallengeItem {
  id: string;
  title: string;
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  metric: string;
  summary: string;
  mitigation: string;
}

export interface ValidationReport {
  status: 'Accepted' | 'Warning' | 'Rejected';
  datasetFormat: string;
  filesDetected: string[];
  columnsDetected: Record<string, string[]>;
  totalRows: number;
  hasReferenceLabels: boolean;
  calLabelRows: number;
  blindRows: number;
  zeroActiveSurveys: number;
  unstrippedWaveKeysFixed: number;
  duplicateHabitatRowsMerged: number;
  spatialLeakageCheck: string;
  issues: string[];
}

export interface UnknownCandidateMember {
  id: string;
  kind: 'audio' | 'image' | 'observation';
  label: string;
  nearestKnown: string;
  similarityScore: number;
  noveltyScore: number;
  biologicalConfidence: number;
  clusterStability: number;
  status: OpenSetStatus;
  audioId?: string;
  imageId?: string;
  contextNote: string;
}

export interface UnknownClusterGroup {
  clusterId: number;
  name: string;
  count: number;
  stability: number;
  meanNovelty: number;
  nearestKnown: string;
  members: UnknownCandidateMember[];
}

export interface UmapPoint {
  id: string;
  x: number;
  y: number;
  clusterId: number;
  kind: 'audio' | 'image' | 'observation';
  nearestKnown: string;
  similarityScore: number;
  noveltyScore: number;
  status: OpenSetStatus;
}

export interface MultimodalFusionRecord {
  id: string;
  siteId: string;
  speciesId: string;
  audioPrediction: string;
  audioConfidence: number | null;
  imagePrediction: string;
  imageConfidence: number | null;
  ecologyScore: number;
  fusionPrediction: string;
  fusionConfidence: number;
  agreement: 'AGREE' | 'DISAGREE' | 'MISSING_MODALITY';
  missingModality: 'audio' | 'image' | 'none';
  explanation: string;
}

export interface MapObservationItem {
  id: string;
  siteId: string;
  region: 'NORTH' | 'CENTRAL' | 'SOUTH';
  speciesId: string;
  guild: string;
  habitat: string;
  wave: string;
  status: 'KNOWN_SPECIES' | 'UNKNOWN_CANDIDATE' | 'GENUINE_LOSS' | 'GENUINE_GAIN';
  lat: number | null;
  lon: number | null;
  elevationM: number;
  occProb: number;
}

export interface AuditSiteItem {
  exactPriority?: number;
  rank: number;
  site_id: string;
  region: 'NORTH' | 'CENTRAL' | 'SOUTH';
  elevation_m: number;
  audit_cost: number;
  priority_score: number;
  value_per_cost: number;
  selected_for_audit: boolean;
  reason: string;
}

export interface WaveDiagnosticItem {
  wave: string;
  surveys: number;
  zeroActiveSurveys: number;
  meanRain: number;
  meanNoise: number;
  meanObstruction: number;
  rawDetRate: number;
  meanObsWeight?: number;
  meanOccProb: number;
  meanUncertainty: number;
}

export interface InvestigationItem {
  id: string;
  siteId: string;
  speciesId: string;
  evidenceSummary: string;
  audioId?: string;
  imageId?: string;
  closestKnown: string;
  similarityScore: number;
  ecologicalContext: string;
  uncertainty: number;
  clusterLabel: string;
  priorityScore: number;
}

export interface RecentDiscoveryItem {
  id: string;
  title: string;
  detail: string;
  severity: 'sage' | 'ochre' | 'terracotta';
  timestamp: string;
}

export interface SurveyPair {
  site: string
  species: string
  region: string
  split: string
  trend: 'loss' | 'gain' | 'ghost' | 'other'
  values: [number, number, number|null, number][]
}

export interface AnalyzedPlatformDataset {
  pairs?: SurveyPair[]
  cleaning?: Record<string,number>
  officialInputs?: boolean
  computation?: string
  planMethod?: string
  slug: string;
  datasetName: string;
  uploadedAt: string;
  executionMode: 'python-backend' | 'offline-browser';
  trainingSource: string;
  validationReport: ValidationReport;
  summary: {
    totalObservations: number;
    knownSpeciesIdentified: number;
    unknownPatternsCount: number;
    audioRecordingsProcessed: number;
    cameraTrapImagesAnalyzed: number;
    overallModelConfidence: number | null;
    sitesCount: number;
    speciesCount: number;
    wavesCount: number;
    genuineLosses: number;
    genuineGains: number;
    budgetLimit: number;
    budgetUsed: number;
    sitesSelected: number;
    regions: Record<'SOUTH' | 'NORTH' | 'CENTRAL', number>;
  };
  leaderboard: ModelLeaderboardRow[];
  evaluationBundle: EvaluationBundle | null;
  speciesBreakdown: SpeciesSummaryItem[];
  challenges: DatasetChallengeItem[];
  waveDiagnostics: WaveDiagnosticItem[];
  recentDiscoveries: RecentDiscoveryItem[];
  unknownClusters: UnknownClusterGroup[];
  umapPoints: UmapPoint[];
  fusionRecords: MultimodalFusionRecord[];
  hasRealCoordinates: boolean;
  mapObservations: MapObservationItem[];
  auditSites: AuditSiteItem[];
  investigationItems: InvestigationItem[];
}
