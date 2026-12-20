import { useEffect, useState } from 'react';
import {
  Map,
  Zap,
  KeyRound,
  Database,
  AlertTriangle,
  ShieldCheck,
  ShieldAlert,
  Lock,
} from 'lucide-react';
import { ARCH_META, type SecurityMode } from './data/architecture';
import BlueprintTab from './components/BlueprintTab';
import DdosSimulatorTab from './components/DdosSimulatorTab';
import MfaLabTab from './components/MfaLabTab';
import SqliRbacTab from './components/SqliRbacTab';
import IncidentClinicTab from './components/IncidentClinicTab';
import IsoComplianceTab from './components/IsoComplianceTab';

type TabId = 'blueprint' | 'ddos' | 'mfa' | 'sqli' | 'clinic' | 'iso';

const TABS: { id: TabId; code: string; label: string; icon: typeof Map }[] = [
  { id: 'blueprint', code: '01', label: 'Peta Arsitektur', icon: Map },
  { id: 'ddos', code: '02', label: 'Simulasi DDoS 1–5', icon: Zap },
  { id: 'mfa', code: '03', label: 'Lab MFA (TOTP)', icon: KeyRound },
  { id: 'sqli', code: '04', label: 'SQLi & RBAC', icon: Database },
  { id: 'clinic', code: '05', label: 'Klinik Insiden', icon: AlertTriangle },
  { id: 'iso', code: '06', label: 'ISO 27001', icon: ShieldCheck },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('blueprint');
  const [securityMode, setSecurityMode] = useState<SecurityMode>('secure');
  const [showStage3, setShowStage3] = useState<boolean>(true);
  const [presentationMode, setPresentationMode] = useState<boolean>(false);

  // Allow pressing Escape to exit Presentation Mode cleanly
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && presentationMode) {
        setPresentationMode(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [presentationMode]);

  const isLockedViewport = presentationMode && activeTab === 'blueprint';

  return (
    <div
      className={
        isLockedViewport
          ? 'h-screen overflow-hidden flex flex-col'
          : 'min-h-screen flex flex-col'
      }
    >
      {/* Industrial Cutting-Mat Top Ruler Strip (hidden in Presentation Mode to maximize canvas) */}
      {!presentationMode && (
        <div className="h-4 bg-mat-deep border-b border-rule mat-ruler-top flex items-center justify-between px-4 sm:px-5 select-none overflow-hidden shrink-0">
          <div className="flex items-center gap-12 font-mono text-[8px] text-ink-dim/80 tracking-widest">
            <span>00</span>
            <span>10</span>
            <span className="hidden sm:inline">20</span>
            <span className="hidden md:inline">30</span>
            <span className="hidden lg:inline">40</span>
            <span className="hidden xl:inline">50</span>
          </div>
          <div className="font-mono text-[8px] tracking-[0.2em] text-ink-dim uppercase">
            SYWIT SECURITY WORKBENCH • MAT-A3 • {ARCH_META.revision}
          </div>
        </div>
      )}

      {/* Main Header */}
      <header className="sticky top-0 z-30 bg-[#142022]/95 backdrop-blur border-b border-rule shrink-0">
        <div
          className={`max-w-[1600px] mx-auto px-4 sm:px-5 flex flex-wrap items-center justify-between gap-2 ${
            presentationMode ? 'py-1.5' : 'py-2.5'
          }`}
        >
          {/* Brand Title Block */}
          <div className="flex items-center gap-3">
            <div
              className={`rounded border border-white/25 bg-white flex items-center justify-center shadow overflow-hidden ${
                presentationMode ? 'w-7 h-7 p-0.5' : 'w-9 h-9 p-1'
              }`}
            >
              <img src="/sywit-icon.png" alt="Sywit" className="w-full h-full object-contain" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1
                  className={`font-display font-bold tracking-tight text-ink leading-none ${
                    presentationMode ? 'text-[15px]' : 'text-[17px]'
                  }`}
                >
                  Sywit Security Workbench
                </h1>
                {!presentationMode && (
                  <span className="hidden sm:inline-flex items-center gap-1 font-mono text-[9px] font-bold px-1.5 py-0.5 rounded border border-sig-warn/40 bg-sig-warn/15 text-sig-warn">
                    <Lock className="w-2.5 h-2.5" />
                    LOCKED SPEC
                  </span>
                )}
              </div>
              {!presentationMode && (
                <p className="font-mono text-[10px] text-ink-dim mt-0.5">
                  Living Architecture &amp; Interactive Lab · {ARCH_META.systemUnderTest}
                </p>
              )}
            </div>
          </div>

          {/* Inline Tabs in Presentation Mode OR Global Mode Switch */}
          {presentationMode && (
            <div className="hidden lg:flex items-center gap-1 font-mono text-[11px]">
              {TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-2.5 py-1 rounded border transition cursor-pointer ${
                      active
                        ? 'bg-paper text-[#152223] border-paper font-bold'
                        : 'border-transparent text-ink-muted hover:text-ink hover:bg-white/[0.04]'
                    }`}
                  >
                    {tab.code} · {tab.label}
                  </button>
                );
              })}
            </div>
          )}

          {/* Global SECURITY_MODE Switch */}
          <div className="flex items-center gap-2">
            <span className="font-mono text-[9.5px] uppercase tracking-wider text-ink-dim hidden sm:inline">
              SECURITY_MODE:
            </span>
            <div className="inline-flex rounded border border-rule bg-recess p-0.5 font-mono text-[10.5px]">
              <button
                type="button"
                onClick={() => setSecurityMode('vulnerable')}
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-sm font-bold transition cursor-pointer ${
                  securityMode === 'vulnerable'
                    ? 'bg-sig-danger text-white'
                    : 'text-ink-dim hover:text-ink'
                }`}
              >
                <ShieldAlert className="w-3 h-3" />
                vulnerable
              </button>
              <button
                type="button"
                onClick={() => setSecurityMode('secure')}
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-sm font-bold transition cursor-pointer ${
                  securityMode === 'secure'
                    ? 'bg-sig-ok text-[#0d1c15]'
                    : 'text-ink-dim hover:text-ink'
                }`}
              >
                <ShieldCheck className="w-3 h-3" />
                secure
              </button>
            </div>
          </div>
        </div>

        {/* Standard Navigation Tabs (hidden in Presentation Mode on desktop since merged into header) */}
        {!presentationMode && (
          <div className="border-t border-rule/70 bg-recess/45">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-5 flex items-center gap-1 overflow-x-auto wb-scroll">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-3.5 py-2 font-mono text-[11.5px] font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                      active
                        ? 'text-paper border-sig-warn bg-white/[0.04]'
                        : 'text-ink-muted border-transparent hover:text-ink hover:bg-white/[0.02]'
                    }`}
                  >
                    <span className={`text-[9.5px] ${active ? 'text-sig-warn' : 'text-ink-dim'}`}>
                      {tab.code}
                    </span>
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Main Workbench Area */}
      <main
        className={
          isLockedViewport
            ? 'flex-1 min-h-0 max-w-[1600px] w-full mx-auto px-3 sm:px-4 py-2.5 flex flex-col overflow-hidden'
            : 'flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-5 py-4'
        }
      >
        {activeTab === 'blueprint' && (
          <BlueprintTab
            securityMode={securityMode}
            showStage3={showStage3}
            onToggleStage3={() => setShowStage3((v) => !v)}
            presentationMode={presentationMode}
            onTogglePresentation={() => setPresentationMode((v) => !v)}
          />
        )}
        {activeTab === 'ddos' && (
          <DdosSimulatorTab
            securityMode={securityMode}
            onChangeMode={setSecurityMode}
          />
        )}
        {activeTab === 'mfa' && <MfaLabTab securityMode={securityMode} />}
        {activeTab === 'sqli' && (
          <SqliRbacTab
            securityMode={securityMode}
            onChangeMode={setSecurityMode}
          />
        )}
        {activeTab === 'clinic' && <IncidentClinicTab />}
        {activeTab === 'iso' && <IsoComplianceTab />}
      </main>

      {/* Footer (hidden in Presentation Mode so the entire laptop screen is dedicated to the architecture) */}
      {!presentationMode && (
        <footer className="border-t border-rule bg-mat-deep/90 shrink-0">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-ink-dim">
            <span>
              SOURCE OF TRUTH: <code className="text-ink-muted">src/data/architecture.ts</code> •{' '}
              {ARCH_META.hostEnv}
            </span>
            <span>
              {ARCH_META.revision} · UPDATED {ARCH_META.lastUpdated}
            </span>
          </div>
        </footer>
      )}
    </div>
  );
}
