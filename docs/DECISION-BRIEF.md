# HELIOSHIELD — Decision Brief (single source of truth)

Version 1 · 2 Dec 2026 · Category: Frankenstein · Kiroween 2026
Rule: any model (Opus / Sonnet) can resume from this file without chat history.

## 1. One line
**The storm is real. The consequences are scenarios.**
HELIOSHIELD is a decision consequence lab: it replays one real historical solar storm (May 2024 Gannon, NASA DONKI), propagates it through a transparent infrastructure dependency graph, and lets the user apply mitigations that each carry a trade-off.

Positioning: NOT a space-weather dashboard. NOT a forecast. A replayable, auditable decision simulator.

## 2. Evidence status (tags: V verified, I inferred, U unverified)
- V: deadline 4 Dec 2026 2:00 PM PT = 5 Dec 04:00 Asia/Dhaka. Required: public repo + visible OSS license, `/.kiro` at root (not in .gitignore), YouTube demo < 3 min, working URL, Kiro write-up.
- V: Kiroween 2026 gallery is not published, so competitors cannot be fully checked (U).
- V: Dial-a-Storm (Sheridan Datathon, not Kiroween) simulates solar-wind to magnetosphere with ML; its infrastructure impact is "planned, not finished". Our gap = dependency graph + mitigation trade-offs.
- V: rguilmet/space-weather-monitor shows CME Radar, no consequence/mitigation layer. Spirit Box (Kiroween 2025) used DONKI as ghost flavour only.
- V: DONKI JSON works at both `ccmc.gsfc.nasa.gov/DONKI-API/get/...` and `api.nasa.gov/DONKI/...` (tested 2 Dec). "Old endpoint is dead" is U. Plan: cache the data in the repo.
- V: May 2024 CME 2024-05-08T05:36:00-CME-001 links to 2024-05-10T15:00:00-GST-001.
- I: real-data consequence simulator is outside the haunted dev-tool crowd.
- Constraint found: the cloud workspace cannot reach ccmc.gsfc.nasa.gov (proxy 403). The DONKI JSON must be downloaded on the user's machine or by Kiro (script provided).

## 3. Judge fit (what earns a 5)
| Criterion | Plan |
|---|---|
| Potential Impact | Hero = consequence of a decision. Opening hook: May 2024 tractors drifted ~10 ft (news, Dahl/NOAA). Audience: educators, resilience students, planners. Never "operational". |
| Technological Implementation | 3-layer model (Observed / Hazard / Scenario), pure-TS deterministic engine, property-based tests, MCP server, hooks, evidence trace, replay hash. |
| Design | "Space Weather Operations Theatre": midnight navy, emissive Sun + corona, particle CME, textured Earth, cyan normal / amber-red impact. One accent. |
| Innovation | Real event -> dependency graph -> human decision -> measured trade-off. Every mitigation costs availability. |
| Presentation | Decision Split moment, voiceover, < 2:55. |

## 4. Scientific model (defensible by construction)
Three layers, always visually separated:
1. **Observed** (NASA DONKI): event IDs, CME speed, start time, linked events (FLR, SEP, GST), predicted vs observed arrival.
2. **Hazard** (NOAA scales, published text): G (geomagnetic), R (radio blackout), S (radiation). Kept SEPARATE; never derive grid failure from CME speed.
3. **Scenario** (ours, labelled "illustrative model, not NOAA/NASA validated"):

```
exposure_i  = clamp01( H_i * V_i * (1 - m_i) + sum_j( w_ji * exposure_j ) * (1 - m_i_dep) )
availability_i = 1 - c_i   (c_i = cost of active mitigations on node i)
```
- H_i hazard 0..1 mapped from the relevant scale level for that node (G for grid, R for HF/GNSS, S for satellites, G for drag).
- V_i vulnerability, w_ji dependency weight, m_i mitigation effect, c_i availability cost: ALL in `simulation/assumptions.json` (versioned, visible in UI).
- Dependency graph is a DAG, evaluated in topological order. Same input -> same output (scenario ID = hash of event + assumptions version + mitigation set).
- Hazard never changes when a mitigation is applied. Only exposure and availability change.
- Two outputs per node: **residual exposure** and **service availability**.

Limits panel (honest): no real-time forecast; no site-specific grid model; no orbit propagation; Bz orientation, density and geomagnetic latitude not modelled; Kp above 9 is not distinguished; 3-hour Kp windows can be off by up to 3 h.

