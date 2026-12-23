import { MotionConfig } from 'framer-motion';
import { DatasetProvider, useDataset } from './context/DatasetContext';
import { UnifiedHeader } from './components/UnifiedHeader';
import { UploadAndValidationSection } from './components/sections/UploadAndValidationSection';
import { OverviewAndSpeciesSection } from './components/sections/OverviewAndSpeciesSection';
import { ModelsAndMetricsSection } from './components/sections/ModelsAndMetricsSection';
import { UnknownAndFusionSection } from './components/sections/UnknownAndFusionSection';
import { MediaEvidenceSection } from './components/sections/MediaEvidenceSection';
import { MapAuditAndReviewSection } from './components/sections/MapAuditAndReviewSection';

function SinglePageDossier() {
  const { status } = useDataset();

  return (
    <div className="min-h-screen w-full bg-[#0B0E0C] text-[#B4BBB6]">
      <UnifiedHeader />

      <main className="mx-auto w-full max-w-[1380px] space-y-12 px-5 py-8 sm:px-8">
        <UploadAndValidationSection />

        {status === 'LIVE_DATASET_LOADED' ? (
          <>
            <OverviewAndSpeciesSection />
            <ModelsAndMetricsSection />
            <UnknownAndFusionSection />
            <MediaEvidenceSection />
            <MapAuditAndReviewSection />
          </>
        ) : (
          <div className="rounded-xl border border-[#252E29] bg-[#131815]/60 px-6 py-5 text-sm text-[#8E9791]">
            All species breakdowns, model leaderboards, ROC/calibration curves, unknown biological clusters, waveforms, camera-trap bounding boxes, spatial maps, and field audit recommendations render right below on this single page as soon as you upload your files.
          </div>
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <DatasetProvider>
        <SinglePageDossier />
      </DatasetProvider>
    </MotionConfig>
  );
}
