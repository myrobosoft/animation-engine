import type { Project } from './types';
import { buildGameData } from './gameExporter';
import { createZip } from './zip';

export interface UnityProjectFiles {
  'Assets/Scripts/GameBootstrap.cs': string;
  'Assets/Scripts/GameBootstrap.cs.meta': string;
  'ProjectSettings/ProjectVersion.txt': string;
  'Packages/manifest.json': string;
  'README.txt': string;
}

const SCRIPT_GUID = 'a7d23f6c8b4e4f2a9c1d5e6f7a8b9c0d';

function buildGameBootstrapCs(data: unknown): string {
  const json = JSON.stringify(data)
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"');
  return `// Animation Engine - Unity 2D bootstrap (Unity 2022.3+)
// Setup: create an empty GameObject in a new 2D scene, attach this script, press Play.
// Controls: A/D or arrows move, Shift run, Space jump, R restart.
using System;
using System.Collections.Generic;
using UnityEngine;

[Serializable]
public class SolidData { public float x, y, w, h; }
[Serializable]
public class PointData { public float x, y; }
[Serializable]
public class CoinData { public float x, y, r; }
[Serializable]
public class EnemyData { public float x, y, w, h, minX, maxX, dx; }
[Serializable]
public class GameData
{
    public SolidData[] solids;
    public PointData playerStart;
    public CoinData[] coins;
    public EnemyData[] enemies;
}

public class GameBootstrap : MonoBehaviour
{
    const string Json = "${json}";
    const float GRAVITY = 980f;
    const float JUMP_VELOCITY = -360f;
    const float WALK_SPEED = 170f;
    const float RUN_SPEED = 260f;
    const float COIN_SCORE = 10f;
    const float STOMP_SCORE = 25f;
    const float STOMP_BOUNCE = -280f;
    const float HURT_BOUNCE = -220f;
    const float INVULN_TIME = 1f;

    GameData data;
    Sprite sprite;
    GameObject playerGo;
    Camera cam;
    float px, py, vx, vy;
    bool onGround;
    float coyote, jumpBuffer;
    int lives = 3;
    float score = 0;
    string status = "playing";
    float invuln = 0f;
    float playTime = 0f;
    bool leftKey, prevSpace;
    float prevAxis;

    class CoinState { public GameObject go; public float x, y, r; public bool collected; }
    class EnemyState { public GameObject go; public float x, y, w, h, minX, maxX, dx; public bool alive = true; }
    readonly List<CoinState> coins = new List<CoinState>();
    readonly List<EnemyState> enemies = new List<EnemyState>();
    readonly List<SolidData> solids = new List<SolidData>();

    Sprite MakeSprite()
    {
        var tex = new Texture2D(4, 4);
        var cols = new Color[16];
        for (int i = 0; i < cols.Length; i++) cols[i] = Color.white;
        tex.SetPixels(cols);
        tex.Apply();
        tex.filterMode = FilterMode.Point;
        return Sprite.Create(tex, new Rect(0, 0, 4, 4), new Vector2(0.5f, 0.5f), 4f);
    }

    GameObject MakeRect(string name, float gx, float gy, float w, float h, Color color, int order)
    {
        var go = new GameObject(name);
        var sr = go.AddComponent<SpriteRenderer>();
        sr.sprite = sprite;
        sr.color = color;
        sr.sortingOrder = order;
        go.transform.localScale = new Vector3(w, h, 1f);
        go.transform.position = new Vector3(gx + w * 0.5f, -(gy + h * 0.5f), 0f);
        return go;
    }

    static bool Overlaps(float ax, float ay, float aw, float ah, float bx, float by, float bw, float bh)
    {
        return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
    }

    void Start()
    {
        data = JsonUtility.FromJson<GameData>(Json);
        sprite = MakeSprite();
        if (data.solids != null) solids.AddRange(data.solids);

        var camGo = new GameObject("Main Camera");
        camGo.tag = "MainCamera";
        cam = camGo.AddComponent<Camera>();
        cam.orthographic = true;
        cam.orthographicSize = 180f / 32f;
        cam.backgroundColor = new Color(0.53f, 0.81f, 0.92f);
        cam.clearFlags = CameraClearFlags.SolidColor;

        var bg = MakeRect("Background", 0, 0, 4000, 2000, new Color(0.85f, 0.92f, 0.96f), -100);

        if (data.solids != null)
        {
            foreach (var s in data.solids)
            {
                MakeRect("Solid", s.x, s.y, s.w, s.h, new Color(0.545f, 0.435f, 0.278f), 1);
            }
        }

        px = data.playerStart != null ? data.playerStart.x : 100f;
        py = data.playerStart != null ? data.playerStart.y : 200f;
        playerGo = MakeRect("Player", px, py, 32f, 48f, new Color(0.25f, 0.55f, 0.95f), 20);

        if (data.coins != null)
        {
            foreach (var c in data.coins)
            {
                float r = c.r > 0 ? c.r : 9f;
                var go = MakeRect("Coin", c.x - r, c.y - r, r * 2f, r * 2f, new Color(1f, 0.82f, 0.25f), 15);
                coins.Add(new CoinState { go = go, x = c.x, y = c.y, r = r });
            }
        }
        if (data.enemies != null)
        {
            foreach (var e in data.enemies)
            {
                var go = MakeRect("Enemy", e.x, e.y, e.w, e.h, new Color(0.79f, 0.23f, 0.23f), 10);
                enemies.Add(new EnemyState { go = go, x = e.x, y = e.y, w = e.w, h = e.h, minX = e.minX, maxX = e.maxX, dx = e.dx });
            }
        }
        RefreshPlayer();
    }

    void Restart()
    {
        lives = 3;
        score = 0f;
        status = "playing";
        invuln = 0f;
        playTime = 0f;
        px = data.playerStart != null ? data.playerStart.x : 100f;
        py = data.playerStart != null ? data.playerStart.y : 200f;
        vx = 0f; vy = 0f; coyote = 0f; jumpBuffer = 0f; onGround = false;
        foreach (var c in coins) { c.collected = false; c.go.SetActive(true); }
        foreach (var e in enemies)
        {
            e.alive = true; e.go.SetActive(true);
            e.x = e.minX; e.dx = Mathf.Abs(e.dx);
        }
    }

    void RefreshPlayer()
    {
        if (playerGo == null) return;
        playerGo.transform.position = new Vector3(px + 16f, -(py + 24f), 0f);
        var sr = playerGo.GetComponent<SpriteRenderer>();
        if (sr != null)
        {
            bool blink = invuln > 0f && Mathf.FloorToInt(invuln * 12f) % 2 == 0;
            sr.enabled = !blink;
        }
    }

    void MovePlayer(float dt)
    {
        float dir = 0f;
        if (Input.GetKey(KeyCode.A) || Input.GetKey(KeyCode.LeftArrow)) dir -= 1f;
        if (Input.GetKey(KeyCode.D) || Input.GetKey(KeyCode.RightArrow)) dir += 1f;
        bool running = Input.GetKey(KeyCode.LeftShift) || Input.GetKey(KeyCode.RightShift);
        float speed = running ? RUN_SPEED : WALK_SPEED;
        vx = dir * speed;
        vy += GRAVITY * dt;

        // horizontal axis
        float nx = px + vx * dt;
        bool hitWall = false;
        foreach (var s in solids)
        {
            if (Overlaps(nx, py, 32f, 48f, s.x, s.y, s.w, s.h))
            {
                if (vx > 0f) nx = s.x - 32f;
                else if (vx < 0f) nx = s.x + s.w;
                hitWall = true;
            }
        }
        px = hitWall ? nx : px + vx * dt;
        if (hitWall) vx = 0f;

        // vertical axis
        float ny = py + vy * dt;
        bool landed = false;
        foreach (var s in solids)
        {
            if (Overlaps(px, ny, 32f, 48f, s.x, s.y, s.w, s.h))
            {
                if (vy > 0f) { ny = s.y - 48f; landed = true; }
                else if (vy < 0f) { ny = s.y + s.h; }
                vy = 0f;
            }
        }
        py = ny;
        onGround = landed;
        if (onGround) coyote = 0.12f; else coyote -= dt;

        bool spaceDown = Input.GetKey(KeyCode.Space);
        if (spaceDown && !prevSpace) jumpBuffer = 0.12f; else jumpBuffer -= dt;
        prevSpace = spaceDown;
        if (jumpBuffer > 0f && coyote > 0f)
        {
            vy = JUMP_VELOCITY;
            jumpBuffer = 0f; coyote = 0f; onGround = false;
        }
    }

    void Update()
    {
        float dt = Mathf.Min(Time.deltaTime, 0.05f);
        if (status != "playing")
        {
            if (Input.GetKeyDown(KeyCode.R)) Restart();
            return;
        }
        if (Input.GetKeyDown(KeyCode.R)) { Restart(); return; }

        playTime += dt;
        if (invuln > 0f) invuln = Mathf.Max(0f, invuln - dt);
        float prevVy = vy;
        MovePlayer(dt);
        if (py > 900f)
        {
            lives = 0;
            status = "over";
            return;
        }

        foreach (var c in coins)
        {
            if (c.collected) continue;
            if (px < c.x + c.r + 12f && px + 32f > c.x - c.r - 12f && py < c.y + c.r + 12f && py + 48f > c.y - c.r - 12f)
            {
                c.collected = true;
                c.go.SetActive(false);
                score += COIN_SCORE;
            }
        }

        foreach (var e in enemies)
        {
            if (!e.alive) continue;
            e.x += e.dx * 60f * dt;
            if (e.x <= e.minX) { e.x = e.minX; e.dx = Mathf.Abs(e.dx); }
            else if (e.x >= e.maxX) { e.x = e.maxX; e.dx = -Mathf.Abs(e.dx); }
            e.go.transform.position = new Vector3(e.x + e.w * 0.5f, -(e.y + e.h * 0.5f), 0f);
            if (Overlaps(px, py, 32f, 48f, e.x, e.y, e.w, e.h))
            {
                bool stomping = prevVy > 80f && py + 48f - e.y <= 20f;
                if (stomping)
                {
                    e.alive = false;
                    e.go.SetActive(false);
                    vy = STOMP_BOUNCE;
                    score += STOMP_SCORE;
                }
                else if (invuln <= 0f)
                {
                    lives -= 1;
                    invuln = INVULN_TIME;
                    vy = HURT_BOUNCE;
                    if (lives <= 0) { status = "over"; RefreshPlayer(); return; }
                }
            }
        }

        bool allCollected = coins.Count > 0;
        foreach (var c in coins) if (!c.collected) { allCollected = false; break; }
        if (allCollected) status = "win";

        RefreshPlayer();
        float camX = Mathf.Clamp(px + 16f, 320f, 4000f);
        if (cam != null) cam.transform.position = new Vector3(camX, -180f, -10f);
    }

    void OnGUI()
    {
        int collected = 0;
        foreach (var c in coins) if (c.collected) collected++;
        GUI.Label(new Rect(16, 12, 600, 24), "Lives: " + lives + "   Score: " + (int)score + "   Coins: " + collected + "/" + coins.Count);
        if (status == "win") GUI.Label(new Rect(240, 160, 400, 32), "YOU WIN!  Press R to restart");
        else if (status == "over") GUI.Label(new Rect(240, 160, 400, 32), "GAME OVER  Press R to restart");
    }
}
`;
}

