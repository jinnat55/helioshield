import { useEffect, useRef } from 'react';
import { assumptions, summarize, type ScenarioResult } from '../../simulation';
import { hazardLevels, noaaNotes, observed, reality, timeline, transitHours } from '../data/observed';
import type { Briefing } from '../briefing/briefing';
import { expCss, expTextCss } from '../colors';

const pct = (x: number) => Math.round(x * 100);
const NOTE = 'Simulated impact, not a forecast';
const Tech = ({ children }: { children: string }) => <span className="tech">{children}</span>;
const Chip = ({ kind, children }: { kind: 'obs' | 'noaa' | 'assumed'; children: React.ReactNode }) => <span className={`chip ${kind}`}>{children}</span>;

export function Header({ onLimits, onReality }: { onLimits: () => void; onReality: () => void }) {
  const best = observed.cme.analyses[0];
  return (
    <header className="card header">
      <Tech>DONKI feed</Tech>
      <h1>HELIOSHIELD</h1>
      <p className="tag">The storm is real. The consequences are scenarios.</p>
      <div className="badge">Historical replay · not a forecast</div>
      <dl className="facts">
        <div><dt>Event</dt><dd>May 2024 Gannon storm</dd></div>
        <div><dt>CME</dt><dd><Chip kind="obs">{observed.cme.id}</Chip></dd></div>
        <div><dt>Speed</dt><dd><Chip kind="obs">{best.speedKmS} km/s</Chip> · transit {transitHours()} h</dd></div>
        <div><dt>Hazard</dt><dd><Chip kind="noaa">G{hazardLevels.G}</Chip> <Chip kind="noaa">R{hazardLevels.R}</Chip> <Chip kind="noaa">S{hazardLevels.S}+</Chip></dd></div>
      </dl>
      <div className="legend"><Chip kind="obs">observed</Chip><Chip kind="noaa">NOAA-derived</Chip><Chip kind="assumed">assumed</Chip></div>
      <button className="link" onClick={onLimits}>What this model cannot tell you</button>
      <button className="link" onClick={onReality}>Reality check: what really happened</button>
    </header>
  );
}

