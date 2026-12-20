import { useState } from 'react';
import {
  AlertTriangle,
  Wrench,
  BookOpen,
  ShieldCheck,
  Terminal,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { INCIDENT_CASES, LOCUST_GLOSSARY } from '../data/architecture';

export default function IncidentClinicTab() {
  const [openId, setOpenId] = useState<string>(INCIDENT_CASES[0].id);

  const sevStyle = (sev: 'critical' | 'high' | 'medium') => {
    if (sev === 'critical') return 'bg-sig-danger/20 text-sig-danger border-sig-danger/50';
    if (sev === 'high') return 'bg-sig-warn/20 text-sig-warn border-sig-warn/50';
    return 'bg-sig-info/20 text-sig-info border-sig-info/50';
  };

  return (
    <div className="space-y-5">
      {/* Real Incident Cases */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-ink-dim">
          <AlertTriangle className="w-4 h-4 text-sig-warn" />
          <span>Catatan Insiden Nyata dari Pengujian Lab (20 Des 2026)</span>
        </div>

        {INCIDENT_CASES.map((item) => {
          const isOpen = openId === item.id;
          return (
            <div key={item.id} className="workbench-panel reg-corners overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? '' : item.id)}
                className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-white/[0.02] cursor-pointer"
              >
                <div className="flex flex-wrap items-center gap-3 min-w-0">
                  <span className="font-mono text-xs font-bold text-ink-dim">{item.code}</span>
                  <span className={`font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${sevStyle(item.severity)}`}>
                    {item.severity}
                  </span>
                  <span className="font-display text-[15px] font-bold text-ink">
                    {item.title}
                  </span>
                </div>
                {isOpen ? (
                  <ChevronUp className="w-4 h-4 text-ink-muted shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-ink-muted shrink-0" />
                )}
              </button>

              {isOpen && (
                <div className="px-5 pb-5 pt-1 border-t border-rule grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-3">
                    <div>
                      <p className="font-mono text-[10px] uppercase text-ink-dim mb-1">Gejala</p>
                      <p className="text-ink/90 leading-relaxed text-[13px]">{item.symptom}</p>
                    </div>
                    <div>
                      <p className="font-mono text-[10px] uppercase text-ink-dim mb-1">Akar Masalah (Root Cause)</p>
                      <p className="text-ink-muted leading-relaxed">{item.rootCause}</p>
                    </div>
                    <div className="p-3 rounded bg-recess border border-rule font-mono text-[11px] text-sig-danger break-all">
                      <span className="text-ink-dim block text-[9.5px] mb-1">BUKTI LOG / KODE</span>
                      {item.evidence}
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="p-3.5 rounded bg-sig-ok/10 border border-sig-ok/35">
                      <p className="font-mono text-[10px] uppercase text-sig-ok mb-1 flex items-center gap-1.5 font-bold">
                        <Wrench className="w-3.5 h-3.5" /> Langkah Perbaikan / Recovery
                      </p>
                      <p className="text-ink/90 leading-relaxed">{item.fix}</p>
                    </div>
                    <div className="p-3.5 rounded bg-sig-info/10 border border-sig-info/35">
                      <p className="font-mono text-[10px] uppercase text-sig-info mb-1 flex items-center gap-1.5 font-bold">
                        <ShieldCheck className="w-3.5 h-3.5" /> Pencegahan Arsitektur
                      </p>
                      <p className="text-ink-muted leading-relaxed">{item.prevention}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Locust UI Glossary */}
      <div className="workbench-panel reg-corners overflow-hidden">
        <div className="px-5 py-3 border-b border-rule bg-recess/70 flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-ink-muted">
          <BookOpen className="w-3.5 h-3.5 text-sig-warn" />
          <span>Kamus Menu Locust Web UI (:8089)</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 p-4">
          {LOCUST_GLOSSARY.map((g) => (
            <div key={g.term} className="p-3 rounded bg-recess/70 border border-rule">
              <p className="font-mono text-xs font-bold text-sig-warn mb-1">{g.term}</p>
              <p className="text-xs text-ink-muted leading-relaxed">{g.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Cheat-Sheet Commands */}
      <div className="workbench-panel reg-corners p-5 space-y-3">
        <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-ink-muted">
          <Terminal className="w-3.5 h-3.5 text-sig-ok" />
          <span>Perintah Operasional Lab (Copy-Paste)</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono text-[11.5px]">
          {[
            { label: 'Pindah ke Mode Rentan (Skenario 2)', cmd: './scripts/switch_mode.sh vulnerable' },
            { label: 'Pindah ke Mode Aman (Skenario 3 & 4)', cmd: './scripts/switch_mode.sh secure' },
            { label: 'Nyalakan Bot External (172.29.0.11-14)', cmd: 'docker compose -f docker-compose.lab.yml --profile ddos-external up -d' },
            { label: 'Nyalakan Bot Internal (172.28.0.21-24)', cmd: 'docker compose -f docker-compose.lab.yml --profile ddos-internal up -d' },
            { label: 'Recovery Cepat Jika sywit-web Hang', cmd: 'docker restart sywit-web' },
            { label: 'Matikan Semua Container Lab (Skenario 5)', cmd: './scripts/teardown.sh' },
          ].map((c) => (
            <div key={c.label} className="p-3 rounded bg-recess border border-rule space-y-1">
              <p className="text-[10px] text-ink-dim uppercase">{c.label}</p>
              <code className="block text-sig-ok break-all select-all">{c.cmd}</code>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
