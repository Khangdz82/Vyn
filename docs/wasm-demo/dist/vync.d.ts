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
  vync_wasm_version(): bigint;
  vync_wasm_check_ok(src: string): bigint;
  vync_wasm_check_json(src: string): string;
  vync_wasm_compile_wasm_hex(src: string): string;
  vync_wasm_compile_wgsl(src: string): string;
  vync_wasm_compile_metal(src: string): string;
  vync_wasm_compile_wasm3_hex(src: string): string;
  vync_wasm_emit_wit(src: string): string;
}

export function instantiate(source?: string | URL | Uint8Array | ArrayBuffer | WebAssembly.Module, opts?: VynWasmOptions): Promise<VynWasmModule>;
