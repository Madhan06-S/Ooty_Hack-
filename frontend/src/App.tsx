import { MotionConfig } from 'framer-motion';
import { DatasetProvider, useDataset } from './context/DatasetContext';
import { UnifiedHeader } from './components/UnifiedHeader';
import { UploadAndValidationSection } from './components/sections/UploadAndValidationSection';
import { OverviewAndSpeciesSection } from './components/sections/OverviewAndSpeciesSection';
import { ModelsAndMetricsSection } from './components/sections/ModelsAndMetricsSection';
import { UnknownAndFusionSection } from './components/sections/UnknownAndFusionSection';
import { MediaEvidenceSection } from './components/sections/MediaEvidenceSection';
import { MapAuditAndReviewSection } from './components/sections/MapAuditAndReviewSection';

function LightConservationDashboard() {
  const { status } = useDataset();

  return (
    <div className="min-h-screen w-full bg-[#F8F9F7] text-[#4B5563]">
      <UnifiedHeader />

      <main className="mx-auto w-full max-w-[1360px] space-y-10 px-5 py-12 sm:px-8">
        <UploadAndValidationSection />

        {status === 'LIVE_DATASET_LOADED' ? (
          <>
            <OverviewAndSpeciesSection />
            <MediaEvidenceSection />
            <ModelsAndMetricsSection />
            <UnknownAndFusionSection />
            <MapAuditAndReviewSection />
          </>
        ) : (
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-10 text-center shadow-sm">
            <h2 className="font-display text-2xl font-semibold text-[#111827]">
              Ready for Your Conservation Dataset
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-[15px] text-[#4B5563]">
              Upload your Mission CSV folder, unified manifest, evaluation JSON report, audio clips, or camera-trap images above. Once validated, your Overview KPIs, Species &amp; Model performance, Unknown Clusters, and Field Audit Plan will appear automatically.
            </p>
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
        <LightConservationDashboard />
      </DatasetProvider>
    </MotionConfig>
  );
}
