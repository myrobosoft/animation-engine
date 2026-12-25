import type { WorldBone } from './skeleton';

/** دوربین ۳بعدی مداری برای پیش‌نمایش اسکلت در فضای ۳D. */
export interface Camera3D {
  /** چرخش حول محور Y (درجه) */
  yawDeg: number;
  /** چرخش حول محور X (درجه) */
  pitchDeg: number;
  /** فاصلهٔ دوربین از مرکز (پیکسل) */
  distance: number;
}

export interface Point3D {
  x: number;
  y: number;
  z: number;
}

export interface ProjectedPoint {
  x: number;
  y: number;
  /** ضریب بزرگ‌نمایی پرسپکتیو */
  scale: number;
  depth: number;
  visible: boolean;
}

export interface ProjectedBone3D {
  id: string;
  start: ProjectedPoint;
  end: ProjectedPoint;
  /** عمق میانگین برای مرتب‌سازی (بزرگ‌تر = دورتر) */
  depth: number;
  scale: number;
}

export const DEFAULT_CAMERA_3D: Camera3D = { yawDeg: 25, pitchDeg: 15, distance: 600 };

export const CAMERA_3D_LIMITS = {
  yawMin: -180,
  yawMax: 180,
  pitchMin: -80,
  pitchMax: 80,
  distanceMin: 200,
  distanceMax: 1500,
};

const DEG_TO_RAD = Math.PI / 180;

/** مقادیر دوربین را در محدودهٔ مجاز نگه می‌دارد. */
export function clampCamera3D(camera: Camera3D): Camera3D {
  return {
    yawDeg: Math.max(CAMERA_3D_LIMITS.yawMin, Math.min(CAMERA_3D_LIMITS.yawMax, camera.yawDeg)),
    pitchDeg: Math.max(CAMERA_3D_LIMITS.pitchMin, Math.min(CAMERA_3D_LIMITS.pitchMax, camera.pitchDeg)),
    distance: Math.max(CAMERA_3D_LIMITS.distanceMin, Math.min(CAMERA_3D_LIMITS.distanceMax, camera.distance)),
  };
}

/** نقطه را حول مرکز با yaw (محور Y) و pitch (محور X) می‌چرخاند. */
export function rotatePoint3D(point: Point3D, camera: Camera3D): Point3D {
  const yaw = camera.yawDeg * DEG_TO_RAD;
  const pitch = camera.pitchDeg * DEG_TO_RAD;
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  // چرخش حول Y
  const x1 = point.x * cosY + point.z * sinY;
  const z1 = -point.x * sinY + point.z * cosY;
  // چرخش حول X
  const y2 = point.y * cosP - z1 * sinP;
  const z2 = point.y * sinP + z1 * cosP;
  return { x: x1, y: y2, z: z2 };
}

/**
 * نقطهٔ ۳D را با پرسپکتیو روی صفحهٔ ۲D تصویر می‌کند.
 * دوربین در فاصلهٔ distance روی محور Z قرار دارد و به مبدأ نگاه می‌کند.
 */
export function projectPoint3D(
  point: Point3D,
  camera: Camera3D,
  center: { x: number; y: number } = { x: 0, y: 0 }
): ProjectedPoint {
  const rotated = rotatePoint3D(point, camera);
  const depth = camera.distance - rotated.z;
  if (depth <= 10) {
    return { x: center.x, y: center.y, scale: 0, depth, visible: false };
  }
  const scale = camera.distance / depth;
  return {
    x: center.x + rotated.x * scale,
    y: center.y + rotated.y * scale,
    scale,
    depth,
    visible: true,
  };
}

/** اسکلت ۲D (صفحهٔ z=0) را در فضای ۳D تصویر و بر اساس عمق مرتب می‌کند (دورترین اول). */
export function projectSkeleton3D(
  worldBones: Record<string, WorldBone>,
  camera: Camera3D,
  center: { x: number; y: number } = { x: 0, y: 0 }
): ProjectedBone3D[] {
  const out: ProjectedBone3D[] = [];
  for (const b of Object.values(worldBones)) {
    if (b.length === 0) continue;
    const start = projectPoint3D({ x: b.start.x, y: b.start.y, z: 0 }, camera, center);
    const end = projectPoint3D({ x: b.end.x, y: b.end.y, z: 0 }, camera, center);
    if (!start.visible || !end.visible) continue;
    out.push({
      id: b.id,
      start,
      end,
      depth: (start.depth + end.depth) / 2,
      scale: (start.scale + end.scale) / 2,
    });
  }
  out.sort((a, b) => b.depth - a.depth || a.id.localeCompare(b.id));
  return out;
}
