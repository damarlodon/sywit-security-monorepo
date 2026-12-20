import { useCallback, useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  Cloud,
  Server,
  Lock,
  Network,
  CheckCircle2,
  AlertTriangle,
  Info,
  Maximize2,
  Minimize2,
  RotateCcw,
  Orbit,
  Move,
  Sun,
  LampDesk,
  Box,
} from 'lucide-react';
import {
  ARCH_NODES,
  NETWORKS,
  type ArchNode,
  type SecurityMode,
} from '../data/architecture';
import {
  cloneDefaultLayout,
  loadSavedLayout,
  loadSavedTheme,
  saveLayout,
  saveTheme,
  type LayoutMap,
  type WorkbenchThemeId,
} from '../three/workbenchThemes';
import Scene3DBlueprint, { type StageFilter } from './Scene3DBlueprint';

interface BlueprintTabProps {
  securityMode: SecurityMode;
  showStage3: boolean;
  onToggleStage3: () => void;
  presentationMode: boolean;
  onTogglePresentation: () => void;
}

export default function BlueprintTab({
  securityMode,
  showStage3,
  onToggleStage3,
  presentationMode,
  onTogglePresentation,
}: BlueprintTabProps) {
  const [selectedId, setSelectedId] = useState<string>('wireguard-vpn');
  const [stageFilter, setStageFilter] = useState<StageFilter>('all');
  const [resetSignal, setResetSignal] = useState<number>(0);
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [workbenchTheme, setWorkbenchTheme] = useState<WorkbenchThemeId>(() => loadSavedTheme());
  const [editMode, setEditMode] = useState<boolean>(false);
  const [layout, setLayout] = useState<LayoutMap>(() => loadSavedLayout());

  const handleSelectNode = useCallback((id: string) => {
    setSelectedId(id);
  }, []);

  const handleThemeChange = useCallback((t: WorkbenchThemeId) => {
    setWorkbenchTheme(t);
    saveTheme(t);
  }, []);

  const handleLayoutChange = useCallback((next: LayoutMap) => {
    setLayout(next);
    saveLayout(next);
  }, []);

  const handleResetLayout = useCallback(() => {
    const def = cloneDefaultLayout();
    setLayout(def);
    saveLayout(def);
  }, []);

  const selected: ArchNode =
    ARCH_NODES.find((n) => n.id === selectedId) ?? ARCH_NODES[0];

  const stageSummary =
    stageFilter === 'all'
      ? 'Semua perangkat aktif'
      : stageFilter === 1
      ? 'Browser → Sywit :8000 → DB'
      : stageFilter === 2
      ? 'Nginx :80 + Bot & Locust'
      : 'VPN ESP32-S3, CF & Azure';

  return (
    <div
      className={
        presentationMode
          ? 'flex-1 flex flex-col gap-2 min-h-0 h-full overflow-hidden'
          : 'space-y-3'
      }
    >
      {/* Compact Control Strip */}
      <div className="workbench-panel reg-corners px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[10px] uppercase tracking-widest text-ink-dim mr-1">
            Tahap:
          </span>
          {(
            [
              { id: 'all', label: 'Semua' },
              { id: 1, label: 'Tahap 1 · App' },
              { id: 2, label: 'Tahap 2 · Lab' },
              { id: 3, label: 'Tahap 3 · Cloud/VPN' },
            ] as const
          ).map((f) => (
            <button
              key={String(f.id)}
              type="button"
              onClick={() => {
                setStageFilter(f.id);
                if (f.id === 3 && !showStage3) onToggleStage3();
              }}
              className={`px-2.5 py-1 rounded text-[11px] font-mono font-semibold border transition-colors cursor-pointer ${
                stageFilter === f.id
                  ? 'bg-paper text-[#152223] border-paper'
                  : 'bg-recess/70 text-ink-muted border-rule hover:border-rule-strong hover:text-ink'
              }`}
            >
              {f.label}
            </button>
          ))}
          <span className="hidden 2xl:inline font-mono text-[10px] text-sig-warn ml-2 whitespace-nowrap truncate max-w-[200px]">
            • {stageSummary}
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-nowrap">
          {/* 3 Live Workbench Ambience Presets */}
          <div className="inline-flex items-center rounded border border-rule bg-recess/80 p-0.5 mr-1">
            {(
              [
                { id: 'daylight', label: 'Siang', Icon: Sun },
                { id: 'lamp', label: 'Lampu', Icon: LampDesk },
                { id: 'studio', label: 'Studio', Icon: Box },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => handleThemeChange(id)}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] text-[10.5px] font-mono font-semibold transition-colors cursor-pointer ${
                  workbenchTheme === id
                    ? 'bg-paper text-[#152223]'
                    : 'text-ink-muted hover:text-ink'
                }`}
                title={`Suasana meja kerja: ${label}`}
              >
                <Icon className="w-3 h-3" />
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setEditMode((v) => !v);
              if (!editMode && autoRotate) setAutoRotate(false);
            }}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[10.5px] font-mono font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              editMode
                ? 'bg-sig-warn/25 text-sig-warn border-sig-warn/70'
                : 'bg-recess/70 text-ink-muted border-rule hover:border-rule-strong hover:text-ink'
            }`}
            title="Mode Edit: geser miniatur di atas cutting mat (Web + DB 1 paket)"
          >
            <Move className="w-3 h-3" />
            Mode Edit
          </button>

          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[10.5px] font-mono font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              autoRotate
                ? 'bg-sig-ok/20 text-sig-ok border-sig-ok/50'
                : 'bg-recess/70 text-ink-muted border-rule hover:border-rule-strong hover:text-ink'
            }`}
            title="Putar kamera otomatis saat presentasi"
          >
            <Orbit className="w-3 h-3" />
            Orbit
          </button>

          <button
            type="button"
            onClick={() => setResetSignal((n) => n + 1)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[10.5px] font-mono font-semibold border bg-recess/70 text-ink-muted border-rule hover:border-rule-strong hover:text-ink cursor-pointer whitespace-nowrap"
            title="Kembalikan sudut kamera 3D"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>

          <button
            type="button"
            onClick={onToggleStage3}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[10.5px] font-mono font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              showStage3
                ? 'bg-sig-warn/20 text-sig-warn border-sig-warn/50'
                : 'bg-recess/70 text-ink-muted border-rule hover:border-rule-strong'
            }`}
          >
            <Cloud className="w-3.5 h-3.5" />
            T3: {showStage3 ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={onTogglePresentation}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[10.5px] font-mono font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              presentationMode
                ? 'bg-sig-info/25 text-sig-info border-sig-info/60'
                : 'bg-board-elevated text-ink border-rule-strong hover:border-paper'
            }`}
            title="Mode Presentasi 1 Layar Penuh (tanpa scroll)"
          >
            {presentationMode ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                Keluar
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                Presentasi
              </>
            )}
          </button>
        </div>
      </div>

      {/* WIDE 3D WEBGL COCKPIT: ~78% Real-Time Three.js Scene + Slim 304px Spec Rail */}
      <div
        className={`grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_304px] gap-3 min-h-0 ${
          presentationMode ? 'flex-1 items-stretch overflow-hidden' : 'items-start'
        }`}
      >
        {/* LEFT: Interactive Three.js WebGL 3D Viewport */}
        <div
          className={`workbench-panel reg-corners overflow-hidden flex flex-col ${
            presentationMode ? 'h-full min-h-0' : ''
          }`}
        >
          <div className="px-3.5 py-1.5 border-b border-rule bg-recess/85 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-wider text-ink-muted">
              <span className="w-2 h-2 rounded-full bg-sig-ok lamp-pulse" />
              <span>3D-MINIATUR · Meja Kerja Fisik (Three.js r187 · Tanpa Neon)</span>
            </div>
            <div className="hidden md:flex items-center gap-3 font-mono text-[9.5px] text-ink-muted">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-1 rounded-full bg-sig-ok" /> 200 OK
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-1 rounded-full bg-sig-warn" /> 429 Limit
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-1 rounded-full bg-sig-danger" /> 403 / 504
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-1 rounded-full bg-sig-vpn" /> VPN / Tahap 3
              </span>
            </div>
          </div>

          <div
            className={
              presentationMode
                ? 'flex-1 min-h-0 relative'
                : 'h-[580px] sm:h-[620px] xl:h-[640px] relative'
            }
          >
            <Scene3DBlueprint
              securityMode={securityMode}
              stageFilter={stageFilter}
              showStage3={showStage3}
              selectedId={selectedId}
              onSelectNode={handleSelectNode}
              resetSignal={resetSignal}
              autoRotate={autoRotate}
              workbenchTheme={workbenchTheme}
              editMode={editMode}
              layout={layout}
              onLayoutChange={handleLayoutChange}
              onResetLayout={handleResetLayout}
            />
          </div>
        </div>

        {/* RIGHT: Slim 304px Spec Sheet + Network Contract Table */}
        <div
          className={`flex flex-col gap-3 min-h-0 ${
            presentationMode ? 'h-full overflow-hidden' : ''
          }`}
        >
          <div className="workbench-panel reg-corners overflow-hidden flex flex-col min-h-0 flex-1">
            <div
              className="px-3.5 py-2.5 border-b border-rule flex items-center justify-between shrink-0"
              style={{ background: `${selected.accent}1a` }}
            >
              <div className="min-w-0">
                <p className="font-mono text-[9.5px] uppercase tracking-widest" style={{ color: selected.accent }}>
                  SPEC SHEET · TAHAP {selected.stage}
                </p>
                <h3 className="font-display text-[15.5px] font-bold text-ink leading-tight truncate">
                  {selected.name}
                </h3>
              </div>
              <Server className="w-4 h-4 shrink-0" style={{ color: selected.accent }} />
            </div>

            <div className="p-3 space-y-2.5 text-[11.5px] overflow-y-auto wb-scroll">
              <div className="grid grid-cols-1 gap-1 font-mono bg-recess/85 border border-rule rounded px-2.5 py-2 text-[10px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ink-dim">IP</span>
                  <span className="text-ink font-semibold truncate">{selected.ip}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ink-dim">PORT</span>
                  <span className="text-ink font-semibold truncate">{selected.ports}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ink-dim">LIMIT</span>
                  <span className="text-sig-warn font-semibold truncate">{selected.limits}</span>
                </div>
              </div>

              <div>
                <h4 className="font-mono text-[9.5px] uppercase tracking-wider text-ink-dim flex items-center gap-1 mb-0.5">
                  <Info className="w-3 h-3 text-sig-info" /> Peran
                </h4>
                <p className="text-ink/90 leading-snug">{selected.role}</p>
              </div>

              <div>
                <h4 className="font-mono text-[9.5px] uppercase tracking-wider text-ink-dim flex items-center gap-1 mb-0.5">
                  <CheckCircle2 className="w-3 h-3 text-sig-ok" /> Kenapa Ada?
                </h4>
                <p className="text-ink-muted leading-snug">{selected.whyExists}</p>
              </div>

              <div className="px-2.5 py-2 rounded bg-sig-danger/10 border border-sig-danger/30">
                <h4 className="font-mono text-[9.5px] uppercase tracking-wider text-sig-danger flex items-center gap-1 mb-0.5">
                  <AlertTriangle className="w-3 h-3" /> Jika Tumbang
                </h4>
                <p className="text-ink/90 leading-snug">{selected.whenDown}</p>
              </div>

              <div className="pt-1 flex items-center justify-between font-mono text-[10px]">
                <span className="text-ink-dim flex items-center gap-1">
                  <Lock className="w-3 h-3 text-sig-warn" /> Mode:
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-bold ${
                    securityMode === 'secure'
                      ? 'bg-sig-ok/20 text-sig-ok'
                      : 'bg-sig-danger/20 text-sig-danger'
                  }`}
                >
                  {securityMode === 'secure' ? (
                    <ShieldCheck className="w-3 h-3" />
                  ) : (
                    <ShieldAlert className="w-3 h-3" />
                  )}
                  {securityMode.toUpperCase()}
                </span>
              </div>
            </div>
          </div>

          <div className="workbench-panel reg-corners overflow-hidden shrink-0">
            <div className="px-3 py-1.5 border-b border-rule bg-recess/80 flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-wider text-ink-muted">
              <Network className="w-3.5 h-3.5 text-sig-ok" />
              <span>Kontrak Jaringan Docker</span>
            </div>
            <table className="w-full text-left border-collapse font-mono text-[9.5px]">
              <thead>
                <tr className="border-b border-rule text-ink-dim uppercase">
                  <th className="py-1.5 px-2.5">Jaringan</th>
                  <th className="py-1.5 px-1.5">Subnet</th>
                  <th className="py-1.5 px-2 text-right">Mode</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule/70">
                {NETWORKS.filter((net) => showStage3 || net.stage !== 3).map((net) => (
                  <tr key={net.id} className="hover:bg-white/[0.03]">
                    <td className="py-1.5 px-2.5 font-semibold whitespace-nowrap" style={{ color: net.color }}>
                      {net.id === 'wg_vpn_net'
                        ? 'wireguard'
                        : net.label.replace('_net', '')}
                    </td>
                    <td className="py-1.5 px-1.5 text-ink whitespace-nowrap">{net.subnet}</td>
                    <td className="py-1.5 px-2 text-right whitespace-nowrap">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold ${
                          net.internal
                            ? 'bg-sig-ok/15 text-sig-ok'
                            : 'bg-sig-info/15 text-sig-info'
                        }`}
                      >
                        {net.internal ? 'internal' : 'edge'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
