import {optimize} from './fieldPlan';
import calSites from '../generated/cal-sites.json';
import type { SurveyPair } from '../types/platform';
import type {
  AnalyzedPlatformDataset,
  AuditSiteItem,
  DatasetChallengeItem,
  EvaluationBundle,
  ModelLeaderboardRow,
  OpenSetStatus,
  PlatformSettings,
  SpeciesSummaryItem,
  UploadedAudioItem,
  UploadedImageItem,
  WaveDiagnosticItem,
} from '../types/platform';

export class PlatformValidationError extends Error {
  detectedFiles: string[];
  missingFiles: string[];
  columnsDetected: Record<string, string[]>;

  constructor(
    message: string,
    detectedFiles: string[],
    missingFiles: string[],
    columnsDetected: Record<string, string[]>
  ) {
    super(message);
    this.name = 'PlatformValidationError';
    this.detectedFiles = detectedFiles;
    this.missingFiles = missingFiles;
    this.columnsDetected = columnsDetected;
  }
}

const MAX_UPLOAD_BYTES = 4_400_000;

const RAW_REQUIRED = [
  'sites.csv',
  'species.csv',
  'surveys.csv',
  'detector_outputs.csv',
  'habitat_by_wave.csv',
];

function splitCsv(text: string): string[][] {
  if (!text.includes('"')) {
    return text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => l.split(',').map((c) => c.trim()));
  }
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') inQuotes = false;
      else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && next === '\n') i++;
      row.push(field.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      field = '';
    } else field += ch;
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((c) => c !== '')) rows.push(row);
  }
  return rows;
}

function parseRecords(text: string): { headers: string[]; rows: Record<string, string>[] } {
  const matrix = splitCsv(text);
  if (matrix.length < 2) return { headers: matrix[0] ?? [], rows: [] };
  const headers = matrix[0].map((h) => h.trim());
  const rows = matrix.slice(1).map((cols) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => {
      obj[h] = cols[i] ?? '';
    });
    return obj;
  });
  return { headers, rows };
}

function num(v: string | undefined, fallback = 0): number {
  if (!v) return fallback;
  const s = v.trim();
  if (!s || s.toLowerCase() === 'na' || s.toLowerCase() === 'nan') return fallback;
  const n = Number(s);
  return Number.isFinite(n) ? n : fallback;
}

function optNum(v: string | undefined): number | null {
  if (!v) return null;
  const s = v.trim();
  if (!s || s.toLowerCase() === 'na' || s.toLowerCase() === 'nan') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function detBool(v: string | undefined): number | null {
  if (!v) return null;
  const s = v.trim().toLowerCase();
  if (s === '1' || s === '1.0' || s === 'true' || s === 'yes') return 1;
  if (s === '0' || s === '0.0' || s === 'false' || s === 'no') return 0;
  return null;
}

function normRegion(v: string | undefined): 'NORTH' | 'CENTRAL' | 'SOUTH' {
  const u = (v ?? '').trim().toUpperCase();
  if (u === 'SOUTH' || u === 'NORTH' || u === 'CENTRAL') return u;
  return 'CENTRAL';
}

function sigmoid(z: number): number {
  if (z > 30) return 1;
  if (z < -30) return 0;
  return 1 / (1 + Math.exp(-z));
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || a.length !== b.length) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb);
  return denom > 1e-8 ? dot / denom : 0;
}

function computeAuroc(yTrue: number[], yPred: number[]): number {
  const pairs = yTrue.map((y, i) => ({ y, p: yPred[i] })).sort((a, b) => a.p - b.p);
  let pos = 0;
  let neg = 0;
  for (const r of pairs) {
    if (r.y === 1) pos++;
    else neg++;
  }
  if (!pos || !neg) return 0.5;
  let rankSum = 0;
  let i = 0;
  while (i < pairs.length) {
    let j = i;
    while (j < pairs.length && pairs[j].p === pairs[i].p) j++;
    const avgRank = (i + 1 + j) / 2;
    for (let k = i; k < j; k++) {
      if (pairs[k].y === 1) rankSum += avgRank;
    }
    i = j;
  }
  return (rankSum - (pos * (pos + 1)) / 2) / (pos * neg);
}

function buildEvaluationBundleFromOOF(
  yTrue: number[],
  yPred: number[],
  datasetName: string,
  modelVersion: string,
  latencyMs: number,
  foldLosses: Array<{ step: string; trainLoss: number; valLoss: number }>,
  modalityRows: EvaluationBundle['modalityComparison'],
  clusterStab: EvaluationBundle['clusterStability']
): EvaluationBundle {
  let tp = 0;
  let tn = 0;
  let fp = 0;
  let fn = 0;
  let brier = 0;

  for (let i = 0; i < yTrue.length; i++) {
    const y = yTrue[i];
    const p = yPred[i];
    const pred = p >= 0.5 ? 1 : 0;
    if (y === 1 && pred === 1) tp++;
    else if (y === 0 && pred === 0) tn++;
    else if (y === 0 && pred === 1) fp++;
    else fn++;
    brier += (p - y) * (p - y);
  }

  const n = Math.max(yTrue.length, 1);
  const precision = tp / Math.max(tp + fp, 1);
  const recall = tp / Math.max(tp + fn, 1);
  const f1Pos = (2 * tp) / Math.max(2 * tp + fp + fn, 1);
  const f1Neg = (2 * tn) / Math.max(2 * tn + fn + fp, 1);
  const macroF1 = (f1Pos + f1Neg) / 2;
  const accuracy = (tp + tn) / n;
  const auroc = computeAuroc(yTrue, yPred);

  // ROC curve (21 thresholds)
  const totalPos = Math.max(tp + fn, 1);
  const totalNeg = Math.max(tn + fp, 1);
  const rocCurve: Array<{ fpr: number; tpr: number }> = [];
  for (let t = 20; t >= 0; t--) {
    const th = t / 20;
    let cTp = 0;
    let cFp = 0;
    for (let i = 0; i < yTrue.length; i++) {
      if (yPred[i] >= th) {
        if (yTrue[i] === 1) cTp++;
        else cFp++;
      }
    }
    rocCurve.push({
      fpr: Number((cFp / totalNeg).toFixed(4)),
      tpr: Number((cTp / totalPos).toFixed(4)),
    });
  }

  // 10-bin calibration + ECE
  const calibrationCurve: EvaluationBundle['calibrationCurve'] = [];
  let ece = 0;
  for (let b = 0; b < 10; b++) {
    const lo = b * 0.1;
    const hi = (b + 1) * 0.1;
    const idxs: number[] = [];
    for (let i = 0; i < yPred.length; i++) {
      const match = b === 9 ? yPred[i] >= lo && yPred[i] <= hi : yPred[i] >= lo && yPred[i] < hi;
      if (match) idxs.push(i);
    }
    if (idxs.length > 0) {
      const meanP = idxs.reduce((s, idx) => s + yPred[idx], 0) / idxs.length;
      const obs = idxs.reduce((s, idx) => s + yTrue[idx], 0) / idxs.length;
      ece += (idxs.length / n) * Math.abs(obs - meanP);
      calibrationCurve.push({
        bin: `${lo.toFixed(1)}-${hi.toFixed(1)}`,
        predicted: Number(meanP.toFixed(4)),
        observed: Number(obs.toFixed(4)),
        count: idxs.length,
      });
    }
  }

  return {
    modelVersion,
    datasetName,
    lastEvaluatedAt: new Date().toISOString(),
    macro_f1: Number(macroF1.toFixed(4)),
    precision: Number(precision.toFixed(4)),
    recall: Number(recall.toFixed(4)),
    accuracy: Number(accuracy.toFixed(4)),
    auroc: Number(auroc.toFixed(4)),
    brier: Number((brier / n).toFixed(4)),
    ece: Number(ece.toFixed(4)),
    unknownRecall: null,
    unknownFpr: null,
    inferenceLatencyMs: Number(latencyMs.toFixed(2)),
    rocCurve,
    calibrationCurve,
    confusionLabels: ['Absent (0)', 'Present (1)'],
    confusionMatrix: [
      [tn, fp],
      [fn, tp],
    ],
    modalityComparison: modalityRows,
    lossCurve: foldLosses,
    clusterStability: clusterStab,
  };
}

function fitLogistic(X: number[][], y: number[], steps = 200, lr = 0.14): number[] {
  const n = X.length;
  const d = X[0]?.length ?? 1;
  const w = new Array(d).fill(0);
  const l2 = 0.015;
  for (let s = 0; s < steps; s++) {
    const grad = new Array(d).fill(0);
    for (let i = 0; i < n; i++) {
      let z = 0;
      for (let j = 0; j < d; j++) z += w[j] * X[i][j];
      const err = sigmoid(z) - y[i];
      for (let j = 0; j < d; j++) grad[j] += err * X[i][j];
    }
    for (let j = 0; j < d; j++) {
      w[j] -= lr * (grad[j] / Math.max(n, 1) + l2 * w[j]);
    }
  }
  return w;
}

function logLoss(X: number[][], y: number[], w: number[]): number {
  let loss = 0;
  for (let i = 0; i < X.length; i++) {
    let z = 0;
    for (let j = 0; j < w.length; j++) z += w[j] * X[i][j];
    const p = Math.min(1 - 1e-6, Math.max(1e-6, sigmoid(z)));
    loss -= y[i] * Math.log(p) + (1 - y[i]) * Math.log(1 - p);
  }
  return loss / Math.max(X.length, 1);
}

