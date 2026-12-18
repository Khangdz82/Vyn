# Lumina Desktop UI Coding Rules (Zero-Drift Agent Contract v7)

Apply these rules automatically whenever creating, editing, or fixing ANY desktop UI using `std::lumina` (`*.vyn`). Read [`.agents/skills/lumina-ui/SKILL.md`](../skills/lumina-ui/SKILL.md) before coding.

1. **Match User Intent First — Pick the Right Archetype (NEVER Default Everything to a Generic Dashboard):**
   - Dashboard/Telemetry -> `lumina_hero_banner`, `lumina_kpi_strip` + `lumina_stat_card_spark` / `lumina_stat_card`, `lumina_card_header`, smooth Bezier gradient charts (`lumina_area_chart_svg`/`lumina_bar_chart_svg`), `lumina_table`
   - AI Chat -> `lumina_scroll_box`, `lumina_chat_bubble`, `lumina_wrap` prompt chips, `lumina_input_bar` (`Enter` + Send) + `lumina_set_value` to clear
   - Tasks/Kanban -> `lumina_page_header`, `lumina_grid(3, 14, lumina_kanban_column + lumina_kanban_card)`
   - CRUD/Explorer -> `lumina_toolbar` + `lumina_table` w/ `lumina_table_row_action` + `lumina_drawer_show` + `lumina_confirm_modal`
   - Master-Detail -> `lumina_split(left, right, 1, 2, 14)` + `lumina_list_item`
   - Settings/Wizard -> `lumina_stepper` + `lumina_tab_bar` + `lumina_form_field` + native controls

2. **Use `lumina_workspace(...)` & Managed Slots — NEVER Hand-Assemble Shells or Overlays:**
   - `lumina_workspace` provides `#lm-nav`, `#lm-view`, `#lm-content`, `#lm-topbar-title`, `#lm-topbar-subtitle`, `#lm-status-left/right`, `#lm-toasts`, `#lm-modal-slot`, `#lm-drawer-slot`, `#lm-cmd-slot`.
   - Switch views via `lumina_switch_view(mut app, nav_html, view_html, title, status_left, subtitle)`.
   - Switch themes via `lumina_switch_theme(mut app, tid, picker_id, "theme", status_right)`.
   - Show overlays via `lumina_toast`, `lumina_modal_show`, `lumina_confirm_modal`, `lumina_drawer_show`, `lumina_command_palette_show` — all dismiss/close events auto-handle inside `lumina_poll_event`.

3. **ZERO Hand-Written `onclick="vyn.invoke('...','...')"` Strings:**
   - Pass `"cmd:arg"` (e.g. `"tab:1"`, `"toggle:gpu"`, `"slider:sl-vol"`, `"toast:Saved!"`) or `"cmd"` directly to ANY `lumina_*` interactive widget (`onclick`, `onchange`, `onenter`, `oninput`), or use `lumina_action(cmd, arg)` for dynamic strings containing `:`.
   - NEVER leave clickable buttons/navs/chips unwired (UI Doctor #23 `W_UNWIRED_INTERACTIVE`) or use raw undefined JS functions (#22 `E_BAD_EVENT_HANDLER`).

4. **ZERO Raw HTML Hacks When a `lumina_*` Widget Exists:**
   - Use `lumina_wrap` (NOT `lumina_row`) for 3+ chips/buttons so 390px mobile wraps cleanly.
   - Use `lumina_nav_section`, `lumina_profile_chip`, `lumina_page_header`, `lumina_card_header`, `lumina_kpi_strip`, `lumina_input_bar`, `lumina_list_item`, `lumina_table_row_action`, `lumina_action_card`, `lumina_status_dot`, `lumina_metric_row`, `lumina_form_field`, `lumina_kanban_*`, `lumina_hero_banner`, `lumina_stat_card_spark`, `lumina_empty_card`.
   - Use only built-in Lucide icon names (159 icons/aliases, snake_case or kebab-case) — UI Doctor #24 (`W_UNKNOWN_ICON`) flags invalid names.

5. **Every Element `id` Unique & Every Custom Style Theme-Adaptive:**
   - Never duplicate `id` across visible DOM nodes (UI Doctor #21 `E_DUPLICATE_ID`).
   - Never hardcode `#FFFFFF`/`#000000` or dark-only `text-white`/`bg-zinc-*` for text/backgrounds — use `var(--lm-*)` tokens (including self-calibrated `--lm-*-ink` across all 12 themes) or pass `""` to charts so Dark & Light themes stay WCAG AA compliant.

6. **Mandatory Pre-Ship Verification Gate (`vync check` + Dual-Theme + Intent Contract + Click):**
   - `.\bin\vync.exe check --json <file.vyn>` -> `{"ok":true`.
   - Before committing: `.\bin\vync.exe run tools/strict_gate.vyn` -> `findings=0` (these UI gates add to it, never replace it).
   - `lumina_verify_dual_theme(mut app, true)` -> `true` (7 viewports × 24 detectors in BOTH Dark & Light themes) on every major view.
   - `lumina_verify_contract(mut app, required_ids_pipe, required_cmds_pipe, true, required_texts_pipe)` -> `true` (every requested widget visible + every required command wired + every requested copy snippet rendered).
   - `lumina_verify_click(mut app, elem_id, expected_cmd, expected_arg)` -> `true` for core interactive flows.
