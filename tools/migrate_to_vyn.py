#!/usr/bin/env python3
"""
Vyn Programming Language (.vyn) Post-Merge Standardization Tool (`tools/migrate_to_vyn.py`).

Zero third-party dependencies. Normalizes any remaining or newly merged legacy `.ax`
source files into canonical `.vyn` files after merging concurrent branches.

Usage:
    python tools/migrate_to_vyn.py --dry-run
    python tools/migrate_to_vyn.py --apply
    python tools/migrate_to_vyn.py --verify
"""
import argparse
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKIP_DIRS = {".git", "node_modules", "dist", "build", "target", "__pycache__", ".venv", "venv"}


def emit(msg: str) -> None:
    sys.stdout.write(f"{msg}\n")


def find_legacy_ax_files(root: Path) -> list[Path]:
    found: list[Path] = []
    for path in sorted(root.rglob("*.ax")):
        if not path.is_file():
            continue
        if any(part in SKIP_DIRS for part in path.relative_to(root).parts):
            continue
        found.append(path)
    return found


def is_git_tracked(root: Path, rel_posix: str) -> bool:
    proc = subprocess.run(
        ["git", "ls-files", "--error-unmatch", "--", rel_posix],
        cwd=str(root),
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        shell=False,
        check=False,
    )
    return proc.returncode == 0


def rename_one_file(root: Path, src: Path, force: bool) -> tuple[bool, str]:
    dst = src.with_suffix(".vyn")
    rel_src = src.relative_to(root).as_posix()
    rel_dst = dst.relative_to(root).as_posix()
    if dst.exists() and not force:
        return False, f"[CONFLICT] Target already exists (use --force only after manual diff): {rel_src} -> {rel_dst}"
    if is_git_tracked(root, rel_src):
        cmd = ["git", "mv"]
        if force:
            cmd.append("-f")
        cmd.extend(["--", rel_src, rel_dst])
        proc = subprocess.run(
            cmd,
            cwd=str(root),
            capture_output=True,
            text=True,
            shell=False,
            check=False,
        )
        if proc.returncode != 0:
            err_txt = (proc.stderr or proc.stdout).strip()
            return False, f"[FAIL] git mv {rel_src} -> {rel_dst}: {err_txt}"
        return True, f"[GIT MV] {rel_src} -> {rel_dst}"
    src.replace(dst)
    return True, f"[RENAME] {rel_src} -> {rel_dst}"


def run_verify(root: Path) -> int:
    legacy = find_legacy_ax_files(root)
    if legacy:
        emit(f"[VERIFY FAIL] {len(legacy)} legacy .ax file(s) still present:")
        for item in legacy[:30]:
            emit(f"  - {item.relative_to(root).as_posix()}")
        if len(legacy) > 30:
            emit(f"  ... and {len(legacy) - 30} more")
        return 1
    emit("[VERIFY PASS] 0 legacy .ax files remain; repository is 100% standardized on .vyn.")
    return 0


def run_dry_run(root: Path) -> int:
    legacy = find_legacy_ax_files(root)
    emit(f"[DRY-RUN] Found {len(legacy)} legacy .ax file(s) to migrate to .vyn.")
    conflicts = 0
    for src in legacy:
        dst = src.with_suffix(".vyn")
        rel_src = src.relative_to(root).as_posix()
        rel_dst = dst.relative_to(root).as_posix()
        if dst.exists():
            conflicts += 1
            emit(f"  [CONFLICT] {rel_src} -> {rel_dst} (target exists)")
        else:
            emit(f"  [PLAN]     {rel_src} -> {rel_dst}")
    if conflicts:
        emit(f"[DRY-RUN] {conflicts} collision(s) require manual inspection before --apply.")
        return 2
    return 0


def run_apply(root: Path, force: bool) -> int:
    legacy = find_legacy_ax_files(root)
    if not legacy:
        emit("[APPLY] Nothing to migrate; 0 legacy .ax files found.")
        return 0
    moved = 0
    failed = 0
    for src in legacy:
        ok, msg = rename_one_file(root, src, force)
        emit(msg)
        if ok:
            moved += 1
        else:
            failed += 1
    emit(f"[APPLY SUMMARY] migrated={moved} | failed={failed}")
    return 0 if failed == 0 else 1


def parse_args(argv: list[str]) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Normalize remaining legacy .ax files to Vyn (.vyn) after branch merges."
    )
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--dry-run", action="store_true", help="List pending .ax -> .vyn renames without writing.")
    mode.add_argument("--apply", action="store_true", help="Rename all remaining .ax files to .vyn via git mv.")
    mode.add_argument("--verify", action="store_true", help="Fail with exit 1 if any .ax file exists.")
    parser.add_argument("--force", action="store_true", help="Overwrite colliding .vyn targets during --apply.")
    parser.add_argument("--root", default=str(ROOT), help="Target repository root path.")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(sys.argv[1:] if argv is None else argv)
    root = Path(args.root).resolve()
    if not root.is_dir():
        emit(f"[FAIL] Root directory does not exist: {root}")
        return 1
    if args.verify:
        return run_verify(root)
    if args.dry_run:
        return run_dry_run(root)
    return run_apply(root, args.force)


if __name__ == "__main__":
    sys.exit(main())
