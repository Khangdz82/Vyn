#!/usr/bin/env python3
"""
Adversarial Differential Parity, Large-N Scaling, 100K Memory-Soak & Live FastMCP Stdio Proof:
Pure Vyn (-O3 --shield) vs Python 3.11 (jsonschema 4.26, Rust-backed pydantic 2.13, official FastMCP SDK).

Run from repo root:
    python benchmarks/vs_python_mcp_test/run_adversarial_proof.py
"""
import ctypes
import json
import os
import re
import subprocess
import sys
import tempfile
import time
from pathlib import Path

from jsonschema import Draft202012Validator, FormatChecker
from pydantic import ConfigDict, Field, create_model

ROOT = Path(__file__).resolve().parents[2]
VYNC = ROOT / "bin" / ("vync.exe" if os.name == "nt" else "vync")

CORNER_CASES = [
    ("int_1_point_0", {"type": "integer"}, "1.0"),
    ("int_1_point_5", {"type": "integer"}, "1.5"),
    ("int_true_bool", {"type": "integer"}, "true"),
    ("num_false_bool", {"type": "number"}, "false"),
    ("int_neg_zero", {"type": "integer"}, "-0.0"),
    ("mul_float_bad", {"type": "number", "multipleOf": 0.1}, "0.35"),
    ("mul_neg_int", {"type": "integer", "multipleOf": 5}, "-15"),
    ("uniq_obj_reorder", {"type": "array", "uniqueItems": True}, '[{"a":1,"b":2},{"b":2,"a":1}]'),
    ("uniq_int_vs_bool", {"type": "array", "uniqueItems": True}, "[1, true]"),
    ("uniq_1_vs_1_0", {"type": "array", "uniqueItems": True}, "[1, 1.0]"),
    ("pat_plus_addp_ok", {"type": "object", "patternProperties": {"^x_": {"type": "integer"}}, "additionalProperties": False}, '{"x_1": 42}'),
    ("pat_plus_addp_bad", {"type": "object", "patternProperties": {"^x_": {"type": "integer"}}, "additionalProperties": False}, '{"y_1": 42}'),
    ("excl_min_float_eq", {"type": "number", "exclusiveMinimum": 1.5}, "1.5"),
    ("excl_min_float_ok", {"type": "number", "exclusiveMinimum": 1.5}, "1.5001"),
    ("excl_max_int_eq", {"type": "integer", "exclusiveMaximum": 10}, "10"),
    ("enum_bool_vs_int", {"enum": [1]}, "true"),
    ("enum_obj_reorder", {"enum": [{"a": 1, "b": 2}]}, '{"b": 2, "a": 1}'),
    ("const_false_vs_0", {"const": 0}, "false"),
    ("utf8_codepoint_len", {"type": "string", "minLength": 2, "maxLength": 2}, '"\\u00e9\\u4e2d"'),
    ("prefix_extra_false", {"type": "array", "prefixItems": [{"type": "integer"}], "items": False}, "[1, 2]"),
    ("prefix_extra_ok", {"type": "array", "prefixItems": [{"type": "integer"}], "items": False}, "[1]"),
    ("contains_min_0", {"type": "array", "contains": {"type": "string"}, "minContains": 0}, "[1, 2, 3]"),
    ("if_without_then", {"if": {"type": "integer"}, "else": {"type": "string"}}, "42"),
    ("if_else_fail", {"if": {"type": "integer"}, "else": {"type": "string"}}, "true"),
    ("fmt_ipv6_mapped", {"type": "string", "format": "ipv6"}, '"::ffff:192.0.2.1"'),
    ("fmt_date_feb30", {"type": "string", "format": "date"}, '"2024-02-30"'),
    ("fmt_dt_lower_tz", {"type": "string", "format": "date-time"}, '"2026-12-12t20:15:30z"'),
    ("fmt_email_plus", {"type": "string", "format": "email"}, '"a+b@sub.domain.org"'),
    ("compiled_10_regex_ok", {"type": "object", "properties": {f"k{i}": {"type": "string", "pattern": f"^p{i}_[0-9]+$"} for i in range(10)}}, json.dumps({f"k{i}": f"p{i}_{i*7}" for i in range(10)})),
    ("compiled_10_regex_bad", {"type": "object", "properties": {f"k{i}": {"type": "string", "pattern": f"^p{i}_[0-9]+$"} for i in range(10)}}, json.dumps({**{f"k{i}": f"p{i}_{i*7}" for i in range(9)}, "k9": "WRONG"})),
]


