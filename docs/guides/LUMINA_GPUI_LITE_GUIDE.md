# Lumina & Core UI — GPUI-Lite Guide

GPUI-Lite brings the core architectural ideas of GPUI (reactive entity store + effect queue, declarative 3-phase element tree, chorded keymaps & focus traps, deterministic motion, and headless testing) into `std::lumina`, `std::ui`, `std::ui_signal`, `std::ui_layout`, `std::ui_render`, `std::ui_audit`, and `std::gui` — deliberately much lighter, simpler to read, and tailored for learning and fast headless testing.

## GPUI (Heavy) vs GPUI-Lite (Lumina & Core UI)

| Dimension | Heavy GPUI (`feat/lumina-ui-v5-agent-polish`) | GPUI-Lite (`feat/lumina-gpui-lite`) |
|---|---|---|
| Scope | 34 modules (~680 KB): D3D11/Vulkan/Metal, 18 HLSL shaders, DirectWrite COM, 4x MSAA, Vello compute, Lottie, NV12 video, 48kHz voice DSP, 1M-row SumTree | 5 compact modules (`ui_state`, `ui_keymap`, `ui_motion`, `ui_el`, `ui_test`) + direct upgrades to `lumina`, `ui`, `ui_signal`, `ui_layout`, `ui_render`, `ui_audit`, `gui` |
| Renderer | Raw GPU shaders & COM pipelines | Pure CPU `Canvas` + existing Lumina D2D/HTML interop |
| Learning Curve | Systems/GPU graphics engineer level | Beginner-friendly (~35–75 line apps, human-readable shortcuts, zero HTML required) |
| Testing | Hardware/GPU scene verification | Deterministic zero-window `UiTestCtx` + `ElDoctor` + `lumina_verify` |

## 5 Core Pillars

1. **`std::ui_state` — Reactive Store, Entities & FIFO Effect Queue**
   - `ui_store_new()`, `ui_store_set_int/str/bool`, `ui_store_inc`, `ui_store_toggle`
   - Generational entities (`ui_entity_new`, `ui_entity_alive`, `ui_entity_set`, `ui_entity_drop`) with double-lease reentrancy guard (`ui_entity_begin_update` / `ui_entity_end_update`)
   - `ui_store_watch`, `ui_store_observe`, `ui_store_subscribe`, `ui_store_emit`, `ui_store_flush`
   - Sync straight into `UiApp` / `LuminaApp` / `SignalGraph` via `ui_sync_store`, `lumina_sync_store`, `signal_sync_store`.

2. **`std::ui_keymap` — Human-Readable Shortcuts, Chords & Focus Traps**
   - Bind shortcuts by name: `ui_keymap_bind(mut km, "global", "Ctrl+S", "save")` or 2-key chords `"Ctrl+K Ctrl+S"`.
   - Context precedence: `"modal|editor|global"` resolves innermost match first.
   - `UiFocusTree`: `ui_ft_next` / `ui_ft_prev`, `ui_ft_push_trap` / `ui_ft_pop_trap` (modal focus trap with automatic focus restoration), and 2-phase Capture -> Bubble `ui_ft_dispatch`.

3. **`std::ui_el` — Zero-HTML 3-Phase Declarative Element Tree**
   - Widgets: `el_root`, `el_col`, `el_row`, `el_card`, `el_text`, `el_button`, `el_badge`, `el_input`, `el_checkbox`, `el_switch`, `el_progress`, `el_divider`, `el_spacer`.
   - 3-Phase Lifecycle: `el_layout` (Flexbox) -> `el_prepaint` (screen bounds, scroll offsets, hitboxes) -> `el_paint` (`Canvas`), or 1-call `el_render_to_canvas`.
   - Hybrid bridge: `el_to_html(tree)` + `lumina_app_from_el` / `lumina_mount_el` mounts declarative trees directly inside Lumina with full XSS escaping.

4. **`std::ui_motion` — Deterministic Tweens & Critically-Damped Springs**
   - `UiTween` (`ui_tween_new`, `ui_tween_step`, `ui_tween_retarget`) and interruptible `UiCritSpring` (`ui_crit_spring_new`, `ui_crit_spring_to`, `ui_crit_spring_step`), stepped via deterministic `dt_ms` (no `sleep()` in tests).

5. **`std::ui_test` — Headless Test Harness & UI Doctor**
   - `UiTestCtx`: `uitest_new`, `uitest_click`, `uitest_type`, `uitest_press`, `uitest_advance_ms`, `uitest_sync`, `uitest_audit_pass`.
   - `el_doctor_audit(tree, palette)`: checks overflow, sibling hitbox overlap, crushed nodes, small targets (`< 20px`), and WCAG 2.1 AA contrast (`>= 4.5:1`).

## Quick Run Commands

```powershell
# Run GPUI-Lite unit & integration test suite
.\bin\vync.exe test tests/pass/ui_gpui_lite_suite.vyn

# Run progressive learning examples
.\bin\vync.exe run examples/ui_gpui_lite/01_counter_minimal.vyn
.\bin\vync.exe run examples/ui_gpui_lite/02_todo_shortcuts.vyn
.\bin\vync.exe run examples/ui_gpui_lite/03_lumina_hybrid_studio.vyn
```
