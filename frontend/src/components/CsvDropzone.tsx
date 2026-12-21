import { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileUp,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  CsvFormatError,
  parseConservationCsv,
  type DetectorSummary,
  type ParsedCsvPayload,
} from '../utils/csvParser';

interface CsvDropzoneProps {
  loadedPayloads: Partial<Record<ParsedCsvPayload['kind'], ParsedCsvPayload>>;
  onCsvParsed: (payload: ParsedCsvPayload) => void;
  onResetAll: () => void;
}

const HELPER_FILES = [
  {
    name: 'audit_site_plan.csv',
    desc: 'recommended field sites',
    sampleUrl: '/samples/audit_site_plan.csv',
  },
  {
    name: 'ecological_trends.csv',
    desc: 'species gain/loss trends',
    sampleUrl: '/samples/ecological_trends.csv',
  },
  {
    name: 'occupancy_predictions.csv',
    desc: 'site probabilities',
    sampleUrl: '/samples/occupancy_predictions.csv',
  },
];

interface AmberNotice {
  message: string;
  foundColumns: string[];
  fileName: string;
}

export function CsvDropzone({
  loadedPayloads,
  onCsvParsed,
  onResetAll,
}: CsvDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [amberNotice, setAmberNotice] = useState<AmberNotice | null>(null);
  const [loadingSample, setLoadingSample] = useState<string | null>(null);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setAmberNotice(null);

    for (const file of Array.from(files)) {
      try {
        const text = await file.text();
        const parsed = parseConservationCsv(text, file.name);
        onCsvParsed(parsed);
      } catch (err) {
        if (err instanceof CsvFormatError) {
          setAmberNotice({
            message: err.message,
            foundColumns: err.foundColumns,
            fileName: err.fileName,
          });
        } else {
          setAmberNotice({
            message:
              "Couldn't read that file format. Please select audit_site_plan.csv, ecological_trends.csv, or occupancy_predictions.csv.",
            foundColumns: [],
            fileName: file.name,
          });
        }
      }
    }
  };

  const handleLoadSample = async (sampleUrl: string, fileName: string) => {
    setAmberNotice(null);
    setLoadingSample(fileName);
    try {
      const resp = await fetch(sampleUrl);
      if (!resp.ok) throw new Error('Could not load sample file.');
      const text = await resp.text();
      const parsed = parseConservationCsv(text, fileName);
      onCsvParsed(parsed);
    } catch {
      setAmberNotice({
        message:
          "Couldn't read that file format. Please select audit_site_plan.csv, ecological_trends.csv, or occupancy_predictions.csv.",
        foundColumns: [],
        fileName,
      });
    } finally {
      setLoadingSample(null);
    }
  };

  const loadedList = Object.values(loadedPayloads).filter(
    (v): v is ParsedCsvPayload => Boolean(v)
  );
  const detectorSummary: DetectorSummary | undefined =
    loadedPayloads.detector_outputs?.detectorSummary;

  return (
    <section
      id="csv-loader"
      className="border-b border-[#252E29] bg-[#0B0E0C] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <span className="font-mono text-xs tracking-[0.16em] text-[#B6BCB7] uppercase">
              05 // Live Data Explorer
            </span>
            <h2 className="font-editorial mt-2 text-2xl font-normal text-[#F5F2EC] sm:text-3xl">
              Explore Your Own Results (Optional)
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#B6BCB7]">
              Drag and drop one of your generated CSV files to update the charts
              and tables live. No data leaves your browser.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#8A928C]">
              Supports all output CSVs plus raw mission files like{' '}
              <code className="font-mono text-[#F5F2EC]">
                detector_outputs.csv
              </code>{' '}
              and <code className="font-mono text-[#F5F2EC]">surveys.csv</code>.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setAmberNotice(null);
                  onResetAll();
                }}
                disabled={loadedList.length === 0 && !amberNotice}
                className={`inline-flex items-center gap-2 border px-3.5 py-2 font-mono text-xs transition-colors ${
                  loadedList.length > 0 || amberNotice
                    ? 'cursor-pointer border-[#C89B3C]/60 bg-[#C89B3C]/10 text-[#F5F2EC] hover:border-[#C89B3C]'
                    : 'cursor-default border-[#252E29] bg-[#131815] text-[#8A928C]'
                }`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset to Demo Data</span>
              </button>
              {loadedList.length === 0 && !amberNotice && (
                <span className="font-mono text-[11px] text-[#8A928C]">
                  Verified demo results active
                </span>
              )}
            </div>
          </div>

          <div className="lg:col-span-7">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                void handleFiles(e.dataTransfer.files);
              }}
              onClick={() => inputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  inputRef.current?.click();
                }
              }}
              className={`cursor-pointer border border-dashed p-6 transition-colors sm:p-8 ${
                isDragging
                  ? 'border-[#4E8C6E] bg-[#4E8C6E]/10'
                  : 'border-[#2E3832] bg-[#131815] hover:border-[#4E8C6E]/80'
              }`}
            >
              <input
                ref={inputRef}
                type="file"
                accept=".csv,text/csv"
                multiple
                className="hidden"
                onChange={(e) => {
                  void handleFiles(e.target.files);
                  e.target.value = '';
                }}
              />

              <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-4">
                  <div className="border border-[#2E3832] bg-[#0B0E0C] p-3 text-[#4E8C6E]">
                    <FileUp className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="font-mono text-xs text-[#F5F2EC]">
                      Drop any mission CSV here or click to choose a file
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-[#8A928C]">
                      100% private · parsed instantly inside your browser
                    </div>
                  </div>
                </div>
              </div>

              {amberNotice && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="mt-4 border border-[#C89B3C]/60 bg-[#C89B3C]/10 px-4 py-3 text-xs text-[#F5F2EC]"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#C89B3C]" />
                    <div>
                      <div className="leading-relaxed text-[#F5F2EC]">
                        {amberNotice.message}
                      </div>
                      <div className="mt-1.5 font-mono text-[11px] text-[#C89B3C]">
                        {amberNotice.foundColumns.length > 0 ? (
                          <>
                            First columns found in{' '}
                            <span className="text-[#F5F2EC]">
                              {amberNotice.fileName}
                            </span>
                            : {amberNotice.foundColumns.join(', ')}
                          </>
                        ) : (
                          <>
                            No readable CSV header columns were found in{' '}
                            <span className="text-[#F5F2EC]">
                              {amberNotice.fileName}
                            </span>
                            .
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {loadedList.length > 0 && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2"
                >
                  {loadedList.map((item) => (
                    <div
                      key={item.kind}
                      className="flex items-start gap-2.5 border border-[#4E8C6E]/45 bg-[#0B0E0C] px-3.5 py-2.5 font-mono text-[11px] text-[#F5F2EC]"
                    >
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4E8C6E]" />
                      <div className="min-w-0">
                        <div className="truncate font-medium">
                          {item.fileName}{' '}
                          <span className="text-[#4E8C6E]">
                            ({item.kindLabel})
                          </span>
                        </div>
                        <div className="mt-0.5 text-[#B6BCB7]">
                          {item.rowCount.toLocaleString()} rows ·{' '}
                          {item.summaryText}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 3 Clear Clickable Helper Pills Below Dropzone */}
            <div className="mt-3.5 flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] text-[#8A928C]">
                Try 1-click sample:
              </span>
              {HELPER_FILES.map((item) => {
                const isBusy = loadingSample === item.name;
                return (
                  <button
                    key={item.name}
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleLoadSample(item.sampleUrl, item.name)}
                    className="inline-flex cursor-pointer items-center gap-1.5 border border-[#252E29] bg-[#131815] px-2.5 py-1.5 font-mono text-[11px] transition-colors hover:border-[#4E8C6E] hover:bg-[#181F1B]"
                  >
                    <Play className="h-2.5 w-2.5 text-[#4E8C6E]" />
                    <span className="text-[#F5F2EC]">{item.name}</span>
                    <span className="text-[#8A928C]">({item.desc})</span>
                  </button>
                );
              })}
            </div>

            {/* Live Detector Summary Panel when detector_outputs.csv is uploaded */}
            {detectorSummary && (
              <div className="mt-5 border border-[#4E8C6E]/40 bg-[#131815] p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-mono text-[11px] tracking-wider text-[#4E8C6E] uppercase">
                      Raw Sensor File Summary (detector_outputs.csv)
                    </div>
                    <div className="mt-0.5 text-sm text-[#F5F2EC]">
                      Parsed {detectorSummary.totalRows.toLocaleString()}{' '}
                      sensor-species checks:{' '}
                      <strong className="text-[#4E8C6E]">
                        {detectorSummary.positiveDetections.toLocaleString()}
                      </strong>{' '}
                      detections,{' '}
                      <strong className="text-[#C89B3C]">
                        {detectorSummary.missingDetections.toLocaleString()}
                      </strong>{' '}
                      missing/NA readings
                    </div>
                  </div>
                  <div className="font-mono text-xs text-[#B6BCB7]">
                    Mean confidence: {detectorSummary.meanModelScore}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {detectorSummary.bySpecies.map((sp) => (
                    <div
                      key={sp.species_id}
                      className="border border-[#252E29] bg-[#0B0E0C] px-3 py-2 font-mono text-[11px]"
                    >
                      <div className="flex items-center justify-between text-[#F5F2EC]">
                        <span className="font-semibold">{sp.species_id}</span>
                        <span className="text-[#4E8C6E]">
                          {sp.positives.toLocaleString()} hit
                        </span>
                      </div>
                      <div className="mt-1 text-[10px] text-[#8A928C]">
                        {sp.missing.toLocaleString()} missing · avg{' '}
                        {sp.meanScore}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
