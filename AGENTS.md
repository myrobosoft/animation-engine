# Repository Guidelines

## Project Structure & Module Organization

This is a browser-based 2D skeletal animation editor built with TypeScript, Vite, and PixiJS v8.

- `src/main.ts` — app entry point; wires the engine, renderers, and UI panels.
- `src/core/` — engine logic with no DOM dependencies (`skeleton.ts`, `animation.ts`, `ik.ts`, `scene.ts`, `camera.ts`, `history.ts`, `serialization.ts`, exporters, sample data). Shared types go in `src/core/types.ts`.
- `src/render/` — PixiJS renderers (`*Renderer.ts`).
- `src/ui/` — DOM panels and editors (`*UI.ts`, `boneEditor.ts`, `curveEditor.ts`, `sceneDrag.ts`).
- `index.html` — UI markup and toolbar buttons.
- `updates/stageNNN.py` — staged code patches applied by `patchupdates.py`.
- `roadmap.md` — feature status and plans (in Persian).
- `dist/`, `.backups/`, and `*.bak` files are generated and ignored by git. Do not edit them.

## Build, Test, and Development Commands

- `npm install` — installs dependencies.
- `npm run dev` — starts the Vite dev server at `http://localhost:5173/animation-engine/`.
- `npm run build` — runs a `tsc` type check, then writes a production build to `dist/`.
- `npm run preview` — serves the built `dist/` locally.
- `npm run deploy` — builds the app and publishes it to GitHub Pages with `gh-pages`. The `base` in `vite.config.ts` is set to `/animation-engine/`.
- `python3 patchupdates.py 708` — applies `updates/stage708.py`. Note: its backup step only copies `js`, `css`, `data`, `index.html`, and `server.py`, so `src/` is not backed up. Commit your work before applying a stage.

## Coding Style & Naming Conventions

- TypeScript runs in `strict` mode with ES modules. Use 2-space indentation, single quotes, and semicolons.
- Use `camelCase.ts` file names. Classes use PascalCase (`History`, `ProjectStore`), and functions use camelCase (`setupSceneDrag`).
- Use `import type` for type-only imports.
- Keep `src/core/` free of DOM access and put rendering and UI code in their own layers.
- Comments may be written in Persian, matching the existing code.
- ESLint (`.eslintrc.json`) and Prettier (`.prettierrc.json`, 120-column width) are configured; run `npm run lint` and `npm run format`.

## Testing Guidelines

Tests use Vitest and live next to the code they test as `*.test.ts` (e.g. `src/core/animation.test.ts`). Run `npm test` (or `npm run test:watch`). Keep core tests DOM-free; they run in the `node` environment.

Before committing, run `npm test` and `npm run build`. For UI changes, also check by hand in `npm run dev`: load the sample animation, try undo/redo, save/load, and export. GitHub Actions (`.github/workflows/ci.yml`) runs tests and the build on every push to `main` and on pull requests.

## Commit & Pull Request Guidelines

- Follow the Conventional Commit prefixes already used in history: `feat:`, `chore:`, `fix:`. Example: `feat: scene drag + clip selector + sample animation`.
- Keep commits focused. When a stage patch adds a feature, name the stage number in the commit body.
- A pull request should include a short summary, any linked issue, screenshots or GIFs for UI changes, and confirmation that `npm run build` passes.
