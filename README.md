# 🎬 Animation Engine

[![CI](https://github.com/myrobosoft/animation-engine/actions/workflows/ci.yml/badge.svg)](https://github.com/myrobosoft/animation-engine/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6.svg)](tsconfig.json)
[![Vite](https://img.shields.io/badge/Vite-5-646cff.svg)](vite.config.ts)
[![PixiJS](https://img.shields.io/badge/PixiJS-8-e72264.svg)](https://pixijs.com/)

A browser-based 2D skeletal animation editor **and game exporter** built with TypeScript, Vite, and PixiJS. Rig characters with hierarchical bones and IK, animate them on a timeline with curves and onion skin, build tile-based scenes with parallax cameras and events, then export a playable standalone HTML game, video, GIF, Spine JSON, Godot project, or Unity 2D bootstrap.

**Live demo:** <https://myrobosoft.github.io/animation-engine/>

![Editor — character mode](docs/screenshots/editor-character.png)

![Editor — scene mode](docs/screenshots/editor-scene.png)

![Exported HTML game](docs/screenshots/game.png)

## ✨ Features

### 🎭 Animation & rigging

- **Skeletal animation system** — Hierarchical bones, multi-bone characters, pose editing and keyframes
- **Multiple animation clips** — Idle, walk, run, jump, attack and more per character, with crossfade (blend) duration
- **Advanced easing** — Linear, easeIn/Out, and custom Bézier curve editor with draggable handles
- **IK (Inverse Kinematics)** — Two-bone IK chains with optional pole targets for natural limbs
- **Animation layers** — Stack extra clips (with bone masks) on top of the base animation
- **Onion skin** — Ghost frames of neighboring keyframes while animating
- **Dope sheet** — Tabular view of keyframes per bone with drag-to-move, add/delete and snapping
- **3D skeleton preview** — Orbit camera (yaw, pitch, distance) with perspective projection and depth-sorted bones in the character panel
- **50 extra animation clips** — Built-in library (slow/fast walk, sprint, punch, kick, dance, swim, climb, cast spell, sleep, etc.) addable to any character
- **17 ready characters** — Human, robot, bird, pixel hero, knight, mage, ninja, zombie, goblin, giant, slime, ghost, dino, alien, snowman and more, each with ready clips
- **Per-character color palettes** — Customize bone/joint/outline colors per character with ready presets, applied in editor, scene and game export
- **Pixel hero sprite spritesheet** — Generated sprites with customizable palette (skin, shirt, pants, boots, hair)

### 🗺 Scene & level design

- **Scene composition** — Place multiple animated characters and maps with camera keyframes, zoom and shake
- **Tile-based map editor** — Paint collision and visual layers, resize maps, undo/redo, 24 ready maps (meadow, forest, desert, snow, cave, volcano, castle, city, space, underwater, cyberpunk, ...) with color palettes
- **Parallax layers** — Background, midground and foreground layers in scene rendering
- **Level objects** — Draggable spawn, coin and enemy markers used directly by the exported game
- **Event system** — Timed sound and effect triggers (flash, shake, fade, particles) with 10 particle presets
- **Asset browser** — Browse project images/audio with preview, playback, size, usage list and undoable delete

### 🎮 Game export

- **Standalone HTML game** — Dependency-free single HTML file with physics, logic and all assets embedded
- **Physics & gameplay** — Gravity, AABB collision, jump with coyote time and jump buffer, walk/run, patrol enemies, stomping, coins, score, lives, win/lose states
- **Full game UX** — HUD with lives/score/coins/timer/best score, pause/mute/restart buttons (keyboard + mouse/touch), auto-pause when the tab is hidden, touch controls for mobile
- **Audio** — WebAudio sound effects (jump, coin, hurt, stomp, win, game over), 7 background music styles, scene sound events mapped to gameplay or played at their timestamps, mute toggle
- **Game lighting & atmosphere** — 8 lighting presets with ambient tint, linear fog and flat shading
- **Game post-processing** — 9 post-FX presets (bloom, vignette, CRT scanlines, film grain, cinematic, retro, PS1 ordered dithering, PS1 CRT)
- **Game bundle export** — One-click ZIP with standalone game HTML, source project, manifest and README
- **API docs & guides** — Developer API reference and Persian game/editor guides

### 🎨 Other export formats

- **Video & image** — WebM, MP4 (ffmpeg.wasm or MediaRecorder), animated GIF, PNG sequence and static PNG
- **Game engines** — Spine JSON (bones/slots/clips), Godot 4 project ZIP, Unity 2D bootstrap ZIP

### 🛠 Assets, sharing & storage

- **Ready assets** — 17 characters, 24 maps, 10 particle presets, 50 extra clips, 11 synthesized SFX WAV presets (jump, coin, hurt, stomp, win, game over, powerup, laser, explosion, ...), 9 post-FX presets, 8 lighting presets
- **Sharing** — Share projects via base64 URL link (`#p=...`), ZIP bundle with raw assets and manifest, or QR code
- **QR code sharing** — Built-in QR encoder (versions 1–40, L/M/Q/H, Reed-Solomon) with a QR modal and PNG/SVG download for share links up to 2953 bytes
- **Cloud storage** — Save/load projects to/from GitHub (Contents API) and Dropbox (API v2) with token prompts
- **Persistent storage** — IndexedDB autosave plus JSON project export/import
- **Undo/Redo** — 50-step history with named snapshots, covering keyframes, poses, palette, scene edits, curves and more

### 🧭 Editor experience

- **Shortcuts help modal** — Button or `F1` / `?` shows all editor and game shortcuts
- **Timeline** — Zoom, scroll, pan, snapping, time ruler and draggable keyframes
- **Sample library** — 5 characters (including a pixel hero with IK) with 8+ ready animations, a 10-second sample scene and example events

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- Modern browser (Chrome, Firefox, Safari, or Edge)

### Installation

```bash
git clone https://github.com/myrobosoft/animation-engine.git
cd animation-engine
npm install
```

### Development

```bash
npm run dev
```

Opens the editor at `http://localhost:5173/animation-engine/`

### Build & Preview

```bash
npm run build     # tsc type check + production build to dist/
npm run preview   # serve dist/ locally
```

### Deploy

```bash
npm run deploy    # build and publish to GitHub Pages
```

## 🎮 Controls

### Editor shortcuts

| Shortcut | Action |
| --- | --- |
| `Space` | Play / pause animation |
| `K` | Add keyframe at current time |
| `H` | Toggle skeleton visibility |
| `O` | Toggle onion skin |
| `Ctrl+Z` | Undo |
| `Ctrl+Y` / `Ctrl+Shift+Z` | Redo |
| `Ctrl+S` | Save project |
| `F1` / `?` | Open shortcuts help |

The full shortcut list is also available in the editor via **❓ راهنما**.

### Exported HTML game

| Key / button | Action |
| --- | --- |
| `←` `→` / `A` `D` / touch ◀ ▶ | Move |
| `Shift` / touch 🏃 | Run |
| `Space` / touch ⤒ | Jump |
| `P` / `Esc` / HUD ⏸ | Pause / resume |
| `R` / `Enter` / Space / HUD 🔄 | Restart |
| `M` / HUD 🔊 | Mute / unmute |

On mobile and narrow screens the game shows on-screen touch controls. The HUD also includes a timer and the best score (stored locally in the browser).

## 🧪 Testing & Code Quality

```bash
npm test              # Run the full Vitest suite (154 tests across 37 files)
npm run test:watch    # Watch mode
npm run lint          # ESLint check
npm run format        # Auto-format with Prettier
```

Core logic lives in `src/core/` without DOM dependencies and is covered by unit tests, including a complete playthrough simulation (win by collecting all coins, game over after repeated falls), QR matrix verification, exporters, serialization, history and physics. GitHub Actions runs tests and the production build on every push to `main` and on pull requests.

## 📂 Project Structure

- `src/core/` — DOM-free engine logic: skeleton, animation, IK, engine, scene, camera, tile map, physics/game logic, history/project store, serialization, exporters (HTML game, video helpers, GIF, Spine, Godot, Unity, bundle), QR encoder, 3D projection, preset libraries, storage APIs
- `src/render/` — PixiJS renderers for skeletons (2D + 3D preview), scenes, cameras, events and particles
- `src/ui/` — DOM panels and editors: timeline, curve editor, dope sheet, bone editor, scene drag, tile editor, asset browser, palettes, libraries, sharing/cloud UI, help modal
- `src/main.ts` — App entry point wiring engine, renderers and UI
- `index.html` — UI markup and toolbar
- `docs/` — API reference, Persian tutorials, game guide, FAQ, examples and screenshots
- `updates/stageNNN.py` — Staged code patches applied by `patchupdates.py`
- `roadmap.md` — Feature status and development plan (Persian)

## 📖 Documentation

- [API Reference](docs/API.md) — Core engine API (types, animation, IK, scene, tile map, events, exporters, presets, QR, 3D projection, storage)
- [Tutorial](docs/TUTORIAL.md) — Step-by-step editor guide (Persian)
- [Game Guide](docs/GAME_GUIDE.md) — Building, playing and customizing the exported HTML game, music, post-processing, lighting, Godot and Unity export (Persian)
- [FAQ](docs/FAQ.md) — Frequently asked questions (Persian)
- [Examples](docs/EXAMPLES.md) — Ready-to-use code snippets and sample projects
- [Contributing Guide](CONTRIBUTING.md) — Coding conventions, build commands, and workflow
- [Roadmap](roadmap.md) — Feature status and development plan (Persian)

## 📄 License

Released under the [MIT License](LICENSE).
