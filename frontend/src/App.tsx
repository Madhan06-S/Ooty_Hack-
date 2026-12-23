import { MotionConfig } from 'framer-motion';
import { DatasetProvider, useDataset } from './context/DatasetContext';
import { UnifiedHeader } from './components/UnifiedHeader';
import { UploadAndValidationSection } from './components/sections/UploadAndValidationSection';
import { OverviewAndSpeciesSection } from './components/sections/OverviewAndSpeciesSection';
import { ModelsAndMetricsSection } from './components/sections/ModelsAndMetricsSection';
import { UnknownAndFusionSection } from './components/sections/UnknownAndFusionSection';
import { MediaEvidenceSection } from './components/sections/MediaEvidenceSection';
import { MapAuditAndReviewSection } from './components/sections/MapAuditAndReviewSection';

function StitchLightDashboard() {
  const { status } = useDataset();

  return (
    <div className="min-h-screen w-full bg-[#F8F9F7] text-[#111827] font-sans">
      <UnifiedHeader />

      <main className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-5 pt-8 pb-24 sm:px-8">
        <section id="overview" className="scroll-mt-20 flex flex-col gap-6">
          <UploadAndValidationSection />

          {status === 'LIVE_DATASET_LOADED' ? (
            <OverviewAndSpeciesSection />
          ) : (
            <div className="rounded-[12px] border border-[#E5E7EB] bg-white p-10 text-center shadow-[0_1px_2px_rgba(17,24,39,0.04)]">
              <h2 className="text-[18px] font-semibold text-[#111827]">
                Ready for Your Ecological Dataset
              </h2>
              <p className="mx-auto mt-1.5 max-w-xl text-[14px] text-[#4B5563]">
                Upload your Mission CSV folder, unified manifest, JSON evaluation report, or audio/camera-trap files above. Once verified, your KPIs, Occupancy Trends, Species Breakdown, Model Metrics, UMAP Clusters, and Field Audit Plan appear cleanly below.
              </p>
            </div>
          )}
        </section>

        {status === 'LIVE_DATASET_LOADED' && (
          <>
            <MediaEvidenceSection />
            <ModelsAndMetricsSection />
            <UnknownAndFusionSection />
            <MapAuditAndReviewSection />
          </>
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <DatasetProvider>
        <StitchLightDashboard />
      </DatasetProvider>
    </MotionConfig>
  );
}
