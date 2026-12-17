import * as PIXI from 'pixi.js';
import type { CameraState } from '../core/camera';

/**
 * یک کانتینر رو بر اساس state دوربین جابه‌جا می‌کنه.
 * worldContainer در وسط صفحه قرار می‌گیره و محتوای صحنه داخلشه.
 */
export function applyCamera(
  worldContainer: PIXI.Container,
  camera: CameraState,
  viewportWidth: number,
  viewportHeight: number
): void {
  // مرکز دوربین به وسط صفحه منتقل می‌شه، بعد مختصات دوربین کم می‌شه
  worldContainer.scale.set(camera.zoom);
  worldContainer.x = viewportWidth / 2 - camera.x * camera.zoom;
  worldContainer.y = viewportHeight / 2 - camera.y * camera.zoom;
}

/**
 * یک rectangle برای culling (فعلاً استفاده نمی‌کنیم ولی آماده‌ست)
 */
export function getViewBounds(camera: CameraState, vw: number, vh: number) {
  const halfW = vw / 2 / camera.zoom;
  const halfH = vh / 2 / camera.zoom;
  return {
    left: camera.x - halfW,
    right: camera.x + halfW,
    top: camera.y - halfH,
    bottom: camera.y + halfH,
  };
}