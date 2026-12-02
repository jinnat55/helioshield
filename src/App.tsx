import { useEffect, useMemo, useRef, useState } from 'react';
import { assumptions, runScenario } from '../simulation';
import { hazardLevels, observed, transitHours } from './data/observed';
import { buildBriefing } from './briefing/briefing';
import { IMPACT_START, impactFactor } from './colors';
import Scene from './scene/Scene';
import { Header, DomainsPanel, Controls, SplitPanel, TracePanel, LimitsModal, RealityModal, Footer } from './panels/Panels';

const EVENT_ID = observed.cme.id;
const LABELS: Record<string, string> = Object.fromEntries([...assumptions.nodes, ...assumptions.mitigations].map((x) => [x.id, x.label]));
const RECOMMENDED = ['safe_mode', 'gnss_backup', 'grid_gic'];

const readHash = (): string[] => {
  const m = /m=([a-z_,]*)/.exec(window.location.hash);
  const ids = m && m[1] ? m[1].split(',') : [];
  return ids.filter((id) => assumptions.mitigations.some((x) => x.id === id));
};

export default function App() {
  const reduced = useMemo(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false, []);
  const [active, setActive] = useState<string[]>(readHash);
  const [progress, setProgress] = useState(reduced ? 1 : 0);
  const [playing, setPlaying] = useState(!reduced);
  const [split, setSplit] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [limits, setLimits] = useState(false);
  const [realityOpen, setRealityOpen] = useState(false);
  const last = useRef(0);

  useEffect(() => { window.location.hash = active.length ? `m=${active.join(',')}` : ''; }, [active]);
  useEffect(() => {
    if (!playing) return;
    let raf = 0; last.current = performance.now();
    const tick = (now: number) => {
      const dt = (now - last.current) / 1000; last.current = now;
      setProgress((p) => { const n = Math.min(1, p + dt / 17); if (n >= 1) setPlaying(false); return n; });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const baseline = useMemo(() => runScenario(assumptions, hazardLevels, EVENT_ID, []), []);
  const protectedRes = useMemo(() => runScenario(assumptions, hazardLevels, EVENT_ID, active), [active]);
  const briefing = useMemo(() => buildBriefing(baseline, protectedRes, LABELS), [baseline, protectedRes]);

  const impact = impactFactor(progress);
  const exposureNow = useMemo(() => Object.fromEntries(Object.values(protectedRes.nodes).map((n) => [n.id, n.exposure * impact])), [protectedRes, impact]);
  const toggle = (id: string) => setActive((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));
  const hours = transitHours();
  const phase = progress < IMPACT_START
    ? `CME in transit · T+${Math.round((progress / IMPACT_START) * hours)} h of ${hours} h`
    : impact < 0.99 ? 'Shock arrival' : 'Storm underway · G5 conditions';

  return (
    <div className="app">
      <Scene progress={progress} exposure={exposureNow} hazardG={hazardLevels.G / 5} selected={selected} onSelect={setSelected} reducedMotion={reduced} />
      <Header onLimits={() => setLimits(true)} onReality={() => setRealityOpen(true)} />
      <DomainsPanel result={protectedRes} impact={impact} selected={selected} onSelect={setSelected} />
      {selected && <TracePanel result={protectedRes} id={selected} onClose={() => setSelected(null)} />}
      {split && <SplitPanel base={baseline} prot={protectedRes} briefing={briefing} active={active}
        onRecommend={() => setActive(RECOMMENDED)} onClose={() => setSplit(false)} labels={LABELS} />}
      <Controls progress={progress} playing={playing} phase={phase} active={active}
        onToggle={toggle} onPlay={() => { if (progress >= 1) setProgress(0); setPlaying((p) => !p); }}
        onScrub={(v) => { setPlaying(false); setProgress(v); }} onSplit={() => setSplit((s) => !s)} splitOpen={split} />
      <Footer scenarioId={protectedRes.scenarioId} version={assumptions.version} />
      {limits && <LimitsModal onClose={() => setLimits(false)} />}
      {realityOpen && <RealityModal result={baseline} labels={LABELS} onClose={() => setRealityOpen(false)} />}
    </div>
  );
}
