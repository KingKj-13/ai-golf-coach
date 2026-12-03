import { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import type { NavTab } from './components/Navbar';
import { DashboardView } from './components/DashboardView';
import { RecordSwingView } from './components/RecordSwingView';
import { SwingAnalysisView } from './components/SwingAnalysisView';
import { DualSwingComparisonView } from './components/DualSwingComparisonView';
import { SessionHistoryView } from './components/SessionHistoryView';
import { SettingsView } from './components/SettingsView';
import { IPhoneCameraView } from './components/IPhoneCameraView';

// Platform Views
import { AICoachView } from './components/AICoachView';
import { ShotFixView } from './components/ShotFixView';
import { AcademyView } from './components/AcademyView';
import { FocusDrillsView } from './components/FocusDrillsView';
import { ProLibraryView } from './components/ProLibraryView';
import { PerformanceReportsView } from './components/PerformanceReportsView';

import type { Session } from './types/golf';
import { getSessions, getSession, checkBackendHealth } from './services/api';
import { AlertCircle, WifiOff } from 'lucide-react';

export function App() {
  const isCameraRoute = window.location.pathname === '/camera';

  // If opened as iPhone Wireless Camera client, show standalone camera interface
  if (isCameraRoute) {
    return <IPhoneCameraView />;
  }

  const [currentTab, setCurrentTab] = useState<NavTab>('dashboard');
  const [activeSession, setActiveSession] = useState<Session | null>(null);
  const [backendOnline, setBackendOnline] = useState<boolean>(true);
  const [selectedDrillId, setSelectedDrillId] = useState<string | undefined>(undefined);

  // Check backend health and pre-load latest session if available
  useEffect(() => {
    async function init() {
      try {
        await checkBackendHealth();
        setBackendOnline(true);
        const sessions = await getSessions();
        if (sessions.length > 0) {
          const latest = await getSession(sessions[0].session_id);
          setActiveSession(latest);
        }
      } catch (err) {
        console.warn('Backend currently unreachable', err);
        setBackendOnline(false);
      }
    }
    init();
  }, []);

  const handleSessionReady = (session: Session) => {
    setActiveSession(session);
    setCurrentTab('analysis');
  };

  const handleNavigateToDrill = (drillId: string) => {
    setSelectedDrillId(drillId);
    setCurrentTab('drills');
  };

  return (
    <div className="min-h-screen bg-[#080c14] text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-slate-950">
      {/* Top Navigation Bar with 11 Sections */}
      <Navbar
        currentTab={currentTab}
        onTabChange={(tab) => {
          setSelectedDrillId(undefined);
          setCurrentTab(tab);
        }}
        hasActiveSession={activeSession !== null}
      />

      {/* Backend Status Warning Banner if Offline */}
      {!backendOnline && (
        <div className="bg-amber-950/80 border-b border-amber-800 text-amber-300 px-4 py-2 text-xs flex items-center justify-center space-x-2">
          <WifiOff className="w-4 h-4 text-amber-400" />
          <span>Backend server not detected at port 8000. Start backend with: <code>python -m uvicorn backend.app.main:app --reload</code></span>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">
        {currentTab === 'dashboard' && (
          <DashboardView
            onNavigateToRecord={() => setCurrentTab('record')}
            onOpenSession={(s) => {
              setActiveSession(s);
              setCurrentTab('analysis');
            }}
          />
        )}

        {currentTab === 'record' && (
          <RecordSwingView
            onSessionReady={handleSessionReady}
          />
        )}

        {currentTab === 'analysis' && (
          activeSession ? (
            <SwingAnalysisView
              session={activeSession}
              onSessionUpdated={(updated) => setActiveSession(updated)}
            />
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center max-w-md mx-auto space-y-3">
              <AlertCircle className="w-8 h-8 text-slate-500 mx-auto" />
              <h3 className="text-base font-semibold text-slate-200">No Swing Loaded</h3>
              <p className="text-xs text-slate-400">
                Record a new swing or select a session from history to view full biomechanical analysis.
              </p>
              <button
                onClick={() => setCurrentTab('record')}
                className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs"
              >
                Go to Record Swing
              </button>
            </div>
          )
        )}

        {currentTab === 'compare' && (
          activeSession ? (
            <DualSwingComparisonView initialSession={activeSession} />
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center max-w-md mx-auto space-y-3">
              <AlertCircle className="w-8 h-8 text-slate-500 mx-auto" />
              <h3 className="text-base font-semibold text-slate-200">No Swing Selected</h3>
              <p className="text-xs text-slate-400">
                Load a swing session first to perform side-by-side comparisons.
              </p>
            </div>
          )
        )}

        {currentTab === 'coach' && (
          <AICoachView />
        )}

        {currentTab === 'shotfix' && (
          <ShotFixView onSelectDrill={handleNavigateToDrill} />
        )}

        {currentTab === 'academy' && (
          <AcademyView onSelectDrill={handleNavigateToDrill} />
        )}

        {currentTab === 'drills' && (
          <FocusDrillsView initialDrillId={selectedDrillId} />
        )}

        {currentTab === 'pro-library' && (
          <ProLibraryView
            onCompareWithPro={() => {
              if (activeSession) {
                setCurrentTab('compare');
              } else {
                alert('Record or select a swing in your gallery to compare against this Pro reference.');
              }
            }}
          />
        )}

        {currentTab === 'reports' && (
          <PerformanceReportsView />
        )}

        {currentTab === 'history' && (
          <SessionHistoryView
            onOpenSession={(s) => {
              setActiveSession(s);
              setCurrentTab('analysis');
            }}
          />
        )}

        {currentTab === 'settings' && (
          <SettingsView />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/60 py-4 px-4 text-center text-[11px] text-slate-500 font-mono">
        Golf-AI Platform • Mac Processing Server + iPhone Wireless Camera • 45+ Swing Issues • 10 Shot Fixes • AI Head Coach • Square Golf Integration
      </footer>
    </div>
  );
}

export default App;
