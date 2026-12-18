---
name: gpui-native
description: Zero-HTML, 300–1000+ FPS, ultra-light Pure Vyn Native GPU Desktop UI Framework (`std::gpui` + `std::gpui_runtime` + `std::gpui_kit` + `std::gpui_widgets` + `std::gpui_widgets_pro` + `std::gpui_code` + `std::gpui_dock` + `std::gpui_term` + `std::gpui_canvas` + `std::gpui_ai_stream` + `std::gpui_css_fx` + `std::gpui_fx3d` + `std::gpui_os` + `std::gpui_stream` + `std::gpui_voice` + `std::gpui_worker` + `std::gpui_platform`) with Weak-GPU ECO Tiers, Sub-Rect Scissored Blur, Block-Chunked 1M-Row Streaming, 1M-LOC Code Editor/Diff, Recursive Docking & Multi-Window, Native GPU Terminal (ConPTY/VT100/TrueColor/OSC-8), Infinite 2D Zoomable Node-Graph Canvas, Enterprise TreeView/GridSheet/Kanban/Color/Date Pickers, 120Hz AI Markdown Streaming, Perspective CSS 3D + HLSL 5.0 Raymarching/PBR Shaders, Binary DXBC Shader Cache (~1.5ms warm start), Dirty-Rect Present1, File Drag-and-Drop, Vietnamese IMM32 IME, GPUI-Lite Bridge, and Windows/macOS/Linux native backends. Activate whenever building modern high-FPS native desktop apps, IDEs, terminals, node-graph editors, AI/chat/voice/streaming apps, dashboards, or 2D/3D GPU shader effects in Pure Vyn.
---

# `gpui-native` — Pure Vyn Zero-HTML 300–1000+ FPS Multi-OS Desktop UI Guide (`std::gpui`)

Build ultra-light (~0.5–1.7 MB idle RAM, ~420 KB native binary, 0.00% idle CPU, 570–1000+ FPS even on modest/weak GPUs, ~1.5 ms warm DXBC start) desktop apps in **100% Pure Vyn (`.vyn`)** targeting **Windows (Direct3D 11.1 + DirectComposition + DirectWrite)**, **macOS (Metal 2.4 Unified Memory + AppKit + CoreText)**, and **Linux (Vulkan 1.1+ + Wayland `xdg-shell`/X11 + FreeType 3×1 LCD)**.

*(Keep `std::lumina` intact for legacy HTML/CSS apps; prefer `std::gpui` + `std::gpui_kit` + `std::gpui_widgets` + `std::gpui_runtime` for all new native high-performance desktop apps!)*

---

## 1. Module Selection Matrix ("Need X? Import THIS")

