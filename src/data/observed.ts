import raw from '../../data/gannon-2024-05.json';
import { levelsFrom, type HazardLevels } from '../../simulation';
import { IMPACT_START } from '../colors';

export const observed = raw;

export const hazardLevels: HazardLevels = levelsFrom(
  raw.gst.maxKp, raw.flares.largest.cls, raw.sep.sLevelMin,
);

/** Hours between CME start and the linked interplanetary shock record (both from event IDs). */
export function transitHours(): number {
  const a = Date.parse(raw.cme.startTime.replace('Z', ':00Z'));
  const b = Date.parse(raw.arrival.time.replace('Z', ':00Z'));
  return Math.round((b - a) / 36e5);
}

/** Paraphrased NOAA scale text for the levels in this event (see spaceweather.gov/noaa-scales-explanation). */
export const noaaNotes: Record<string, { label: string; url: string; text: string }> = {
  G5: { label: 'G5 Extreme geomagnetic storm', url: 'https://www.swpc.noaa.gov/noaa-scales-explanation',
    text: 'Widespread voltage-control problems and possible protective-system trips on power grids; spacecraft surface charging, tracking problems and more drag; HF radio may be unusable in many areas for a day or more; navigation degraded.' },
  R3: { label: 'R3 Strong radio blackout', url: 'https://www.swpc.noaa.gov/noaa-scales-explanation',
    text: 'Wide-area blackout of HF radio on the sunlit side for about an hour; low-frequency navigation signals degraded for about an hour.' },
  S1: { label: 'S1 Minor radiation storm', url: 'https://www.swpc.noaa.gov/noaa-scales-explanation',
    text: 'Minor impact on HF radio in the polar regions. (NOAA reported the event under way from 13:35 UTC on 10 May; a higher peak level was not confirmed by NOAA, so S1 is shown as a lower bound.)' },
};


export interface TimelineEvent { id: string; time: string; label: string; progress?: number }
const ms = (t: string) => Date.parse(t.replace(/Z$/, ':00Z'));
const launch = ms(raw.cme.startTime), shock = ms(raw.arrival.time);
/** Maps a pre-shock time onto the replay scrubber (launch → 0, shock → IMPACT_START). Later events stay unmapped on purpose. */
const mapPre = (t: number) => Math.max(0, Math.min(IMPACT_START, ((t - launch) / (shock - launch)) * IMPACT_START));

/** Real events with DONKI IDs; time is read from the ID. Only events before the shock are placed on the scrubber. */
export const timeline: TimelineEvent[] = [
  { id: raw.cme.id, time: '2024-05-08 05:36 UTC', label: 'CME first seen (launch)', progress: 0 },
  { id: raw.sep.goesOver10MeV, time: '2024-05-10 13:35 UTC', label: 'Solar energetic particle event (GOES >10 MeV), NOAA S1 or higher', progress: mapPre(ms('2024-05-10T13:35Z')) },
  { id: raw.gst.id, time: '2024-05-10 15:00 UTC', label: `Geomagnetic storm record starts (max Kp ${raw.gst.maxKp.toFixed(1)}, G5)`, progress: mapPre(ms('2024-05-10T15:00Z')) },
  { id: raw.arrival.id, time: '2024-05-10 16:36 UTC', label: 'Interplanetary shock reaches Earth (merged CMEs)', progress: IMPACT_START },
  { id: raw.flares.largest.id, time: '2024-05-11 01:10 UTC', label: `Largest flare of the episode ${raw.flares.largest.cls} (R3)` },
];


/** Documented real-world impacts used for a qualitative reality check. Paraphrased; URLs are the sources read on 2026-12-02. */
export interface RealityRow { node: string; reported: string; sources: { label: string; url: string }[]; verdict: 'consistent' | 'possible-mismatch' | 'not-checked'; note: string }
export const reality: RealityRow[] = [
  { node: 'gnss', reported: 'Positioning errors were reported on the ground; a later study put the largest GPS errors at about 230 ft in central US states, lasting up to two days in places.',
    sources: [{ label: 'Live Science', url: 'https://www.livescience.com/space/the-sun/may-2024-solar-storm-cost-usd500-million-in-damages-to-farmers-new-study-reveals' }],
    verdict: 'consistent', note: 'The model ranks GNSS as the most exposed node.' },
  { node: 'agri', reported: 'NOAA forecasters heard from farmers whose GPS-guided tractors were about 10 ft off; John Deere said all brands of GPS equipment were affected. Published loss estimates are wide, from about $70 million to $1.7 billion for corn.',
    sources: [{ label: 'Fox Weather', url: 'https://www.foxweather.com/earth-space/extreme-solar-storms-disrupted-us-crop-planting' }, { label: 'Griffin poster (K-State)', url: 'https://cpaess.ucar.edu/sites/default/files/poster-2025-sww/Griffin-Terry.pdf' }],
    verdict: 'consistent', note: 'Agriculture inherits GNSS exposure in the model. The model does not estimate money.' },
  { node: 'sat', reported: 'Starlink reported degraded service on 11 May.',
    sources: [{ label: 'Western Producer (Reuters report)', url: 'https://www.producer.com/news/solar-storm-sends-field-navigation-haywire/' }],
    verdict: 'possible-mismatch', note: 'The model rates satellites as the least exposed infrastructure node and does not separate low-orbit drag from high-orbit effects. This is a known simplification.' },
  { node: 'grid', reported: 'No source on grid effects was reviewed in this check.', sources: [], verdict: 'not-checked', note: 'Not claimed either way.' },
  { node: 'hf', reported: 'No source on HF radio effects was reviewed in this check.', sources: [], verdict: 'not-checked', note: 'Not claimed either way.' },
  { node: 'aviation', reported: 'No source on aviation effects was reviewed in this check.', sources: [], verdict: 'not-checked', note: 'Not claimed either way.' },
  { node: 'comms', reported: 'No source on emergency communications was reviewed in this check.', sources: [], verdict: 'not-checked', note: 'Not claimed either way.' },
  { node: 'telecom', reported: 'No source on telecom and timing was reviewed in this check.', sources: [], verdict: 'not-checked', note: 'Not claimed either way.' },
];