Attribution: "Event data: NASA CCMC DONKI. Scale descriptions: NOAA SWPC. Independent experimental simulation, not affiliated with or endorsed by NASA or NOAA. AI briefing is HELIOSHIELD's own generated text." No NASA logo.

## 5. MVP (must) and cut list
Must:
1. One cached event: May 2024 Gannon (CME 2024-05-08T05:36 -> G5 storm 2024-05-10).
2. Sun -> Earth 3D scene (procedural, Three.js), CME particle stream.
3. Four domains: Satellites, GNSS/GPS, HF radio, Power grid + service nodes (Aviation, Precision agriculture, Emergency comms, Telecom/timing) with dependency edges.
4. Four mitigations (min 3 shown in demo): Satellite safe-mode, GNSS backup (multi-constellation + inertial), Grid GIC protection, HF fallback. Each has an availability cost.
5. Decision Split (baseline vs protected, hazard bar unchanged below).
6. Evidence Trace panel (click any number: event ID, field, NOAA ref, assumption, scenario result).
7. Assumption/uncertainty colouring: observed / NOAA-derived / assumed.
8. Briefing: pre-generated and cached with citations, regenerate optional; deterministic template fallback.
9. "Simulated, not a forecast" label on every panel; Limits panel.
10. Replay + scenario ID + URL-hash share link of mitigation set.
11. Public URL (deployed as stub on day 1), public repo, MIT, /.kiro.

Cut first (in this order): Gannon-only means no 2nd event; live NOAA feed; LLM runtime dependency; extra shaders; mobile layout; Crew app; custom multi-agent; orbital mechanics; separate backend. Plan B: if the 3D scene is not standing by hour 26, drop to a 2.5D canvas and keep the Decision Split intact.

## 6. Kiro usage (must be real, visible in /.kiro and write-up)
| Feature | Use |
|---|---|
| Specs | requirements (EARS) / design / tasks in `.kiro/specs/helioshield/`; tasks executed one by one |
| Steering | scientific-integrity.md, architecture.md, design-system.md |
| MCP | read-only `helioshield-donki` server (get event, get linked events, NOAA scale text, validate scenario); the app itself reads cached JSON |
| Hooks | save -> run tests + lint; task done -> regression; pre-commit-style check that no number comes from the LLM |
| Property tests | determinism, bounds [0,1], hazard unchanged, mitigation lowers its target exposure and costs availability, DAG acyclic, monotonic in hazard |
| Custom agent | `space-weather-evidence-analyst` for briefing + citation check (optional, cut if late) |
Story for write-up: "I told Kiro to separate observed measurements from hypothetical consequences; its code was then checked against explicit invariants."

## 7. STRUCTURE (for Opus; Sonnet must not change)
```
helioshield/
  .kiro/{specs/helioshield/{requirements,design,tasks}.md, steering/*.md, hooks/*.hook}
  data/            donki-gannon-2024-05.json (cached, with fetchedAt + source URL)
  simulation/      assumptions.json, graph.ts, engine.ts, hash.ts, types.ts (pure, no DOM)
  src/             React + TS + Vite; scene/ (Three.js), panels/ (Evidence, Split, Limits, Briefing), state/
  mcp-server/      read-only DONKI/NOAA tools (Kiro only)
  tests/           engine.test.ts, engine.property.test.ts (fast-check/Vitest)
  scripts/         fetch-donki.mjs
  docs/DECISION-BRIEF.md
```
Naming: `Observed*`, `Hazard*`, `Scenario*` types are never mixed in one object. Engine has no imports from React/Three. Sonnet must not: put numbers in LLM prompts without a source field, change assumptions.json schema, add a backend.

## 8. Hero screen options (decide with user before building UI)
A. Full-bleed 3D Sun-Earth scene, panels float at the edges; Decision Split slides in as two columns at the bottom.
B. Left 3D scene (60%), right "mission control" column with graph + split.
Default = A for demo drama, B as fallback for readability.