| Need | Exact Vyn Module | Primary APIs |
|---|---|---|
| **1-Call App Loop (0% Idle CPU + Real `dt_sec` + Live Theme + Keymaps + IME)** | `use std::gpui_runtime` | `gpui_runtime_open`, `gpui_runtime_begin_frame`, `gpui_runtime_dispatch_keymap`, `gpui_runtime_mark_dirty`, `gpui_runtime_end_frame`, `gpui_editor_handle_window_input`, `gpui_runtime_close` |
| **120Hz AI LLM Streaming Markdown & SSE Engine** | `use std::gpui_ai_stream` | `gpui_ai_stream_new`, `gpui_ai_stream_push_token`, `gpui_ai_stream_push_sse_chunk`, `gpui_ai_stream_flush_sse_eof`, `gpui_ai_stream_push_tool`, `gpui_ai_stream_tick`, `gpui_ai_stream_draw`, `gpui_ai_stream_handle_click` (`<think>` toggle, code Copy, `"↓ New output"` jump) |
| **CSS/GSAP Motion FX & Hardware Z-Buffered 3D / ShaderToy FX** | `use std::gpui_css_fx`, `use std::gpui_fx3d` | `gpui_kf_new`/`add`/`sample`, `gpui_fx_draw_css_frame`, `gpui_fx_split_text_wave`, `gpui_fx_spotlight_card`, `gpui_fx_moving_border_card`, `gpui_fx_dot_grid_spotlight`, `gpui_fx_liquid_morph_blob`; `gpui_fx3d_init`/`surface_new`/`begin`/`end`/`present_to_scene`, `gpui_fx3d_render_tilt_card_3d`, `gpui_fx3d_mesh_torus_knot`/`sphere`/`wave_grid`, `gpui_fx3d_draw_mesh`, `gpui_fx3d_render_shader_preset` (AI Orb / Stripe Mesh / Liquid Glass / Holo Foil / Aurora 3D / SDF Metaballs), `gpui_fx3d_compile_custom_ps` |
| **Stateful Production Desktop Widgets** | `use std::gpui_widgets` | `GpuiCommandPalette` (sorted fuzzy + scrollable `Ctrl+K`), `GpuiSplitPane` (draggable), `GpuiDropdownState` (scrollable + keyboard nav), `GpuiContextMenu` (auto-growing + deferred Z), `GpuiToastQueue` (auto-compacting TTL bar), `GpuiTabBar`, `GpuiDataTable` (N-col auto-growing + keyboard nav), `widget_progress_bar`, `widget_accordion`, `widget_breadcrumb`, `widget_pagination`, `widget_alert_banner`, `widget_empty_state`, `widget_tag_pill`, `widget_key_cap`, `widget_section_header` |
| **Zero-HTML Declarative Layout, GPUI-Lite Bridge & Wave-2 Shaders** | `use std::gpui_element`, `use std::gpui_kit`, `use std::gpui_test` | `gpui_el_row`/`col`/`grid_autofit`/`text`/`icon`/`surface`/`editor_box`/`defer`/`focus_ring`/`active_bg`/`find_by_tag`/`wheel_at`, `gpui_el_mount_ui_el` (zero-HTML GPUI-Lite `UiElTree` -> native GPU bridge), `gpui_el_aurora`/`conic_border`/`shimmer`/`holo_sheen`/`inset_shadow`/`inner_glow`/`gradient_text`/`filter`, `kit_button`/`card`/`stat_card`/`aurora_banner`/`conic_card`/`video_card`/`live_editor`/`modal`/`checkbox`/`switch`/`slider` |
| **Weak-GPU ECO Tiers, Sub-Rect Blur & Multi-Window** | `use std::gpui_d3d11` | `gpui_d3d11_set_gpu_tier(GPUI_TIER_ECO/BALANCED/ULTRA)`, `gpui_swapchain_create`/`present`/`free`, `gpui_scene_push_layer_begin`/`end`/`end_fx`, `gpui_d3d11_present_dirty`, `gpui_d3d11_idle_maintenance`, `gpui_d3d11_recover_if_lost` |
| **1,000,000+ Row Streaming Text / Logs / Chat (5 MB SumTree)** | `use std::gpui_stream` | `gpui_mstream_new`, `gpui_mstream_push_row`, `gpui_mstream_append_token`, `gpui_mstream_draw`, `gpui_text_i64_fast`, `GpuiFrameBudget`, `GpuiStreamQueue`, `GpuiVideoStreamRing` (BGRA + strided NV12) |
| **1M-LOC GPU Code Editor & Diff Engine** | `use std::gpui_code` | `gpui_code_new`/`set_text`/`insert_at`/`delete_range`/`undo`/`redo`, `gpui_code_tokenize_line` (8 langs), `gpui_code_detect_folds`/`toggle_fold`, `gpui_code_find_matching_bracket`, `gpui_code_add_diag`/`diag_at`, `gpui_code_draw` (gutter + minimap), `gpui_code_diff_compute`/`accept_hunk`/`reject_hunk`/`apply`/`draw` |
| **Recursive Docking Workspace & Tear-Off Windows** | `use std::gpui_dock` | `gpui_dock_new`/`split`/`add_tab`/`close_tab`, `gpui_dock_layout`, `gpui_dock_focus_dir`, `gpui_dock_toggle_zoom`, `gpui_dock_handle_divider_mouse`, `gpui_dock_begin_drag_tab`/`update_drag`/`commit_drop`, `gpui_dock_tear_off_tab`/`redock_window`, `gpui_dock_serialize`/`deserialize`, `gpui_dock_draw` |
| **Native GPU Terminal (VT100/TrueColor/ConPTY)** | `use std::gpui_term` | `gpui_term_new`/`feed`/`resize`/`cell`/`row_text`/`scroll_by`/`set_selection`/`selected_text`/`search`/`link_at`, `gpui_term_pty_spawn`/`pty_write`/`pty_poll`/`pty_close`, `gpui_term_draw` |
| **Infinite 2D Zoomable Canvas & DAG Node Graph** | `use std::gpui_canvas` | `gpui_canvas_new`/`pan`/`zoom_at`/`fit_all`/`step`, `gpui_canvas_add_node`/`add_port`/`connect` (type + cycle guard)/`topo_order`, `gpui_canvas_marquee_select`/`move_selected` (snap guides)/`undo`/`redo`, `gpui_canvas_draw` (LOD grid, Bezier wires + pulse, minimap) |
| **Enterprise Widgets Pro (Tree/Sheet/Kanban/Pickers)** | `use std::gpui_widgets_pro` | `GpuiTreeView` (`gpui_tree_*`), `GpuiGridSheet` (`gpui_sheet_*`, TSV + SUM), `GpuiKanban` (`gpui_kanban_*`), `GpuiColorPicker` (`gpui_color_*`, HSV/Hex), `GpuiDatePicker` (`gpui_date_*`, ISO-8601/leap/weekday) |
| **Native OS Power, Dark Mode, File Dialog, Tray, Hotkeys & Monitor** | `use std::gpui_os`, `use std::gpui_window` | `gpui_os_power_state`, `gpui_os_recommended_gpu_tier`, `gpui_os_is_dark_mode`, `gpui_os_file_dialog`, `gpui_os_primary_monitor`, `gpui_os_register_hotkey`/`unregister_hotkey`, `gpui_tray_create`/`set_tooltip`/`notify`/`destroy`, `gpui_window_set_dark_mode`, `gpui_window_enable_file_drop`, `gpui_window_take_dropped_file` |
| **Real-Time Voice DSP + Video File NV12 + Lottie JSON** | `use std::gpui_voice`, `use std::gpui_video`, `use std::gpui_lottie` | `gpui_audio_ring_*`, `gpui_voice_meter_*` (log10 dBFS), `gpui_voice_draw_bars`, `gpui_video_reader_open`/`read_nv12`, `gpui_lottie_load_json`/`emit_msaa` |
| **Off-Thread OS Background Worker (0 ms Freeze)** | `use std::gpui_worker` | `gpui_worker_start`, `gpui_worker_submit_read_file`/`proc_image`/`pcm_dsp`/`fn`, `gpui_worker_poll`, `gpui_worker_stop` |
| **Cross-Platform Hardware Backends (Win / macOS / Linux)** | `use std::gpui_platform`, `std::gpui_metal`, `std::gpui_vulkan` | `gpui_os_detect`, `gpui_platform_info`, `gpui_platform_caps`, `gpui_metal_init`/`window_open`/`render_scene`/`coretext_raster_glyph` (triple-buffered ring), `gpui_vulkan_init`/`linux_window_open`/`create_swapchain`/`render_scene`/`freetype_raster_lcd_glyph` |
| **7-Viewport Automated UI Doctor Gate** | `use std::gpui_test` | `gpui_doctor_audit`, `gpui_doctor_viewport_w`/`h`, `gpui_visual_test_new`, `gpui_test_key` |

