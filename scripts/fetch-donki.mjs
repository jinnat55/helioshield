// Run on YOUR computer (Node 18+): node scripts/fetch-donki.mjs
// Downloads the May 2024 Gannon event records from NASA CCMC DONKI and caches them in data/.
import { writeFile, mkdir } from 'node:fs/promises';

const BASES = [
  'https://ccmc.gsfc.nasa.gov/DONKI-API/get', // new host (tested 2 Dec 2026)
  'https://api.nasa.gov/DONKI',               // old host (also worked 2 Dec 2026)
];
const KEY = process.env.NASA_API_KEY || 'DEMO_KEY';
const QUERIES = {
  cme: 'CME?startDate=2024-05-08&endDate=2024-05-11',
  cmeAnalysis: 'CMEAnalysis?startDate=2024-05-08&endDate=2024-05-11&mostAccurateOnly=true&catalog=ALL',
  gst: 'GST?startDate=2024-05-08&endDate=2024-05-14',
  flr: 'FLR?startDate=2024-05-08&endDate=2024-05-12',
  sep: 'SEP?startDate=2024-05-08&endDate=2024-05-14',
};

async function get(path) {
  for (const base of BASES) {
    const sep = path.includes('?') ? '&' : '?';
    const url = base.includes('api.nasa.gov') ? `${base}/${path}${sep}api_key=${KEY}` : `${base}/${path}`;
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(String(res.status));
      return { url: url.replace(KEY, '***'), data: await res.json() };
    } catch (e) { console.warn('failed', base, e.message); }
  }
  throw new Error('all hosts failed for ' + path);
}

const out = { fetchedAt: new Date().toISOString(), note: 'Cached historical DONKI records (replay, not a forecast).', records: {} };
for (const [k, p] of Object.entries(QUERIES)) {
  const r = await get(p);
  out.records[k] = { sourceUrl: r.url, data: r.data };
  console.log(k, Array.isArray(r.data) ? r.data.length + ' records' : 'ok');
}
await mkdir('data', { recursive: true });
await writeFile('data/donki-gannon-2024-05.json', JSON.stringify(out, null, 2));
console.log('saved data/donki-gannon-2024-05.json');