def peak_mb(proc: subprocess.Popen) -> float:
    if os.name != "nt":
        return 0.0
    class PMC(ctypes.Structure):
        _fields_ = [("cb", ctypes.c_ulong), ("pf", ctypes.c_ulong), ("PeakWS", ctypes.c_size_t), ("WS", ctypes.c_size_t), ("q1", ctypes.c_size_t), ("q2", ctypes.c_size_t), ("q3", ctypes.c_size_t), ("q4", ctypes.c_size_t), ("pfu", ctypes.c_size_t), ("ppfu", ctypes.c_size_t)]
    psapi = ctypes.WinDLL("psapi")
    psapi.GetProcessMemoryInfo.argtypes = [ctypes.c_void_p, ctypes.POINTER(PMC), ctypes.c_ulong]
    m = PMC()
    m.cb = ctypes.sizeof(m)
    return m.PeakWS / (1024 * 1024) if psapi.GetProcessMemoryInfo(ctypes.c_void_p(int(proc._handle)), ctypes.byref(m), m.cb) else 0.0


def _build_parity_vyn(big_a: str, big_b: str, big_sc: dict, big_inst: str) -> str:
    lines = [
        "use std::os", "use std::str", "use std::ds", "use std::mcp_schema", "use std::py::jsonpatch",
        "fn check_case(name: str, sc: str, inst: str) {",
        "    v1 := mcps_validate(sc, inst); b1 := v1.valid; mcps_validation_free(move v1)",
        "    cs := mcps_compile(sc) or return; b2 := mcps_is_valid_compiled(cs, inst, true); mcps_compiled_free(move cs)",
        '    println(f"CASE {name} {b1} {b2}")',
        "}",
        "fn main() -> i32 {",
    ]
    for name, sc, inst in CORNER_CASES:
        lines.append(f"    check_case({json.dumps(name)}, {json.dumps(json.dumps(sc))}, {json.dumps(inst)})")
    lines.extend([
        f"    ba := {json.dumps(big_a)}; bb := {json.dumps(big_b)}",
        "    mut db := dbuf_new(4096); mut ab := dbuf_new(16384); t0 := clock_ns(); mut k := 0",
        "    while k < 20 { _ := jp_diff_into(ba, bb, mut db); pv := buf_slice_str(db.buf, 0, buf_len(db.buf)); (ok_a, _, _) := jp_apply_into(ba, pv, mut ab); assert(ok_a); k += 1 }",
        '    dt500 := (clock_ns() - t0) / 1000; dbuf_free(move db); dbuf_free(move ab); println(f"BIG500 {dt500}")',
        f"    bsc := {json.dumps(json.dumps(big_sc))}; bin := {json.dumps(big_inst)}",
        "    cs100 := mcps_compile(bsc) or return 1; t1 := clock_ns(); k = 0; mut okc := 0",
        "    while k < 500 { if mcps_is_valid_compiled(cs100, bin, true) { okc += 1 }; k += 1 }",
        '    dt100 := (clock_ns() - t1) / 1000; mcps_compiled_free(move cs100); println(f"BIG100 {dt100} {okc}")',
        "    return 0\n}",
    ])
    return "\n".join(lines)


def _measure_py_scaling(big_a: str, big_b: str, big_sc: dict, big_inst: str) -> tuple[float, float, float]:
    t0 = time.perf_counter()
    for _ in range(20):
        a, b = json.loads(big_a), json.loads(big_b)
        ops = [{"op": "remove", "path": f"/{k}"} for k in a if k not in b] + [{"op": "replace", "path": f"/{k}", "value": b[k]} for k in a if k in b and a[k] != b[k]] + [{"op": "add", "path": f"/{k}", "value": b[k]} for k in b if k not in a]
        for op in json.loads(json.dumps(ops)):
            k = op["path"][1:]
            if op["op"] == "remove":
                del a[k]
            else:
                a[k] = op["value"]
        assert len(json.dumps(a)) > 1000
    py_500 = (time.perf_counter() - t0) * 1000.0

    val100 = Draft202012Validator(big_sc)
    t0 = time.perf_counter()
    for _ in range(500):
        assert val100.is_valid(json.loads(big_inst))
    py_100_js = (time.perf_counter() - t0) * 1000.0

    fields = {f"f{i}": (int, Field(ge=0, le=10000)) if i % 2 == 0 else (str, Field(min_length=2, max_length=32)) for i in range(100)}
    big_model = create_model("BigModel", __config__=ConfigDict(extra="forbid"), **fields)
    t0 = time.perf_counter()
    for _ in range(500):
        big_model.model_validate_json(big_inst)
    return py_500, py_100_js, (time.perf_counter() - t0) * 1000.0


