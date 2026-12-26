import {scenario} from '../lib/fieldPlan';
import snapshot from '../generated/sample.json';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  adaptBackendResponse,
  analyzeAudioFile,
  analyzeImageFile,
  analyzeUploadedFiles,
  PlatformValidationError,
} from '../lib/platformAnalyzer';
import type {
  AnalyzedPlatformDataset,
  HumanReviewStatus,
  PlatformRoute,
  PlatformSettings,
  UmapPoint,
  UnknownClusterGroup,
  UploadedAudioItem,
  UploadedImageItem,
} from '../types/platform';

const SETTINGS_KEY = 'btc_platform_settings_v1';
const REVIEWS_KEY = 'btc_expert_reviews_v1';

const DEFAULT_SETTINGS: PlatformSettings = {
  knownConfidenceThreshold: 0.65,
  unknownNoveltyThreshold: 0.52,
  ambiguousMargin: 0.15,
  noiseSnrMinDb: 3.0,
  localOnly: false,
};

interface DatasetContextValue {
  route: PlatformRoute;
  setRoute: (r: PlatformRoute) => void;
  status: 'AWAITING_UPLOAD' | 'LIVE_DATASET_LOADED';
  dataset: AnalyzedPlatformDataset | null;
  changeBudget: (units:number)=>void;
  originalBudget: number;
  audioItems: UploadedAudioItem[];
  imageItems: UploadedImageItem[];
  busy: boolean;
  validationError: PlatformValidationError | string | null;
  settings: PlatformSettings;
  updateSettings: (patch: Partial<PlatformSettings>) => void;
  expertReviews: Record<string, HumanReviewStatus>;
  setReviewStatus: (obsId: string, status: HumanReviewStatus) => void;
  uploadMixedFiles: (files: File[], datasetName?: string, budgetLimit?: number) => Promise<void>;
  clearActiveDataset: () => void;
  combinedUmapPoints: UmapPoint[];
  combinedClusters: UnknownClusterGroup[];
}

const DatasetContext = createContext<DatasetContextValue | null>(null);

function sampleSurvey(){
  return adaptBackendResponse({...snapshot,slug:'sample-nilgiris'},snapshot.datasetName,
    new Map([['sites.csv','site_id,region']]),{});
}

export function DatasetProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<PlatformRoute>('overview');
  const [source, setDataset] = useState<AnalyzedPlatformDataset | null>(() => location.search.includes('upload=1') ? null : sampleSurvey());
  const [budget,changeBudget]=useState<number>();
  const dataset=useMemo(()=>source&&budget!==undefined?scenario(source,budget):source,[source,budget]);
  const [audioItems, setAudioItems] = useState<UploadedAudioItem[]>([]);
  const [imageItems, setImageItems] = useState<UploadedImageItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [validationError, setValidationError] = useState<PlatformValidationError | string | null>(null);

  const [settings, setSettings] = useState<PlatformSettings>(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_KEY);
      return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const [expertReviews, setExpertReviews] = useState<Record<string, HumanReviewStatus>>(() => {
    try {
      const saved = localStorage.getItem(REVIEWS_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(REVIEWS_KEY, JSON.stringify(expertReviews));
    } catch {
      // ignore storage errors
    }
  }, [expertReviews]);

  const updateSettings = (patch: Partial<PlatformSettings>) =>
    setSettings((prev) => ({ ...prev, ...patch }));

  const setReviewStatus = (obsId: string, status: HumanReviewStatus) =>
    setExpertReviews((prev) => ({ ...prev, [obsId]: status }));

  const uploadMixedFiles = async (
    files: File[],
    datasetName = 'uploaded-dataset',
    budgetLimit = 30
  ) => {
    if (!files.length) return;
    setBusy(true);
    setValidationError(null);

    try {
      const tabularFiles: File[] = [];
      const audioFiles: File[] = [];
      const imageFiles: File[] = [];

      for (const f of files) {
        const low = f.name.toLowerCase();
        if (low.endsWith('.csv') || low.endsWith('.json')) tabularFiles.push(f);
        else if (/\.(wav|mp3|ogg|flac|m4a)$/.test(low)) audioFiles.push(f);
        else if (/\.(jpg|jpeg|png|webp)$/.test(low)) imageFiles.push(f);
      }

      if (!tabularFiles.length && !audioFiles.length && !imageFiles.length) {
        throw new PlatformValidationError(
          'Unsupported file format. Upload CSV/JSON metadata, WAV/MP3 audio, or JPG/PNG images.',
          files.map((f) => f.name),
          [],
          {}
        );
      }

      if (dataset?.slug==='sample-nilgiris' && !tabularFiles.length) setDataset(null);
      if (tabularFiles.length > 0) {
        const analyzed = await analyzeUploadedFiles(tabularFiles, datasetName, budgetLimit, settings.localOnly);
        changeBudget(undefined);
        setDataset(analyzed);
      }

      if (audioFiles.length > 0) {
        const parsedAudio = await Promise.all(
          audioFiles.map((f, i) => analyzeAudioFile(f, settings, audioItems.length + i))
        );
        setAudioItems((prev) => [...prev, ...parsedAudio]);
      }

      if (imageFiles.length > 0) {
        const parsedImgs = await Promise.all(
          imageFiles.map((f, i) => analyzeImageFile(f, settings, imageItems.length + i))
        );
        setImageItems((prev) => [...prev, ...parsedImgs]);
      }
      history.replaceState(null, '', '/app' + (tabularFiles.length ? '#overview' : '#media'));
      window.dispatchEvent(new Event('hashchange'));
    } catch (err) {
      if (err instanceof PlatformValidationError) {
        setValidationError(err);
      } else {
        setValidationError(err instanceof Error ? err.message : 'Failed to validate uploaded files.');
      }
    } finally {
      setBusy(false);
    }
  };

  const clearActiveDataset = () => {
    audioItems.forEach((a) => URL.revokeObjectURL(a.url));
    imageItems.forEach((img) => URL.revokeObjectURL(img.previewUrl));
    setDataset(null);
    location.hash = 'upload';
    setAudioItems([]);
    setImageItems([]);
    setValidationError(null);
  };

  // Only display clusters supplied by a real analysis.
  const combinedUmapPoints = useMemo(()=>dataset?.umapPoints??[],[dataset]);
  const combinedClusters = useMemo(()=>dataset?.unknownClusters??[],[dataset]);

  const status: 'AWAITING_UPLOAD' | 'LIVE_DATASET_LOADED' =
    dataset !== null || audioItems.length > 0 || imageItems.length > 0
      ? 'LIVE_DATASET_LOADED'
      : 'AWAITING_UPLOAD';

  return (
    <DatasetContext.Provider
      value={{
        route,
        setRoute,
        status,
        dataset,changeBudget,originalBudget:source?.summary.budgetLimit??30,
        audioItems,
        imageItems,
        busy,
        validationError,
        settings,
        updateSettings,
        expertReviews,
        setReviewStatus,
        uploadMixedFiles,
        clearActiveDataset,
        combinedUmapPoints,
        combinedClusters,
      }}
    >
      {children}
    </DatasetContext.Provider>
  );
}

export function useDataset() {
  const ctx = useContext(DatasetContext);
  if (!ctx) throw new Error('useDataset must be used inside DatasetProvider');
  return ctx;
}
