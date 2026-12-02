// Read-only MCP server for Kiro: exposes the cached DONKI extract, NOAA scale notes and model assumptions.
// It never writes files and never calls the network. The app itself reads the same cached JSON directly.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { z } from 'zod';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const load = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const text = (obj) => ({ content: [{ type: 'text', text: typeof obj === 'string' ? obj : JSON.stringify(obj, null, 2) }] });

const NOAA = {
  G5: 'Extreme geomagnetic storm: widespread grid voltage-control problems, spacecraft charging and drag, HF radio unusable in many areas, degraded navigation.',
  R3: 'Strong radio blackout: wide-area HF blackout on the sunlit side for about an hour; low-frequency navigation degraded.',
  S1: 'Minor radiation storm: minor HF impact in polar regions.',
};

const server = new McpServer({ name: 'helioshield-donki', version: '0.1.0' });

server.tool('get_event_summary', 'Cached NASA DONKI extract for the May 2024 Gannon storm (CME, GST, flares, SEP) with source URLs.', {}, async () => text(load('data/gannon-2024-05.json')));
server.tool('get_event_ids', 'List DONKI event IDs in the cached extract, grouped by type.', {}, async () => {
  const d = load('data/gannon-2024-05.json');
  return text({ cme: d.cme.id, linkedToCme: d.cme.linkedEvents, gst: d.gst.id, arrival: d.arrival.id, flares: d.flares.xClass.map((f) => f.id), sepGoes: d.sep.goesOver10MeV });
});
server.tool('get_noaa_scale_note', 'Paraphrased NOAA scale text for a level key such as G5, R3 or S1.', { level: z.string().regex(/^[GRS][1-5]$/) }, async ({ level }) => text(NOAA[level] ?? 'No note stored for this level; read the NOAA scales page.'));
server.tool('get_assumptions', 'The versioned model assumptions (nodes, edges, mitigations).', {}, async () => text(load('simulation/assumptions.json')));

await server.connect(new StdioServerTransport());