/** دادهٔ صحنه را به یک پروژهٔ Unity 2D (اسکریپت + تنظیمات) تبدیل می‌کند. */
export function buildUnityProject(project: Project): UnityProjectFiles {
  const scene = project.scenes.find((s) => s.id === project.activeSceneId) ?? project.scenes[0];
  if (!scene) throw new Error('هیچ صحنه‌ای برای خروجی Unity وجود ندارد');
  const data = buildGameData(project, scene);
  const script = buildGameBootstrapCs(data);
  const readme = `Animation Engine - Unity export
================================

1. Create a new Unity 2D project (Unity 2022.3 or newer).
2. Copy the "Assets" folder into your Unity project root.
3. In a new 2D scene, create an empty GameObject and attach GameBootstrap.cs
   (Or drag GameBootstrap.cs onto any empty GameObject).
4. Press Play.

Controls:
  A / D or Left / Right : move
  Shift                  : run
  Space                  : jump
  R                      : restart

Project: ${project.name}
Scene: ${scene.name}

The GameBootstrap script builds the level procedurally from embedded scene data:
solids (platforms/collision), player start, coins and patrolling enemies.
Sprites, skeletal animations, sound and scene triggers are not included in this
geometric prototype export.
`;
  return {
    'Assets/Scripts/GameBootstrap.cs': script,
    'Assets/Scripts/GameBootstrap.cs.meta': `fileFormatVersion: 2
guid: ${SCRIPT_GUID}
MonoImporter:
  externalObjects: {}
  serializedVersion: 2
  defaultReferences: []
  executionOrder: 0
  icon: {instanceID: 0}
  userData: 
  assetBundleName: 
  assetBundleVariant: 
`,
    'ProjectSettings/ProjectVersion.txt': 'm_EditorVersion: 2022.3.0f1\n',
    'Packages/manifest.json': JSON.stringify(
      {
        name: 'animation-engine-unity-export',
        dependencies: {
          'com.unity.modules.physics2d': '1.0.0',
          'com.unity.modules.ui': '1.0.0',
          'com.unity.modules.imgui': '1.0.0',
        },
      },
      null,
      2
    ),
    'README.txt': readme,
  };
}

/** پروژهٔ Unity را به‌صورت ZIP (روش store) برمی‌گرداند. */
export function exportUnityZip(project: Project): Uint8Array {
  const files = buildUnityProject(project);
  return createZip(Object.entries(files).map(([name, content]) => ({ name, content })));
}
