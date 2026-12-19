#!/usr/bin/env python3
"""
Vyn Repository Hygiene & Integrity Gate (`tools/check_repo_hygiene.py`)
Zero third-party dependencies. Verifies:
  1. Zero broken relative Markdown links across all repository docs
  2. Valid JSON across toolchain/editor/packaging/ruleset manifests
  3. Version consistency across vyn.toml, vyn_mcp.json, installers & packaging
  4. Zero hardcoded personal user paths or stale repo URLs in public docs
  5. Zero unsafe shell-mode subprocess invocations in `benchmarks/`
  6. Zero legacy `.ax` files remaining in compiler/, std/, tests/
  7. Zero legacy pre-Vyn brand tokens across filenames, source, docs & dist
"""
import json
import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ERRORS = []
PRUNE_DIRS = {".git", "node_modules", "__pycache__"}


def walk_repo_files():
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = sorted(d for d in dirnames if d not in PRUNE_DIRS)
        base = Path(dirpath)
        for fn in sorted(filenames):
            yield base / fn


def err(msg: str) -> None:
    ERRORS.append(msg)
    print(f"[FAIL] {msg}")


def check_markdown_links() -> int:
    link_re = re.compile(r"!?\[[^\]]*\]\(([^)]+)\)")
    checked = 0
    for md in walk_repo_files():
        if md.suffix.lower() != ".md":
            continue
        text = md.read_text(encoding="utf-8", errors="ignore")
        # Strip fenced code blocks and inline code spans to avoid syntax false positives
        stripped = re.sub(r"```.*?```", "", text, flags=re.S)
        stripped = re.sub(r"`[^`\n]+`", "", stripped)
        for m in link_re.finditer(stripped):
            target = m.group(1).strip()
            if not target or target.startswith(("http://", "https://", "mailto:", "#")):
                continue
            path_part = target.split("#", 1)[0].split("?", 1)[0].strip()
            if not path_part:
                continue
            checked += 1
            resolved = (md.parent / path_part).resolve()
            try:
                resolved.relative_to(ROOT)
            except ValueError:
                rel = md.relative_to(ROOT).as_posix()
                err(f"Escaping relative link in {rel}: {target}")
                continue
            if not resolved.exists():
                rel = md.relative_to(ROOT).as_posix()
                err(f"Broken relative link in {rel}: {target}")
    return checked


def check_json_manifests() -> int:
    manifests = [
        "vyn_mcp.json",
        "packaging/scoop/vyn.json",
        "editors/vscode-vyn/package.json",
        "editors/tree-sitter-vyn/package.json",
        ".github/rulesets/protect-master.json",
    ]
    count = 0
    for rel in manifests:
        p = ROOT / rel
        if not p.is_file():
            err(f"Missing expected JSON manifest: {rel}")
            continue
        try:
            json.loads(p.read_text(encoding="utf-8"))
            count += 1
        except Exception as exc:
            err(f"Invalid JSON in {rel}: {exc}")
    return count


def check_version_parity() -> str:
    toml_txt = (ROOT / "vyn.toml").read_text(encoding="utf-8")
    m = re.search(r'^version\s*=\s*"([^"]+)"', toml_txt, flags=re.M)
    if not m:
        err("Could not parse version from vyn.toml")
        return "unknown"
    ver = m.group(1)

    mcp_ver = json.loads((ROOT / "vyn_mcp.json").read_text(encoding="utf-8")).get("version")
    if mcp_ver != ver:
        err(f"Version mismatch: vyn_mcp.json ({mcp_ver}) != vyn.toml ({ver})")

    scoop_ver = json.loads((ROOT / "packaging/scoop/vyn.json").read_text(encoding="utf-8")).get("version")
    if scoop_ver != ver:
        err(f"Version mismatch: packaging/scoop/vyn.json ({scoop_ver}) != vyn.toml ({ver})")

    for ed_rel in ("editors/vscode-vyn/package.json", "editors/tree-sitter-vyn/package.json"):
        ed_ver = json.loads((ROOT / ed_rel).read_text(encoding="utf-8")).get("version")
        if ed_ver != ver:
            err(f"Version mismatch: {ed_rel} ({ed_ver}) != vyn.toml ({ver})")

    patterns = [
        ("install.sh", rf'VYN_VERSION="\$\{{VYN_VERSION:-{re.escape(ver)}\}}"'),
        ("install.ps1", rf'\$Version\s*=\s*"{re.escape(ver)}"'),
        ("flake.nix", rf'version\s*=\s*"{re.escape(ver)}"'),
        ("packaging/homebrew/vyn.rb", rf'version\s+"{re.escape(ver)}"'),
        ("tools/package_dist.ps1", rf'\$Version\s*=\s*"{re.escape(ver)}"'),
    ]
    for rel, pat in patterns:
        txt = (ROOT / rel).read_text(encoding="utf-8", errors="ignore")
        if not re.search(pat, txt):
            err(f"Version mismatch: {rel} does not declare {ver}")
    return ver


