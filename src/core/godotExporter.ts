import type { Project } from './types';
import { buildGameData } from './gameExporter';
import { createZip } from './zip';

export interface GodotProjectFiles {
  'project.godot': string;
  'main.tscn': string;
  'game.gd': string;
}

function escapeGdString(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, '\\n');
}

function buildProjectGodot(projectName: string): string {
  return `; Engine configuration file.
config_version=5

[application]

config/name="${escapeGdString(projectName)}"
run/main_scene="res://main.tscn"
config/features=PackedStringArray("4.2", "GL Compatibility")

[display]

window/size/viewport_width=640
window/size/viewport_height=360
window/stretch/mode="canvas_items"

[rendering]

renderer/rendering_method="gl_compatibility"
`;
}

const MAIN_TSCN = `[gd_scene load_steps=2 format=3]

[ext_resource type="Script" path="res://game.gd" id="1_game"]

[node name="Game" type="Node2D"]
script = ExtResource("1_game")
`;

function buildGameGd(data: unknown): string {
  const json = JSON.stringify(data).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  return `extends Node2D
# ساخته‌شده توسط Animation Engine — خروجی Godot 4
# کنترل: فلش‌ها / A,D برای حرکت، Shift برای دویدن، Space برای پرش، Enter برای شروع دوباره

var DATA = JSON.parse_string("${json}")

const GRAVITY = 980.0
const JUMP_VELOCITY = -360.0
const WALK_SPEED = 170.0
const RUN_SPEED = 260.0
const COIN_SCORE = 10
const STOMP_SCORE = 25
const STOMP_BOUNCE = -280.0
const HURT_BOUNCE = -220.0
const INVULN_TIME = 1.0

var player: CharacterBody2D
var coins: Array = []
var enemies: Array = []
var lives := 3
var score := 0
var status := "playing"
var invuln := 0.0
var hud: Label
var overlay: Label

func _ready() -> void:
\tvar bg := ColorRect.new()
\tbg.color = Color(0.53, 0.81, 0.92)
\tbg.position = Vector2(-320, -180)
\tbg.size = Vector2(1280, 720)
\tbg.z_index = -10
\tadd_child(bg)

\tfor s in DATA.get("solids", []):
\t\t_add_solid(float(s["x"]), float(s["y"]), float(s["w"]), float(s["h"]))

\tvar start: Dictionary = DATA.get("playerStart", {"x": 100.0, "y": 200.0})
\tplayer = CharacterBody2D.new()
\tplayer.position = Vector2(float(start["x"]) + 16.0, float(start["y"]) + 24.0)
\tvar pshape := CollisionShape2D.new()
\tvar prect := RectangleShape2D.new()
\tprect.size = Vector2(32, 48)
\tpshape.shape = prect
\tplayer.add_child(pshape)
\tvar pvis := ColorRect.new()
\tpvis.color = Color(0.25, 0.55, 0.95)
\tpvis.size = Vector2(32, 48)
\tpvis.position = Vector2(-16, -24)
\tpvis.z_index = 5
\tplayer.add_child(pvis)
\tvar cam := Camera2D.new()
\tcam.zoom = Vector2(1.6, 1.6)
\tplayer.add_child(cam)
\tadd_child(player)

\tfor c in DATA.get("coins", []):
\t\tvar coin := Node2D.new()
\t\tcoin.position = Vector2(float(c["x"]), float(c["y"]))
\t\tvar vis := ColorRect.new()
\t\tvis.color = Color(1.0, 0.82, 0.25)
\t\tvis.size = Vector2(18, 18)
\t\tvis.position = Vector2(-9, -9)
\t\tvis.z_index = 4
\t\tcoin.add_child(vis)
\t\tadd_child(coin)
\t\tcoins.append({"node": coin, "r": float(c.get("r", 9)) + 12.0, "collected": false})

\tfor e in DATA.get("enemies", []):
\t\tvar en := CharacterBody2D.new()
\t\tvar w := float(e["w"])
\t\tvar h := float(e["h"])
\t\ten.position = Vector2(float(e["x"]) + w * 0.5, float(e["y"]) + h * 0.5)
\t\tvar eshape := CollisionShape2D.new()
\t\tvar erect := RectangleShape2D.new()
\t\terect.size = Vector2(w, h)
\t\teshape.shape = erect
\t\ten.add_child(eshape)
\t\tvar evis := ColorRect.new()
\t\tevis.color = Color(0.79, 0.23, 0.23)
\t\tevis.size = Vector2(w, h)
\t\tevis.position = Vector2(-w * 0.5, -h * 0.5)
\t\tevis.z_index = 3
\t\ten.add_child(evis)
\t\tadd_child(en)
\t\tenemies.append({
\t\t\t"node": en,
\t\t\t"dx": float(e["dx"]) * 60.0,
\t\t\t"min": float(e["minX"]) + w * 0.5,
\t\t\t"max": float(e["maxX"]) + w * 0.5,
\t\t\t"alive": true,
\t\t})

\thud = Label.new()
\thud.position = Vector2(16, 12)
\thud.z_index = 10
\tadd_child(hud)
\toverlay = Label.new()
\toverlay.position = Vector2(220, 150)
\toverlay.z_index = 10
\toverlay.visible = false
\tadd_child(overlay)
\t_update_hud()

func _add_solid(x: float, y: float, w: float, h: float) -> void:
\tvar body := StaticBody2D.new()
\tbody.position = Vector2(x + w * 0.5, y + h * 0.5)
\tvar shape := CollisionShape2D.new()
\tvar rect := RectangleShape2D.new()
\trect.size = Vector2(w, h)
\tshape.shape = rect
\tbody.add_child(shape)
\tvar vis := ColorRect.new()
\tvis.color = Color(0.545, 0.435, 0.278)
\tvis.size = Vector2(w, h)
\tvis.position = Vector2(-w * 0.5, -h * 0.5)
\tbody.add_child(vis)
\tadd_child(body)

func _update_hud() -> void:
\tvar collected := 0
\tfor c in coins:
\t\tif c["collected"]:
\t\t\tcollected += 1
\thud.text = "Lives: %d  Score: %d  Coins: %d/%d" % [lives, score, collected, coins.size()]

func _player_rect() -> Rect2:
\treturn Rect2(player.position.x - 16.0, player.position.y - 24.0, 32.0, 48.0)

func _physics_process(delta: float) -> void:
\tif status != "playing":
\t\tif Input.is_action_just_pressed("ui_accept") or Input.is_key_pressed(KEY_ENTER):
\t\t\tget_tree().reload_current_scene()
\t\treturn

\tif invuln > 0.0:
\t\tinvuln = max(0.0, invuln - delta)
\t\tplayer.modulate.a = 0.5 if int(invuln * 12.0) % 2 == 0 else 1.0
\telse:
\t\tplayer.modulate.a = 1.0

\tvar dir := Input.get_axis("ui_left", "ui_right")
\tif Input.is_key_pressed(KEY_A) and dir == 0.0:
\t\tdir = -1.0
\tif Input.is_key_pressed(KEY_D) and dir == 0.0:
\t\tdir = 1.0
\tvar running := Input.is_key_pressed(KEY_SHIFT)
\tvar speed := RUN_SPEED if running else WALK_SPEED
\tplayer.velocity.x = dir * speed
\tif not player.is_on_floor():
\t\tplayer.velocity.y += GRAVITY * delta
\tif Input.is_action_just_pressed("ui_accept") and player.is_on_floor():
\t\tplayer.velocity.y = JUMP_VELOCITY
\tplayer.move_and_slide()

\tvar prect := _player_rect()

\tfor c in coins:
\t\tif c["collected"]:
\t\t\tcontinue
\t\tvar node: Node2D = c["node"]
\t\tvar center := node.position
\t\tif prect.grow(c["r"]).has_point(center):
\t\t\tc["collected"] = true
\t\t\tnode.visible = false
\t\t\tscore += COIN_SCORE

\tfor e in enemies:
\t\tif not e["alive"]:
\t\t\tcontinue
\t\tvar en: CharacterBody2D = e["node"]
\t\ten.position.x += e["dx"] * delta
\t\tif en.position.x <= e["min"]:
\t\t\ten.position.x = e["min"]
\t\t\te["dx"] = abs(e["dx"])
\t\telif en.position.x >= e["max"]:
\t\t\ten.position.x = e["max"]
\t\t\te["dx"] = -abs(e["dx"])
\t\tvar erect := Rect2(en.position.x - 14.0, en.position.y - 14.0, 28.0, 28.0)
\t\tif prect.intersects(erect):
\t\t\tvar stomping := player.velocity.y > 0.0 and prect.end.y - erect.position.y <= 16.0
\t\t\tif stomping:
\t\t\t\te["alive"] = false
\t\t\t\ten.visible = false
\t\t\t\tplayer.velocity.y = STOMP_BOUNCE
\t\t\t\tscore += STOMP_SCORE
\t\t\telif invuln <= 0.0:
\t\t\t\tlives -= 1
\t\t\t\tinvuln = INVULN_TIME
\t\t\t\tplayer.velocity.y = HURT_BOUNCE
\t\t\t\tif lives <= 0:
\t\t\t\t\t_finish("GAME OVER — press Enter", Color(1.0, 0.4, 0.4))
\t\t\t\t\treturn

\tvar all_collected := coins.size() > 0
\tfor c in coins:
\t\tif not c["collected"]:
\t\t\tall_collected = false
\t\t\tbreak
\tif all_collected:
\t\t_finish("YOU WIN! — press Enter", Color(1.0, 0.85, 0.3))
\t\treturn

\t_update_hud()

func _finish(text: String, color: Color) -> void:
\tstatus = "done"
\toverlay.text = text + "  (Score: %d)" % score
\toverlay.add_theme_color_override("font_color", color)
\toverlay.visible = true
\t_update_hud()
`;
}

/** دادهٔ بازی را به سه فایل پروژهٔ Godot 4.2 تبدیل می‌کند. */
export function buildGodotProject(project: Project): GodotProjectFiles {
  const scene = project.scenes.find((s) => s.id === project.activeSceneId) ?? project.scenes[0];
  if (!scene) throw new Error('هیچ صحنه‌ای برای خروجی Godot وجود ندارد');
  const data = buildGameData(project, scene);
  return {
    'project.godot': buildProjectGodot(project.name),
    'main.tscn': MAIN_TSCN,
    'game.gd': buildGameGd(data),
  };
}

/** پروژهٔ Godot را به‌صورت ZIP (بدون فشرده‌سازی) برای دانلود برمی‌گرداند. */
export function exportGodotZip(project: Project): Uint8Array {
  const files = buildGodotProject(project);
  return createZip(
    Object.entries(files).map(([name, content]) => ({ name, content }))
  );
}
