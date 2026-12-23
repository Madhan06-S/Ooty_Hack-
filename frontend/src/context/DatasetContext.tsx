import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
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
  UnknownCandidateMember,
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
  maskCoordinates: false,
};

interface DatasetContextValue {
  route: PlatformRoute;
  setRoute: (r: PlatformRoute) => void;
  status: 'AWAITING_UPLOAD' | 'LIVE_DATASET_LOADED';
  dataset: AnalyzedPlatformDataset | null;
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

export function DatasetProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<PlatformRoute>('overview');
  const [dataset, setDataset] = useState<AnalyzedPlatformDataset | null>(null);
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

      if (tabularFiles.length > 0) {
        const analyzed = await analyzeUploadedFiles(tabularFiles, datasetName, budgetLimit);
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
    setAudioItems([]);
    setImageItems([]);
    setValidationError(null);
  };

  // Merge UMAP points & Unknown clusters from uploaded dataset + live uploaded audio/images
  const combinedUmapPoints = useMemo<UmapPoint[]>(() => {
    const pts: UmapPoint[] = [...(dataset?.umapPoints ?? [])];
    audioItems.forEach((a, i) => {
      pts.push({
        id: a.id,
        x: a.umap.x,
        y: a.umap.y,
        clusterId: a.status === 'UNKNOWN_CANDIDATE' ? 10 : a.status === 'ENVIRONMENTAL_NOISE' ? -1 : 11,
        kind: 'audio',
        nearestKnown: a.predictedSpecies,
        similarityScore: Number((1 - a.noveltyScore).toFixed(3)),
        noveltyScore: a.noveltyScore,
        status: a.status,
      });
      void i;
    });
    imageItems.forEach((im) => {
      pts.push({
        id: im.id,
        x: im.umap.x,
        y: im.umap.y,
        clusterId: im.status === 'UNKNOWN_CANDIDATE' ? 20 : im.status === 'ENVIRONMENTAL_NOISE' ? -1 : 21,
        kind: 'image',
        nearestKnown: im.predictedSpecies,
        similarityScore: Number((1 - im.noveltyScore).toFixed(3)),
        noveltyScore: im.noveltyScore,
        status: im.status,
      });
    });
    return pts;
  }, [dataset, audioItems, imageItems]);

  const combinedClusters = useMemo<UnknownClusterGroup[]>(() => {
    const base = [...(dataset?.unknownClusters ?? [])];

    const mediaUnknownMembers: UnknownCandidateMember[] = [];
    audioItems
      .filter((a) => a.status === 'UNKNOWN_CANDIDATE' || a.status === 'AMBIGUOUS')
      .forEach((a) => {
        mediaUnknownMembers.push({
          id: a.id,
          kind: 'audio',
          label: a.filename,
          nearestKnown: a.predictedSpecies,
          similarityScore: Number((1 - a.noveltyScore).toFixed(3)),
          noveltyScore: a.noveltyScore,
          biologicalConfidence: a.confidence,
          clusterStability: 0.78,
          status: a.status,
          audioId: a.id,
          contextNote: `${a.durationSec}s · SNR ${a.snrDb} dB · Peak ${a.peakFreqHz} Hz`,
        });
      });
    imageItems
      .filter((im) => im.status === 'UNKNOWN_CANDIDATE' || im.status === 'AMBIGUOUS')
      .forEach((im) => {
        mediaUnknownMembers.push({
          id: im.id,
          kind: 'image',
          label: im.filename,
          nearestKnown: im.predictedSpecies,
          similarityScore: Number((1 - im.noveltyScore).toFixed(3)),
          noveltyScore: im.noveltyScore,
          biologicalConfidence: im.confidence,
          clusterStability: 0.75,
          status: im.status,
          imageId: im.id,
          contextNote: `${im.width}×${im.height} · Blur ${im.blurScore} · Bright ${im.brightness}`,
        });
      });

    if (mediaUnknownMembers.length > 0) {
      base.unshift({
        clusterId: 10,
        name: 'Cluster M · Uploaded Media Unknowns',
        count: mediaUnknownMembers.length,
        stability: 0.77,
        meanNovelty: Number(
          (
            mediaUnknownMembers.reduce((s, m) => s + m.noveltyScore, 0) /
            mediaUnknownMembers.length
          ).toFixed(3)
        ),
        nearestKnown: mediaUnknownMembers[0].nearestKnown,
        members: mediaUnknownMembers,
      });
    }
    return base;
  }, [dataset, audioItems, imageItems]);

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
        dataset,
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