---

## 2. Hard Pit-of-Success Rules (Zero Drift / Zero Freeze / Zero Leak)

1. **NEVER hardcode pixel coordinates `(x, y, w, h)`** for standard UI layouts — compose `gpui_el_row` / `gpui_el_col` / `gpui_el_grid_autofit` + `kit_*` + `gpui_widgets` inside `GpuiElementTree` and verify `gpui_doctor_audit(et, w, h, th).score == 100`.
2. **NEVER block the UI thread** with bulk decoding, large disk reads, or network fetches — queue textures in `GpuiStreamQueue` (budgeted via `GpuiFrameBudget`) and run slow I/O or DSP on `GpuiWorker` (which wakes the UI automatically via `PostMessageW` / POSIX pipe).
3. **NEVER construct 100k+ element nodes** for chat/logs/tables — feed `GpuiMillionStream` (Block-Chunked `SumTree` $O(\log N)$, 5 MB/1M rows, zero-COM digit cache) so only the ~20–25 visible rows are shaped and painted.
4. **Always adapt to battery / weak GPUs** via `gpui_d3d11_set_gpu_tier(mut g, gpui_os_recommended_gpu_tier(gpui_os_power_state(), g.gpu_tier))` and call `gpui_runtime_mark_dirty` for localized animations (blinking caret, voice bars).
5. **ALWAYS pair every `*_new`/`*_open` with `*_free`/`*_close`** (`gpui_palette_free`, `gpui_dropdown_free`, `gpui_cmenu_free`, `gpui_toasts_free`, `gpui_tabs_free`, `gpui_table_free`, `gpui_runtime_close`) so Perceus 0-GC + COM refs stay 100% leak-free.
6. **Cross-Compile Verification:** Verify single-source portability across all 5 OS/CPU targets:
   ```bash
   vync build app.vyn -O3 --target win-x64 -o app_win.exe
   vync build app.vyn -O3 --target linux-x64 -o app_linux_x64
   vync build app.vyn -O3 --target linux-arm64 -o app_linux_arm64
   vync build app.vyn -O3 --target macos-arm64 -o app_macos_arm64
   vync build app.vyn -O3 --target macos-x64 -o app_macos_x64
   ```
