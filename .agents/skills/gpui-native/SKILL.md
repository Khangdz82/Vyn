---
name: gpui-native
description: Zero-HTML, 120 FPS, ultra-light Pure Vyn Native GPU Desktop UI Framework (`std::gpui` + `std::gpui_runtime` + `std::gpui_kit` + `std::gpui_stream` + `std::gpui_voice` + `std::gpui_worker` + `std::gpui_platform`) with Binary DXBC Shader Cache (~1.4ms warm start), 1,000,000+ row virtualization, real-time voice/video streaming, Vietnamese IMM32 IME, and Windows/macOS/Linux native backends. Activate whenever building modern high-FPS native desktop apps, chat/voice/streaming apps, IDEs, dashboards, or GPU shader effects in Pure Vyn.
---

# `gpui-native` — Pure Vyn Zero-HTML 120 FPS Multi-OS Desktop UI Guide (`std::gpui`)

Build ultra-light (~1.7 MB idle RAM, ~400 KB `.exe`, 0.00% idle CPU, 600–900+ FPS, ~1.4 ms warm DXBC start) desktop apps in **100% Pure Vyn (`.vyn`)** targeting **Windows (Direct3D 11.1 + DirectComposition + DirectWrite)**, **macOS (Metal 2.4 Unified Memory + AppKit + CoreText)**, and **Linux (Vulkan 1.1+ + Wayland/X11 + FreeType LCD)**.

*(Keep `std::lumina` intact for legacy HTML/CSS apps; prefer `std::gpui` + `std::gpui_kit` + `std::gpui_runtime` for all new native high-performance desktop apps!)*

---

## 1. Module Selection Matrix ("Need X? Import THIS")

| Need | Exact Vyn Module | Primary APIs |
|---|---|---|
| **1-Call App Loop (0% Idle CPU + Anti-Freeze + IME)** | `use std::gpui_runtime` | `gpui_runtime_open`, `gpui_runtime_begin_frame`, `gpui_runtime_end_frame`, `gpui_editor_handle_window_input`, `gpui_runtime_close` |
| **Zero-HTML Declarative Layout & Wave-2 Shaders** | `use std::gpui_element`, `use std::gpui_kit` | `gpui_el_row`/`col`/`grid_autofit`/`text`/`icon`/`surface`/`editor_box`, `gpui_el_aurora`/`conic_border`/`shimmer`/`holo_sheen`/`inset_shadow`/`inner_glow`/`gradient_text`/`filter`, `kit_button`/`card`/`stat_card`/`aurora_banner`/`conic_card`/`video_card`/`live_editor`/`modal`/`toast` |
| **1,000,000+ Row Streaming Text / Logs / Chat** | `use std::gpui_stream` | `gpui_mstream_new`, `gpui_mstream_push_row`, `gpui_mstream_append_token`, `gpui_mstream_draw`, `GpuiFrameBudget`, `GpuiStreamQueue`, `GpuiVideoStreamRing` (BGRA `WRITE_DISCARD` + NV12) |
| **Real-Time Voice Ring + VAD + 16-Band Spectrum** | `use std::gpui_voice` | `gpui_audio_ring_new`/`push_i16`/`pop_i16`, `gpui_voice_meter_new`/`analyze_i16`, `gpui_voice_draw_bars`, `gpui_voice_draw_speaking_ring`, `gpui_audio_probe_os` |
| **Off-Thread OS Background Worker (0 ms Freeze)** | `use std::gpui_worker` | `gpui_worker_start`, `gpui_worker_submit_read_file`/`proc_image`/`pcm_dsp`/`fn`, `gpui_worker_poll`, `gpui_worker_stop` |
| **Multi-Window Shared GPU + Nested Opacity/Filter** | `use std::gpui_d3d11` | `gpui_swapchain_create`/`present`/`free`, `gpui_scene_push_layer_begin`/`end`/`end_fx`, `gpui_d3d11_present_nonblocking`, `gpui_d3d11_idle_maintenance` |
| **Cross-Platform Detection (Win / macOS / Linux)** | `use std::gpui_platform` | `gpui_os_detect`, `gpui_os_name`, `gpui_platform_caps`, `gpui_platform_shader_source`, `gpui_metal_init`, `gpui_vulkan_init` |
| **7-Viewport Automated UI Doctor Gate** | `use std::gpui_test` | `gpui_doctor_audit`, `gpui_doctor_viewport_w`/`h`, `gpui_visual_test_new` |

---

## 2. Hard Pit-of-Success Rules (Zero Drift / Zero Freeze / Zero Leak)

1. **NEVER hardcode pixel coordinates `(x, y, w, h)`** for standard UI layouts — compose `gpui_el_row` / `gpui_el_col` / `gpui_el_grid_autofit` + `kit_*` widgets inside `GpuiElementTree` and verify `gpui_doctor_audit(et, w, h, th).score == 100`.
2. **NEVER block the UI thread** with bulk WIC decoding, large disk reads, or network fetches — queue textures in `GpuiStreamQueue` (budgeted via `GpuiFrameBudget`) and run slow I/O or DSP on `GpuiWorker` (which wakes the UI automatically via `PostMessageW` / POSIX pipe).
3. **NEVER construct 100k+ element nodes** for chat/logs/tables — feed `GpuiMillionStream` (`SumTree` $O(\log N)$) so only the ~25 visible rows are shaped and painted (`< 0.8 ms/frame` at 1,000,000+ rows).
4. **ALWAYS pair `gpui_runtime_open` -> `gpui_runtime_close`** (and `*_new` -> `*_free` for `GpuiStreamQueue`, `GpuiVideoStreamRing`, `GpuiVoiceMeter`, `GpuiWorker`, `GpuiMillionStream`) so Perceus 0-GC + COM refs stay 100% leak-free.
5. **Cross-Compile Verification:** Verify single-source portability across OSes with:
   ```bash
   vync build app.vyn -O3 --target win-x64 -o app_win.exe
   vync build app.vyn -O3 --target linux-x64 -o app_linux
   vync build app.vyn -O3 --target macos-arm64 -o app_macos
   ```
