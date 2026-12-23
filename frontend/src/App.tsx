import { useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { DatasetProvider, useDataset } from './context/DatasetContext';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { OverviewDashboardPage } from './pages/OverviewDashboardPage';
import { AudioIntelligencePage } from './pages/AudioIntelligencePage';
import { ImageIntelligencePage } from './pages/ImageIntelligencePage';
import { UnknownDiscoveryPage } from './pages/UnknownDiscoveryPage';
import { MultimodalFusionPage } from './pages/MultimodalFusionPage';
import { BiodiversityMapPage } from './pages/BiodiversityMapPage';
import { ModelEvaluationPage } from './pages/ModelEvaluationPage';
import { ResearchWorkspacePage } from './pages/ResearchWorkspacePage';
import { DatasetManagementPage } from './pages/DatasetManagementPage';
import { SystemSettingsPage } from './pages/SystemSettingsPage';

function PlatformShell() {
  const { route } = useDataset();
  const [mobileOpen, setMobileOpen] = useState(false);

  const renderPage = () => {
    switch (route) {
      case 'overview':
        return <OverviewDashboardPage />;
      case 'audio':
        return <AudioIntelligencePage />;
      case 'image':
        return <ImageIntelligencePage />;
      case 'unknown':
        return <UnknownDiscoveryPage />;
      case 'fusion':
        return <MultimodalFusionPage />;
      case 'map':
        return <BiodiversityMapPage />;
      case 'evaluation':
        return <ModelEvaluationPage />;
      case 'workspace':
        return <ResearchWorkspacePage />;
      case 'datasets':
        return <DatasetManagementPage />;
      case 'settings':
        return <SystemSettingsPage />;
    }
  };

  return (
    <div className="flex min-h-screen w-full bg-[#0B0E0C] text-[#B4BBB6]">
      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col lg:pl-72">
        <TopBar onOpenMobile={() => setMobileOpen(true)} />
        <main className="mx-auto w-full max-w-[1440px] flex-1 p-5 sm:p-7">
          {renderPage()}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <DatasetProvider>
        <PlatformShell />
      </DatasetProvider>
    </MotionConfig>
  );
}
