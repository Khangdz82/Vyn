#!/usr/bin/env python3
"""
Vyn v1.2.5 Ultra-Strict Reproducible Multi-Language Benchmark Runner (`benchmarks/fair_suite/run_fair_benchmarks.py`)
- 100% identical algorithms across Vyn (-O3 / -Os --strip), C++20 (/O2 /arch:AVX2), Rust (-O3 target-cpu=native),
  Go, C# (.NET 10), Java 21 LTS, Bun, Node.js, and Python 3.
- Verifies BIT-IDENTICAL checksums across EVERY language before reporting any number.
- Strict statistical protocol: 1 warmup + n=7 independent process trials (median, min, p95, stdev),
  median cold build time (n=3), standalone binary size (KB), and Geometric Mean (both all-6 and 5-non-fib).
"""
import argparse
import json
import math
import os
import platform
import shutil
import statistics
import subprocess
import sys
import tempfile
import time

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SUITE = os.path.dirname(os.path.abspath(__file__))
IS_WIN = platform.system() == "Windows"
EXE = ".exe" if IS_WIN else ""
BENCHES = ["sieve2m", "splitmix20m", "bytesum64m", "sort200k", "fib35", "matmul192"]
BENCHES_NO_FIB = ["sieve2m", "splitmix20m", "bytesum64m", "sort200k", "matmul192"]


def find_vync():
    cands = [
        os.path.join(ROOT, "bin", "vync.exe" if IS_WIN else "vync-linux-x64"),
        os.path.join(ROOT, "bin", "vync"),
        shutil.which("vync") or "",
    ]
    for c in cands:
        if c and os.path.isfile(c):
            return c
    raise RuntimeError("vync compiler binary not found")


def find_vcvars64():
    if not IS_WIN:
        return None
    vswhere = os.path.join(os.environ.get("ProgramFiles(x86)", ""), "Microsoft Visual Studio", "Installer", "vswhere.exe")
    if os.path.isfile(vswhere):
        try:
            vs = subprocess.check_output(
                [vswhere, "-latest", "-products", "*", "-requires", "Microsoft.VisualStudio.Component.VC.Tools.x86.x64", "-property", "installationPath"],
                text=True,
                stderr=subprocess.DEVNULL,
            ).strip()
            vc = os.path.join(vs, "VC", "Auxiliary", "Build", "vcvars64.bat")
            if os.path.isfile(vc):
                return vc
        except (OSError, subprocess.SubprocessError) as exc:
            print(f"[warn] vswhere lookup failed: {exc}", file=sys.stderr)
    return None


def load_vcvars_env(vcvars_path):
    """Capture Visual Studio x64 toolchain environment via private exclusive wrapper."""
    if not vcvars_path or not os.path.isfile(vcvars_path):
        return None
    bat = os.path.normpath(vcvars_path)
    if any(ch in bat for ch in '%"&|^!<>\r\n'):
        return None
    with tempfile.TemporaryDirectory(prefix="vyn_vcenv_") as tmpd:
        tmp_wrapper = os.path.join(tmpd, "env.cmd")
        with open(tmp_wrapper, "x", encoding="ascii", errors="strict") as wf:
            wf.write(f'@call "{bat}" >nul 2>&1\r\n@set\r\n')
        p = subprocess.run(
            ["cmd.exe", "/d", "/c", tmp_wrapper],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            timeout=30,
        )
    if p.returncode != 0:
        return None
    env = {}
    for line in p.stdout.splitlines():
        if "=" in line:
            k, v = line.split("=", 1)
            if k:
                env[k] = v
    return env or None


def capture_first_line(cmd, env=None):
    try:
        p = subprocess.run(cmd, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, timeout=15)
        for line in p.stdout.splitlines():
            s = line.strip()
            if s:
                return s
    except (OSError, subprocess.SubprocessError) as exc:
        print(f"[warn] command probe failed ({cmd[0]}): {exc}", file=sys.stderr)
    return "unknown"


def get_cpu_name():
    if IS_WIN:
        try:
            p = subprocess.run(
                ["wmic", "cpu", "get", "Name"],
                stdout=subprocess.PIPE,
                stderr=subprocess.DEVNULL,
                text=True,
                timeout=10,
            )
            lines = [l.strip() for l in p.stdout.splitlines() if l.strip() and l.strip() != "Name"]
            if lines:
                return lines[0]
        except (OSError, subprocess.SubprocessError) as exc:
            print(f"[warn] wmic cpu lookup failed: {exc}", file=sys.stderr)
    return platform.processor() or platform.machine()


