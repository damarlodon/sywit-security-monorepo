import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Square,
  RotateCcw,
  Terminal,
  Activity,
  ShieldAlert,
  ShieldCheck,
  AlertOctagon,
  Zap,
} from 'lucide-react';
import {
  OBSERVED_BENCHMARKS,
  SCENARIOS,
  type SecurityMode,
} from '../data/architecture';

interface DdosSimulatorTabProps {
  securityMode: SecurityMode;
  onChangeMode: (mode: SecurityMode) => void;
}

interface SimLogLine {
  id: number;
  ts: string;
  ip: string;
  endpoint: string;
  status: '200' | '403' | '429' | '504';
  note: string;
}

type SimState = 'idle' | 'running' | 'post_attack_hang';

export default function DdosSimulatorTab({
  securityMode,
  onChangeMode,
}: DdosSimulatorTabProps) {
  const [scenarioId, setScenarioId] = useState<1 | 2 | 3 | 4 | 5>(
    securityMode === 'vulnerable' ? 2 : 3
  );
  const [users, setUsers] = useState<number>(120);
  const [simState, setSimState] = useState<SimState>('idle');
  const [logs, setLogs] = useState<SimLogLine[]>([]);
  const [stats, setStats] = useState({
    cpu: 0.19,
    memMb: 70.1,
    pids: 6,
    gwNetMb: 0.1,
    webNetMb: 0.05,
    rps: 0,
    totalReq: 0,
    okCount: 0,
    block403: 0,
    limit429: 0,
    err504: 0,
    latencyMs: 12,
  });
  const logIdRef = useRef(1);

  const scenario = useMemo(
    () => SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0],
    [scenarioId]
  );

  // Sync recommended SECURITY_MODE when switching scenarios
  const handleSelectScenario = (id: 1 | 2 | 3 | 4 | 5) => {
    const spec = SCENARIOS.find((s) => s.id === id);
    setScenarioId(id);
    setSimState('idle');
    if (spec) onChangeMode(spec.defaultMode);
    setStats({
      cpu: 0.18,
      memMb: 70.1,
      pids: 6,
      gwNetMb: 0.1,
      webNetMb: 0.05,
      rps: 0,
      totalReq: 0,
      okCount: 0,
      block403: 0,
      limit429: 0,
      err504: 0,
      latencyMs: 12,
    });
    setLogs([]);
  };

  // Core simulation loop
  useEffect(() => {
    if (simState === 'idle') return;

    const timer = window.setInterval(() => {
      const now = new Date().toTimeString().slice(0, 8);
      const isExternal = scenarioId === 2 || scenarioId === 3;
      const isInternal = scenarioId === 4;
      const isNormal = scenarioId === 1 || scenarioId === 5;
      const scale = users / 100;

      const endpoint =
        Math.random() < 0.8 ? 'POST /api/reports/generate' : 'GET /api/search?q=ab';

      let ip = '172.30.0.1';
      if (isExternal) ip = `172.29.0.${11 + Math.floor(Math.random() * 4)}`;
      if (isInternal) ip = `172.28.0.${21 + Math.floor(Math.random() * 4)}`;

      let status: SimLogLine['status'] = '200';
      let note = 'OK';

      if (simState === 'post_attack_hang') {
        status = '504';
        note = 'QueuePool TimeoutError (30s) — 46 threads macet!';
        ip = '172.30.0.1';
        setStats((prev) => ({
          ...prev,
          cpu: 2.35,
          memMb: Math.max(113.5, prev.memMb * 0.96),
          pids: 46,
          rps: 0,
          err504: prev.err504 + 1,
          latencyMs: 10000,
        }));
      } else if (isNormal) {
        status = '200';
        note = 'Akses normal via Nginx (:80)';
        setStats((prev) => ({
          ...prev,
          cpu: 0.25,
          memMb: 70.4,
          pids: 6,
          gwNetMb: +(prev.gwNetMb + 0.02).toFixed(2),
          webNetMb: +(prev.webNetMb + 0.02).toFixed(2),
          rps: 4,
          totalReq: prev.totalReq + 4,
          okCount: prev.okCount + 4,
          latencyMs: 14,
        }));
      } else if (securityMode === 'vulnerable') {
        // Both external and internal hit sywit-web unfiltered!
        const nextMem = Math.min(256, stats.memMb + 18 * scale);
        const overloaded = nextMem >= 235;
        status = overloaded ? '504' : '200';
        note = overloaded
          ? 'upstream timed out (110) — RAM 100% thrashing'
          : 'Diteruskan tanpa filter ke sywit-web';
        const batch = Math.round(140 * scale);
        setStats((prev) => {
          const m = Math.min(256, +(prev.memMb + 18 * scale).toFixed(1));
          const isHot = m >= 235;
          return {
            ...prev,
            cpu: isHot ? +(1.6 + Math.random() * 4).toFixed(2) : +(42 + Math.random() * 8).toFixed(2),
            memMb: m,
            pids: isHot ? 46 : Math.min(46, prev.pids + 6),
            gwNetMb: +(prev.gwNetMb + 1.8 * scale).toFixed(2),
            webNetMb: +(prev.webNetMb + 1.75 * scale).toFixed(2),
            rps: isHot ? Math.round(45 * scale) : Math.round(180 * scale),
            totalReq: prev.totalReq + batch,
            okCount: isHot ? prev.okCount : prev.okCount + batch,
            err504: isHot ? prev.err504 + batch : prev.err504,
            latencyMs: isHot ? 10000 : Math.round(850 * scale),
          };
        });
      } else if (isExternal && securityMode === 'secure') {
        // Geo block runs BEFORE limit_req -> pure 403!
        status = '403';
        note = 'geo $blocked_client_ip -> 403 Forbidden (rewrite phase)';
        const batch = Math.round(620 * scale);
        setStats((prev) => ({
          ...prev,
          cpu: +(0.12 + Math.random() * 0.08).toFixed(2),
          memMb: 70.1,
          pids: 6,
          gwNetMb: +(prev.gwNetMb + 4.2 * scale).toFixed(2),
          webNetMb: +(prev.webNetMb + 0.001).toFixed(3),
          rps: Math.round(628 * scale),
          totalReq: prev.totalReq + batch,
          block403: prev.block403 + batch,
          latencyMs: 2,
        }));
      } else if (isInternal && securityMode === 'secure') {
        // Internal passes geo filter -> hits limit_req -> 429!
        const allowed = Math.random() < 0.04;
        status = allowed ? '200' : '429';
        note = allowed
          ? 'Kuota limit_req tersedia (1-5 r/s)'
          : 'limiting requests by zone report_limit / api_limit';
        const batch = Math.round(420 * scale);
        const passed = Math.max(1, Math.round(batch * 0.02));
        setStats((prev) => ({
          ...prev,
          cpu: +(6.5 + Math.random() * 4).toFixed(2),
          memMb: +(74 + Math.random() * 8).toFixed(1),
          pids: 8,
          gwNetMb: +(prev.gwNetMb + 3.1 * scale).toFixed(2),
          webNetMb: +(prev.webNetMb + 0.08 * scale).toFixed(2),
          rps: Math.round(420 * scale),
          totalReq: prev.totalReq + batch,
          okCount: prev.okCount + passed,
          limit429: prev.limit429 + (batch - passed),
          latencyMs: 6,
        }));
      }

      const line: SimLogLine = {
        id: logIdRef.current++,
        ts: now,
        ip,
        endpoint: simState === 'post_attack_hang' ? 'GET /api/health' : endpoint,
        status,
        note,
      };
      setLogs((prev) => [line, ...prev].slice(0, 14));
    }, 650);

    return () => window.clearInterval(timer);
  }, [simState, scenarioId, securityMode, users, stats.memMb]);

  const handleStopAndHang = () => {
    setSimState('post_attack_hang');
  };

  const handleRecover = () => {
    setSimState('idle');
    setStats((prev) => ({
      ...prev,
      cpu: 0.18,
      memMb: 70.1,
      pids: 6,
      rps: 0,
      latencyMs: 12,
    }));
    setLogs((prev) => [
      {
        id: logIdRef.current++,
        ts: new Date().toTimeString().slice(0, 8),
        ip: '172.30.0.1',
        endpoint: 'GET /api/health',
        status: '200',
        note: 'RECOVERY: sywit-web di-restart — antrean QueuePool bersih!',
      },
      ...prev,
    ]);
  };

  const memPct = Math.min(100, (stats.memMb / 256) * 100);
  const statusColor = (s: SimLogLine['status']) => {
    if (s === '200') return 'text-sig-ok';
    if (s === '429') return 'text-sig-warn';
    return 'text-sig-danger';
  };

  const isBackBlocked = stats.memMb >= 235 || simState === 'post_attack_hang';

  return (
    <div className="space-y-5">
      {/* Scenario Selector Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {SCENARIOS.map((sc) => {
          const active = sc.id === scenarioId;
          const badgeColor =
            sc.expectedCode === '200'
              ? 'text-sig-ok border-sig-ok/40 bg-sig-ok/10'
              : sc.expectedCode === '429'
              ? 'text-sig-warn border-sig-warn/40 bg-sig-warn/10'
              : 'text-sig-danger border-sig-danger/40 bg-sig-danger/10';
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => handleSelectScenario(sc.id)}
              className={`text-left p-3.5 rounded border transition-all cursor-pointer ${
                active
                  ? 'bg-board-elevated border-paper shadow-lg'
                  : 'bg-board/80 border-rule hover:border-rule-strong'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="font-mono text-[10.5px] font-bold text-ink-dim">
                  {sc.code}
                </span>
                <span className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded border ${badgeColor}`}>
                  HTTP {sc.expectedCode}
                </span>
              </div>
              <p className="font-display text-[13px] font-bold text-ink leading-snug">
                {sc.title}
              </p>
              <p className="text-[11px] text-ink-muted mt-1 leading-snug">{sc.analogy}</p>
            </button>
          );
        })}
      </div>

      {/* Control Desk */}
      <div className="workbench-panel reg-corners p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-xl">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
            <span className="text-ink-dim">{scenario.code}</span>
            <span className="text-sig-info">{scenario.profile}</span>
            <span className="text-ink-dim">•</span>
            <span className="text-ink">{scenario.sourceIp}</span>
          </div>
          <p className="text-sm text-ink-muted leading-relaxed">{scenario.summary}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Users Slider */}
          <div className="px-3 py-2 rounded bg-recess border border-rule">
            <div className="flex items-center justify-between gap-4 font-mono text-[10px] text-ink-dim mb-1">
              <span>VIRTUAL USERS</span>
              <span className="text-ink font-bold">{users}</span>
            </div>
            <input
              type="range"
              min={20}
              max={200}
              step={10}
              value={users}
              onChange={(e) => setUsers(Number(e.target.value))}
              className="w-32 accent-sig-warn cursor-pointer"
            />
          </div>

          <button
            type="button"
            onClick={() => setSimState('running')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-sig-ok text-[#0e1a15] font-mono text-xs font-bold hover:brightness-110 transition cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            {simState === 'running' ? 'BERJALAN...' : 'START SIMULASI'}
          </button>

          {simState === 'running' && (scenarioId === 2 || securityMode === 'vulnerable') ? (
            <button
              type="button"
              onClick={handleStopAndHang}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded bg-sig-danger/20 border border-sig-danger text-sig-danger font-mono text-xs font-bold hover:bg-sig-danger/30 cursor-pointer"
            >
              <AlertOctagon className="w-3.5 h-3.5" />
              STOP (Lihat Hang!)
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSimState('idle')}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded bg-recess border border-rule text-ink-muted font-mono text-xs font-bold hover:border-rule-strong hover:text-ink cursor-pointer"
            >
              <Square className="w-3.5 h-3.5" />
              STOP
            </button>
          )}

          {isBackBlocked && (
            <button
              type="button"
              onClick={handleRecover}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded bg-sig-info text-[#0b1822] font-mono text-xs font-bold hover:brightness-110 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              RECOVERY (restart)
            </button>
          )}
        </div>
      </div>

      {/* Live Pipeline Animation */}
      <div className="workbench-panel reg-corners p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-ink-muted">
            <Zap className="w-3.5 h-3.5 text-sig-warn" />
            <span>Alur Paket Real-Time — {scenario.title}</span>
          </div>
          <div className="inline-flex items-center gap-2 font-mono text-[11px]">
            <span className="text-ink-dim">Mode Gate:</span>
            <button
              type="button"
              onClick={() => onChangeMode(securityMode === 'secure' ? 'vulnerable' : 'secure')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border font-bold cursor-pointer ${
                securityMode === 'secure'
                  ? 'bg-sig-ok/20 text-sig-ok border-sig-ok/50'
                  : 'bg-sig-danger/20 text-sig-danger border-sig-danger/50'
              }`}
            >
              {securityMode === 'secure' ? (
                <ShieldCheck className="w-3.5 h-3.5" />
              ) : (
                <ShieldAlert className="w-3.5 h-3.5" />
              )}
              {securityMode.toUpperCase()}
            </button>
          </div>
        </div>

        <svg viewBox="0 0 920 132" className="w-full h-auto">
          {/* Source */}
          <rect x="12" y="24" width="180" height="84" rx="5" fill="#182729" stroke={scenarioId === 2 || scenarioId === 3 ? '#E85656' : scenarioId === 4 ? '#E5A93C' : '#4DA3E8'} strokeWidth="1.6" />
          <text x="26" y="48" fill="#9EB3AD" fontFamily="JetBrains Mono" fontSize="9.5">PENGIRIM</text>
          <text x="26" y="69" fill="#EDF3EF" fontFamily="Space Grotesk" fontSize="14" fontWeight="700">{scenario.sourceLabel}</text>
          <text x="26" y="90" fill="#9EB3AD" fontFamily="JetBrains Mono" fontSize="10">{scenario.sourceIp}</text>

          {/* Line 1: Source -> Nginx */}
          <line
            x1="194"
            y1="66"
            x2="334"
            y2="66"
            stroke={simState === 'running' ? (securityMode === 'secure' ? '#E5A93C' : '#E85656') : 'rgba(214,232,224,0.25)'}
            strokeWidth={simState === 'running' ? '3' : '1.5'}
            className={simState === 'running' ? 'flow-line-fast' : ''}
          />
          <text x="264" y="54" textAnchor="middle" fill="#EDF3EF" fontFamily="JetBrains Mono" fontSize="10" fontWeight="700">
            {stats.rps > 0 ? `${stats.rps} RPS` : 'IDLE'}
          </text>

          {/* Nginx */}
          <rect x="336" y="20" width="212" height="92" rx="5" fill="#182729" stroke={securityMode === 'secure' ? '#2CC27E' : '#E85656'} strokeWidth="1.8" />
          <text x="350" y="42" fill={securityMode === 'secure' ? '#2CC27E' : '#E85656'} fontFamily="JetBrains Mono" fontSize="9.5" fontWeight="700">
            NGINX GATEWAY (:80)
          </text>
          <text x="350" y="64" fill="#EDF3EF" fontFamily="Space Grotesk" fontSize="13.5" fontWeight="700">
            {securityMode === 'secure' ? 'GEO + LIMIT_REQ AKTIF' : 'UNFILTERED (allow all)'}
          </text>
          <text x="350" y="84" fill="#9EB3AD" fontFamily="JetBrains Mono" fontSize="9.5">
            {securityMode === 'secure'
              ? scenarioId === 3
                ? 'Block 172.29.0.0/24 → 403'
                : scenarioId === 4
                ? 'Rate 1-5r/s → 429'
                : 'Allow 172.30.0.1 → 200'
              : 'Meneruskan 100% beban'}
          </text>
          <text x="350" y="100" fill="#9EB3AD" fontFamily="JetBrains Mono" fontSize="9">
            proxy_read_timeout: 10s
          </text>

          {/* Line 2: Nginx -> sywit-web */}
          <line
            x1="550"
            y1="66"
            x2="684"
            y2="66"
            stroke={
              isBackBlocked
                ? '#E85656'
                : securityMode === 'secure' && (scenarioId === 3 || scenarioId === 4)
                ? 'rgba(44,194,126,0.4)'
                : simState === 'running'
                ? '#E85656'
                : 'rgba(214,232,224,0.25)'
            }
            strokeWidth={simState === 'running' && securityMode === 'vulnerable' ? '3.5' : '1.8'}
            className={simState === 'running' && securityMode === 'vulnerable' ? 'flow-line-fast' : ''}
          />
          <text
            x="617"
            y="54"
            textAnchor="middle"
            fill={isBackBlocked ? '#E85656' : '#9EB3AD'}
            fontFamily="JetBrains Mono"
            fontSize="9.5"
            fontWeight="700"
          >
            {scenarioId === 3 && securityMode === 'secure'
              ? '0% TEMBUS'
              : scenarioId === 4 && securityMode === 'secure'
              ? '~2% TEMBUS'
              : isBackBlocked
              ? 'TIMEOUT 504'
              : ':8000'}
          </text>

          {/* sywit-web */}
          <rect x="686" y="20" width="220" height="92" rx="5" fill={isBackBlocked ? '#321c1e' : '#182729'} stroke={isBackBlocked ? '#E85656' : '#4DA3E8'} strokeWidth="1.8" />
          <text x="700" y="42" fill={isBackBlocked ? '#E85656' : '#4DA3E8'} fontFamily="JetBrains Mono" fontSize="9.5" fontWeight="700">
            SYWIT-WEB (:8000)
          </text>
          <text x="700" y="64" fill="#EDF3EF" fontFamily="Space Grotesk" fontSize="13.5" fontWeight="700">
            {simState === 'post_attack_hang'
              ? 'HANG (QueuePool Penuh!)'
              : isBackBlocked
              ? 'TUMBANG (RAM 100%)'
              : 'SEHAT & RESPONSIF'}
          </text>
          <text x="700" y="84" fill="#9EB3AD" fontFamily="JetBrains Mono" fontSize="9.5">
            RAM: {stats.memMb.toFixed(1)} / 256 MiB • PIDS: {stats.pids}
          </text>
          <text x="700" y="100" fill="#9EB3AD" fontFamily="JetBrains Mono" fontSize="9">
            Latensi: {stats.latencyMs} ms
          </text>
        </svg>
      </div>

      {/* Live Metrics (docker stats look) + Nginx Log Monitor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 workbench-panel reg-corners p-4 space-y-4">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-ink-muted">
            <Activity className="w-3.5 h-3.5 text-sig-ok" />
            <span>Simulasi docker stats (sywit-web)</span>
          </div>

          <div className="space-y-3 font-mono text-xs">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-ink-dim">MEM USAGE / LIMIT</span>
                <span className={memPct > 85 ? 'text-sig-danger font-bold' : 'text-ink'}>
                  {stats.memMb.toFixed(1)} MiB / 256 MiB ({memPct.toFixed(0)}%)
                </span>
              </div>
              <div className="h-2.5 rounded-sm bg-recess border border-rule overflow-hidden">
                <div
                  className="h-full transition-all duration-300"
                  style={{
                    width: `${memPct}%`,
                    backgroundColor: memPct > 85 ? '#E85656' : memPct > 60 ? '#E5A93C' : '#2CC27E',
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-2.5 rounded bg-recess border border-rule">
                <p className="text-[10px] text-ink-dim">CPU %</p>
                <p className="text-lg font-bold text-ink mt-0.5">{stats.cpu.toFixed(2)}%</p>
              </div>
              <div className="p-2.5 rounded bg-recess border border-rule">
                <p className="text-[10px] text-ink-dim">PIDS (THREADS)</p>
                <p className={`text-lg font-bold mt-0.5 ${stats.pids > 20 ? 'text-sig-danger' : 'text-sig-ok'}`}>
                  {stats.pids}
                </p>
              </div>
              <div className="p-2.5 rounded bg-recess border border-rule">
                <p className="text-[10px] text-ink-dim">NET GATEWAY</p>
                <p className="text-sm font-bold text-sig-info mt-0.5">{stats.gwNetMb} MB</p>
              </div>
              <div className="p-2.5 rounded bg-recess border border-rule">
                <p className="text-[10px] text-ink-dim">NET KE SYWIT-WEB</p>
                <p className={`text-sm font-bold mt-0.5 ${stats.webNetMb > 5 ? 'text-sig-danger' : 'text-sig-ok'}`}>
                  {stats.webNetMb} MB
                </p>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1.5 text-center pt-1">
              <div className="p-2 rounded bg-sig-ok/10 border border-sig-ok/30">
                <p className="text-[9.5px] text-sig-ok">200</p>
                <p className="text-xs font-bold text-ink">{stats.okCount}</p>
              </div>
              <div className="p-2 rounded bg-sig-danger/10 border border-sig-danger/30">
                <p className="text-[9.5px] text-sig-danger">403</p>
                <p className="text-xs font-bold text-ink">{stats.block403}</p>
              </div>
              <div className="p-2 rounded bg-sig-warn/10 border border-sig-warn/30">
                <p className="text-[9.5px] text-sig-warn">429</p>
                <p className="text-xs font-bold text-ink">{stats.limit429}</p>
              </div>
              <div className="p-2 rounded bg-sig-danger/20 border border-sig-danger/40">
                <p className="text-[9.5px] text-sig-danger">504</p>
                <p className="text-xs font-bold text-ink">{stats.err504}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 workbench-panel reg-corners overflow-hidden flex flex-col">
          <div className="px-4 py-2.5 border-b border-rule bg-recess/80 flex items-center justify-between font-mono text-[11px] text-ink-muted">
            <span className="inline-flex items-center gap-2">
              <Terminal className="w-3.5 h-3.5 text-sig-ok" />
              docker logs -f security-nginx-gateway (simulasi)
            </span>
            <span className="text-[10px] text-ink-dim">
              {simState === 'post_attack_hang'
                ? 'POST-ATTACK HANG'
                : simState === 'running'
                ? 'LIVE STREAM'
                : 'STANDBY'}
            </span>
          </div>

          <div className="bg-recess p-3.5 font-mono text-[11px] leading-relaxed h-[268px] overflow-y-auto wb-scroll space-y-1">
            {logs.length === 0 ? (
              <p className="text-ink-dim">
                Klik &quot;START SIMULASI&quot; di atas untuk melihat keputusan Nginx baris demi baris...
              </p>
            ) : (
              logs.map((l) => (
                <div key={l.id} className="flex flex-wrap gap-x-2 border-b border-white/[0.04] pb-1">
                  <span className="text-ink-dim">[{l.ts}]</span>
                  <span className="text-sig-info">{l.ip}</span>
                  <span className="text-ink">&quot;{l.endpoint}&quot;</span>
                  <span className={`font-bold ${statusColor(l.status)}`}>{l.status}</span>
                  <span className="text-ink-muted">— {l.note}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Real Observed Comparison Table (actual lab measurements!) */}
      <div className="workbench-panel reg-corners overflow-hidden">
        <div className="px-4 py-2.5 border-b border-rule bg-recess/70 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-wider text-ink-muted">
          <span>Hasil Pengukuran Nyata dari Pengujian Anda (20 Des 2026)</span>
          <span className="text-sig-ok">Skenario 2 vs Skenario 3</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-rule font-mono text-[10.5px] text-ink-dim uppercase">
                <th className="py-2.5 px-4">Metrik</th>
                <th className="py-2.5 px-4 text-sig-danger">Skenario 2 (vulnerable)</th>
                <th className="py-2.5 px-4 text-sig-ok">Skenario 3 (secure)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule/70">
              {OBSERVED_BENCHMARKS.map((row) => (
                <tr key={row.metric} className="hover:bg-white/[0.02]">
                  <td className="py-2.5 px-4 font-semibold text-ink">{row.metric}</td>
                  <td className="py-2.5 px-4 font-mono text-sig-danger/95">{row.vuln}</td>
                  <td className="py-2.5 px-4 font-mono text-sig-ok">{row.secure}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