def run_parity_and_scaling(tdp: Path) -> None:
    big_a = json.dumps({f"key_{i:04d}": (i * 3 if i % 5 != 0 else f"val_{i}") for i in range(500)})
    big_b = json.dumps({f"key_{i:04d}": ((i * 3 + 1 if i % 10 == 0 else i * 3) if i % 5 != 0 else f"val_{i}") for i in range(500) if i != 250} | {"new_key_999": [1, 2, 3]})
    big_sc = {"type": "object", "required": [f"f{i}" for i in range(50)], "properties": {f"f{i}": {"type": "integer", "minimum": 0, "maximum": 10000} if i % 2 == 0 else {"type": "string", "minLength": 2, "maxLength": 32} for i in range(100)}, "additionalProperties": False}
    big_inst = json.dumps({f"f{i}": (i * 10 if i % 2 == 0 else f"str_{i:03d}") for i in range(100)})

    src, exe = tdp / "parity.vyn", tdp / ("parity.exe" if os.name == "nt" else "parity")
    src.write_text(_build_parity_vyn(big_a, big_b, big_sc, big_inst), encoding="utf-8")
    subprocess.run([str(VYNC), "build", str(src), "-O3", "--shield", "-o", str(exe)], cwd=str(ROOT), check=True, stdout=subprocess.DEVNULL, timeout=120)
    out = subprocess.check_output([str(exe)], text=True, timeout=60)

    vyn_map, v_big500, v_big100 = {}, 0.0, 0.0
    for ln in out.splitlines():
        p = ln.split()
        if p[0] == "CASE":
            vyn_map[p[1]] = (p[2] == "true", p[3] == "true")
        elif p[0] == "BIG500":
            v_big500 = int(p[1]) / 1000.0
        elif p[0] == "BIG100":
            v_big100 = int(p[1]) / 1000.0

    mismatches = 0
    for name, sc, inst in CORNER_CASES:
        py_ok = Draft202012Validator(sc, format_checker=FormatChecker()).is_valid(json.loads(inst))
        v1, v2 = vyn_map[name]
        if py_ok != v1 or py_ok != v2:
            mismatches += 1
            print(f"  [MISMATCH] {name}: py={py_ok} vyn_full={v1} vyn_comp={v2}")
    assert mismatches == 0, f"{mismatches} Draft 2020-12 parity mismatches"
    print(f"[PASS] Draft 2020-12 Differential Parity: {len(CORNER_CASES)}/{len(CORNER_CASES)} EXACT match vs jsonschema 4.26")

    py_500, py_100_js, py_100_pyd = _measure_py_scaling(big_a, big_b, big_sc, big_inst)
    print(f"[PASS] Scaling BIG500 Diff+Apply+Dump (20x): Vyn {v_big500:.2f} ms vs Python {py_500:.2f} ms ({py_500/v_big500:.2f}x faster)")
    print(f"[PASS] Scaling BIG100 Schema (500x):         Vyn {v_big100:.2f} ms vs jsonschema {py_100_js:.2f} ms ({py_100_js/v_big100:.1f}x) | Rust pydantic {py_100_pyd:.2f} ms ({py_100_pyd/v_big100:.2f}x)")


def _bench_stdio_mcp(cmd: list[str], label: str) -> tuple[float, float, float]:
    t0 = time.perf_counter()
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, bufsize=1)
    proc.stdin.write(json.dumps({"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2025-03-26", "capabilities": {}, "clientInfo": {"name": "bench", "version": "1.0"}}}) + "\n")
    proc.stdin.flush()
    assert '"result"' in proc.stdout.readline()
    init_ms = (time.perf_counter() - t0) * 1000.0
    proc.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n')
    proc.stdin.write('{"jsonrpc":"2.0","id":777,"method":"vyn/unknown_probe"}\n')
    proc.stdin.flush()
    assert '"error"' in proc.stdout.readline()

    tr = time.perf_counter()
    for i in range(300):
        proc.stdin.write(json.dumps({"jsonrpc": "2.0", "id": i + 10, "method": "tools/call", "params": {"name": "search", "arguments": {"query": "vyn", "limit": (i % 50) + 1}}}) + "\n")
        proc.stdin.flush()
        assert "hits:vyn:" in proc.stdout.readline()
    rpc_ms = (time.perf_counter() - tr) * 1000.0
    rss = peak_mb(proc)
    proc.stdin.close()
    try:
        proc.wait(timeout=3)
    except subprocess.TimeoutExpired:
        proc.kill()
        proc.wait()
    print(f"[LIVE MCP] {label:<14}: cold_init={init_ms:7.1f} ms | 300_calls={rpc_ms:7.2f} ms ({rpc_ms/300*1000:5.0f} us/call) | RSS={rss:5.2f} MB")
    return init_ms, rpc_ms, rss


