import type { Project } from './types';
import { exportToGameHTML, buildGameData } from './gameExporter';
import { serialize } from './serialization';
import { createZip, type ZipFile } from './zip';

export interface GameBundleManifest {
  project: string;
  scene: string;
  files: string[];
  counts: {
    characters: number;
    solids: number;
    coins: number;
    enemies: number;
    sounds: number;
    triggers: number;
  };
  musicStyle: string;
  htmlBytes: number;
  createdAt: number;
}

function activeSceneOf(project: Project) {
  const scene = project.scenes.find((s) => s.id === project.activeSceneId) ?? project.scenes[0];
  if (!scene) throw new Error('هیچ صحنه‌ای برای باندل بازی وجود ندارد');
  return scene;
}

/** باندل قابل‌توزیع بازی را می‌سازد: بازی مستقل + پروژهٔ منبع + manifest + راهنما. */
export function buildGameBundleFiles(project: Project): { files: ZipFile[]; manifest: GameBundleManifest } {
  const scene = activeSceneOf(project);
  const html = exportToGameHTML(project);
  const data = buildGameData(project, scene);
  const manifest: GameBundleManifest = {
    project: project.name,
    scene: scene.name,
    files: ['game.html', 'project.json', 'manifest.json', 'README.txt'],
    counts: {
      characters: data.characters.length,
      solids: data.solids.length,
      coins: data.coins.length,
      enemies: data.enemies.length,
      sounds: Object.keys(data.sounds).length,
      triggers: data.triggers.length,
    },
    musicStyle: data.music.id,
    htmlBytes: new TextEncoder().encode(html).length,
    createdAt: Date.now(),
  };
  const readme = `Animation Engine - Game Bundle
=============================

Project : ${project.name}
Scene   : ${scene.name}

Files:
- game.html    : standalone playable game (open in any modern browser)
- project.json : source project (import via "Import Project" in the editor)
- manifest.json: bundle metadata and scene statistics
- README.txt   : this file

Controls:
  A / D or arrows : move
  Shift           : run
  Space           : jump
  P / Esc         : pause
  M               : mute audio
  Enter           : restart after win / game over
  Touch controls  : shown automatically on touch devices
`;
  const files: ZipFile[] = [
    { name: 'game.html', content: html },
    { name: 'project.json', content: serialize(project) },
    { name: 'manifest.json', content: JSON.stringify(manifest, null, 2) },
    { name: 'README.txt', content: readme },
  ];
  return { files, manifest };
}

/** باندل بازی را به‌صورت ZIP (روش store) برمی‌گرداند. */
export function exportGameBundleZip(project: Project): Uint8Array {
  return createZip(buildGameBundleFiles(project).files);
}
