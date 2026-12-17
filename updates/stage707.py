"""
stage707.py — رفع خطای آخر main.ts:730
Usage: python3 patchupdates.py 707
"""

import shutil
from pathlib import Path

def apply(root: Path):
    root = Path(root)
    print(f"\n📦 stage707 — رفع خطای آخر main.ts\n")

    main_ts = root / "src/main.ts"
    if not main_ts.exists():
        print("  ⚠️ src/main.ts پیدا نشد")
        return

    content = main_ts.read_text(encoding="utf-8")
    original = content

    # رفع خطا: active.clip = clips.idle → active.activeClipId = 'idle'
    # (چون clips.idle از قبل توی active.clips هست)
    content = content.replace(
        "if (clips.idle) active.clip = clips.idle;",
        "if (clips.idle) active.activeClipId = 'idle';"
    )

    if content != original:
        shutil.copy2(main_ts, main_ts.with_suffix(".ts.bak"))
        main_ts.write_text(content, encoding="utf-8")
        print("  ✓ fixed: src/main.ts (active.clip → activeClipId)")
    else:
        print("  ⚠️ خط مورد نظر پیدا نشد")

    # پاک کردن کش
    vite_cache = root / "node_modules/.vite"
    if vite_cache.exists():
        shutil.rmtree(vite_cache, ignore_errors=True)
        print("  ✓ Vite cache cleared")

    print("\n✅ stage707 done.")
    print("   Run: npm run build")