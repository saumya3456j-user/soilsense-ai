import React, { useState } from 'react';
import { SensorProvider } from './context/SensorContext';
import { Navbar } from './components/common/Navbar';
import { Sidebar } from './components/common/Sidebar';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { SoilHealthPage } from './pages/SoilHealthPage';
import { CropAdvisorPage } from './pages/CropAdvisorPage';
import { IrrigationPage } from './pages/IrrigationPage';
import { ClimatePage } from './pages/ClimatePage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { IoTDevicePage } from './pages/IoTDevicePage';
import { AboutPage } from './pages/AboutPage';
import { FieldSamplingPage } from './pages/FieldSamplingPage';

export const AppContent: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<string>(() => {
    const hash = window.location.hash.replace(/^#\/?/, '');
    return hash || 'landing';
  });
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);

  // Sync hash changes
  React.useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace(/^#\/?/, '');
      if (hash) setCurrentPage(hash);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleNavigate = (pageId: string) => {
    setCurrentPage(pageId);
    window.location.hash = pageId === 'landing' ? '' : pageId;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderPageContent = () => {
    switch (currentPage) {
      case 'landing':
        return (
          <LandingPage
            onExploreDashboard={() => handleNavigate('dashboard')}
            onNavigateTo={handleNavigate}
          />
        );
      case 'dashboard':
        return <DashboardPage onNavigateTo={handleNavigate} />;
      case 'soil-health':
        return <SoilHealthPage />;
      case 'field-sampling':
        return <FieldSamplingPage />;
      case 'crop-advisor':
        return <CropAdvisorPage />;
      case 'irrigation':
        return <IrrigationPage />;
      case 'climate':
        return <ClimatePage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'iot':
        return <IoTDevicePage />;
      case 'about':
        return <AboutPage />;
      default:
        return <DashboardPage onNavigateTo={(pageId) => setCurrentPage(pageId)} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col selection:bg-emerald-500 selection:text-white">
      {/* Top Navbar */}
      <Navbar
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        currentPage={currentPage}
        onNavigate={handleNavigate}
      />

      {/* Main Container */}
      {currentPage === 'landing' ? (
        <main className="flex-1">
          {renderPageContent()}
        </main>
      ) : (
        <div className="flex-1 flex max-w-7xl w-full mx-auto">
          {/* Responsive Sidebar */}
          <Sidebar
            isOpen={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
            currentPage={currentPage}
            onNavigate={handleNavigate}
          />

          {/* Main Dashboard Area */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 min-w-0 max-w-full overflow-y-auto">
            {renderPageContent()}
          </main>
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <SensorProvider>
      <AppContent />
    </SensorProvider>
  );
}
