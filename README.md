# 🎬 Animation Engine

A browser-based 2D skeletal animation editor and game exporter built with TypeScript, Vite, and PixiJS.

## ✨ Features

- **Skeletal animation system** — Create complex animations with hierarchical bone structures and keyframes
- **Multiple animation clips** — Organize idle, walk, run, attack animations per character with clip selection
- **Advanced easing** — Linear, easeIn/Out, and custom Bézier curve interpolation
- **IK (Inverse Kinematics)** — Two-bone IK chains for natural limb movement
- **Scene composition** — Place multiple animated characters and maps with camera control
- **Timeline & keyframes** — Visual timeline with easing curves and onion skin preview
- **Event system** — Trigger sounds and effects (flash, shake, fade, particles) at precise times
- **Multi-format export** — WebM, MP4, GIF, PNG sequences, a playable standalone HTML game, Spine JSON, and a Godot 4 project ZIP
- **Game export physics & logic** — Gravity, AABB collision, jump (coyote time/buffer), run, patrol enemies, coins, score, lives and win/lose states
- **Game controls & audio** — Keyboard and on-screen touch controls, WebAudio sound effects and looping background music with mute toggle
- **Level objects** — Place draggable spawn, coin and enemy markers on the scene; the HTML game export uses them directly
- **Timed triggers** — Scene effect/sound events fire once at their time during gameplay (flash, shake, fade, particles, audio)
- **Asset browser** — Browse project images/audio with preview, playback, size, usage list and undoable delete
- **Undo/Redo** — 50-step history with named snapshots
- **Persistent storage** — IndexedDB auto-save plus JSON project export/import
- **Sample library** — 5 characters (including a pixel hero with IK) with 8+ ready-to-use animations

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

### Build

```bash
npm run build
```

Outputs production files to `dist/`

### Deploy

```bash
npm run deploy
```

Publishes the app to GitHub Pages

## 🧪 Testing & Code Quality

```bash
npm test              # Run tests once
npm run test:watch    # Watch mode
npm run lint          # Check code style
npm run format        # Auto-format with Prettier
```

## 📂 Project Structure

- `src/core/` — Animation engine logic (skeleton, animation, IK, serialization)
- `src/render/` — PixiJS renderers for bones, scenes, cameras, events
- `src/ui/` — DOM panels and editors (timeline, curve editor, bone editor)
- `index.html` — UI markup and toolbar
- `updates/stageNNN.py` — Staged code patches applied by `patchupdates.py`

## 📖 Documentation

- [API Reference](docs/API.md) — Core engine API (types, animation, IK, scene, tile map, events, export)
- [Tutorial](docs/TUTORIAL.md) — Step-by-step editor guide (Persian)
- [Game Guide](docs/GAME_GUIDE.md) — Building, playing and customizing the exported HTML game, and Godot export (Persian)
- [Examples](docs/EXAMPLES.md) — Ready-to-use code snippets
- [Contributing Guide](AGENTS.md) — Coding conventions, build commands, and workflow
- [Roadmap](roadmap.md) — Feature status and development plan (Persian)

## 📄 License

No license has been chosen yet (MIT or GPL is under consideration in the roadmap).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Released under the [MIT License](LICENSE).
