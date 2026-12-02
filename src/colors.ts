const stops: [number, [number, number, number]][] = [
  [0, [5, 150, 105]], [0.3, [217, 119, 6]], [0.6, [234, 88, 12]], [1, [220, 38, 38]],
];
export function expRGB(e: number): [number, number, number] {
  const x = Math.min(1, Math.max(0, e));
  for (let i = 1; i < stops.length; i++) {
    if (x <= stops[i][0]) {
      const [x0, c0] = stops[i - 1], [x1, c1] = stops[i];
      const t = (x - x0) / (x1 - x0);
      return [0, 1, 2].map((k) => c0[k] + (c1[k] - c0[k]) * t) as [number, number, number];
    }
  }
  return stops[stops.length - 1][1];
}
export const expCss = (e: number) => { const [r, g, b] = expRGB(e); return `rgb(${r | 0},${g | 0},${b | 0})`; };
/** Darkened variant for text on light panels (meets WCAG AA 4.5:1); bars and the 3D scene keep the brighter expCss. */
export const expTextCss = (e: number) => { const [r, g, b] = expRGB(e); return `rgb(${(r * 0.55) | 0},${(g * 0.55) | 0},${(b * 0.55) | 0})`; };
export const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const IMPACT_START = 0.62;
export const impactFactor = (progress: number) => smooth(IMPACT_START, 0.8, progress);