export async function analyzeAudioFile(
  file: File,
  settings: PlatformSettings,
  index: number
): Promise<UploadedAudioItem> {
  const url = URL.createObjectURL(file);
  const arrayBuf = await file.arrayBuffer();
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const actx = new AudioCtx();
  try {
    const decoded = await actx.decodeAudioData(arrayBuf.slice(0));
    const ch = decoded.getChannelData(0);
    const sr = decoded.sampleRate;
    const durationSec = decoded.duration;

    const cols = 180;
    const step = Math.max(1, Math.floor(ch.length / cols));
    const waveform: number[] = [];
    const colRms: number[] = [];
    let clipped = 0;

    for (let i = 0; i < cols; i++) {
      const start = i * step;
      const end = Math.min(ch.length, start + step);
      let maxAbs = 0;
      let sq = 0;
      for (let k = start; k < end; k++) {
        const v = Math.abs(ch[k]);
        if (v > 0.985) clipped++;
        if (v > maxAbs) maxAbs = v;
        sq += ch[k] * ch[k];
      }
      waveform.push(maxAbs);
      colRms.push(Math.sqrt(sq / Math.max(end - start, 1)));
    }

    const sortedRms = [...colRms].sort((a, b) => a - b);
    const noiseFloor = Math.max(sortedRms[Math.floor(sortedRms.length * 0.15)] ?? 1e-5, 1e-5);
    const peakSig = Math.max(sortedRms[Math.floor(sortedRms.length * 0.9)] ?? 1e-4, 1e-5);
    let snrDb = Number((20 * Math.log10(peakSig / noiseFloor)).toFixed(2));
    const overallRms = Math.sqrt(
      colRms.reduce((a, b) => a + b * b, 0) / Math.max(colRms.length, 1)
    );
    const rmsDb = Number((20 * Math.log10(Math.max(overallRms, 1e-5))).toFixed(1));
    const clippedPct = Number(((clipped / Math.max(ch.length, 1)) * 100).toFixed(2));

    const eventThresh = noiseFloor * 2.6;
    const events: UploadedAudioItem['events'] = [];
    let inEvent = false;
    colRms.forEach((v, idx) => {
      if (v > eventThresh && !inEvent) {
        inEvent = true;
        const strength = Math.min(1, v / Math.max(peakSig, 1e-4));
        events.push({
          timeSec: Number(((idx / cols) * durationSec).toFixed(2)),
          label: `Acoustic Burst #${events.length + 1}`,
          strength: Number(strength.toFixed(2)),
        });
      } else if (v <= eventThresh * 0.7) {
        inEvent = false;
      }
    });

    // Spectral DFT energy & centroid
    const specCols = 44;
    const bins = 24;
    const winSize = 128;
    const spectrogram: number[][] = [];
    const bandSums = new Array(8).fill(0);
    let peakBin = 4;
    let peakPower = 0;

    for (let c = 0; c < specCols; c++) {
      const offset = Math.min(
        Math.max(0, ch.length - winSize - 1),
        Math.floor((c / specCols) * ch.length)
      );
      const colBins: number[] = [];
      for (let b = 0; b < bins; b++) {
        const k = b + 1;
        let re = 0;
        let im = 0;
        for (let n = 0; n < winSize; n++) {
          const angle = (2 * Math.PI * k * n) / winSize;
          re += ch[offset + n] * Math.cos(angle);
          im -= ch[offset + n] * Math.sin(angle);
        }
        const mag = Math.sqrt(re * re + im * im) / winSize;
        if (mag > peakPower) {
          peakPower = mag;
          peakBin = k;
        }
        const normMag = Math.min(1, Math.log1p(mag * 45) / 2.2);
        colBins.push(normMag);
        bandSums[Math.min(7, Math.floor((b / bins) * 8))] += normMag;
      }
      spectrogram.push(colBins);
    }

    let peakFreqHz = Math.round((peakBin / winSize) * sr);
    let qualityScore = Math.min(1, Math.max(0, (snrDb + 5) / 35));

    try {
      const fd = new FormData();
      fd.append('file', file);
      const resp = !settings.localOnly && navigator.onLine && file.size <= MAX_UPLOAD_BYTES && !/\.m4a$/i.test(file.name)
        ? await fetch('/api/datasets/media-analyze', { method: 'POST', body: fd })
        : null;
      if (resp?.ok) {
        const b = await resp.json();
        if (typeof b.audio_snr_db === 'number') snrDb = b.audio_snr_db;
        if (typeof b.audio_quality === 'number') qualityScore = b.audio_quality;
        if (typeof b.f0_median_hz === 'number') peakFreqHz = Math.round(b.f0_median_hz);
      }
    } catch {
      // Browser DSP fallback
    }

    const challenges: string[] = [];
    if (snrDb < settings.noiseSnrMinDb) challenges.push('Low signal-to-noise ratio');
    if (durationSec < 0.25 || overallRms < 0.002) challenges.push('Low-SNR / Silent segment');
    if (events.length >= 4) challenges.push('Multiple sound peaks');
    if (clippedPct > 1.5) challenges.push('Microphone clipping');

    const status: OpenSetStatus = snrDb < settings.noiseSnrMinDb || overallRms < 0.002
      ? 'ENVIRONMENTAL_NOISE' : 'AMBIGUOUS';
    const predictedSpecies=status==='ENVIRONMENTAL_NOISE'?'Low signal':'Audio for review';
    const confidence=NaN, noveltyScore=NaN;
    const bandNorm = Math.sqrt(bandSums.reduce((s, v) => s + v * v, 0)) || 1;
    const embedding = bandSums.map((v) => Number((v / bandNorm).toFixed(4)));
    const umap = {
      x: Number(((embedding[0] + embedding[1] - embedding[5] - embedding[6]) * 4).toFixed(3)),
      y: Number(((embedding[2] + embedding[3] - embedding[4] - embedding[7]) * 4).toFixed(3)),
    };

    return {
      id: `AUD-${index + 1}-${Date.now().toString(36)}`,
      filename: file.name,
      url,
      durationSec: Number(durationSec.toFixed(2)),
      sampleRate: sr,
      snrDb,
      rmsDb,
      peakFreqHz,
      clippedPct,
      qualityScore: Number(qualityScore.toFixed(3)),
      predictedSpecies,
      confidence,
      noveltyScore,
      status,
      challenges,
      waveform,
      spectrogram,
      events,
      embedding,
      umap,
    };
  } finally {
    await actx.close();
  }
}

