"""Live verification of Vyn v1.2.7 `--py-ext` native Python extension bridge."""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fast_kernel

def fib_py(n: int) -> int:
    if n <= 1:
        return n
    return fib_py(n - 1) + fib_py(n - 2)

t0 = time.perf_counter()
ax_fib = fast_kernel.fib_fast(32)
ax_ms = (time.perf_counter() - t0) * 1000.0

t1 = time.perf_counter()
py_fib = fib_py(32)
py_ms = (time.perf_counter() - t1) * 1000.0

assert ax_fib == py_fib == 2178309, f"mismatch: {ax_fib} vs {py_fib}"
assert fast_kernel.sum_squares(1000) == 333833500
assert abs(fast_kernel.hypot_sq(3.0, 4.0) - 25.0) < 1e-9

print(f"[PASS] Python -> Vyn native --py-ext bridge verified!")
print(f"       fib(32) = {ax_fib}: Vyn={ax_ms:.2f}ms vs Python={py_ms:.2f}ms ({py_ms / max(ax_ms, 0.001):.1f}x speedup)")