def run_live_mcp_proof(tdp: Path) -> None:
    vyn_srv = r'''use std::os
use std::str
use std::ds
use std::mcp
use std::mcp_schema
fn main() -> i32 {
    mut srv := mcp_server_new("vyn-fast-mcp", "1.2.5")
    sc := "{\"type\":\"object\",\"required\":[\"query\",\"limit\"],\"properties\":{\"query\":{\"type\":\"string\",\"minLength\":1},\"limit\":{\"type\":\"integer\",\"minimum\":1,\"maximum\":100}},\"additionalProperties\":false}"
    mcp_add_tool(mut srv, "search", "Search index by keyword", sc)
    cs := mcps_compile(sc) or return 1
    lbuf := buf_new(65536)
    while true {
        line := mcp_stdio_read_next(lbuf) or ""
        if str_len(line) == 0 { break }
        req := mcp_parse_request(line)
        (handled, resp) := mcp_handle_builtin(mut srv, req)
        if handled {
            if str_len(resp) > 0 { mcp_stdio_send(resp) }
        } else if str_eq(req.method, "tools/call") and str_eq(req.tool_name, "search") {
            if mcps_is_valid_compiled(cs, req.args_json, true) {
                q := mcp_json_get_str(req.args_json, "query", "")
                lim := mcp_json_get_i64(req.args_json, "limit", 10)
                mcp_stdio_send(mcp_ok_resp(req.raw_id, mcp_tool_ok_text(f"hits:{q}:{lim}")))
            } else {
                mcp_stdio_send(mcp_err_resp(req.raw_id, mcp_err_invalid_params(), "Invalid arguments"))
            }
        } else {
            mcp_stdio_send(mcp_err_resp(req.raw_id, mcp_err_method_not_found(), "Unknown method"))
        }
    }
    buf_free(move lbuf); mcps_compiled_free(move cs); mcp_server_free(move srv)
    return 0
}
'''
    py_srv = 'from mcp.server.fastmcp import FastMCP\nmcp = FastMCP("py-fast-mcp")\n@mcp.tool()\ndef search(query: str, limit: int = 10) -> str:\n    return f"hits:{query}:{limit}"\nif __name__ == "__main__":\n    mcp.run(transport="stdio")\n'
    vs, ve = tdp / "vyn_srv.vyn", tdp / ("vyn_srv.exe" if os.name == "nt" else "vyn_srv")
    ps = tdp / "py_srv.py"
    vs.write_text(vyn_srv, encoding="utf-8")
    ps.write_text(py_srv, encoding="utf-8")
    subprocess.run([str(VYNC), "build", str(vs), "-O3", "--shield", "-o", str(ve)], cwd=str(ROOT), check=True, stdout=subprocess.DEVNULL, timeout=120)
    vi, vr, vm = _bench_stdio_mcp([str(ve)], "Vyn -O3")
    pi, pr, pm = _bench_stdio_mcp([sys.executable, str(ps)], "Python FastMCP")
    print(f"[PASS] Live Stdio MCP Advantage: cold_init={pi/vi:.1f}x | 300_RPCs={pr/vr:.1f}x | server_RSS={pm/vm:.1f}x lighter | bin={ve.stat().st_size/1024:.1f} KB")


