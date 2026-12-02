import type { HazardLevels } from './types';

/** NOAA G-scale from planetary Kp (Kp 5-≈G1 … Kp 9 = G5). Thresholds use thirds notation (4.67 = 5−). */
export function kpToG(kp: number): number {
  if (kp >= 9) return 5;
  if (kp >= 7.67) return 4;
  if (kp >= 6.67) return 3;
  if (kp >= 5.67) return 2;
  if (kp >= 4.67) return 1;
  return 0;
}

/** NOAA R-scale from the GOES X-ray flare class string such as "X5.8" or "M3.4". */
export function flareToR(cls: string): number {
  const m = /^([ABCMX])(\d+(?:\.\d+)?)$/.exec(cls.trim().toUpperCase());
  if (!m) return 0;
  const n = parseFloat(m[2]);
  if (m[1] === 'X') return n >= 20 ? 5 : n >= 10 ? 4 : 3;
  if (m[1] === 'M') return n >= 5 ? 2 : 1;
  return 0;
}

/** NOAA S-scale from >=10 MeV proton flux in pfu (10, 100, 1e3, 1e4, 1e5). */
export function pfuToS(pfu: number): number {
  if (pfu >= 1e5) return 5;
  if (pfu >= 1e4) return 4;
  if (pfu >= 1e3) return 3;
  if (pfu >= 100) return 2;
  if (pfu >= 10) return 1;
  return 0;
}

export function levelsFrom(kpMax: number, largestFlare: string, sLevelMin: number): HazardLevels {
  return { G: kpToG(kpMax), R: flareToR(largestFlare), S: sLevelMin };
}