def get_git_head():
    return capture_first_line(["git", "-C", ROOT, "rev-parse", "--short", "HEAD"])


def parse_results(stdout):
    out = {}
    for line in stdout.splitlines():
        parts = line.strip().split()
        if len(parts) == 4 and parts[0] == "RESULT":
            out[parts[1]] = (float(parts[2]), int(parts[3]))
    return out


def measure_cold_build(cmd, out_path, trials=3, env=None, pre_clean=None):
    times = []
    size_bytes = 0
    for _ in range(trials):
        if out_path and os.path.exists(out_path):
            os.remove(out_path)
        if pre_clean:
            pre_clean()
        t0 = time.perf_counter()
        subprocess.run(cmd, check=True, cwd=ROOT, env=env, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        times.append((time.perf_counter() - t0) * 1000.0)
        if out_path and os.path.isfile(out_path):
            size_bytes = os.path.getsize(out_path)
    return round(statistics.median(times), 2), (size_bytes if out_path else None)


def percentile(vals, p):
    s = sorted(vals)
    if len(s) == 1:
        return s[0]
    idx = (len(s) - 1) * p
    lo = int(math.floor(idx))
    hi = int(math.ceil(idx))
    if lo == hi:
        return s[lo]
    return s[lo] + (s[hi] - s[lo]) * (idx - lo)


def run_trials(cmd, trials=7, warmup=1):
    # Warmup discard (OS page cache + CPU turbo ramp)
    for _ in range(warmup):
        subprocess.run(cmd, check=True, cwd=ROOT, text=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    per_bench = {}
    checksums = {}
    for _ in range(trials):
        p = subprocess.run(cmd, check=True, cwd=ROOT, text=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        res = parse_results(p.stdout)
        for k, (ms, chk) in res.items():
            per_bench.setdefault(k, []).append(ms)
            if k in checksums and checksums[k] != chk:
                raise AssertionError(f"NON-DETERMINISTIC CHECKSUM on {cmd} {k}: {chk} != {checksums[k]}")
            checksums[k] = chk
    medians = {}
    stats = {}
    for k, vals in per_bench.items():
        med = round(statistics.median(vals), 2)
        medians[k] = med
        stats[k] = {
            "median_ms": med,
            "min_ms": round(min(vals), 2),
            "p95_ms": round(percentile(vals, 0.95), 2),
            "stdev_ms": round(statistics.stdev(vals), 2) if len(vals) > 1 else 0.0,
        }
    return medians, stats, checksums


def geomean_ratio(ref_ms, cand_ms, keys):
    ratios = []
    for k in keys:
        if k in ref_ms and k in cand_ms and cand_ms[k] > 0:
            ratios.append(ref_ms[k] / cand_ms[k])
    if not ratios:
        return None
    return round(math.exp(sum(math.log(r) for r in ratios) / len(ratios)), 2)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--trials", type=int, default=7, help="Measured independent trials per language (default: 7)")
    ap.add_argument("--include-python", action="store_true", help="Include CPython 3 (1 trial)")
    args = ap.parse_args()

    vync = find_vync()
    vcvars = find_vcvars64()
    tmp = tempfile.mkdtemp(prefix="vyn_fair_strict_")
    report = {
        "protocol": {
            "warmup_runs": 1,
            "measured_trials": args.trials,
            "build_trials": 3,
            "metric": "median_ms (independent OS processes, bit-identical checksums required)",
        },
        "environment": {
            "platform": platform.platform(),
            "machine": platform.machine(),
            "cpu": get_cpu_name(),
            "git_commit": get_git_head(),
        },
        "toolchains": {},
        "languages": {},
        "geomean_vs_cpp_all6": {},
        "geomean_vs_cpp_no_fib": {},
        "geomean_vs_rust_all6": {},
        "geomean_vs_rust_no_fib": {},
        "checksums": {},
        "verified_parity": False,
    }
    try:
        targets = []

        # 1. Vyn (-O3) & Vyn (-Os --strip)
        ax_o3 = os.path.join(tmp, f"vyn_fair_o3{EXE}")
        ax_os = os.path.join(tmp, f"vyn_fair_os{EXE}")
        report["toolchains"]["Vyn"] = f"vync v1.2.5 ({report['environment']['git_commit']})"
        targets.append(("Vyn (-O3)", [vync, "build", os.path.join(SUITE, "vyn_fair.vyn"), "-O3", "-o", ax_o3], None, [ax_o3], ax_o3, args.trials, 1, None))
        targets.append(("Vyn (-Os --strip)", [vync, "build", os.path.join(SUITE, "vyn_fair.vyn"), "-Os", "--strip", "-o", ax_os], None, [ax_os], ax_os, args.trials, 1, None))

        # 2. C++20 (MSVC /O2 /arch:AVX2 or clang++/g++ -O3 -march=native)
        cpp_src = os.path.join(SUITE, "cpp_fair.cpp")
        cpp_bin = os.path.join(tmp, f"cpp_fair{EXE}")
        vc_env = load_vcvars_env(vcvars) if vcvars else None
        vc_path = next((v for k, v in vc_env.items() if k.upper() == "PATH"), "") if vc_env else ""
        cl_exe = shutil.which("cl.exe", path=vc_path) if vc_path else None
        if vc_env and cl_exe:
            cpp_obj = os.path.join(tmp, "cpp_fair.obj")
            vc_ver = capture_first_line([cl_exe], env=vc_env)
            report["toolchains"]["C++20"] = vc_ver
            bcmd = [cl_exe, "/nologo", "/O2", "/EHsc", "/std:c++20", "/arch:AVX2", f"/Fo:{cpp_obj}", f"/Fe:{cpp_bin}", cpp_src]
            targets.append(("C++20 (MSVC /O2 AVX2)", bcmd, vc_env, [cpp_bin], cpp_bin, args.trials, 1, lambda: os.path.exists(cpp_obj) and os.remove(cpp_obj)))
        elif shutil.which("clang++") or shutil.which("g++"):
            cxx = shutil.which("clang++") or shutil.which("g++")
            report["toolchains"]["C++20"] = capture_first_line([cxx, "--version"])
            targets.append(("C++20 (-O3 native)", [cxx, "-O3", "-std=c++20", "-march=native", "-s", cpp_src, "-o", cpp_bin], None, [cpp_bin], cpp_bin, args.trials, 1, None))

        # 3. Rust (-O3 target-cpu=native)
        if shutil.which("rustc"):
            rs_bin = os.path.join(tmp, f"rust_fair{EXE}")
            report["toolchains"]["Rust"] = capture_first_line(["rustc", "--version"])
            targets.append(("Rust (-O3 native)", ["rustc", "-C", "opt-level=3", "-C", "target-cpu=native", "-C", "strip=symbols", os.path.join(SUITE, "rust_fair.rs"), "-o", rs_bin], None, [rs_bin], rs_bin, args.trials, 1, None))

        # 4. Go
        if shutil.which("go"):
            go_bin = os.path.join(tmp, f"go_fair{EXE}")
            report["toolchains"]["Go"] = capture_first_line(["go", "version"])
            targets.append(("Go", ["go", "build", "-ldflags=-s -w", "-o", go_bin, os.path.join(SUITE, "go_fair.go")], None, [go_bin], go_bin, args.trials, 1, None))

        # 5. C# (.NET 10 Release)
        if shutil.which("dotnet"):
            cs_out = os.path.join(tmp, "cs_out")
            cs_proj = os.path.join(SUITE, "csharp_fair", "csharp_fair.csproj")
            cs_dll = os.path.join(cs_out, "csharp_fair.dll")
            cs_obj = os.path.join(tmp, "cs_obj")
            report["toolchains"]["C# (.NET)"] = f"dotnet {capture_first_line(['dotnet', '--version'])}"
            cs_cmd = ["dotnet", "build", cs_proj, "-c", "Release", "--no-incremental", f"-o", cs_out, f"-p:BaseIntermediateOutputPath={cs_obj}{os.sep}"]
            targets.append(("C# (.NET 10)", cs_cmd, None, ["dotnet", cs_dll], cs_dll, args.trials, 1, lambda: shutil.rmtree(cs_out, ignore_errors=True)))

        # 6. Java 21 LTS (HotSpot C2)
        if shutil.which("javac") and shutil.which("java"):
            jv_out = os.path.join(tmp, "java_out")
            os.makedirs(jv_out, exist_ok=True)
            jv_cls = os.path.join(jv_out, "JavaFair.class")
            report["toolchains"]["Java"] = capture_first_line(["java", "-version"])
            targets.append(("Java 21 (HotSpot)", ["javac", "-d", jv_out, os.path.join(SUITE, "JavaFair.java")], None, ["java", "-cp", jv_out, "JavaFair"], jv_cls, args.trials, 1, None))

        # 7. Bun (JavaScriptCore FTL)
        if shutil.which("bun"):
            report["toolchains"]["Bun"] = f"bun {capture_first_line(['bun', '--version'])}"
            targets.append(("Bun (JSC)", None, None, ["bun", os.path.join(SUITE, "node_fair.mjs")], None, args.trials, 1, None))

        # 8. Node.js (V8 TurboFan)
        if shutil.which("node"):
            report["toolchains"]["Node.js"] = f"node {capture_first_line(['node', '--version'])}"
            targets.append(("Node.js (V8)", None, None, ["node", os.path.join(SUITE, "node_fair.mjs")], None, args.trials, 1, None))

        # 9. Python 3
        if args.include_python:
            report["toolchains"]["Python 3"] = capture_first_line([sys.executable, "--version"])
            targets.append(("Python 3", None, None, [sys.executable, os.path.join(SUITE, "python_fair.py")], None, 1, 0, None))

        ref_chk = None
        for name, build_cmd, build_env, run_cmd, bin_path, trials, warmup, pre_clean in targets:
            print(f"[*] Benchmarking {name} (warmup={warmup}, trials={trials})...", flush=True)
            build_ms, bin_bytes = (None, None)
            if build_cmd:
                build_ms, bin_bytes = measure_cold_build(build_cmd, bin_path, trials=3, env=build_env, pre_clean=pre_clean)
            medians, stats, chks = run_trials(run_cmd, trials=trials, warmup=warmup)
            if ref_chk is None:
                ref_chk = chks
            else:
                for k, v in ref_chk.items():
                    if chks.get(k) != v:
                        raise AssertionError(f"CHECKSUM MISMATCH on {name}.{k}: got {chks.get(k)} != expected {v}")
            report["languages"][name] = {
                "cold_build_ms": build_ms,
                "binary_kb": round(bin_bytes / 1024.0, 1) if bin_bytes is not None else None,
                "benchmarks_ms": medians,
                "stats": stats,
            }

        # Compute Geometric Mean speedups vs C++20 and vs Rust
        cpp_key = next((k for k in report["languages"] if k.startswith("C++20")), None)
        rust_key = next((k for k in report["languages"] if k.startswith("Rust")), None)
        for name, data in report["languages"].items():
            if cpp_key:
                report["geomean_vs_cpp_all6"][name] = geomean_ratio(report["languages"][cpp_key]["benchmarks_ms"], data["benchmarks_ms"], BENCHES)
                report["geomean_vs_cpp_no_fib"][name] = geomean_ratio(report["languages"][cpp_key]["benchmarks_ms"], data["benchmarks_ms"], BENCHES_NO_FIB)
            if rust_key:
                report["geomean_vs_rust_all6"][name] = geomean_ratio(report["languages"][rust_key]["benchmarks_ms"], data["benchmarks_ms"], BENCHES)
                report["geomean_vs_rust_no_fib"][name] = geomean_ratio(report["languages"][rust_key]["benchmarks_ms"], data["benchmarks_ms"], BENCHES_NO_FIB)

        report["checksums"] = ref_chk or {}
        report["verified_parity"] = True

        out_json = os.path.join(SUITE, "results_fair.json")
        with open(out_json, "w", encoding="utf-8") as fh:
            json.dump(report, fh, indent=2)

        print(f"\n=== ULTRA-STRICT BENCHMARK RESULTS (n={args.trials} median, CPU={report['environment']['cpu']}, commit={report['environment']['git_commit']}) ===")
        hdr = f"{'Language':22s} | {'Build':>8s} | {'Size':>8s} | " + " | ".join(f"{b:>10s}" for b in BENCHES) + f" | {'vsC++(6)':>8s} | {'vsC++(5)':>8s}"
        print(hdr)
        print("-" * len(hdr))
        for name, data in report["languages"].items():
            bms = f"{data['cold_build_ms']:.1f}ms" if data["cold_build_ms"] is not None else "-"
            bkb = f"{data['binary_kb']:.1f}KB" if data["binary_kb"] is not None else "-"
            vals = " | ".join(f"{data['benchmarks_ms'].get(b, -1):8.2f}ms" for b in BENCHES)
            g6 = report["geomean_vs_cpp_all6"].get(name)
            g5 = report["geomean_vs_cpp_no_fib"].get(name)
            g6s = f"{g6:.2f}x" if g6 is not None else "-"
            g5s = f"{g5:.2f}x" if g5 is not None else "-"
            print(f"{name:22s} | {bms:>8s} | {bkb:>8s} | {vals} | {g6s:>8s} | {g5s:>8s}")
        print(f"\n[+] Checksums verified bit-identical across all {len(report['languages'])} targets. Saved to {out_json}")
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    main()