## 9. Schedule (Asia/Dhaka). Internal deadline: Fri 4 Dec 22:00 (6 h before official).
| When | Work | Model |
|---|---|---|
| Wed 2 Dec 11:30-14:00 | User setup (below). Opus reviews STRUCTURE in Kiro, finalizes specs | Opus |
| Wed 14:00-18:00 | Vite stub deployed, engine + assumptions + tests green | Sonnet |
| Wed 18:00-23:00 | Cached data wired, graph + evidence trace data model | Sonnet |
| Wed night | Sleep (at least 6 h) | |
| Thu 3 Dec 08:00-14:00 | Three.js scene (ugly-but-working first) | Sonnet |
| Thu 14:00-20:00 | Mitigation UI, Decision Split, panels | Sonnet |
| Thu 20:00-24:00 | Briefing (cached), limits, provenance, share link | Sonnet |
| Fri 4 Dec 08:00-12:00 | Opus review: tests, invariants, accessibility, bugs | Opus |
| Fri 12:00-15:00 | Polish, screenshots loop, fix list | Sonnet |
| Fri 15:00-19:00 | Demo recording + natural voiceover, write-up, blog, social post | |
| Fri 19:00-22:00 | Submit, verify every link in a private window | |
| Fri 22:00-Sat 04:00 | Buffer only. No new features | |

## 10. Demo script (< 2:55, voiceover, no copyrighted music)
- 0:00-0:20 Hook: "On May 10, 2024, GPS-guided tractors drifted about ten feet off their rows. This is a replay of that storm. It is not a forecast."
- 0:20-0:45 Evidence: event ID, speed, time, linked records, source label.
- 0:45-1:10 World: four domains and dependency lines; each shows its own NOAA scale.
- 1:10-1:40 Engine: evidence flows through the graph; click a node -> Evidence Trace. Show the 4 stitched parts labelled (DONKI MCP, graph engine, Three.js, evidence-bound briefing).
- 1:40-2:25 Decision (hero): apply safe-mode + grid protection + GNSS backup. Decision Split: hazard bar unchanged, residual exposure lower, availability lower. Briefing cites the same numbers.
- 2:25-2:50 Proof: /.kiro specs, steering, hooks, a property test passing; disclaimer + provenance. Close.

## 11. Risks and fallback
| Risk | Fallback |
|---|---|
| Science criticism | 3 layers, labels, limits panel, assumptions.json public |
| 3D takes too long | 2.5D canvas by hour 26 |
| DONKI endpoint / network | Cached JSON in repo |
| Live LLM fails | Cached briefing + template |
| Not enough Kiro depth | Hooks + steering + specs committed early with real history |
| Video late | Start recording Fri 15:00, backup take of each beat |
| Gallery shows a duplicate | Re-check gallery + Kiro Discord Thu night and Fri morning; differentiate on decision layer |

## 12. Submission checklist
- [ ] Public GitHub repo, MIT license visible in About
- [ ] `/.kiro` at root, not in .gitignore, with real specs/steering/hooks history
- [ ] Working URL, no login, tested in a private window
- [ ] YouTube video < 3:00, voiceover, link tested
- [ ] Kiro write-up (specs, steering, MCP, hooks, property tests, one decision story)
- [ ] Devpost draft opened TODAY; category Frankenstein
- [ ] Student bonus: all members students, proof ready
- [ ] Blog (public) and Social post starting with #KiroweenHackathon26
- [ ] Attribution + disclaimer in UI and README

## 13. User tasks now
1. Confirm Kiro sign-in and version. 2. Create public GitHub repo `helioshield` with MIT license (or push this folder). 3. Run `node scripts/fetch-donki.mjs` on your computer to download the Gannon data (cloud workspace cannot reach NASA), commit `data/`. 4. Open the Devpost draft and pick Frankenstein.

## 14. OPEN ISSUES / STATE (2 Dec 2026, ~17:50 Dhaka)
Done: engine, 13 tests (6 property), DONKI extract, Three.js scene, Decision Split, Evidence Trace, template briefing with number check, MCP server, hooks, Pages deploy (live), bundled fonts, small-screen and phone layout fixes (no overflow at 390 px), label occlusion, real DONKI event timeline with jump, axe-core run with 0 violations plus AA-contrast text colours, README with screenshots, honest Kiro write-up and blog/social drafts (docs/KIRO-WRITEUP.md, docs/submission/).
Verified data: see section 15 and data/gannon-2024-05.json. S: S1 event from 13:35 UTC per NOAA SWPC; peak unconfirmed (a preprint reports 238 pfu >10 MeV, which would be S2; not used until NOAA GOES data confirms).
FOUND 2 Dec: CME Scoreboard has predicted-vs-observed arrival for this CME (WSA-ENLIL + Cone predicted 2024-05-10T13:03Z +-7 h; observed shock 16:36Z; other methods spread widely). Earlier claim that this was impossible was wrong. Submission time of the ENLIL entry still to be checked before it is shown as a prediction; observed arrival is of the merged CMEs.
OPEN (mine): add the prediction-vs-observed panel once the submission time is verified; confirm S peak from NOAA GOES data (user can download); small phone label clipping; second screenshot loop; final verification; Devpost text.
OPEN (user): Kiro tasks (second hook, MCP panel, spec-mode feature, custom agent or power if real), fill [CONFIRM] items in docs/KIRO-WRITEUP.md, student proof, YouTube upload, Devpost form (Frankenstein, bonuses), gallery check (may be unpublished until after the deadline).
NOT STARTED on purpose: demo video and voiceover (user asked to wait).