export async function analyzeImageFile(
  file: File,
  settings: PlatformSettings,
  index: number
): Promise<UploadedImageItem> {
  const previewUrl = URL.createObjectURL(file);
  const img = new Image();
  await new Promise<void>((res, rej) => {
    img.onload = () => res();
    img.onerror = () => rej(new Error(`Unable to decode image ${file.name}`));
    img.src = previewUrl;
  });

  const canvas = document.createElement('canvas');
  const maxDim = 224;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  canvas.width = Math.max(16, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(16, Math.round(img.naturalHeight * scale));
  const ctx = canvas.getContext('2d');

  let blurScore = 0;
  let brightness = 120;
  const hist = new Array(12).fill(0);

  if (ctx) {
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const nPx = canvas.width * canvas.height;
    const gray = new Float32Array(nPx);
    let bSum = 0;
    for (let i = 0; i < nPx; i++) {
      const r = data[i * 4];
      const g = data[i * 4 + 1];
      const b = data[i * 4 + 2];
      const gr = 0.299 * r + 0.587 * g + 0.114 * b;
      gray[i] = gr;
      bSum += gr;
      hist[Math.min(3, Math.floor((r / 256) * 4))]++;
      hist[4 + Math.min(3, Math.floor((g / 256) * 4))]++;
      hist[8 + Math.min(3, Math.floor((b / 256) * 4))]++;
    }
    brightness = bSum / Math.max(nPx, 1);

    let lapSum = 0;
    let lapSq = 0;
    let nLap = 0;
    for (let y = 1; y < canvas.height - 1; y++) {
      for (let x = 1; x < canvas.width - 1; x++) {
        const idx = y * canvas.width + x;
        const l =
          gray[idx - 1] +
          gray[idx + 1] +
          gray[idx - canvas.width] +
          gray[idx + canvas.width] -
          4 * gray[idx];
        lapSum += l;
        lapSq += l * l;
        nLap++;
      }
    }
    const meanL = lapSum / Math.max(nLap, 1);
    blurScore = lapSq / Math.max(nLap, 1) - meanL * meanL;
  }

  let qualityScore = Math.min(
    1,
    0.65 * Math.min(1, blurScore / 300) + 0.35 * (1 - Math.abs(brightness - 127) / 127)
  );
  let detectorAvailable = false;
  let bboxes: UploadedImageItem['bboxes'] = [];

  try {
    const fd = new FormData();
    fd.append('file', file);
    const resp = !settings.localOnly && navigator.onLine && file.size <= MAX_UPLOAD_BYTES
      ? await fetch('/api/datasets/media-analyze', { method: 'POST', body: fd })
      : null;
    if (resp?.ok) {
      const b = await resp.json();
      if (typeof b.image_blur_score === 'number') blurScore = b.image_blur_score;
      if (typeof b.image_quality === 'number') qualityScore = b.image_quality;
      detectorAvailable = b.yolo_available === true;
      if (Array.isArray(b.bboxes)) bboxes = b.bboxes;
    }
  } catch {
    // Offline image QA
  }

  const challenges: string[] = [];
  if (blurScore < 45) challenges.push('Blur / motion smear');
  if (brightness < 35) challenges.push('Low-light / darkness');
  if (brightness > 225) challenges.push('Overexposed IR flash');
  if (!detectorAvailable) challenges.push('Image quality only — object detection unavailable');
  else if (bboxes.length === 0) challenges.push('No YOLO animal box detected / Occlusion check');

  let status: OpenSetStatus;
  let predictedSpecies: string;
  let confidence: number;
  let noveltyScore: number;

  if (blurScore < 30 || brightness < 20) {
    status = 'ENVIRONMENTAL_NOISE';
    predictedSpecies = 'LOW_QUALITY_FRAME';
    confidence = Number(qualityScore.toFixed(3));
    noveltyScore = NaN;
  } else if (bboxes.length > 0) {
    const best = bboxes.reduce((a, b) => (b.conf > a.conf ? b : a));
    confidence = best.conf;
    noveltyScore = Number((1 - best.conf).toFixed(3));
    predictedSpecies = best.label;
    status =
      noveltyScore >= settings.unknownNoveltyThreshold
        ? 'UNKNOWN_CANDIDATE'
        : confidence >= settings.knownConfidenceThreshold
          ? 'KNOWN_SPECIES'
          : 'AMBIGUOUS';
  } else {
    confidence=NaN;
    noveltyScore=NaN;
    status='AMBIGUOUS';
    predictedSpecies='Frame for review';
  }

  const hNorm = Math.sqrt(hist.reduce((s, v) => s + v * v, 0)) || 1;
  const featureVec = hist.map((v) => Number((v / hNorm).toFixed(4)));
  const umap = {
    x: Number(((featureVec[0] + featureVec[4] - featureVec[8] - featureVec[11]) * 4).toFixed(3)),
    y: Number(((featureVec[2] + featureVec[6] - featureVec[1] - featureVec[9]) * 4).toFixed(3)),
  };

  return {
    id: `IMG-${index + 1}-${Date.now().toString(36)}`,
    filename: file.name,
    previewUrl,
    width: img.naturalWidth,
    height: img.naturalHeight,
    blurScore: Number(blurScore.toFixed(1)),
    brightness: Number(brightness.toFixed(1)),
    qualityScore: Number(qualityScore.toFixed(3)),
    predictedSpecies,
    confidence,
    noveltyScore,
    status,
    challenges,
    bboxes,
    featureVec,
    umap,
  };
}

export async function analyzeUploadedFiles(
  files: File[],
  datasetName: string,
  budgetLimit: number,
  localOnly=false
): Promise<AnalyzedPlatformDataset> {
  const byBase = new Map<string, File>();
  for (const f of files) {
    const base = (f.name.split(/[/\\]/).pop() ?? f.name).toLowerCase();
    if (base.endsWith('.csv') || base.endsWith('.json')) {
      byBase.set(base, f);
    }
  }

  const detectedFiles = Array.from(byBase.keys()).sort();
  if (detectedFiles.length === 0) {
    throw new PlatformValidationError(
      'No CSV or JSON files found. Upload a dataset folder, unified manifest CSV, or evaluation JSON.',
      [],
      RAW_REQUIRED,
      {}
    );
  }

  const textMap = new Map<string, string>();
  const columnsDetected: Record<string, string[]> = {};
  await Promise.all(
    Array.from(byBase.entries()).map(async ([name, f]) => {
      const txt = await f.text();
      textMap.set(name, txt);
      if (name.endsWith('.csv')) {
        columnsDetected[name] = splitCsv(txt)[0] ?? [];
      } else {
        try {
          const parsed = JSON.parse(txt);
          columnsDetected[name] = Object.keys(parsed);
        } catch {
          columnsDetected[name] = [];
        }
      }
    })
  );

  // Check JSON evaluation upload first (e.g. evaluation_report.json / all_metrics_report.json)
  const jsonFile = detectedFiles.find((n) => n.endsWith('.json'));
  if (jsonFile && detectedFiles.length === 1) {
    return analyzeEvaluationJson(datasetName, jsonFile, textMap.get(jsonFile)!, columnsDetected);
  }

  const hasAllRaw = RAW_REQUIRED.every((req) => byBase.has(req));
  if (hasAllRaw) {
    try {
      const fd = new FormData();
      fd.append('dataset_name', datasetName || 'uploaded-dataset');
      fd.append('budget_limit', String(budgetLimit));
      let bytes = 0;
      for (const name of [...RAW_REQUIRED, 'reference_occupancy.csv']) {
        const file = byBase.get(name);
        if (!file) continue;
        bytes += file.size;
        fd.append('files', file, name);
      }
      if (localOnly || !navigator.onLine || bytes > MAX_UPLOAD_BYTES) {
        return analyzeRawBundleOffline(datasetName, budgetLimit, textMap, detectedFiles, columnsDetected);
      }
      const resp = await fetch('/api/datasets/solve', { method: 'POST', body: fd });
      if (resp.status === 400 || resp.status === 422) {
        const body = await resp.json();
        throw new PlatformValidationError(typeof body.detail==='string' ? body.detail : 'Check the CSV fields and labels.',detectedFiles,[],columnsDetected);
      }
      if (resp.ok) {
        const data = await resp.json();
        if (
          data?.validationReport &&
          Array.isArray(data?.speciesBreakdown) &&
          Array.isArray(data?.challenges) &&
          (!data.validationReport.hasReferenceLabels || data.evaluationBundle)
        ) {
          return adaptBackendResponse(data, datasetName, textMap, columnsDetected);
        }
      }
    } catch (err) {
      if(err instanceof PlatformValidationError) throw err;
      // Offline browser solver fallback
    }
    return analyzeRawBundleOffline(datasetName, budgetLimit, textMap, detectedFiles, columnsDetected);
  }

  for (const [name, txt] of textMap.entries()) {
    if (!name.endsWith('.csv')) continue;
    const hdr = (columnsDetected[name] ?? []).map((h) => h.toLowerCase());
    if (hdr.includes('species_label') && (hdr.includes('observation_id') || hdr.includes('habitat'))) {
      return analyzeUnifiedManifestCsv(datasetName, txt, detectedFiles, columnsDetected);
    }
  }

  if (
    byBase.has('audit_site_plan.csv') ||
    byBase.has('ecological_trends.csv') ||
    byBase.has('occupancy_predictions.csv')
  ) {
    return analyzeGeneratedResultCsvs(datasetName, budgetLimit, textMap, detectedFiles, columnsDetected);
  }

  const missing = RAW_REQUIRED.filter((r) => !byBase.has(r));
  throw new PlatformValidationError(
    `Missing required dataset files: ${missing.join(', ')}`,
    detectedFiles,
    missing,
    columnsDetected
  );
}

export function adaptBackendResponse(
  data: any,
  datasetName: string,
  textMap: Map<string, string>,
  columnsDetected: Record<string, string[]>
): AnalyzedPlatformDataset {
  const sitesParsed = parseRecords(textMap.get('sites.csv')!);
  const speciesRows: SpeciesSummaryItem[] = data.speciesBreakdown;
  const auditSites: AuditSiteItem[] = data.auditSites ?? [];
  const latCol = sitesParsed.headers.find((h) => ['lat', 'latitude'].includes(h.toLowerCase()));
  const lonCol = sitesParsed.headers.find((h) => ['lon', 'lng', 'longitude'].includes(h.toLowerCase()));
  const hasCoords = Boolean(latCol && lonCol);
  const evalB = data.evaluationBundle ? {
    ...data.evaluationBundle,
    unknownRecall: null,
    unknownFpr: null,
    lastEvaluatedAt: data.evaluationBundle.lastEvaluatedAt??'',
    modalityComparison: [],
    lossCurve: [],
    clusterStability: [],
  } : null;
  // A survey report has no media embeddings. Only media uploads supply those.
  return {
    slug: data.slug ?? datasetName,
    pairs: data.pairs, cleaning: data.cleaning, officialInputs: data.officialInputs,
    computation: data.computation, planMethod: data.summary.audit.method,
    datasetName: data.datasetName ?? datasetName,
    uploadedAt: new Date().toLocaleTimeString(),
    executionMode: 'python-backend',
    trainingSource: data.trainingSource,
    validationReport: {
      status: 'Accepted',
      datasetFormat: 'raw_mission_bundle',
      filesDetected: data.validationReport.filesDetected,
      columnsDetected,
      totalRows: data.summary.dataset.totalObservations,
      hasReferenceLabels: data.validationReport.hasReferenceLabels,
      calLabelRows: data.validationReport.calLabelRows,
      blindRows: data.validationReport.blindRows,
      zeroActiveSurveys: data.validationReport.zeroActiveSurveys,
      unstrippedWaveKeysFixed: data.validationReport.unstrippedWaveKeysFixed,
      duplicateHabitatRowsMerged: data.validationReport.duplicateHabitatRowsMerged,
      spatialLeakageCheck: data.validationReport.spatialLeakageCheck,
      issues: [],
    },
    summary: {
      totalObservations: data.summary.dataset.totalObservations,
      knownSpeciesIdentified: speciesRows.length,
      unknownPatternsCount: 0,
      audioRecordingsProcessed: 0,
      cameraTrapImagesAnalyzed: 0,
      modelConfidence: data.summary.validation.accuracy,
      overallModelConfidence: data.summary.validation.accuracy,
      sitesCount: data.summary.dataset.sites,
      speciesCount: data.summary.dataset.species,
      wavesCount: data.summary.dataset.waves,
      genuineLosses: data.summary.trends.GENUINE_LOSS,
      genuineGains: data.summary.trends.GENUINE_GAIN,
      budgetLimit: data.summary.audit.budgetLimit,
      budgetUsed: data.summary.audit.budgetUsed,
      sitesSelected: data.summary.audit.sitesSelected,
      regions: data.summary.audit.regions,
    } as any,
    leaderboard: data.leaderboard,
    evaluationBundle: evalB,
    speciesBreakdown: speciesRows,
    challenges: data.challenges,
    waveDiagnostics: data.waveDiagnostics ?? [],
    recentDiscoveries: [],
    unknownClusters: [],
    umapPoints: [],
    fusionRecords: [],
    hasRealCoordinates: hasCoords,
    mapObservations: [],
    auditSites,
    investigationItems: [],
  };
}

function analyzeRawBundleOffline(
  datasetName: string,
  budgetLimit: number,
  textMap: Map<string, string>,
  detectedFiles: string[],
  columnsDetected: Record<string, string[]>
): AnalyzedPlatformDataset {
  const sitesParsed = parseRecords(textMap.get('sites.csv')!);
  const speciesParsed = parseRecords(textMap.get('species.csv')!);
  const surveysParsed = parseRecords(textMap.get('surveys.csv')!);
  const detParsed = parseRecords(textMap.get('detector_outputs.csv')!);
  const habParsed = parseRecords(textMap.get('habitat_by_wave.csv')!);
  const refParsed = textMap.has('reference_occupancy.csv')
    ? parseRecords(textMap.get('reference_occupancy.csv')!)
    : null;

  let unstrippedKeys = 0;
  let dupHab = 0;
  const habSeen = new Set<string>();
  const habMap = new Map<string, { canopy: number; frag: number; dist: number; water: number }>();
  const waveSet = new Set<string>();

  for (const r of habParsed.rows) {
    const rawW = r.wave ?? '';
    const w = rawW.trim().toUpperCase();
    if (rawW !== w) unstrippedKeys++;
    const sid = (r.site_id ?? '').trim().toUpperCase();
    const key = `${sid}|${w}`;
    if (habSeen.has(key)){dupHab++;continue;}
    habSeen.add(key);
    waveSet.add(w);
    habMap.set(key, {
      canopy: num(r.canopy_fraction, 0.5),
      frag: num(r.fragmentation, 0.3),
      dist: num(r.disturbance_index, 0.2),
      water: num(r.water_availability, 0.5),
    });
  }

  const speciesList = speciesParsed.rows.map((r) => ({
    species_id: (r.species_id ?? '').trim().toUpperCase(),
    guild: (r.guild ?? 'surveyed_species').trim().toLowerCase(),
    audio_suitability: num(r.audio_suitability, 0.5),
    camera_suitability: num(r.camera_suitability, 0.5),
    conservation_weight: Math.max(1, Math.round(num(r.conservation_weight, 1))),
  }));
  const speciesById = new Map(speciesList.map((s) => [s.species_id, s]));

  interface NormSurvey {
    survey_id: string;
    site_id: string;
    wave: string;
    modality: string;
    valid: number;
    effort: number;
    envQuality: number;
    rain: number;
    noise: number;
    obs: number;
  }
  const surveyById = new Map<string, NormSurvey>();
  let zeroActive = 0;
  let highInterference = 0;

  for (const r of surveysParsed.rows) {
    const rawW = r.wave ?? '';
    const w = rawW.trim().toUpperCase();
    if (rawW !== w) unstrippedKeys++;
    waveSet.add(w);
    const sid=(r.survey_id??'').trim().toUpperCase();
    if (surveyById.has(sid)) continue;
    const active = num(r.active_minutes, 0);
    const sched = Math.max(1, num(r.scheduled_minutes, 60));
    const rain = num(r.rain_index, 0);
    const noise = num(r.noise_index, 0);
    const obs = num(r.obstruction_index, 0);
    const valid = active > 0 ? 1 : 0;
    if (!valid) zeroActive++;
    if (rain >= 0.5 || noise >= 0.5 || obs >= 0.5) highInterference++;
    const effort = Math.min(1, Math.max(0, active / sched));
    const envQuality = Math.max(0.05, 1 - 0.35 * noise - 0.35 * obs - 0.3 * rain);
    const sv: NormSurvey = {
      survey_id: (r.survey_id ?? '').trim().toUpperCase(),
      site_id: (r.site_id ?? '').trim().toUpperCase(),
      wave: w,
      modality: (r.modality ?? '').trim().toLowerCase(),
      valid,
      effort,
      envQuality,
      rain,
      noise,
      obs,
    };
    surveyById.set(sv.survey_id, sv);
  }

  const calMap = new Map<string, number>();
  const siteSplits=new Map(sitesParsed.rows.map(r=>[r.site_id?.trim().toUpperCase(),r.split?.trim().toUpperCase()]));
  if (refParsed) {
    for (const r of refParsed.rows) {
      const k = `${(r.site_id ?? '').trim().toUpperCase()}|${(r.species_id ?? '').trim().toUpperCase()}|${(r.wave ?? '').trim().toUpperCase()}`;
      const id=k.split('|')[0];
      if ((siteSplits.has(id)&&siteSplits.get(id)!==undefined&&siteSplits.get(id)!=='CAL') ||
          (r.split!==undefined&&r.split.trim().toUpperCase()!=='CAL')) continue;
      if (/^SITE-\d{3}$/.test(id) && Number(id.slice(5))>=1 && Number(id.slice(5))<=120 && !calSites.includes(id)) continue;
      const occ = detBool(r.occupied);
      if (occ !== null) calMap.set(k, occ);
    }
  }

  interface AggCell {
    wSum: number;
    detW: number;
    detWSum: number;
    scoreWSum: number;
    maxScore: number;
    rawDetAny: number;
    audioScoreSum: number;
    audioW: number;
    camScoreSum: number;
    camW: number;
  }
  const aggMap = new Map<string, AggCell>();
  const uniqueVisits=new Set<string>();
  for (const r of detParsed.rows) {
    const svId = (r.survey_id ?? '').trim().toUpperCase();
    const spId = (r.species_id ?? '').trim().toUpperCase();
    if (uniqueVisits.has(svId+'|'+spId)) continue;
    uniqueVisits.add(svId+'|'+spId);
    const sv = surveyById.get(svId);
    const sp = speciesById.get(spId);
    if (!sv || !sp) continue;
    const modSuit = sv.modality === 'audio' ? sp.audio_suitability : sp.camera_suitability;
    const w = sv.valid * sv.effort * sv.envQuality * modSuit;
    const det = detBool(r.reported_detection);
    const score = optNum(r.model_score);
    const key = `${sv.site_id}|${spId}|${sv.wave}`;
    const cell = aggMap.get(key) ?? {
      wSum: 0,
      detW: 0,
      detWSum: 0,
      scoreWSum: 0,
      maxScore: 0,
      rawDetAny: 0,
      audioScoreSum: 0,
      audioW: 0,
      camScoreSum: 0,
      camW: 0,
    };
    cell.wSum += w;
    if (sv.valid && det !== null) {
      cell.detW += w;
      cell.detWSum += w * det;
      if (det > 0) cell.rawDetAny = 1;
    }
    if (sv.valid && score!==null && score>=0 && score<=1) {
      cell.scoreWSum += w * score;
      if (score > cell.maxScore) cell.maxScore = score;
      if (sv.modality === 'audio') {
        cell.audioScoreSum += w * score;
        cell.audioW += w;
      } else {
        cell.camScoreSum += w * score;
        cell.camW += w;
      }
    }
    aggMap.set(key, cell);
  }

  const waves = Array.from(waveSet).sort();
  const latCol = sitesParsed.headers.find((h) => ['lat', 'latitude'].includes(h.toLowerCase()));
  const lonCol = sitesParsed.headers.find((h) => ['lon', 'lng', 'longitude'].includes(h.toLowerCase()));
  const hasCoords = Boolean(latCol && lonCol);

  const sites = sitesParsed.rows.map((r) => ({
    site_id: (r.site_id ?? '').trim().toUpperCase(),
    region: normRegion(r.region),
    elevation_m: num(r.elevation_m, 1000),
    initial_canopy: num(r.initial_canopy, 0.5),
    initial_isolation: num(r.initial_isolation, 0.3),
    audit_cost: Math.max(1, Math.round(num(r.audit_cost, 1))),
    lat: latCol ? optNum(r[latCol]) : null,
    lon: lonCol ? optNum(r[lonCol]) : null,
  }));

  interface GridObs {
    site_id: string;
    region: 'NORTH' | 'CENTRAL' | 'SOUTH';
    species_id: string;
    wave: string;
    features: number[];
    rawDet: number;
    obsWeight: number;
    occProb: number;
    uncertainty: number;
    calOcc: number | null;
    audioScore: number | null;
    camScore: number | null;
    canopy: number;
  }

  if (!waves.length || sites.length*speciesList.length*waves.length>45000 || new Set(sites.map(s=>s.site_id)).size!==sites.length ||
      sitesParsed.rows.some(r=>!['NORTH','SOUTH','CENTRAL'].includes(r.region?.trim().toUpperCase())||!Number.isInteger(Number(r.audit_cost))||Number(r.audit_cost)<=0))
    throw new PlatformValidationError('Check site IDs, regions, integer costs and grid size.',detectedFiles,[],columnsDetected);
  const gridObs: GridObs[] = [];
  for (const st of sites) {
    for (const sp of speciesList) {
      for (const w of waves) {
        const key = `${st.site_id}|${sp.species_id}|${w}`;
        const cell = aggMap.get(key);
        const hab = habMap.get(`${st.site_id}|${w}`);
        const wSum = cell?.wSum ?? 0;
        const detRate = cell?.detW ? cell.detWSum / cell.detW : 0;
        const mScore = cell && cell.audioW+cell.camW>0 ? cell.scoreWSum/(cell.audioW+cell.camW) : 0;
        const maxScore = cell?.maxScore ?? 0;
        const canopy = hab?.canopy ?? st.initial_canopy;
        gridObs.push({
          site_id: st.site_id,
          region: st.region,
          species_id: sp.species_id,
          wave: w,
          features: [
            1,
            detRate,
            mScore,
            maxScore,
            Math.min(1, wSum / 3),
            canopy,
            hab?.frag ?? 0.3,
            hab?.dist ?? 0.2,
            st.elevation_m / 2500,
          ],
          rawDet: cell?.rawDetAny ?? 0,
          obsWeight: wSum,
          occProb: 0,
          uncertainty: 0,
          calOcc: calMap.has(key) ? calMap.get(key)! : null,
          audioScore: cell && cell.audioW > 0 ? cell.audioScoreSum / cell.audioW : null,
          camScore: cell && cell.camW > 0 ? cell.camScoreSum / cell.camW : null,
          canopy,
        });
      }
    }
  }

  const calObs = gridObs.filter((o) => o.calOcc !== null);
  const hasCal = calObs.length >= 40 && new Set(calObs.map(o=>o.site_id)).size>=2 && new Set(calObs.map((o) => o.calOcc)).size >= 2;
  let leaderboard: ModelLeaderboardRow[];
  let evaluationBundle: EvaluationBundle | null = null;

  if (hasCal) {
    const tStart = performance.now();
    const uniqueSites = Array.from(new Set(calObs.map((o) => o.site_id))).sort();
    const foldMap = new Map<string, number>();
    uniqueSites.forEach((s, i) => foldMap.set(s, i % 5));
    const oofPreds: number[] = [];
    const oofTrue: number[] = [];
    const foldLosses: Array<{ step: string; trainLoss: number; valLoss: number }> = [];

    for (let f = 0; f < 5; f++) {
      const tr = calObs.filter((o) => foldMap.get(o.site_id) !== f);
      const va = calObs.filter((o) => foldMap.get(o.site_id) === f);
      if (!tr.length || !va.length) continue;
      const wVec = fitLogistic(
        tr.map((o) => o.features),
        tr.map((o) => o.calOcc!)
      );
      foldLosses.push({
        step: `Fold ${f + 1}`,
        trainLoss: Number(logLoss(tr.map((o) => o.features), tr.map((o) => o.calOcc!), wVec).toFixed(4)),
        valLoss: Number(logLoss(va.map((o) => o.features), va.map((o) => o.calOcc!), wVec).toFixed(4)),
      });
      for (const o of va) {
        let z = 0;
        for (let j = 0; j < wVec.length; j++) z += wVec[j] * o.features[j];
        o.occProb=sigmoid(z);
        oofPreds.push(o.occProb);
        oofTrue.push(o.calOcc!);
      }
    }

    const finalW = fitLogistic(
      calObs.map((o) => o.features),
      calObs.map((o) => o.calOcc!)
    );
    for (const o of gridObs) {
      let z = 0;
      for (let j = 0; j < finalW.length; j++) z += finalW[j] * o.features[j];
      if(o.calOcc===null) o.occProb = sigmoid(z);
      o.uncertainty = 4 * o.occProb * (1 - o.occProb);
    }
    const latency = performance.now() - tStart;

    evaluationBundle = buildEvaluationBundleFromOOF(
      oofTrue,
      oofPreds,
      datasetName,
      'LogisticRegression (Normalized 5-Fold GroupKFold)',
      latency,
      foldLosses,
      [
        { modality: 'Audio-weighted Species', auroc: null, macroF1: null, brier: null, samples: calObs.length },
        { modality: 'Camera-weighted Species', auroc: null, macroF1: null, brier: null, samples: calObs.length },
        {
          modality: 'Multimodal Logistic Fusion',
          auroc: Number(computeAuroc(oofTrue, oofPreds).toFixed(4)),
          macroF1: null,
          brier: null,
          samples: calObs.length,
        },
      ],
      []
    );
    // Fill exact F1/brier on the fusion row
    evaluationBundle.modalityComparison[2].macroF1 = evaluationBundle.macro_f1;
    evaluationBundle.modalityComparison[2].brier = evaluationBundle.brier;

    leaderboard = [
      {
        model: 'LogisticRegression (Normalized In-Browser 5-Fold GroupKFold)',
        auroc: evaluationBundle.auroc,
        accuracy: evaluationBundle.accuracy,
        macro_f1: evaluationBundle.macro_f1,
        brier: evaluationBundle.brier,
        notes: 'Browser logistic regression fitted on uploaded CAL labels. Complete sites are held out in validation.',
      },
    ];
  } else {
    for (const o of gridObs) {
      const mScore = o.features[2];
      const eff = o.features[4];
      o.occProb = Math.min(0.98, Math.max(0.02, 0.55 * mScore + 0.3 * o.rawDet + 0.15 * eff));
      o.uncertainty = 4 * o.occProb * (1 - o.occProb);
    }
    leaderboard = [
      {
        model: 'Bias-Weighted Inference (No Ground-Truth CAL Labels)',
        auroc: null,
        accuracy: null,
        macro_f1: null,
        brier: null,
        notes: 'Upload reference_occupancy.csv to compute 5-fold GroupKFold metrics & ROC/ECE curves.',
      },
    ];
  }

  const wFirst = waves[0];
  const wLast = waves[waves.length - 1];
  const byKey = new Map(gridObs.map((o) => [`${o.site_id}|${o.species_id}|${o.wave}`, o]));
  let losses = 0;
  let gains = 0;
  const pairs:SurveyPair[]=[];

  const siteScores = new Map<string, number>();
  const siteLosses = new Map<string, string[]>();
  const siteGains = new Map<string, string[]>();
  const spStats = new Map<string, { loss: number; gain: number; ghost: number; stable: number }>();

  for (const st of sites) {
    for (const sp of speciesList) {
      const o0 = byKey.get(`${st.site_id}|${sp.species_id}|${wFirst}`);
      const o1 = byKey.get(`${st.site_id}|${sp.species_id}|${wLast}`);
      if (!o0 || !o1) continue;
      let trend: SurveyPair['trend']='other';
      const observed=(o:GridObs)=>aggMap.get(o.site_id+'|'+o.species_id+'|'+o.wave)?.detW ? o.rawDet : null;
      const cur = spStats.get(sp.species_id) ?? { loss: 0, gain: 0, ghost: 0, stable: 0 };
      let isLoss = false;
      let isGhost = false;
      if (o0.occProb>=.65 && o1.occProb<=.35) {
        trend='loss';
        losses++;
        cur.loss++;
        isLoss = true;
        siteLosses.set(st.site_id, [...(siteLosses.get(st.site_id) ?? []), sp.species_id]);
      } else if (observed(o0)===1 && observed(o1)===0 && o1.occProb>=.60) {
        trend='ghost';
        cur.ghost++;
        isGhost = true;
      } else if (o0.occProb<=.35 && o1.occProb>=.65) {
        trend='gain';
        gains++;
        cur.gain++;
        siteGains.set(st.site_id, [...(siteGains.get(st.site_id) ?? []), sp.species_id]);
      } else {
        cur.stable++;
      }
      pairs.push({site:st.site_id,species:sp.species_id,region:st.region,trend,split:!hasCal?'UNLABELLED':o0.calOcc===null?'BLIND':'CAL',
        values:waves.map(w=>{
          const o=byKey.get(st.site_id+'|'+sp.species_id+'|'+w)!;
          return [o.occProb,o.uncertainty,observed(o),o.obsWeight];
        })});
      spStats.set(sp.species_id, cur);
      const add = sp.conservation_weight * (o1.uncertainty + (isLoss ? 1 : 0) + (isGhost ? 0.8 : 0));
      siteScores.set(st.site_id, (siteScores.get(st.site_id) ?? 0) + add);
    }
  }

  const cands = sites.map((s) => {
    const score = siteScores.get(s.site_id) ?? 0;
    return { ...s, priority_score: score, value_per_cost: Number((score / Math.max(1, s.audit_cost)).toFixed(2)) };
  });
  const best=optimize(cands,budgetLimit);
  if(!best)throw new PlatformValidationError('Cannot fund two sites per region. Check the budget and site costs.',detectedFiles,[],columnsDetected);
  const selectedIds=new Set(best.ids);
  const usedBudget=best.cost;
  cands.sort(
    (a, b) => Number(selectedIds.has(b.site_id)) - Number(selectedIds.has(a.site_id)) || b.priority_score - a.priority_score
  );

  const auditSites: AuditSiteItem[] = cands.map((c, idx) => {
    const lArr = siteLosses.get(c.site_id);
    const gArr = siteGains.get(c.site_id);
    const sel = selectedIds.has(c.site_id);
    return {
      rank: idx + 1,
      site_id: c.site_id,
      region: c.region,
      elevation_m: Math.round(c.elevation_m),
      audit_cost: c.audit_cost,
      priority_score: c.priority_score,
      value_per_cost: c.value_per_cost,
      selected_for_audit: sel,
      reason: lArr?.length
        ? `${lArr.length} potential local losses (${lArr.sort().join(', ')})`
        : gArr?.length
          ? `Potential recovery (${gArr.sort().join(', ')}) + uncertainty`
          : sel
            ? idx < 5
              ? 'High value/cost priority & regional coverage'
              : 'Budget-optimal uncertainty reduction'
            : 'Deferred (cost/value ratio below cutoff)',
    };
  });

  const regCounts: Record<'SOUTH' | 'NORTH' | 'CENTRAL', number> = { SOUTH: 0, NORTH: 0, CENTRAL: 0 };
  for (const a of auditSites) {
    if (a.selected_for_audit) regCounts[a.region]++;
  }

  const speciesBreakdown: SpeciesSummaryItem[] = speciesList
    .map((sp) => {
      const obs = gridObs.filter((o) => o.species_id === sp.species_id);
      const t = spStats.get(sp.species_id) ?? { loss: 0, gain: 0, ghost: 0, stable: 0 };
      const dom: SpeciesSummaryItem['dominantModality'] =
        Math.abs(sp.audio_suitability - sp.camera_suitability) < 0.15
          ? 'Multimodal'
          : sp.audio_suitability > sp.camera_suitability
            ? 'Audio'
            : 'Camera';
      const rawDet = obs.reduce((s, o) => s + o.rawDet, 0);
      return {
        species_id: sp.species_id,
        guild: sp.guild.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        conservation_weight: sp.conservation_weight,
        audio_suitability: Number(sp.audio_suitability.toFixed(3)),
        camera_suitability: Number(sp.camera_suitability.toFixed(3)),
        dominantModality: dom,
        rawDetections: rawDet,
        rawDetectionRate: Number((rawDet / Math.max(obs.length, 1)).toFixed(4)),
        meanOccProb: Number((obs.reduce((s, o) => s + o.occProb, 0) / Math.max(obs.length, 1)).toFixed(4)),
        meanUncertainty: Number((obs.reduce((s, o) => s + o.uncertainty, 0) / Math.max(obs.length, 1)).toFixed(4)),
        genuineLosses: t.loss,
        genuineGains: t.gain,
        ghostDrops: t.ghost,
        stableCount: t.stable,
      };
    })
    .sort((a, b) => b.genuineLosses - a.genuineLosses || b.conservation_weight - a.conservation_weight);

  const allSurveys = Array.from(surveyById.values());
  const totS = Math.max(allSurveys.length, 1);
  const waveDiagnostics: WaveDiagnosticItem[] = waves.map((w) => {
    const sw = allSurveys.filter((x) => x.wave === w);
    const dw = gridObs.filter((x) => x.wave === w);
    return {
      wave: w,
      surveys: sw.length,
      zeroActiveSurveys: sw.filter((x) => !x.valid).length,
      meanRain: Number((sw.reduce((a, b) => a + b.rain, 0) / Math.max(sw.length, 1)).toFixed(3)),
      meanNoise: Number((sw.reduce((a, b) => a + b.noise, 0) / Math.max(sw.length, 1)).toFixed(3)),
      meanObstruction: Number((sw.reduce((a, b) => a + b.obs, 0) / Math.max(sw.length, 1)).toFixed(3)),
      rawDetRate: Number((dw.reduce((a, b) => a + b.rawDet, 0) / Math.max(dw.length, 1)).toFixed(4)),
      meanOccProb: Number((dw.reduce((a, b) => a + b.occProb, 0) / Math.max(dw.length, 1)).toFixed(4)),
      meanUncertainty: Number((dw.reduce((a, b) => a + b.uncertainty, 0) / Math.max(dw.length, 1)).toFixed(4)),
    };
  });

  const challenges: DatasetChallengeItem[] = [
    {
      id: 'silent_sensors',
      title: 'Zero-Minute & Silent Surveys',
      severity: zeroActive / totS > 0.08 ? 'HIGH' : 'MEDIUM',
      metric: `${zeroActive} / ${allSurveys.length} surveys (${((zeroActive / totS) * 100).toFixed(1)}%)`,
      summary: 'Dead or zero-active-minute sensors look like wildlife absence in naive counts.',
      mitigation: 'Masks active_minutes <= 0 before modeling weighted occupancy.',
    },
    {
      id: 'weather_noise',
      title: 'Rain, Acoustic Noise & Canopy Obstruction',
      severity: highInterference / totS > 0.35 ? 'HIGH' : 'MEDIUM',
      metric: `${highInterference} high-interference sessions`,
      summary: 'Elevated weather, wind noise, or foliage occlusion depresses raw detector outputs.',
      mitigation: 'Environmental quality weights dampen degraded observations.',
    },
    {
      id: 'blind_transects',
      title: 'Blind Unlabelled Transects',
      severity: !hasCal || (gridObs.length - calObs.length) / Math.max(gridObs.length, 1) > 0.5 ? 'HIGH' : 'MEDIUM',
      metric: `${(gridObs.length - calObs.length).toLocaleString()} blind rows`,
      summary: 'Remote unlabelled observations require leakage-free site-grouped validation.',
      mitigation: '5-fold GroupKFold by site_id prevents spatial overfitting.',
    },
    {
      id: 'key_hygiene',
      title: 'Whitespace/Casing Key Drift & Duplicate Waves',
      severity: unstrippedKeys > 0 || dupHab > 0 ? 'MEDIUM' : 'LOW',
      metric: `${unstrippedKeys} key fixes · ${dupHab} duplicates merged`,
      summary: 'Unstripped spaces, lowercase waves, and duplicate entries fracture naive joins.',
      mitigation: 'Key normalization & deduplication applied prior to model training.',
    },
  ];

  return {
    pairs, planMethod:'Exact dynamic programming',
    slug: datasetName.toLowerCase().replace(/[^a-z0-9_-]+/g, '-'),
    datasetName: datasetName || 'Uploaded Mission Dataset',
    uploadedAt: new Date().toLocaleTimeString(),
    executionMode: 'offline-browser',
    trainingSource: leaderboard[0].notes ?? '',
    validationReport: {
      status: 'Accepted',
      datasetFormat: 'raw_mission_bundle',
      filesDetected: detectedFiles,
      columnsDetected,
      totalRows: gridObs.length,
      hasReferenceLabels: hasCal,
      calLabelRows: calObs.length,
      blindRows: gridObs.length - calObs.length,
      zeroActiveSurveys: zeroActive,
      unstrippedWaveKeysFixed: unstrippedKeys,
      duplicateHabitatRowsMerged: dupHab,
      spatialLeakageCheck: '5-Fold GroupKFold by site_id verified',
      issues: [],
    },
    summary: {
      totalObservations: gridObs.length,
      knownSpeciesIdentified: speciesList.length,
      unknownPatternsCount: 0,
      audioRecordingsProcessed: 0,
      cameraTrapImagesAnalyzed: 0,
      overallModelConfidence: leaderboard[0].accuracy,
      sitesCount: sites.length,
      speciesCount: speciesList.length,
      wavesCount: waves.length,
      genuineLosses: losses,
      genuineGains: gains,
      budgetLimit,
      budgetUsed: usedBudget,
      sitesSelected: selectedIds.size,
      regions: regCounts,
    },
    leaderboard,
    evaluationBundle,
    speciesBreakdown,
    challenges,
    waveDiagnostics,
    recentDiscoveries: [
      {
        id: 'top-site',
        title: `Priority Site ${auditSites[0]?.site_id ?? 'N/A'}`,
        detail: auditSites[0]?.reason ?? 'Analyzed from uploaded CSVs',
        severity: 'terracotta',
        timestamp: 'Upload Summary',
      },
      ...challenges.slice(0, 3).map((c) => ({
        id: c.id,
        title: c.title,
        detail: c.metric,
        severity: (c.severity === 'HIGH' ? 'ochre' : 'sage') as 'ochre' | 'sage',
        timestamp: 'Challenge Audit',
      })),
    ],
    unknownClusters: [],
    umapPoints: [],
    fusionRecords: [],
    hasRealCoordinates: hasCoords,
    mapObservations: [],
    auditSites,
    investigationItems: [],
  };
}

function analyzeUnifiedManifestCsv(
  datasetName: string,
  csvText: string,
  detectedFiles: string[],
  columnsDetected: Record<string, string[]>
): AnalyzedPlatformDataset {
  const { headers, rows } = parseRecords(csvText);
  const latCol = headers.find((h) => ['lat', 'latitude'].includes(h.toLowerCase()));
  const lonCol = headers.find((h) => ['lon', 'lng', 'longitude'].includes(h.toLowerCase()));
  const hasCoords = Boolean(latCol && lonCol);

  const spMap = new Map<string, { n: number; aud: number; img: number }>();
  let unknownCnt = 0;
  let dupCnt = 0;
  let lowSnr = 0;
  let blurry = 0;
  let missingMod = 0;

  rows.forEach(r => {
    const sp = (r.species_label || 'UNKNOWN').trim();
    const isUnk = sp.toUpperCase() === 'UNKNOWN';
    if (isUnk) unknownCnt++;
    if (String(r.is_duplicate).toLowerCase() === 'true') dupCnt++;
    const hasAud = String(r.has_audio).toLowerCase() === 'true';
    const hasImg = String(r.has_image).toLowerCase() === 'true';
    if (hasAud !== hasImg) missingMod++;
    const snr = num(r.audio_snr_db, 12);
    const blur = num(r.image_blur_score, 120);
    if (hasAud && snr < 3.0) lowSnr++;
    if (hasImg && blur < 45.0) blurry++;

    const cur = spMap.get(sp) ?? { n: 0, aud: 0, img: 0 };
    cur.n++;
    if (hasAud) cur.aud++;
    if (hasImg) cur.img++;
    spMap.set(sp, cur);

  });

  const speciesBreakdown: SpeciesSummaryItem[] = Array.from(spMap.entries()).map(([sp, info]) => ({
    species_id: sp,
    guild: sp.toUpperCase() === 'UNKNOWN' ? 'Unfamiliar Candidate' : 'Identified Taxon',
    conservation_weight: NaN,
    audio_suitability: Number((info.aud / Math.max(info.n, 1)).toFixed(2)),
    camera_suitability: Number((info.img / Math.max(info.n, 1)).toFixed(2)),
    dominantModality: info.aud > 0 && info.img > 0 ? 'Multimodal' : info.aud > 0 ? 'Audio' : 'Camera',
    rawDetections: info.n,
    rawDetectionRate: Number((info.n / Math.max(rows.length, 1)).toFixed(4)),
    meanOccProb: NaN,
    meanUncertainty: NaN,
    genuineLosses: 0,
    genuineGains: 0,
    ghostDrops: 0,
    stableCount: info.n,
  }));

  return {
    slug: datasetName.toLowerCase().replace(/[^a-z0-9_-]+/g, '-'),
    datasetName: datasetName || 'Unified Observation Manifest',
    uploadedAt: new Date().toLocaleTimeString(),
    executionMode: 'offline-browser',
    trainingSource: 'Module 01 Unified Schema & QA Validator',
    validationReport: {
      status: dupCnt > 0 || lowSnr > 0 ? 'Warning' : 'Accepted',
      datasetFormat: 'unified_manifest',
      filesDetected: detectedFiles,
      columnsDetected,
      totalRows: rows.length,
      hasReferenceLabels: false,
      calLabelRows: rows.length - unknownCnt,
      blindRows: unknownCnt,
      zeroActiveSurveys: 0,
      unstrippedWaveKeysFixed: 0,
      duplicateHabitatRowsMerged: dupCnt,
      spatialLeakageCheck: 'Duplicate flags supplied in manifest',
      issues: [],
    },
    summary: {
      totalObservations: rows.length,
      knownSpeciesIdentified: speciesBreakdown.filter((s) => s.species_id.toUpperCase() !== 'UNKNOWN').length,
      unknownPatternsCount: unknownCnt,
      audioRecordingsProcessed: rows.filter((r) => String(r.has_audio).toLowerCase() === 'true').length,
      cameraTrapImagesAnalyzed: rows.filter((r) => String(r.has_image).toLowerCase() === 'true').length,
      overallModelConfidence: null,
      sitesCount: new Set(rows.map(r=>r.site_id || r.location).filter(Boolean)).size,
      speciesCount: speciesBreakdown.length,
      wavesCount: 1,
      genuineLosses: 0,
      genuineGains: 0,
      budgetLimit: 0,
      budgetUsed: 0,
      sitesSelected: 0,
      regions: { SOUTH: 0, NORTH: 0, CENTRAL: 0 },
    },
    leaderboard: [
      {
        model: 'Unified Schema Validation (No Ground-Truth Occupancy Grid)',
        auroc: null,
        accuracy: null,
        macro_f1: null,
        brier: null,
        notes: 'Upload a Mission dataset bundle or evaluation JSON to compute held-out accuracy & AUROC.',
      },
    ],
    evaluationBundle: null,
    speciesBreakdown,
    challenges: [
      {
        id: 'unknown_obs',
        title: 'Unknown Biological Candidates',
        severity: unknownCnt > 0 ? 'HIGH' : 'LOW',
        metric: `${unknownCnt} / ${rows.length} rows`,
        summary: 'Records flagged UNKNOWN require clustering and researcher review.',
        mitigation: 'Routed to Unknown Discovery & Expert Workspace.',
      },
      {
        id: 'missing_mod',
        title: 'Single-Modality Observations',
        severity: missingMod > 0 ? 'MEDIUM' : 'LOW',
        metric: `${missingMod} records missing audio or image`,
        summary: 'Missing sensors are preserved cleanly without marking absence.',
        mitigation: 'Graceful confidence-weighted fusion.',
      },
    ],
    waveDiagnostics: [],
    recentDiscoveries: [],
    unknownClusters: [],
    umapPoints: [],
    fusionRecords: [],
    hasRealCoordinates: hasCoords,
    mapObservations: [],
    auditSites: [],
    investigationItems: [],
  };
}

function analyzeEvaluationJson(
  datasetName: string,
  filename: string,
  rawJson: string,
  columnsDetected: Record<string, string[]>
): AnalyzedPlatformDataset {
  const data = JSON.parse(rawJson);
  const km = data.evaluation ?? data.evaluationBundle ?? data.known_species_metrics ?? data;
  const osr = data.open_set_metrics ?? {};
  const cl = data.clustering_and_allometry ?? data.clustering_metrics ?? {};
  const cm: number[][] = km.confusionMatrix ?? km.confusion_matrix ?? [];
  const labels: string[] = km.confusionLabels ?? km.confusion_matrix_labels ?? [];
  const acc = km.accuracy ?? null;
  const macroF1 = km.macro_f1 ?? km.macro_f1_clean ?? null;
  const auroc = km.auroc ?? osr.auroc ?? osr.auroc_known_vs_unknown ?? null;
  const brier = km.brier ?? osr.brier_score_osr ?? null;
  const evalBundle:EvaluationBundle={
    modelVersion: 'Uploaded evaluation report',datasetName:datasetName||filename,
    lastEvaluatedAt:km.lastEvaluatedAt??'',macro_f1:macroF1??NaN,accuracy:acc??NaN,
    precision:km.precision??km.precision_macro??NaN,recall:km.recall??km.recall_macro??NaN,
    auroc:auroc??NaN,brier:brier??NaN,ece:km.ece??NaN,unknownRecall:osr.unknown_detection_recall??null,
    unknownFpr:osr.known_rejection_rate??null,inferenceLatencyMs:km.inferenceLatencyMs??NaN,
    rocCurve:km.rocCurve??[],calibrationCurve:km.calibrationCurve??[],
    confusionLabels:labels,confusionMatrix:cm,modalityComparison:[],lossCurve:[],clusterStability:[]
  };
  if(![acc,macroF1,auroc,km.precision,km.recall,brier].some(Number.isFinite))
    throw new PlatformValidationError('Include at least one measured evaluation metric in the JSON report.',[filename],[],columnsDetected);
  return {
    slug: datasetName.toLowerCase().replace(/[^a-z0-9_-]+/g, '-'),
    datasetName: datasetName || filename,
    uploadedAt: new Date().toLocaleTimeString(),
    executionMode: 'offline-browser',
    trainingSource: `Loaded metrics directly from ${filename}`,
    validationReport: {
      status: 'Accepted',
      datasetFormat: 'evaluation_json',
      filesDetected: [filename],
      columnsDetected,
      totalRows: km.n_known_samples ?? 0,
      hasReferenceLabels: true,
      calLabelRows: km.n_known_samples ?? 0,
      blindRows: 0,
      zeroActiveSurveys: 0,
      unstrippedWaveKeysFixed: 0,
      duplicateHabitatRowsMerged: 0,
      spatialLeakageCheck: 'Metrics parsed directly from uploaded evaluation JSON',
      issues: [],
    },
    summary: {
      totalObservations: km.n_known_samples ?? 0,
      knownSpeciesIdentified: labels.filter((l) => l !== 'UNKNOWN').length,
      unknownPatternsCount: cl.unknown_clusters_found ?? cl.n_clusters ?? 0,
      audioRecordingsProcessed: 0,
      cameraTrapImagesAnalyzed: 0,
      overallModelConfidence: acc,
      sitesCount: 0,
      speciesCount: labels.length,
      wavesCount: 1,
      genuineLosses: 0,
      genuineGains: 0,
      budgetLimit: 0,
      budgetUsed: 0,
      sitesSelected: 0,
      regions: { SOUTH: 0, NORTH: 0, CENTRAL: 0 },
    },
    leaderboard: [
      {
        model: 'Uploaded Evaluation Suite',
        auroc,
        accuracy: acc,
        macro_f1: macroF1,
        brier,
        notes: `Source: ${filename}`,
      },
    ],
    evaluationBundle: evalBundle,
    speciesBreakdown: [],
    challenges: [],
    waveDiagnostics: [],
    recentDiscoveries: [
      {
        id: 'eval-loaded',
        title: `Evaluation JSON loaded (${filename})`,
        detail: `Macro-F1 ${macroF1 ?? 'N/A'} · Open-Set AUROC ${auroc ?? 'N/A'}`,
        severity: 'sage',
        timestamp: 'Evaluation Intake',
      },
    ],
    unknownClusters: [],
    umapPoints: [],
    fusionRecords: [],
    hasRealCoordinates: false,
    mapObservations: [],
    auditSites: [],
    investigationItems: [],
  };
}

function analyzeGeneratedResultCsvs(
  datasetName: string,
  budgetLimit: number,
  textMap: Map<string, string>,
  detectedFiles: string[],
  columnsDetected: Record<string, string[]>
): AnalyzedPlatformDataset {
  const auditRows = textMap.has('audit_site_plan.csv') ? parseRecords(textMap.get('audit_site_plan.csv')!).rows : [];
  const trendRows = textMap.has('ecological_trends.csv') ? parseRecords(textMap.get('ecological_trends.csv')!).rows : [];
  const occRows = textMap.has('occupancy_predictions.csv') ? parseRecords(textMap.get('occupancy_predictions.csv')!).rows : [];

  if (!auditRows.length && !trendRows.length && !occRows.length) {
    throw new PlatformValidationError('Uploaded result CSVs contain no data rows.', detectedFiles, [], columnsDetected);
  }

  const auditSites: AuditSiteItem[] = auditRows.map((r, idx) => {
    const score = num(r.priority_score, 0);
    const cost = Math.max(1, Math.round(num(r.audit_cost, 1)));
    const sel = String(r.selected_for_audit ?? 'false').trim().toLowerCase() === 'true';
    return {
      rank: idx + 1,
      site_id: (r.site_id ?? `SITE-${idx + 1}`).trim().toUpperCase(),
      region: normRegion(r.region),
      elevation_m: Math.round(num(r.elevation_m, 1000)),
      audit_cost: cost,
      priority_score: Number(score.toFixed(2)),
      value_per_cost: Number(num(r.value_per_cost, score / cost).toFixed(2)),
      selected_for_audit: sel,
      reason: sel ? 'Selected by field optimizer' : 'Deferred below cutoff',
    };
  });

  const spAgg = new Map<string, { loss: number; gain: number; ghost: number; stable: number; occSum: number; n: number }>();
  let lossTotal = 0;
  let gainTotal = 0;
  for (const r of trendRows) {
    const sp = (r.species_id ?? 'SP').trim().toUpperCase();
    const lbl = (r.trend_label ?? 'STABLE_OR_UNCERTAIN').trim().toUpperCase();
    const cur = spAgg.get(sp) ?? { loss: 0, gain: 0, ghost: 0, stable: 0, occSum: 0, n: 0 };
    if (lbl === 'GENUINE_LOSS') {
      cur.loss++;
      lossTotal++;
    } else if (lbl === 'GENUINE_GAIN') {
      cur.gain++;
      gainTotal++;
    } else if (lbl === 'GHOST_POPULATION_MISLEADING_DROP') {
      cur.ghost++;
    } else {
      cur.stable++;
    }
    cur.occSum += num(r.prob_end, 0);
    cur.n++;
    spAgg.set(sp, cur);
  }

  const calTrue: number[] = [];
  const bySpecies = new Map<string,{values:number[],raw:number[],uncertainty:number[]}>();
  const siteIds = new Set<string>();
  const waveIds = new Set<string>();
  const calPred: number[] = [];
  for (const r of occRows) {
    const site=r.site_id?.trim().toUpperCase();
    const species=r.species_id?.trim().toUpperCase();
    const prob=optNum(r.occ_prob);
    if(!site||!species||!r.wave||prob===null||prob<0||prob>1)
      throw new PlatformValidationError('Check site, species, wave and occupancy probabilities.',detectedFiles,[],columnsDetected);
    const row=bySpecies.get(species)??{values:[] as number[],raw:[] as number[],uncertainty:[] as number[]};
    row.values.push(prob);
    row.uncertainty.push(4*prob*(1-prob));
    const raw=detBool(r.raw_det_any);
    if(raw!==null)row.raw.push(raw);
    bySpecies.set(species,row);
    if(!spAgg.has(species))spAgg.set(species,{loss:0,gain:0,ghost:0,stable:0,occSum:0,n:0});
    siteIds.add(site);waveIds.add(r.wave);
    const c = detBool(r.cal_occupied);
    if (c!==null && (!r.split||r.split.trim().toUpperCase()==='CAL') &&
        (!/^SITE-\d{3}$/.test(site)||Number(site.slice(5))>120||calSites.includes(site))) {
      calTrue.push(c);
      calPred.push(prob);
    }
  }
  const mean=(xs:number[]|undefined)=>xs?.length?xs.reduce((a,b)=>a+b,0)/xs.length:NaN;
  const hasCal = calTrue.length >= 20 && new Set(calTrue).size >= 2;
  const evalBundle = hasCal
    ? buildEvaluationBundleFromOOF(
        calTrue,
        calPred,
        datasetName,
        'Uploaded predictions · cutoff 0.50',
        NaN,
        [],
        [],
        []
      )
    : null;

  const regCounts: Record<'SOUTH' | 'NORTH' | 'CENTRAL', number> = { SOUTH: 0, NORTH: 0, CENTRAL: 0 };
  let budgetUsed = 0;
  let sitesSelected = 0;
  for (const s of auditSites) {
    if (s.selected_for_audit) {
      sitesSelected++;
      budgetUsed += s.audit_cost;
      regCounts[s.region]++;
    }
  }

  return {
    slug: datasetName.toLowerCase().replace(/[^a-z0-9_-]+/g, '-'),
    datasetName: datasetName || 'Uploaded Result CSVs',
    uploadedAt: new Date().toLocaleTimeString(),
    executionMode: 'offline-browser',
    trainingSource: 'Calculated from uploaded predictions at a 0.50 cutoff. Their training split has not been verified.',
    validationReport: {
      status: 'Accepted',
      datasetFormat: 'generated_outputs',
      filesDetected: detectedFiles,
      columnsDetected,
      totalRows: occRows.length || trendRows.length || auditSites.length,
      hasReferenceLabels: hasCal,
      calLabelRows: calTrue.length,
      blindRows: Math.max(0, occRows.length - calTrue.length),
      zeroActiveSurveys: 0,
      unstrippedWaveKeysFixed: 0,
      duplicateHabitatRowsMerged: 0,
      spatialLeakageCheck: 'Precomputed output CSVs',
      issues: [],
    },
    summary: {
      totalObservations: occRows.length || trendRows.length,
      knownSpeciesIdentified: spAgg.size,
      unknownPatternsCount: 0,
      audioRecordingsProcessed: 0,
      cameraTrapImagesAnalyzed: 0,
      overallModelConfidence: evalBundle?.accuracy ?? null,
      sitesCount: siteIds.size || auditSites.length,
      speciesCount: spAgg.size,
      wavesCount: waveIds.size,
      genuineLosses: lossTotal,
      genuineGains: gainTotal,
      budgetLimit,
      budgetUsed,
      sitesSelected,
      regions: regCounts,
    },
    leaderboard: [
      {
        model: 'Uploaded Occupancy Predictions',
        auroc: evalBundle?.auroc ?? null,
        accuracy: evalBundle?.accuracy ?? null,
        macro_f1: evalBundle?.macro_f1 ?? null,
        brier: evalBundle?.brier ?? null,
        notes: 'Computed directly from uploaded CSV rows.',
      },
    ],
    evaluationBundle: evalBundle,
    speciesBreakdown: Array.from(spAgg.entries()).map(([sp, info]) => ({
      species_id: sp,
      guild: 'Evaluated species',
      conservation_weight: NaN,
      audio_suitability: NaN,
      camera_suitability: NaN,
      dominantModality: 'Unspecified',
      rawDetections: bySpecies.get(sp)?.raw.reduce((a,b)=>a+b,0)??NaN,
      rawDetectionRate: mean(bySpecies.get(sp)?.raw),
      meanOccProb: mean(bySpecies.get(sp)?.values),
      meanUncertainty: mean(bySpecies.get(sp)?.uncertainty),
      genuineLosses: info.loss,
      genuineGains: info.gain,
      ghostDrops: info.ghost,
      stableCount: info.stable,
    })),
    challenges: [],
    waveDiagnostics: [],
    recentDiscoveries: auditSites.slice(0, 3).map((s) => ({
      id: s.site_id,
      title: `Audit Rank #${s.rank}: ${s.site_id}`,
      detail: `${s.region} · Score ${s.priority_score}`,
      severity: 'ochre',
      timestamp: 'Uploaded Plan',
    })),
    unknownClusters: [],
    umapPoints: [],
    fusionRecords: [],
    hasRealCoordinates: false,
    mapObservations: [],
    auditSites,
    investigationItems: [],
  };
}
