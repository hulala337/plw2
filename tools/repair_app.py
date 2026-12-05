"""Non-mutating AST & structural verifier invoked by build_release.bat.

Replaces legacy fragile string-patching logic with deterministic read-only verification
so release builds never rewrite verified Python source files on disk.
"""
from __future__ import annotations

import ast
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "workbench" / "application.py"

REQUIRED_SYMBOLS = (
    "monitor_layout_signature",
    "def self_test() -> int:",
    "PRAGMA journal_mode=WAL",
    "wait_for_server",
    "tracker_reset_seq",
)


def main() -> None:
    if not APP.is_file():
        raise RuntimeError(f"Missing application module: {APP}")
    source = APP.read_text(encoding="utf-8")
    ast.parse(source, filename=str(APP))
    missing = [sym for sym in REQUIRED_SYMBOLS if sym not in source]
    if missing:
        raise RuntimeError(f"Application contract symbols missing: {missing}")
    print("Pelican Workbench source verification: OK (no fragile patches needed)")


if __name__ == "__main__":
    main()