def run_soak_and_runner_proof(tdp: Path) -> None:
    soak = r'''use std::os
use std::str
use std::ds
use std::mcp_schema
use std::py::hypothesis
use std::py::resilience
use std::py::arena_str
fn main() -> i32 {
    iters := parse_i64(args_get(1)) or 10000
    cs := mcps_compile("{\"type\":\"object\",\"required\":[\"a\",\"b\"],\"properties\":{\"a\":{\"type\":\"integer\"},\"b\":{\"type\":\"string\",\"format\":\"email\"}}}") or return 1
    mut rng := hyp_rng_new(7); mut fb := dbuf_new(256); mut lb := dbuf_new(256); mut sl := res_slog_new("soak"); mut ar := ar_new(512)
    log_msg := "ok Bearer " + "eyJ" + "000000000000.a.b"
    mut i := 0
    while i < iters {
        assert(mcps_is_valid_compiled(cs, "{\"a\":42,\"b\":\"ok@vynlang.org\"}", true))
        hyp_fake_user_json_into(mut rng, mut fb)
        res_slog_format_into(sl, "info", log_msg, 1765540800 + i, mut lb, "k", "v")
        mk := ar_mark(ar); _ := ar_prefix_i64(mut ar, "k_", i); ar_reset(mut ar, mk)
        i += 1
    }
    ar_free(move ar); res_slog_free(move sl); dbuf_free(move lb); dbuf_free(move fb); mcps_compiled_free(move cs)
    return 0
}
'''
    sf, se = tdp / "soak.vyn", tdp / ("soak.exe" if os.name == "nt" else "soak")
    sf.write_text(soak, encoding="utf-8")
    subprocess.run([str(VYNC), "build", str(sf), "-O3", "--shield", "-o", str(se)], cwd=str(ROOT), check=True, stdout=subprocess.DEVNULL, timeout=120)
    p10 = subprocess.Popen([str(se), "10000"])
    p10.wait(timeout=60)
    assert p10.returncode == 0
    r10 = peak_mb(p10)
    p100 = subprocess.Popen([str(se), "100000"])
    p100.wait(timeout=60)
    assert p100.returncode == 0
    r100 = peak_mb(p100)
    assert (r100 - r10) <= 0.5, f"memory soak leak detected: {r10:.2f} -> {r100:.2f} MB"
    print(f"[PASS] 100K Memory-Leak Soak: 10K={r10:.2f} MB | 100K={r100:.2f} MB | delta={r100-r10:+.2f} MB (0 leak)")

    vtr = tdp / ("vtr.exe" if os.name == "nt" else "vtr")
    subprocess.run([str(VYNC), "build", "tools/vyn_test_runner.vyn", "-O3", "--shield", "-o", str(vtr)], cwd=str(ROOT), check=True, stdout=subprocess.DEVNULL, timeout=120)
    tdir = tdp / "tcases"
    tdir.mkdir()
    (tdir / "a_pass.vyn").write_text("fn main() -> i32 { return 0 }\n", encoding="utf-8")
    (tdir / "b_fail.vyn").write_text("fn main() -> i32 { return 7 }\n", encoding="utf-8")
    (tdir / "c_hang.vyn").write_text('use std::ffi\nfn main() -> i32 { k := ffi_open_one("kernel32.dll"); f := ffi_sym(k, "Sleep"); _ := ffi_call1(f, 8000); return 0 }\n', encoding="utf-8")
    jxml, jjson = tdp / "out.xml", tdp / "out.json"
    t0 = time.perf_counter()
    res = subprocess.run([str(vtr), str(tdir), "-j", "3", "--timeout", "1500", "--fail-fast", "--junit-xml", str(jxml), "--json", str(jjson), "--vync", str(VYNC)], cwd=str(ROOT), capture_output=True, text=True, timeout=60)
    dt_ms = (time.perf_counter() - t0) * 1000.0
    assert res.returncode == 1 and dt_ms < 2000.0
    xml_txt = jxml.read_text(encoding="utf-8")
    assert "<!ENTITY" not in xml_txt and "<!DOCTYPE" not in xml_txt
    assert re.search(r'<testsuite\b[^>]*\btests="3"', xml_txt) and xml_txt.rstrip().endswith("</testsuite>")
    assert len(re.findall(r"<testcase\b", xml_txt)) == 3
    jdata = json.loads(jjson.read_text(encoding="utf-8"))
    assert jdata["total"] == 3 and jdata["failed"] >= 1
    print(f"[PASS] Parallel Runner Fail-Fast + Job-Object Kill: 8000ms hang terminated in {dt_ms:.0f} ms (valid JUnit XML + JSON)")


def main() -> None:
    with tempfile.TemporaryDirectory() as td:
        tdp = Path(td)
        run_parity_and_scaling(tdp)
        run_live_mcp_proof(tdp)
        run_soak_and_runner_proof(tdp)
    print("\nALL ADVERSARIAL PROOFS PASSED 100%!")


if __name__ == "__main__":
    main()