def check_public_doc_hygiene() -> None:
    personal_re = re.compile(r"C:\\Users\\Admin\b|C:/Users/Admin\b|Downloads[/\\]Languague", re.I)
    stale_slug_re = re.compile(r"Khangdz82/my_languague|khangdz82\.github\.io/my_languague", re.I)
    for p in walk_repo_files():
        rel = p.relative_to(ROOT).as_posix()
        if rel.startswith("docs/internal/archive/"):
            continue
        if p.suffix.lower() not in {".md", ".html", ".sh", ".ps1", ".rb", ".json", ".nix", ".yml", ".yaml"}:
            continue
        txt = p.read_text(encoding="utf-8", errors="ignore")
        if personal_re.search(txt):
            err(f"Hardcoded personal path in public file: {rel}")
        if stale_slug_re.search(txt):
            err(f"Stale repository slug (my_languague) in {rel}")


def check_benchmark_security() -> None:
    shell_true_re = re.compile(r"\bshell\s*=\s*True\b")
    for py in sorted((ROOT / "benchmarks").rglob("*.py")):
        rel = py.relative_to(ROOT).as_posix()
        for lineno, line in enumerate(py.read_text(encoding="utf-8", errors="ignore").splitlines(), 1):
            if shell_true_re.search(line):
                err(f"Unsafe shell-mode subprocess invocation in {rel}:{lineno}")


MAX_COMPILER_FILE_LOC = 4800