export function DomainsPanel({ result, impact, selected, onSelect }: { result: ScenarioResult; impact: number; selected: string | null; onSelect: (id: string) => void }) {
  const groups: [string, boolean][] = [['Infrastructure', false], ['Dependent services', true]];
  return (
    <aside className="card domains" aria-label="Simulated impact by domain">
      <Tech>Graph engine</Tech>
      <h2>Simulated impact</h2>
      {groups.map(([title, svc]) => (
        <section key={title}>
          <h3>{title}</h3>
          <ul>
            {assumptions.nodes.filter((n) => (n.domain === 'service') === svc).map((n) => {
              const r = result.nodes[n.id]; const e = r.exposure * impact;
              return (
                <li key={n.id}>
                  <button className={`row ${selected === n.id ? 'sel' : ''}`} onClick={() => onSelect(n.id)} aria-label={`${n.label}: exposure ${impact < 0.05 ? 'pending' : pct(e)}, availability ${pct(r.availability)}. Open evidence.`}>
                    <span className="name">{n.label}</span>
                    <span className="avail">avail {pct(r.availability)}</span>
                    <span className="num">{impact < 0.05 ? '—' : pct(e)}</span>
                    <span className="bar"><i style={{ width: `${pct(e)}%`, background: expCss(e) }} /></span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <p className="note">{NOTE}. Exposure and availability are 0–100 indices from HELIOSHIELD’s own model.</p>
    </aside>
  );
}

interface CtrlProps {
  progress: number; playing: boolean; phase: string; active: string[];
  onToggle: (id: string) => void; onPlay: () => void; onScrub: (v: number) => void; onSplit: () => void; splitOpen: boolean;
}
export function Controls(p: CtrlProps) {
  return (
    <section className="card controls" aria-label="Replay and decisions">
      <Tech>Three.js scene</Tech>
      <div className="replay">
        <button className="btn" onClick={p.onPlay} aria-label={p.playing ? 'Pause replay' : 'Play replay'}>{p.playing ? 'Pause' : p.progress >= 1 ? 'Replay' : 'Play'}</button>
        <input type="range" min={0} max={1} step={0.001} value={p.progress} onChange={(e) => p.onScrub(parseFloat(e.target.value))} aria-label="Replay timeline" />
        <span className="phase" aria-live="polite">{p.phase}</span>
        <button className="btn primary" onClick={p.onSplit} aria-expanded={p.splitOpen}>{p.splitOpen ? 'Hide Decision Split' : 'Decision Split'}</button>
      </div>
      <details className="timeline">
        <summary>Real event timeline (NASA DONKI)</summary>
        <ol>
          {timeline.map((e) => (
            <li key={e.id}>
              <span className="tl-time">{e.time}</span>
              <span className="tl-label">{e.label}</span>
              <code>{e.id}</code>
              {e.progress !== undefined
                ? <button className="btn tl-go" onClick={() => p.onScrub(e.progress as number)}>Jump</button>
                : <span className="tl-after">after impact</span>}
            </li>
          ))}
        </ol>
        <p className="tl-note">Replay time maps launch to shock arrival linearly. Events after the shock are listed but not placed on the scrubber.</p>
      </details>
      <div className="mits" role="group" aria-label="Mitigation decisions">
        {assumptions.mitigations.map((m) => {
          const on = p.active.includes(m.id);
          return (
            <button key={m.id} className={`mit ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => p.onToggle(m.id)}>
              <strong>{m.label}</strong>
              <span><b className="good">−{pct(m.effect)}% exposure</b> · <b className="cost">−{pct(m.availabilityCost)}% availability</b></span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function SplitPanel({ base, prot, briefing, active, onRecommend, onClose, labels }: {
  base: ScenarioResult; prot: ScenarioResult; briefing: Briefing; active: string[]; onRecommend: () => void; onClose: () => void; labels: Record<string, string>;
}) {
  const sb = summarize(base), sp = summarize(prot);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);
  const Col = ({ title, r, s, tone }: { title: string; r: ScenarioResult; s: ReturnType<typeof summarize>; tone: string }) => (
    <div className={`col ${tone}`}>
      <h3>{title}</h3>
      <div className="big"><b>{pct(s.meanExposure)}</b><small>mean exposure</small></div>
      <div className="big2"><b>{pct(s.meanAvailability)}</b><small>mean availability</small></div>
      <ul>{assumptions.nodes.map((n) => (
        <li key={n.id}><span>{n.label}</span><b style={{ color: expTextCss(r.nodes[n.id].exposure) }}>{pct(r.nodes[n.id].exposure)}</b><em>{pct(r.nodes[n.id].availability)}</em></li>))}
      </ul>
      <code>{r.scenarioId}</code>
    </div>
  );
  return (
    <section className="card split" role="dialog" aria-label="Decision Split: baseline versus protected" tabIndex={-1} ref={ref}>
      <Tech>Evidence-bound briefing</Tech>
      <div className="split-head">
        <h2>Decision Split <small>{NOTE} · per node: exposure | availability</small></h2>
        <div>
          {active.length === 0 && <button className="btn" onClick={onRecommend}>Apply recommended set</button>}
          <button className="btn ghost" onClick={onClose} aria-label="Close Decision Split">Close</button>
        </div>
      </div>
      <p className="brief top"><strong>Briefing</strong> (generated from the numbers below, no new figures): {briefing.text}</p>
      <div className="cols">
        <Col title="BASELINE — no intervention" r={base} s={sb} tone="base" />
        <Col title={active.length ? `PROTECTED — ${active.map((a) => labels[a]).join(', ')}` : 'PROTECTED — choose decisions below'} r={prot} s={sp} tone="prot" />
      </div>
      <div className="hazard" aria-label="Hazard is unchanged by any decision">
        <span className="lock">Hazard · unchanged by any decision</span>
        <Chip kind="noaa">G{base.hazardLevels.G}</Chip><Chip kind="noaa">R{base.hazardLevels.R}</Chip><Chip kind="noaa">S{base.hazardLevels.S}+</Chip>
        <span className="bars">{(['G', 'R', 'S'] as const).map((k) => <i key={k} style={{ width: `${(prot.hazardLevels[k] / 5) * 100}%` }} />)}</span>
      </div>
    </section>
  );
}

export function TracePanel({ result, id, onClose }: { result: ScenarioResult; id: string; onClose: () => void }) {
  const def = assumptions.nodes.find((n) => n.id === id)!; const r = result.nodes[id];
  const edgesIn = assumptions.edges.filter((e) => e.to === id);
  const mine = assumptions.mitigations.filter((m) => m.targets.includes(id));
  const scales = Object.keys(def.hazardWeights) as ('G' | 'R' | 'S')[];
  return (
    <aside className="card trace" aria-label={`Evidence trace for ${def.label}`}>
      <Tech>Evidence trace</Tech>
      <div className="trace-head"><h2>{def.label}</h2><button className="btn ghost" onClick={onClose} aria-label="Close evidence trace">Close</button></div>
      <h3><Chip kind="obs">Observed</Chip> NASA DONKI</h3>
      <p>CME <code>{observed.cme.id}</code> · speed {observed.cme.analyses[0].speedKmS} km/s · storm <code>{observed.gst.id}</code> · max Kp {observed.gst.maxKp} · largest flare {observed.flares.largest.cls} (<code>{observed.flares.largest.id}</code>)</p>
      <h3><Chip kind="noaa">Hazard</Chip> NOAA scales</h3>
      {scales.length === 0 ? <p>Not directly hit. Exposure is inherited from upstream nodes.</p> : (
        <ul>{scales.map((s) => { const key = `${s}${hazardLevels[s]}`; const n = noaaNotes[key]; return (
          <li key={s}><b>{key}</b> × weight {def.hazardWeights[s]} {n && <>— {n.text} <a href={n.url} target="_blank" rel="noreferrer">NOAA scales</a></>}</li>); })}</ul>)}
      <h3><Chip kind="assumed">Model assumptions</Chip> HELIOSHIELD</h3>
      <ul>
        {def.vulnerability > 0 && <li>Vulnerability {def.vulnerability}</li>}
        {edgesIn.map((e) => <li key={e.from}>Depends on {e.from} (weight {e.weight}): {e.reason}</li>)}
        {mine.map((m) => <li key={m.id}>{m.label}: −{pct(m.effect)}% exposure, −{pct(m.availabilityCost)}% availability. {m.note}</li>)}
      </ul>
      <h3>Result (scenario <code>{result.scenarioId}</code>)</h3>
      <p>Exposure <b>{pct(r.exposure)}</b> = direct {pct(r.direct)} + upstream {pct(r.upstream)} (capped at 100) · Availability <b>{pct(r.availability)}</b></p>
      <ul className="why">{r.why.map((w, i) => <li key={i}>{w}</li>)}</ul>
      <p className="note">{NOTE}. Assumptions file version {result.assumptionsVersion}.</p>
    </aside>
  );
}

export function LimitsModal({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.focus(); const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="Model limits" onClick={onClose}>
      <div className="card modal-body" tabIndex={-1} ref={ref} onClick={(e) => e.stopPropagation()}>
        <h2>What this model cannot tell you</h2>
        <ul>
          <li>It is not a forecast and not an operational tool. It replays one past storm.</li>
          <li>Exposure and availability are illustrative indices from HELIOSHIELD’s own assumptions, not NASA or NOAA values and not observed failures.</li>
          <li>Observed data come from NASA DONKI records. NOAA G, R and S levels are derived from them; the S level is only a verified lower bound (S1).</li>
          <li>It does not model magnetic-field orientation (Bz), plasma density, geomagnetic latitude, site-specific grids or orbit propagation.</li>
          <li>NOAA’s Kp index does not separate storms above Kp 9, and three-hour windows can be off by up to three hours.</li>
          <li>Mitigations are scenario rules with assumed benefits and costs; real effectiveness depends on the operator.</li>
        </ul>
        <button className="btn primary" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

export function Footer({ scenarioId, version }: { scenarioId: string; version: string }) {
  return (
    <footer className="footer">
      Event data: NASA CCMC DONKI · Scale descriptions: NOAA Space Weather Prediction Center · Independent experimental simulation, not affiliated with or endorsed by NASA or NOAA ·
      Scenario <code>{scenarioId}</code> · assumptions v{version} · {NOTE}
    </footer>
  );
}


const VERDICT = { consistent: 'Consistent (qualitative)', 'possible-mismatch': 'Possible mismatch', 'not-checked': 'Not checked' } as const;
export function RealityModal({ result, labels, onClose }: { result: ScenarioResult; labels: Record<string, string>; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.focus(); const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="Reality check" onClick={onClose}>
      <div className="card modal-body reality" tabIndex={-1} ref={ref} onClick={(e) => e.stopPropagation()}>
        <h2>Reality check: model versus what was reported</h2>
        <p className="note">A qualitative comparison with published reports of the May 2024 storm. The model is not tuned to these reports and does not predict losses. Where no source was reviewed we say so.</p>
        <ul>
          {reality.map((r) => (
            <li key={r.node}>
              <div className="rc-head"><b>{labels[r.node] ?? r.node}</b><span className={`rc-verdict ${r.verdict}`}>{VERDICT[r.verdict]}</span><span className="rc-num">model exposure {pct(result.nodes[r.node].exposure)}</span></div>
              <p>{r.reported}</p>
              <p className="rc-note">{r.note} {r.sources.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noreferrer">{s.label}</a>)}</p>
            </li>
          ))}
        </ul>
        <button className="btn primary" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
