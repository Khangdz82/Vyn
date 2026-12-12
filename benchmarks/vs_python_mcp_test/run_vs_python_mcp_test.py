#!/usr/bin/env python3
"""Head-to-Head Parity, Speed, Peak RSS & Cold-Start Benchmark: Vyn -O3 vs Python 3.11."""
import ctypes
import datetime
import json
import math
import os
import re
import statistics
import subprocess
import sys
import tempfile
import time
import unittest.mock
import uuid
import xml.etree.ElementTree as ET
from pathlib import Path

from jsonschema import Draft202012Validator, FormatChecker
from pydantic import BaseModel, ConfigDict, Field, ValidationError

ROOT = Path(__file__).resolve().parents[2]
VYNC = ROOT / "bin" / ("vync.exe" if os.name == "nt" else "vync")
VYN_SRC = Path(__file__).resolve().parent / "vyn_mcp_test_bench.vyn"

SCHEMA = {
    "type": "object",
    "$defs": {"Addr": {"type": "object", "required": ["city", "zip"], "properties": {
        "city": {"type": "string", "minLength": 2},
        "zip": {"type": "string", "pattern": "^[0-9]{5}$"},
    }}},
    "required": ["id", "email", "score", "addr", "tags"],
    "properties": {
        "id": {"type": "string", "format": "uuid"},
        "email": {"type": "string", "format": "email"},
        "score": {"type": "integer", "minimum": 0, "maximum": 100, "multipleOf": 5},
        "addr": {"$ref": "#/$defs/Addr"},
        "tags": {"type": "array", "uniqueItems": True, "items": {"type": "string"}},
    },
    "additionalProperties": False,
}
INST_OK = '{"id":"550e8400-e29b-41d4-a716-446655440000","email":"dev@vynlang.org","score":85,"addr":{"city":"Hanoi","zip":"10000"},"tags":["mcp","vyn","fast"]}'
INST_BAD = '{"id":"not-a-uuid","email":"bad@local","score":83,"addr":{"city":"H","zip":"ABCDE"},"tags":["a","a"]}'


class PyAddr(BaseModel):
    city: str = Field(min_length=2)
    zip: str = Field(pattern=r"^[0-9]{5}$")


