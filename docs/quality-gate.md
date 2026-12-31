# DoubleUStudios quality gate

The goal is a small, fun game that works reliably on the devices children use, not a large game produced quickly at the expense of quality. Keep each playable game independent; improve the starter after a fix proves useful in a game.

## 1. Before implementation

Write a short brief that can be reviewed in minutes:

- The game title, unique save ID, target device, intended player and game engine.
- One core action, a first-round goal, how a round ends, and what is remembered. Make a 30–60 second loop where it fits.
- Mouse, keyboard and touch controls. Each should work without another input method.
- A small visual reference: art style, palette, size of important controls and what success and setbacks look and sound like. Record the origin and license of assets.
- Three to six testable acceptance criteria for the first playable slice. Defer secondary modes, content and polish that does not help the core loop.

Start from a new branch in a repository made from the starter. Don't replace the starter's sample game or another released game. Use the new-game skill and keep game-specific rules, renderer and UI separate from the kit.

## 2. Before opening a pull request

- Run `npm run typecheck`, `npm test`, `npm run build`. Run `npm run new-game -- check` on a new game made from the starter (not the starter itself).
- Complete at least one round through genuine player input. Deterministic test hooks are useful for edge cases, but aren't a substitute for an end-to-end round.
- Test losing/winning or the equivalent, restart, pause/resume, input cancellation, viewport resize, and returning from another tab. No console errors, stuck movement or extra canvases.
- Test existing saves, migration, invalid saves, reload and storage denial. If offline install applies, test loading offline, orientation and upgrading the installed version without losing progress.
- Use `npm run e2e` for Chromium and WebKit iPad emulation. On a graphics-heavy title, run this suite on a GPU-equipped device if the hosted runner cannot complete it. Attach the evidence or link to the run; say explicitly what was not run. Do not silently loosen the checks.
- Include before/after screenshots of changed screens where possible. Review them for readable labels, clear game goals, large controls, consistent art style and meaningful feedback. Check reduced motion, read-aloud and keyboard focus.
- Record practical performance evidence during gameplay, not just the menu: target device and resolution, stable frame rate, any slow scenes or input lag, and fallback behavior. Start with a 50 FPS walking target for iPad-first 3D games such as VanMon; choose a measurable target for other games. Emulated or software-rendered results are not physical iPad results.

## 3. Independent review

The implementing agent supplies the brief and evidence. A different reviewer checks the PR against the brief and looks for regression risk, missing tests, accessibility problems, save or lifecycle bugs, and visual quality. Use the PR template for a short review summary. Blockers and missing checks should be explicit; do not mark a test as passed because another test passed.

Keep the first release small. When a reusable improvement is discovered, verify that it does not depend on game-specific rules before promoting it to the starter with tests. Don't force a shared package upgrade on shipped games. Existing games can adopt a proven starter change selectively, with their own regression tests.

## 4. Release and real-device check

Before releasing a game, distinguish these states:

| Check | Evidence |
| --- | --- |
| Build | Types, unit tests and production build passed for this commit. |
| Browser | Required desktop and touch/WebKit browser checks passed; if skipped, give reason and replacement evidence. |
| Human | One complete round; readable UI and helpful feedback; sound and speech checked by ear. |
| Device | For an iPad game, check on a real iPad: controls, rotation, full screen, save/reload and offline launch. |
| Deploy | GitHub Pages deployment job succeeded, not just the workflow. A skipped deployment is not a release. |
| Live smoke | Open the actual deployed URL from a fresh browser, start a game, load an asset, play a brief round, reload and confirm the expected version/save. |

Record `passed`, `failed`, `not run`, or `not applicable` for each relevant check. A skipped check is not passed. Private development repositories do not need to deploy publicly. No automatic release is authorized by this checklist.

## 5. Improve the factory after each shipped game

Capture the facts from the PR and deployment:

- Time from first repository commit to first playable PR (elapsed, not active work hours).
- Review/fix cycles before release.
- Defects found after release, grouped by shared kit, game rules, visual/UI, input, performance or deploy.
- Reusable fixes and associated tests worth bringing into the starter.

A new game should inherit the improvements without inheriting another game's assets, save identifier, rules or accidental dependencies. Pilot the process with one new small game; compare the elapsed delivery and quality results against earlier games before adding more tooling.
