## 24-agent — Autoplayer for 24 Multiplayer Speedrun

This project launches a browser, starts a speedrun at `https://24multiplayer.vercel.app/speedrun`, reads each puzzle's four numbers, computes a valid 24 solution using an exact rational solver, and clicks the on-page buttons to finish all 10 puzzles as fast as possible.

### Prerequisites
- Node.js 20+
- pnpm 9+
- macOS/Linux/Windows supported

### Install
```bash
pnpm install
pnpm exec playwright install chromium
```

### Run a speedrun
```bash
pnpm speedrun
```

Environment variables:
- `HEADLESS=true|false` — run without UI (default true). Example:
  ```bash
  HEADLESS=false pnpm speedrun
  ```
- `LOG_LEVEL=debug|info|warn|error` — structured logs via pino (default info).

### What it does
1. Opens the Speedrun page and clicks "Start Speedrun".
2. For each round, reads the four number tiles from the DOM.
3. Uses a pure solver to plan pairwise operations that evaluate to 24 exactly (rational arithmetic; no floating-point drift).
4. Clicks number → operator → number for each step until the puzzle resolves.
5. Repeats for 10 puzzles.

### Project scripts
```bash
pnpm lint        # ESLint (strict TS rules)
pnpm format      # Prettier
pnpm typecheck   # tsc --noEmit
pnpm test        # vitest with coverage
pnpm speedrun    # launch the agent
```

### Code layout
- `src/solver/rational.ts` — exact rational math utilities
- `src/solver/solver24.ts` — 24 solver returning an execution plan (indices + ops)
- `src/agent/runSpeedrun.ts` — Playwright automation
- `src/agent/selectors.ts` — UI selectors
- `tests/solver24.test.ts` — unit tests for the solver

### Notes
- The solver generates a deterministic plan that always replaces the right-selected index, matching the site’s interaction model.
- For raw speed, waits are minimal. If the site adds animations or throttling, increase tiny waits in `runSpeedrun.ts`.
- This tool is intended for personal automation; ensure compliance with the site’s Terms of Service.

### Reference
- Speedrun Mode page: [24 Multiplayer](https://24multiplayer.vercel.app/speedrun)


