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
- **Multi-format export** — WebM, MP4, GIF, PNG sequences, a playable standalone HTML game, Spine JSON, a Godot 4 project ZIP, and a Unity 2D bootstrap ZIP
- **Game export physics & logic** — Gravity, AABB collision, jump (coyote time/buffer), run, patrol enemies, coins, score, lives and win/lose states
- **Game controls & audio** — Keyboard and on-screen touch controls, WebAudio sound effects and looping background music with mute toggle
- **Level objects** — Place draggable spawn, coin and enemy markers on the scene; the HTML game export uses them directly
- **Timed triggers** — Scene effect/sound events fire once at their time during gameplay (flash, shake, fade, particles, audio)
- **Asset browser** — Browse project images/audio with preview, playback, size, usage list and undoable delete
- **Sharing** — Share projects via base64 URL link or export a ZIP bundle with raw assets and manifest\n- **Game lighting & atmosphere** — 8 lighting presets with ambient tint, linear fog and flat shading applied in the exported HTML game\n- **Game post-processing** — 9 post-FX presets for exported games (bloom, vignette, CRT scanlines, film grain, cinematic, retro, PS1 ordered dithering, PS1 CRT)\n- **Game bundle export** — One-click ZIP with standalone game HTML, source project, manifest and README
- **Dropbox storage** — Save and load projects to/from Dropbox via API v2 upload/download with token prompts\n- **3D skeleton preview** — Orbit camera (yaw, pitch, distance) with perspective projection and depth-sorted bones in the character panel\n- **QR code sharing** — Built-in QR encoder (versions 1-40, L/M/Q/H, Reed-Solomon) with a QR modal and PNG/SVG download for share links up to 2953 bytes\n- **GitHub storage** — Save and load projects to/from a GitHub repository via the Contents API (personal access token with Contents permission)\n- **Animation library** — 50 built-in extra clips (slow/fast walk, sprint, punch, kick, dance, swim, climb, cast spell, sleep, etc.) addable to any character from the character panel\n- **Per-character color palettes** — Customize bone/joint/outline colors per character with 7 ready presets, applied in editor, scene and game export\n- **Game music styles** — 7 selectable background music styles (chiptune, adventure, calm, epic, tropical, boss, space) embedded in the exported HTML game\n- **Particle effect presets** — 10 built-in particle effects (explosion, smoke, sparkle, dust, fire, confetti, heal, magic, splash, leaves) for editor events and game export\n- **Built-in SFX library** — 11 synthesized WAV sound presets (jump, coin, hurt, stomp, win, game over, powerup, laser, explosion, ...)
- **Ready map library** — 24 tile maps (meadow, forest, desert, snow, cave, volcano, castle, city, space, underwater, cyberpunk, ...) with per-map color palettes\n- **Ready character library** — 17 ready characters (human, robot, bird, pixel hero, knight, mage, ninja, zombie, goblin, giant, slime, ghost, dino, alien, snowman, ...) with 8 ready animation clips each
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
- [FAQ](docs/FAQ.md) — Frequently asked questions (Persian)
- [Examples](docs/EXAMPLES.md) — Ready-to-use code snippets
- [Contributing Guide](AGENTS.md) — Coding conventions, build commands, and workflow
- [Roadmap](roadmap.md) — Feature status and development plan (Persian)

## 📄 License

No license has been chosen yet (MIT or GPL is under consideration in the roadmap).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Released under the [MIT License](LICENSE).
