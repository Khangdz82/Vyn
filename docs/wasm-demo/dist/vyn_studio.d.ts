// Auto-generated TypeScript declarations by Vyn v1.2.7 (`--emit-js` — WebAssembly 3.0)

export interface WasmFeatureSupport {
  simd128: boolean;
  relaxedSimd: boolean;
  tailCall: boolean;
  memory64: boolean;
  threads: boolean;
}

export function detectWasmFeatures(): WasmFeatureSupport;

export interface VynWasmOptions {
  memory?: WebAssembly.Memory;
  initialPages?: number;
  maxPages?: number;
  onLog?: (chunk: string) => void;
  env?: Record<string, Function>;
  wasi?: Record<string, Function>;
  imports?: WebAssembly.Imports;
}

export interface VynWasmModule {
  module: WebAssembly.Module;
  memory: WebAssembly.Memory;
  raw: WebAssembly.Exports;
  alloc?: (bytes: number) => number;
  free?: (ptr: number) => void;
  writeString(s: string): bigint;
  readString(packed: bigint): string;
  writeBytes(arr: ArrayLike<number>): bigint;
  readBytes(ptr: bigint | number, len: number): Uint8Array;
  writeF32Array(arr: ArrayLike<number>): bigint;
  readF32Array(ptr: bigint | number, len: number): Float32Array;
  writeF64Array(arr: ArrayLike<number>): bigint;
  readF64Array(ptr: bigint | number, len: number): Float64Array;
  writeI32Array(arr: ArrayLike<number>): bigint;
  readI32Array(ptr: bigint | number, len: number): Int32Array;
  writeI64Array(arr: ArrayLike<bigint>): bigint;
  readI64Array(ptr: bigint | number, len: number): BigInt64Array;
  memoryBytes(): number;
  memoryPages(): number;
  render_blackhole(fb: bigint | number, width: bigint | number, height: bigint | number, time_sec: number, yaw: number, pitch: number, pulse: number): bigint;
  render_raymarch(fb: bigint | number, width: bigint | number, height: bigint | number, time_sec: number, yaw: number, pitch: number, pulse: number, preset: bigint | number): bigint;
  fluid_init(st: bigint | number, w: bigint | number, h: bigint | number): bigint;
  fluid_step_render(fb: bigint | number, st: bigint | number, w: bigint | number, h: bigint | number, time_sec: number, mx: number, my: number, mdx: number, mdy: number, active: bigint | number, auto_jets: bigint | number): bigint;
  particles_init(px: bigint | number, py: bigint | number, vx: bigint | number, vy: bigint | number, count: bigint | number, width: bigint | number, height: bigint | number): bigint;
  particles_step_render(fb: bigint | number, width: bigint | number, height: bigint | number, px: bigint | number, py: bigint | number, vx: bigint | number, vy: bigint | number, count: bigint | number, mx: number, my: number, repel: bigint | number): bigint;
  get_simd_tier(): bigint;
  bench_gemm_f32(a_ptr: bigint | number, b_ptr: bigint | number, c_ptr: bigint | number, m: bigint | number, k: bigint | number, n: bigint | number, reps: bigint | number): number;
  bench_dot_f32(a_ptr: bigint | number, b_ptr: bigint | number, n: bigint | number, reps: bigint | number): number;
  bench_u8_sum(ptr: bigint | number, n: bigint | number, reps: bigint | number): bigint;
  bench_f32_elem_mul(dst: bigint | number, a: bigint | number, b: bigint | number, n: bigint | number, reps: bigint | number): number;
  bench_f64_dot(a_ptr: bigint | number, b_ptr: bigint | number, n: bigint | number, reps: bigint | number): number;
  bench_gemm_f64(a_ptr: bigint | number, b_ptr: bigint | number, c_ptr: bigint | number, m: bigint | number, k: bigint | number, n: bigint | number, reps: bigint | number): number;
  bench_dot_i8_relaxed(a_ptr: bigint | number, b_ptr: bigint | number, n: bigint | number, reps: bigint | number): bigint;
  bench_tco_mutual(depth: bigint | number): bigint;
}

export function instantiate(source?: string | URL | Uint8Array | ArrayBuffer | WebAssembly.Module, opts?: VynWasmOptions): Promise<VynWasmModule>;