## 15. Official Devpost page, verified 2026-12-02 (pasted by the user from kiroween-2026 Overview)
- Deadline: Fri 4 Dec 2026 2:00 PM PT = Sat 5 Dec 04:00 GMT+6. Only projects started on/after 30 Oct 2026 are eligible (ours started 2 Dec).
- Judging criteria (5, equal listing): Potential Impact; Technological Implementation (how thoroughly and skillfully Kiro is used); Design; Innovation/Idea; Presentation (video shows it working end to end).
- Required: public GitHub repo with a license visible in About, `/.kiro` at root and not in .gitignore; working app URL; text description; YouTube demo under 3 min, public, no copyrighted music, shown on the device it was built for; write-up on how Kiro was used.
- Write-up prompts: IDE/CLI/Web/Crew differences, custom agents, agent hooks, spec-driven vs vibe coding, steering, MCP, property-based testing, Kiro powers.
- Bonuses: Best Student Project: Frankenstein ($1,500 + 1-year Kiro Pro Max; every member needs LinkedIn, student email, year and degree, school, proof on request); Best Demo ($1,000, no extra steps); Blog (post must say it is written for Kiroween 2026; 2,000 credits); Social Blitz (post must begin with #KiroweenHackathon26, share a favourite Kiro thing and how it changed development). Ghost of Kiroween Past needs a Kiroween 2025 registration (unverified for this user). Best Kiro Crew App needs a Crew app (we have none).
- Honest Kiro coverage today: specs, steering, hooks (1 verified), MCP (config, not yet verified in panel), PBT (fast-check). Not used: custom agents, powers, CLI, Crew. Write-up must say so rather than claim them.

## 16. State as of Thu 3 Dec 2026, 18:45 Dhaka (internal deadline Fri 4 Dec 22:00)

Done since section 14:
- Reality check panel and event timeline (DONKI IDs, jump buttons).
- Hooks migrated to Kiro v1 format by the developer in the Kiro IDE; duplicates removed. Matchers now accept Windows path separators (f98f932). Hook firing is not yet verified.
- Visual upgrade (412ac43): textured Sun, CME shock front, aurora curtains and schematic magnetosphere. Visual only; engine numbers untouched.
- Layout fixes (c30dd19): briefing shown first in Decision Split, panel clears the controls on short screens, node labels flip at the right edge. axe-core: 0 violations.
- DONKI API host: the CCMC announced a move to ccmc.gsfc.nasa.gov/DONKI-API/get/ on 30 Sep 2026 (secondary source: a package README). scripts/fetch-donki.mjs already tries that host first and falls back to api.nasa.gov. The live app uses the cached extract, so it is unaffected.
- Devpost description draft: docs/submission/devpost-description.md.

Still open, developer side (Kiro, tonight): hook firing check, a real MCP call from Kiro chat, a spec-mode feature (Dst -412 nT entry), a steering example. Then fill every [CONFIRM] in docs/KIRO-WRITEUP.md, docs/submission/*.md.
Still open, developer side (other): student proof and LinkedIn for the Student bonus, YouTube upload, Devpost form, gallery duplicate check (may be unpublished before the deadline), CME Scoreboard entry 3163 "submitted" time (needed for a predicted-vs-observed panel; not added without it).
Credits: Kiro Free gives 50 credits a month; usage so far about 1.4. Credits are tied to the account, not the project. Do not mix accounts between the two entries.
Not started on purpose: demo video and voiceover (waiting for the developer's go).
Known limits unchanged: S level shown as S1+; satellite exposure may be low; replay maps launch to shock linearly; visuals other than aurora latitude and brightness are schematic.
