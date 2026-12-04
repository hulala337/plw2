from __future__ import annotations

import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CANONICAL_ASSETS = ROOT / "art-assets"
LEGACY_APPROVED = ROOT / "art-work" / "approved"
TARGET = ROOT / "web" / "assets" / "generated-art"
MANIFEST = ROOT / "art-production-spec" / "ART_ASSET_MANIFEST.json"
REPORT = ROOT / "art-work" / "reports" / "integration-report.json"
ALLOWED_EXTS = {".png", ".jpg", ".jpeg", ".webp"}


def main() -> None:
    TARGET.mkdir(parents=True, exist_ok=True)
    REPORT.parent.mkdir(parents=True, exist_ok=True)

    assets = {a["id"]: a for a in json.loads(MANIFEST.read_text(encoding="utf-8"))["assets"]}
    integrated = []
    skipped = []
    seen = set()

    # 1. Canonical art-assets/<ID>/approved/<file>
    if CANONICAL_ASSETS.exists():
        for asset_dir in sorted(CANONICAL_ASSETS.iterdir()):
            if not asset_dir.is_dir() or asset_dir.name not in assets:
                continue
            approved_dir = asset_dir / "approved"
            if not approved_dir.exists():
                continue
            imgs = sorted(p for p in approved_dir.iterdir() if p.is_file() and p.suffix.lower() in ALLOWED_EXTS)
            if not imgs:
                continue
            src = imgs[-1]
            asset_id = asset_dir.name
            target = TARGET / f"{asset_id}{src.suffix.lower()}"
            shutil.copy2(src, target)
            seen.add(asset_id)
            integrated.append({
                "asset_id": asset_id,
                "key": assets[asset_id]["key"],
                "priority": assets[asset_id]["priority"],
                "source": str(src.relative_to(ROOT)),
                "target": str(target.relative_to(ROOT)),
            })

    # 2. Legacy art-work/approved/<ID>.<ext> fallback
    if LEGACY_APPROVED.exists():
        for src in sorted(LEGACY_APPROVED.glob("*")):
            if not src.is_file() or src.suffix.lower() not in ALLOWED_EXTS:
                continue
            asset_id = src.stem
            if asset_id in seen:
                continue
            if asset_id not in assets:
                skipped.append({"file": src.name, "reason": "not in manifest"})
                continue
            target = TARGET / f"{asset_id}{src.suffix.lower()}"
            shutil.copy2(src, target)
            integrated.append({
                "asset_id": asset_id,
                "key": assets[asset_id]["key"],
                "priority": assets[asset_id]["priority"],
                "source": str(src.relative_to(ROOT)),
                "target": str(target.relative_to(ROOT)),
            })

    report = {
        "total_manifest_assets": len(assets),
        "integrated_count": len(integrated),
        "remaining_unfinished_count": len(assets) - len(integrated),
        "integrated": integrated,
        "skipped": skipped,
    }
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"integrated: {len(integrated)} / {len(assets)}")
    print(f"skipped: {len(skipped)}")
    print(f"report: {REPORT}")


if __name__ == "__main__":
    main()
