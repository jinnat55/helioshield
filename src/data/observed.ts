import raw from '../../data/gannon-2024-05.json';
import { levelsFrom, type HazardLevels } from '../../simulation';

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