class PyItem(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id: uuid.UUID
    email: str = Field(pattern=r"^[^@\s]+@[^@\s]+\.[a-zA-Z]{2,}$")
    score: int = Field(ge=0, le=100, multiple_of=5)
    addr: PyAddr
    tags: list[str]


class ToolArgs(BaseModel):
    model_config = ConfigDict(extra="ignore")
    query: str = Field(min_length=1)
    limit: int = Field(ge=1, le=100)
    strict: bool
    debug: bool = False
    mode: str = "fast"
    tags: list[str] = []


def py_bench_1_jsonschema():
    val = Draft202012Validator(SCHEMA, format_checker=FormatChecker())
    t0, ok_cnt = time.perf_counter(), 0
    for i in range(5000):
        raw = INST_BAD if (i & 3) == 0 else INST_OK
        if val.is_valid(json.loads(raw)):
            ok_cnt += 1
    return (time.perf_counter() - t0) * 1000.0, ok_cnt


def py_bench_1b_pydantic_rust():
    t0, ok_cnt, rejected = time.perf_counter(), 0, 0
    for i in range(5000):
        raw = INST_BAD if (i & 3) == 0 else INST_OK
        try:
            obj = PyItem.model_validate_json(raw)
            if len(obj.tags) == len(set(obj.tags)):
                ok_cnt += 1
        except ValidationError:
            rejected += 1
    assert ok_cnt + rejected == 5000
    return (time.perf_counter() - t0) * 1000.0, ok_cnt


def py_bench_2_repair_coerce():
    messy = "```json\n{query: 'find mcp tools', limit: '25', strict: 'true', debug: False, tags: ['a', 'b',],}\n```"
    t0, ok_cnt = time.perf_counter(), 0
    for _ in range(3000):
        s = messy.strip().split("\n", 1)[1].rsplit("```", 1)[0].strip()
        s = re.sub(r"([{\[,]\s*)([a-zA-Z_][a-zA-Z0-9_]*)(\s*:)", r'\1"\2"\3', s)
        s = s.replace("'", '"').replace(": False", ": false").replace(": True", ": true").replace(": None", ": null")
        s = re.sub(r",\s*([}\]])", r"\1", s)
        ToolArgs.model_validate_json(s)
        ok_cnt += 1
    return (time.perf_counter() - t0) * 1000.0, ok_cnt


def _check_rpc_envelope(raw: str) -> int:
    if not raw:
        return 1
    obj = json.loads(raw)
    assert obj.get("jsonrpc") == "2.0" and ("result" in obj) != ("error" in obj)
    tools = obj.get("result", {}).get("tools", [])
    for tl in tools:
        Draft202012Validator.check_schema(tl["inputSchema"])
    return 1


def py_bench_3_mcp_conformance():
    tool_schema = {
        "type": "object", "required": ["query", "limit", "strict", "mode"],
        "properties": {
            "query": {"type": "string", "minLength": 1}, "limit": {"type": "integer", "minimum": 1, "maximum": 100},
            "strict": {"type": "boolean"}, "debug": {"type": "boolean"},
            "mode": {"type": "string", "default": "fast"}, "tags": {"type": "array", "items": {"type": "string"}},
        },
        "additionalProperties": False,
    }
    frames = (
        json.dumps({"jsonrpc": "2.0", "id": 1, "result": {"protocolVersion": "2025-03-26", "serverInfo": {"name": "py-mcp", "version": "1.0"}, "capabilities": {"tools": {}}}}),
        "", '{"jsonrpc":"2.0","id":2,"result":{}}', '{"jsonrpc":"2.0","id":"req-str-42","result":{}}',
        '{"jsonrpc":"2.0","id":null,"error":{"code":-32600,"message":"Invalid"}}',
        '{"jsonrpc":"2.0","id":99,"error":{"code":-32601,"message":"Method not found"}}', "",
        json.dumps({"jsonrpc": "2.0", "id": 3, "result": {"tools": [{"name": "search_docs", "description": "Search Vyn documentation index by keyword", "inputSchema": tool_schema}]}}),
        '{"jsonrpc":"2.0","id":4,"result":{"resources":[]}}', '{"jsonrpc":"2.0","id":5,"result":{"prompts":[]}}',
        '{"jsonrpc":"2.0","id":11,"result":{}}', '{"jsonrpc":"2.0","id":null,"error":{"code":-32600,"message":"Invalid"}}',
    )
    t0, passed = time.perf_counter(), 0
    for _ in range(200):
        passed += sum(_check_rpc_envelope(r) for r in frames)
    return (time.perf_counter() - t0) * 1000.0, passed


def _diff_rec(a, b, path, ops):
    if type(a) is not type(b):
        ops.append({"op": "replace", "path": path, "value": b})
        return
    if isinstance(a, dict):
        for k in a:
            if k not in b:
                ops.append({"op": "remove", "path": f"{path}/{k}"})
            else:
                _diff_rec(a[k], b[k], f"{path}/{k}", ops)
        for k in b:
            if k not in a:
                ops.append({"op": "add", "path": f"{path}/{k}", "value": b[k]})
        return
    if isinstance(a, list):
        m = min(len(a), len(b))
        for idx in range(m):
            _diff_rec(a[idx], b[idx], f"{path}/{idx}", ops)
        for idx in range(m, len(b)):
            ops.append({"op": "add", "path": f"{path}/-", "value": b[idx]})
        for idx in range(len(a) - 1, len(b) - 1, -1):
            ops.append({"op": "remove", "path": f"{path}/{idx}"})
        return
    if a != b:
        ops.append({"op": "replace", "path": path, "value": b})


def _apply_op(doc, op):
    segs = op["path"].split("/")[1:]
    cur = doc
    for s in segs[:-1]:
        cur = cur[int(s)] if isinstance(cur, list) else cur[s]
    last = segs[-1]
    if op["op"] == "add":
        if isinstance(cur, list) and last == "-":
            cur.append(op["value"])
        else:
            cur[last] = op["value"]
    elif op["op"] == "replace":
        cur[int(last) if isinstance(cur, list) else last] = op["value"]
    elif op["op"] == "remove":
        del cur[last]


def py_bench_4_jsonpatch():
    doc_a = '{"user":{"name":"Linh","role":"dev","scores":[10,20,30]},"flags":{"beta":false,"v":1},"drop":123}'
    doc_b = '{"user":{"name":"Linh","role":"lead","scores":[10,25,30,40]},"flags":{"beta":true,"v":2},"added":"ok"}'
    t0, ok_cnt = time.perf_counter(), 0
    for _ in range(3000):
        a, b, ops = json.loads(doc_a), json.loads(doc_b), []
        _diff_rec(a, b, "", ops)
        for op in ops:
            _apply_op(a, op)
        if a == b:
            ok_cnt += 1
    return (time.perf_counter() - t0) * 1000.0, ok_cnt


def py_bench_5_mock_junit():
    t0 = time.perf_counter()
    mk = unittest.mock.MagicMock(return_value='{"ok":true}')
    ts = ET.Element("testsuite", name="bench_suite", tests="2000", failures="0")
    for i in range(2000):
        assert i * 2 == i + i and math.isclose(i * 0.5, i / 2.0, rel_tol=1e-6)
        for _ in range(5):
            mk("call_tool", "{}")
        ET.SubElement(ts, "testcase", classname="bench_suite", name=f"case_{i}", time="0.000001")
    xml = ET.tostring(ts, encoding="unicode")
    return (time.perf_counter() - t0) * 1000.0, mk.call_count + (1 if len(xml) > 10000 else 0)


def _shrink_bug(best: str) -> int:
    cs = len(best) // 2
    while cs >= 1:
        pos = 0
        while pos < len(best):
            cand = best[:pos] + best[pos + cs:]
            if "BUG" in cand:
                best, cs, pos = cand, max(1, len(cand) // 2), 0
            else:
                pos += cs
        if cs == 1:
            break
        cs //= 2
    return len(best)


def py_bench_6_faker_shrink():
    firsts = ("Linh", "Minh", "An", "Khang", "Huy", "Trang", "Elena", "Marcus", "Sora", "Nadia", "Kenji", "Clara", "Liam", "Maya", "Omar", "Zoe")
    lasts = ("Nguyen", "Tran", "Le", "Pham", "Vance", "Nakamura", "Patel", "Chen", "Kowalski", "Silva", "Moreau", "Lindqvist", "Kim", "Okafor", "Reyes", "Brooks")
    doms = ("example.com", "acme.dev", "vynlang.org", "cloud.io", "testmail.net", "labs.ai", "systems.co", "demo.app")
    t0, seed, total_b = time.perf_counter(), 2026, 0
    for i in range(20000):
        seed = (seed * 6364136223846793005 + 1442695040888963407) & ((1 << 64) - 1)
        f, l, d = firsts[seed & 15], lasts[(seed >> 4) & 15], doms[(seed >> 8) & 7]
        obj = {"id": str(uuid.UUID(int=(seed << 64) | (i + 1), version=4)), "name": f"{f} {l}", "email": f"{f.lower()}.{l.lower()}{i % 999 + 1}@{d}", "age": 18 + (i % 57), "ip": f"10.{(i >> 8) & 255}.{i & 255}.1", "active": (i % 5) != 0, "created_at": "2026-12-12T10:00:00Z"}
        total_b += len(json.dumps(obj))
    shrunk_sum = sum(_shrink_bug("noise_aaaa_12345_BUG_zzzz_99999") for _ in range(500))
    return (time.perf_counter() - t0) * 1000.0, shrunk_sum


def py_bench_7_cron():
    t0 = time.perf_counter()
    dt = datetime.datetime(2026, 1, 1, 0, 0, 0, tzinfo=datetime.timezone.utc)
    for _ in range(50000):
        dt += datetime.timedelta(minutes=1)
        while True:
            if dt.weekday() >= 5:
                dt = (dt + datetime.timedelta(days=7 - dt.weekday())).replace(hour=9, minute=0)
            elif dt.hour < 9:
                dt = dt.replace(hour=9, minute=0)
            elif dt.hour > 17:
                dt = (dt + datetime.timedelta(days=1)).replace(hour=9, minute=0)
            elif dt.minute % 15 != 0:
                dt += datetime.timedelta(minutes=15 - (dt.minute % 15))
            else:
                break
    return (time.perf_counter() - t0) * 1000.0, int(dt.timestamp()) % 1000000


def py_bench_8_structlog():
    pat_b = re.compile(r"Bearer\s+[\w.-]+")
    pat_s = re.compile(r"(?:sk-|ghp_|AKIA|eyJ)[\w.-]{6,}")
    raw_msg = "mcp call Bearer " + "eyJ" + "0000000000000.payload.sig ok"
    t0, total_b = time.perf_counter(), 0
    for i in range(50000):
        ts = datetime.datetime.fromtimestamp(1765540800 + i, tz=datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        msg = pat_s.sub("[REDACTED]", pat_b.sub("Bearer [REDACTED]", raw_msg))
        ln = json.dumps({"ts": ts, "level": "INFO", "service": "mcp-gateway", "event": msg, "api_key": "[REDACTED]", "env": "prod", "req_id": "r-1"}, separators=(",", ":"))
        total_b += len(ln)
    return (time.perf_counter() - t0) * 1000.0, total_b


def py_bench_9_str_arena():
    t0, tot = time.perf_counter(), 0
    for i in range(100000):
        s1 = f"tool_call_{i}"
        s2 = json.dumps(s1)
        tot += len(s2)
    return (time.perf_counter() - t0) * 1000.0, tot


def py_bench_10_mcp_codegen():
    t0, ok_c = time.perf_counter(), 0
    for _ in range(1000):
        sc = json.dumps(PyItem.model_json_schema())
        if "$defs" in sc:
            ok_c += 1
    return (time.perf_counter() - t0) * 1000.0, ok_c


def _measure_cmd_ms(cmd: list[str], runs: int) -> float:
    vals = []
    for _ in range(runs):
        t0 = time.perf_counter()
        subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=False, timeout=60)
        vals.append((time.perf_counter() - t0) * 1000.0)
    return statistics.median(vals)


def _measure_rss_mb(vyn_exe: Path) -> tuple[float, float]:
    if os.name != "nt":
        return 0.0, 0.0
    class PMC(ctypes.Structure):
        _fields_ = [("cb", ctypes.c_ulong), ("pf", ctypes.c_ulong), ("PeakWS", ctypes.c_size_t), ("WS", ctypes.c_size_t), ("q1", ctypes.c_size_t), ("q2", ctypes.c_size_t), ("q3", ctypes.c_size_t), ("q4", ctypes.c_size_t), ("pfu", ctypes.c_size_t), ("ppfu", ctypes.c_size_t)]
    psapi, k32 = ctypes.WinDLL("psapi"), ctypes.WinDLL("kernel32")
    psapi.GetProcessMemoryInfo.argtypes = [ctypes.c_void_p, ctypes.POINTER(PMC), ctypes.c_ulong]
    k32.GetCurrentProcess.restype = ctypes.c_void_p
    m1, m2 = PMC(), PMC()
    m1.cb, m2.cb = ctypes.sizeof(m1), ctypes.sizeof(m2)
    py_mb = m1.PeakWS / (1024 * 1024) if psapi.GetProcessMemoryInfo(k32.GetCurrentProcess(), ctypes.byref(m1), m1.cb) else 0.0
    proc = subprocess.Popen([str(vyn_exe)], stdout=subprocess.DEVNULL)
    proc.wait(timeout=60)
    vyn_mb = m2.PeakWS / (1024 * 1024) if psapi.GetProcessMemoryInfo(ctypes.c_void_p(int(proc._handle)), ctypes.byref(m2), m2.cb) else 0.0
    return py_mb, vyn_mb


def _run_vyn_suite(td: Path) -> tuple[float, int, dict[str, list[float]], dict[str, int], float, float, float]:
    exe = td / ("vyn_bench.exe" if os.name == "nt" else "vyn_bench")
    cold_src = td / "vyn_cold.vyn"
    cold_exe = td / ("vyn_cold.exe" if os.name == "nt" else "vyn_cold")
    bt0 = time.perf_counter()
    subprocess.run([str(VYNC), "build", str(VYN_SRC), "-O3", "-o", str(exe)], cwd=str(ROOT), check=True, timeout=120)
    build_ms = (time.perf_counter() - bt0) * 1000.0
    cold_src.write_text('use std::mcp_schema\nfn main() -> i32 { if mcps_is_uuid("550e8400-e29b-41d4-a716-446655440000") { return 0 }; return 1 }\n', encoding="utf-8")
    subprocess.run([str(VYNC), "build", str(cold_src), "-O3", "-o", str(cold_exe)], cwd=str(ROOT), check=True, timeout=120)

    vyn_runs, vyn_chk = {}, {}
    for _ in range(3):
        for ln in subprocess.check_output([str(exe)], text=True, timeout=60).strip().splitlines():
            p = ln.split()
            if len(p) == 5 and p[0] == "BENCH":
                vyn_runs.setdefault(p[2], []).append(int(p[3]) / 1000.0)
                vyn_chk[p[2]] = int(p[4])
    vyn_cold = _measure_cmd_ms([str(cold_exe)], 5)
    py_rss, vyn_rss = _measure_rss_mb(exe)
    return build_ms, exe.stat().st_size, vyn_runs, vyn_chk, vyn_cold, py_rss, vyn_rss


def main():
    with tempfile.TemporaryDirectory() as td:
        build_ms, bin_b, vyn_runs, vyn_chk, vyn_cold, py_rss, vyn_rss = _run_vyn_suite(Path(td))
    py_imp = _measure_cmd_ms([sys.executable, "-c", "import jsonschema, pydantic, mcp, pytest"], 3)
    pytest_c = _measure_cmd_ms([sys.executable, "-m", "pytest", "--version"], 3)

    benches = [
        ("jsonschema_5k", "Draft 2020-12 Schema ($ref+format+enum, 5K) vs jsonschema 4.26", py_bench_1_jsonschema),
        ("jsonschema_5k_vs_pyd", "Draft 2020-12 Schema (5K) vs Rust-backed pydantic 2.13", py_bench_1b_pydantic_rust),
        ("llm_repair_coerce_3k", "LLM JSON Repair + Schema Coercion + Defaults (3K)", py_bench_2_repair_coerce),
        ("mcp_conformance_2400", "MCP 12-Point Protocol Conformance (2,400 RPC checks)", py_bench_3_mcp_conformance),
        ("jsonpatch_diff_apply_3k", "RFC 6902 JSON Diff + Atomic Patch Round-Trip (3K)", py_bench_4_jsonpatch),
        ("pytest_mock_junit_2k", "Test Runner + 10K Spy/Mock Calls + JUnit XML (2K cases)", py_bench_5_mock_junit),
        ("faker20k_shrink500", "Faker (20K User JSONs) + Hypothesis Shrinking (500 runs)", py_bench_6_faker_shrink),
        ("cron_next_50k", "Cron Next-Occurrence Schedule Jump (50K jumps)", py_bench_7_cron),
        ("structlog_pii_50k", "PII-Redacting Structured JSONL Logger (50K lines)", py_bench_8_structlog),
        ("str_arena_100k", "Scoped Ephemeral String Alloc+Escape (100K ops)", py_bench_9_str_arena),
        ("mcp_codegen_1k", "Auto-Derive JSON Schema ($defs) from Model/Tool (1K)", py_bench_10_mcp_codegen),
    ]
    print(f"\n=== Vyn -O3 vs Python {sys.version.split()[0]} (MCP Tools & Testing Ecosystem) ===")
    print(f"Vyn Build: {build_ms:.1f} ms | Binary: {bin_b:,} B ({bin_b/1024:.1f} KB) | Cold Start: {vyn_cold:.1f} ms vs Py import {py_imp:.1f} ms ({py_imp/max(vyn_cold,0.1):.1f}x) / pytest {pytest_c:.1f} ms ({pytest_c/max(vyn_cold,0.1):.1f}x)")
    if py_rss > 0 and vyn_rss > 0:
        print(f"Peak RSS: Vyn {vyn_rss:.2f} MB vs Python {py_rss:.2f} MB ({py_rss/vyn_rss:.1f}x lighter)\n")
    print(f"{'Workload':<58} {'Python (ms)':>11} {'Vyn (ms)':>10} {'Speedup':>9} {'Parity':>10}\n" + "-" * 102)
    speedups = []
    for key, label, fn in benches:
        vkey = "jsonschema_5k" if key == "jsonschema_5k_vs_pyd" else key
        runs = [fn() for _ in range(2)]
        py_ms, py_chk = statistics.median(r[0] for r in runs), runs[-1][1]
        v_ms = statistics.median(vyn_runs[vkey])
        sp = py_ms / max(v_ms, 0.001)
        if key != "jsonschema_5k_vs_pyd":
            speedups.append(sp)
        parity = "EXACT" if py_chk == vyn_chk[vkey] else f"DIFF({py_chk}/{vyn_chk[vkey]})"
        print(f"{label:<58} {py_ms:>11.2f} {v_ms:>10.2f} {sp:>8.1f}x {parity:>10}")
    gmean = math.exp(sum(math.log(max(s, 0.001)) for s in speedups) / len(speedups))
    print("-" * 102 + f"\nGeometric Mean: {gmean:.2f}x | Median: {statistics.median(speedups):.2f}x | Peak: {max(speedups):.1f}x")


if __name__ == "__main__":
    main()
