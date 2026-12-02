---
inclusion: always
---
# Architecture rules

- One language: TypeScript. React + Vite + Three.js. No separate backend.
- `simulation/` is pure: no DOM, no Three, no fetch, no Date.now, no Math.random.
- The scene reads engine state; it never computes exposure.
- The app reads cached JSON from `data/`. The MCP server is for Kiro development tools only.
- All constants in `simulation/assumptions.json` (versioned). No magic numbers in code.
- Small modules, typed props, no dead code. Run `npm test` after each task.
- Do not change the types in `simulation/types.ts` or the assumptions schema without recording it in docs/DECISION-BRIEF.md OPEN ISSUES.
- `/.kiro` is committed and never in .gitignore.