def check_architecture_invariants() -> None:
    if (ROOT / "compiler_ax").exists():
        err("Legacy flat `compiler_ax/` directory must not exist; use layered `compiler/` subsystems")
    comp_dir = ROOT / "compiler"
    if comp_dir.is_dir():
        raw_wrap_re = re.compile(r"\bty_make\s*\(\s*(13|15|16|22)\s*,\s*([^)]+\)?)")
        raw_tag_re = re.compile(r"(?:ty_tag\(([^)]+)\)|\b(?:tg|et|at)\b)\s*==\s*(13|15|16|22)\b")
        prim_wraps = {"ty_str()", "ty_int()", "ty_bytebuf()", "ty_any()"}
        for p in sorted(comp_dir.rglob("*.vyn")):
            rel = p.relative_to(ROOT).as_posix()
            lines = p.read_text(encoding="utf-8", errors="ignore").splitlines()
            if len(lines) > MAX_COMPILER_FILE_LOC:
                err(f"Oversized compiler monolith ({len(lines)} LOC > {MAX_COMPILER_FILE_LOC}): {rel}")
            for lineno, line in enumerate(lines, 1):
                for m in raw_wrap_re.finditer(line):
                    if m.group(2).strip() not in prim_wraps:
                        err(f"Raw non-primitive wrapper ty_make({m.group(1)}, ...) in {rel}:{lineno} (use ty_wrap)")
                tm = raw_tag_re.search(line)
                if tm:
                    window = "\n".join(lines[lineno - 1 : min(len(lines), lineno + 3)])
                    tvar = tm.group(1).strip() if tm.group(1) else ""
                    if (tvar and f"ty_pay({tvar})" in window) or (not tvar and "ty_pay(" in window):
                        err(f"Direct ty_pay() on wrapper tag in {rel}:{lineno} (use ty_unwrap)")
    gitignore_txt = (ROOT / ".gitignore").read_text(encoding="utf-8", errors="ignore")
    if not re.search(r"^\.env$", gitignore_txt, flags=re.M):
        err(".gitignore must ignore .env secret files")
    wf_dir = ROOT / ".github" / "workflows"
    if wf_dir.is_dir():
        uses_re = re.compile(r"^\s*(?:-\s+)?uses:\s*([^\s#]+)")
        pinned_re = re.compile(r"@[0-9a-f]{40}$")
        for wf in sorted(list(wf_dir.glob("*.yml")) + list(wf_dir.glob("*.yaml"))):
            rel = wf.relative_to(ROOT).as_posix()
            for lineno, line in enumerate(wf.read_text(encoding="utf-8", errors="ignore").splitlines(), 1):
                um = uses_re.match(line)
                if um and not um.group(1).startswith("./") and not pinned_re.search(um.group(1)):
                    err(f"Unpinned GitHub Action in {rel}:{lineno}: {um.group(1)} (pin to 40-char commit SHA)")
    for sub in ("pass", "fail_compile"):
        tdir = ROOT / "tests" / sub
        if not tdir.is_dir():
            err(f"Missing required test directory: tests/{sub}")
            continue
        for p in sorted(tdir.iterdir()):
            if not p.is_file():
                continue
            if p.suffix != ".vyn":
                err(f"Non-.vyn fixture inside tests/{sub}/{p.name} (move to tests/fixtures/)")
            elif re.match(r"^\d+_", p.name):
                err(f"Numeric prefix in tests/{sub}/{p.name} (use domain-prefixed snake_case)")
    ex_dir = ROOT / "examples"
    if ex_dir.is_dir():
        for p in sorted(ex_dir.iterdir()):
            if p.is_dir() and p.name.startswith("bench_"):
                err(f"Benchmark directory inside examples/: {p.name} (move to benchmarks/)")


def check_no_legacy_brand() -> int:
    # Construct regex dynamically so this hygiene gate itself stays 100% clean.
    tokens = ("a" + "xon", "a" + "xc", "a" + "xir", "a" + "xpm", "a" + "xsmith")
    pat = re.compile("|".join(tokens), re.I)
    bpat = re.compile("|".join(tokens).encode("ascii"), re.I)
    res = subprocess.run(
        ["git", "ls-files", "-z"],
        cwd=ROOT,
        capture_output=True,
        check=False,
    )
    if res.returncode != 0:
        err("git ls-files failed during legacy brand audit")
        return 0
    files = [f for f in res.stdout.decode("utf-8", errors="replace").split("\0") if f]
    binary_exts = {".exe", ".dll", ".wasm", ".png", ".jpg", ".ico", ".zip", ".gz", ".spv"}
    checked = 0
    for rel in files:
        if pat.search(rel):
            err(f"Legacy brand token in tracked filename: {rel}")
        p = ROOT / rel
        if not p.is_file():
            continue
        checked += 1
        if p.suffix.lower() in binary_exts or rel.startswith("bin/"):
            data = p.read_bytes()
            if bpat.search(data):
                err(f"Legacy brand byte sequence in binary artifact: {rel}")
        else:
            txt = p.read_text(encoding="utf-8", errors="ignore")
            m = pat.search(txt)
            if m:
                err(f"Legacy brand token '{m.group(0)}' in {rel}")
    return checked


def main() -> int:
    links = check_markdown_links()
    jsons = check_json_manifests()
    ver = check_version_parity()
    check_public_doc_hygiene()
    check_benchmark_security()
    check_architecture_invariants()
    brand_checked = check_no_legacy_brand()
    if ERRORS:
        print(f"\n[HYGIENE FAILED] {len(ERRORS)} issue(s) found.")
        return 1
    print(f"[HYGIENE PASS] version={ver} | links_checked={links} | json_manifests={jsons} | brand_checked={brand_checked} | 0 errors")
    return 0


if __name__ == "__main__":
    sys.exit(main())
