import json, os, shutil, statistics, subprocess, sys, tempfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
DIR = os.path.dirname(os.path.abspath(__file__))
VYNC = os.path.join(ROOT, "bin", "vync.exe")

def run_json_once(cmd, cwd=DIR, env=None):
    p = subprocess.run(cmd, cwd=cwd, env=env, capture_output=True, text=True)
    if p.returncode != 0:
        raise RuntimeError(f"Failed ({cmd}): {p.stderr or p.stdout}")
    for line in reversed(p.stdout.strip().splitlines()):
        line = line.strip()
        if line.startswith("{"):
            return json.loads(line)
    raise RuntimeError(f"No JSON output from {cmd}: {p.stdout}")

def run_json(cmd, cwd=DIR, env=None, trials=5, warmup=1):
    cols = ["nbody", "matmul64", "arx", "dijkstra", "knapsack", "hashmap"]
    for _ in range(warmup):
        run_json_once(cmd, cwd=cwd, env=env)
    samples = [run_json_once(cmd, cwd=cwd, env=env) for _ in range(trials)]
    out = dict(samples[0])
    for c in cols:
        out[c] = round(statistics.median(s[c] for s in samples), 2)
    return out

def find_vcvars():
    vswhere = os.path.expandvars(r"%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe")
    if not os.path.exists(vswhere): return None
    p = subprocess.run([vswhere, "-latest", "-products", "*", "-requires", "Microsoft.VisualStudio.Component.VC.Tools.x86.x64", "-property", "installationPath"], capture_output=True, text=True)
    vc = p.stdout.strip()
    return os.path.join(vc, "VC", "Auxiliary", "Build", "vcvars64.bat") if vc else None

def capture_vcvars_env(vcvars):
    if not vcvars or not os.path.isfile(vcvars) or any(ch in vcvars for ch in '%"&|^!<>\r\n'):
        return None
    bat = os.path.normpath(vcvars)
    with tempfile.TemporaryDirectory(prefix="vyn_hard_vc_") as tmpd:
        tmp_wrapper = os.path.join(tmpd, "env.cmd")
        with open(tmp_wrapper, "x", encoding="ascii", errors="strict") as wf:
            wf.write(f'@call "{bat}" >nul 2>&1\r\n@set\r\n')
        p = subprocess.run(["cmd.exe", "/d", "/c", tmp_wrapper], capture_output=True, text=True, timeout=30)
    if p.returncode != 0:
        return None
    env = os.environ.copy()
    for line in p.stdout.splitlines():
        if "=" in line:
            k, v = line.split("=", 1)
            if k:
                env[k] = v
    return env

def main():
    tmp = tempfile.mkdtemp(prefix="vyn_hard_")
    results = []
    try:
        msvc_env = capture_vcvars_env(find_vcvars())
        cl_exe = shutil.which("cl", path=(msvc_env.get("Path") or msvc_env.get("PATH") or "")) if msvc_env else None
        if msvc_env and cl_exe:
            print("[1/7] C (MSVC /O2 /arch:AVX2)...")
            c_exe = os.path.join(tmp, "c_hard.exe")
            c_obj = os.path.join(tmp, "c_hard.obj")
            c_src = os.path.join(DIR, "c_hard.c")
            subprocess.run([cl_exe, "/nologo", "/O2", "/arch:AVX2", f"/Fo:{c_obj}", f"/Fe:{c_exe}", c_src], cwd=DIR, env=msvc_env, check=True)
            results.append(run_json([c_exe]))
        if shutil.which("rustc"):
            print("[2/7] Rust (rustc -C opt-level=3 -C target-cpu=native)...")
            r_exe = os.path.join(tmp, "rust_hard.exe")
            subprocess.run(["rustc", "-C", "opt-level=3", "-C", "target-cpu=native", os.path.join(DIR, "rust_hard.rs"), "-o", r_exe], check=True)
            r = run_json([r_exe])
            r["lang"] = "Rust (rustc -O3 native)"
            results.append(r)
        if shutil.which("go"):
            print("[3/7] Go (go 1.26)...")
            g_exe = os.path.join(tmp, "go_hard.exe")
            subprocess.run(["go", "build", "-o", g_exe, os.path.join(DIR, "go_hard.go")], check=True)
            results.append(run_json([g_exe]))
        if shutil.which("node"):
            print("[4/7] Node.js (v24 V8)...")
            results.append(run_json(["node", os.path.join(DIR, "js_hard.js")]))
        if shutil.which("bun"):
            print("[5/7] Bun (JSC)...")
            results.append(run_json(["bun", os.path.join(DIR, "js_hard.js")]))
        print("[6/7] Python 3.11...")
        results.append(run_json([sys.executable, os.path.join(DIR, "python_hard.py")], trials=1, warmup=0))
        print("[7/7] Vyn v1.2.5 (-O3 Native Zero-GC)...")
        a_exe = os.path.join(tmp, "vyn_hard.exe")
        subprocess.run([VYNC, "build", os.path.join(DIR, "vyn_hard.vyn"), "-O3", "-o", a_exe], check=True)
        a = run_json([a_exe])
        a["lang"] = "Vyn v1.2.5 (-O3 Zero-GC)"
        results.append(a)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    # Verify exact mathematical checksums across ALL languages!
    ref = results[0]["chk"]
    print("\n=== CHECKSUM VERIFICATION ===")
    for r in results:
        ok = (r["chk"] == ref)
        print(f"  {r['lang']:<28} chk={r['chk']} {'[MATCH]' if ok else '[MISMATCH!]'}")
        if not ok:
            print("  WARNING: Checksum mismatch!", file=sys.stderr)

    cols = ["nbody", "matmul64", "arx", "dijkstra", "knapsack", "hashmap"]
    print("\n" + "=" * 96)
    print(f"{'Language / Runtime':<28} | " + " | ".join(f"{c.upper():<9}" for c in cols))
    print("-" * 96)
    for r in results:
        print(f"{r['lang']:<28} | " + " | ".join(f"{r[c]:<9.2f}" for c in cols))
    print("=" * 96)
    with open(os.path.join(DIR, "results_hard.json"), "w") as f:
        json.dump(results, f, indent=2)

if __name__ == "__main__":
    main()
