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
