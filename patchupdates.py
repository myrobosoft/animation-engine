"""Run a phonebook stage. Usage: python3 setup_phonebook.py NNN"""
import importlib.util, shutil, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
UPD = ROOT / "updates"
BK  = ROOT / ".backups"

def main():
    if len(sys.argv) < 2:
        print("usage: python3 setup_phonebook.py NNN"); return 1
    nnn = sys.argv[1]
    stage = UPD / f"stage{nnn}.py"
    if not stage.exists():
        print(f"(err) {stage} not found"); return 1

    ts = time.strftime("%Y%m%d_%H%M%S")
    bkdir = BK / f"phonebook_{ts}"
    bkdir.mkdir(parents=True, exist_ok=True)
    for item in ("js", "css", "data", "index.html", "server.py"):
        src = ROOT / item
        if src.exists():
            dst = bkdir / item
            if src.is_dir(): shutil.copytree(src, dst)
            else: shutil.copy2(src, dst)
    print(f"  (backup) .backups/phonebook_{ts}/")

    spec = importlib.util.spec_from_file_location(f"stage{nnn}", stage)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    mod.apply(ROOT)
    return 0

if __name__ == "__main__":
    sys.exit(main())
