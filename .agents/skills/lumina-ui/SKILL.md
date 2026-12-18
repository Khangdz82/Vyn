---
name: lumina-ui
description: Zero-mistake, zero-drift Pure Vyn Desktop UI builder using `std::lumina` (Lumina v6 Direct2D 1.1 + Unbreakable Flexbox/Grid/Table engine + 12 Studio WCAG-AA themes + 159 Lucide icon names + Smooth Bezier gradient charts + 7-viewport x 24-detector UI Doctor + Intent-Contract & Dual-Theme Verifier). Activate whenever building, editing, styling, fixing, or reviewing ANY Vyn desktop GUI, dashboard, chat app, kanban board, CRUD explorer, master-detail view, form wizard, chart, modal, or Lumina `.vyn` application.
---

# `lumina-ui` — Zero-Drift Studio Desktop UI Guide (`std::lumina` v6)

> **Native 120 FPS Zero-HTML Alternative:** For ultra-light (`~1.7 MB` idle RAM, `~1.4 ms` DXBC shader startup, `800+ FPS`) Zero-HTML desktop apps with hard GPU shaders, 1M+ row streaming, real-time voice/video, and Windows/macOS/Linux native backends, use **`std::gpui` + `std::gpui_runtime` + `std::gpui_kit`** — see [`.agents/skills/gpui-native/SKILL.md`](../gpui-native/SKILL.md). Keep `std::lumina` when building HTML/CSS-style Direct2D apps.

Build studio-grade native desktop apps in **100% Pure Vyn (`.vyn`)** (~4–38 MB RAM, 0.00% idle CPU, Direct2D 1.1 GPU) that **faithfully match user intent** with **zero raw HTML/CSS hacks** and **100/100 Dark + Light WCAG AA verification**.

- **Mandatory Rules:** Follow [`.agents/rules/lumina-ui-rules.md`](../../rules/lumina-ui-rules.md).
- **Deep Reference & 13-Bug Playbook:** Read [`docs/guides/LUMINA_UI_MASTER_GUIDE.md`](../../../docs/guides/LUMINA_UI_MASTER_GUIDE.md) whenever debugging engine internals, custom CSS, or responsive layout.

---

## 1. Step 0 — Intent-First Archetype & Theme Selection (NEVER Force Everything Into a Generic Dashboard!)

Before writing code, map the user's request to the **exact App Archetype** and **Theme** matching their domain, and list the **Required Widget IDs & Action Commands** (which you will assert with `lumina_verify_contract`!):

| User Request Archetype | Exact Lumina v6 Primitives to Compose |
|---|---|
| **Dashboard / Telemetry / Analytics** | `lumina_workspace` + `lumina_hero_banner` + `lumina_grid(4, 12, lumina_stat_card_spark... / lumina_stat_card...)` + `lumina_area_chart_svg` / `lumina_bar_chart_svg(..., labels_pipe)` / `lumina_donut_chart_svg` + `lumina_table` |
| **AI Assistant / Copilot / Chat** | `lumina_workspace` + `lumina_scroll_box` + `lumina_chat_bubble` + `lumina_wrap` quick-prompt chips + `lumina_input_bar` (Enter + Click!) + `lumina_set_value` to clear input |
| **Tasks / Kanban / Sprint Tracker** | `lumina_workspace` + `lumina_page_header` + `lumina_toolbar` + `lumina_grid(3, 14, lumina_kanban_column(..., lumina_kanban_card...))` + `lumina_modal_show` / `lumina_drawer_show` |
| **CRUD / Data Explorer / Admin** | `lumina_workspace` + `lumina_toolbar` (live `lumina_search_input` w/ `oninput` + filter chips + "+ New" button) + `lumina_table` w/ `lumina_table_row_action` + `lumina_drawer_show` inspector + `lumina_confirm_modal` + `lumina_pagination` |
| **Master-Detail (Inbox / Notes / Files / Contacts)** | `lumina_workspace` + `lumina_split(left, right, 1, 2, 14)` with `lumina_list_item` rows on left + detail `lumina_card` on right |
| **Settings / Onboarding / Form Wizard** | `lumina_workspace` + `lumina_stepper` + `lumina_tab_bar` + `lumina_form_field` + `lumina_switch`/`lumina_slider`/`lumina_select`/`lumina_radio_group` |

**Pick a Theme That Fits User Vibe (`lumina_theme_id(name)`):**
- Pro Dev / IDE / Linear feel -> `"Linear"` (`8`) or `"Obsidian"` (`0`)
- Clean Light / Productivity / macOS feel -> `"AppleLight"` (`9`) or `"Daylight"` (`5`)
- Finance / Terminal / Ops -> `"Emerald"` (`4`) or `"Midnight"` (`1`)
- Creative / Warm Editorial -> `"AmberGlass"` (`11`) or `"RosePine"` (`6`)
- Analytics / AI / Coding -> `"TokyoNight"` (`7`), `"Catppuccin"` (`10`), `"Nord"` (`2`), `"Dracula"` (`3`)

---

## 2. Copy-Paste Starter Template (Zero Raw HTML / Zero JS Quotes / Dual-Theme Verified)

```vyn
use std::os
use std::str
use std::lumina

fn build_nav(tab: i64) -> str {
    return lumina_nav_section("Workspace",
        lumina_nav_item("nav-0", "Overview", "dashboard", tab == 0, "tab:0")
        + lumina_nav_item("nav-1", "Tasks", "kanban", tab == 1, "tab:1", "2")
        + lumina_nav_item("nav-2", "Settings", "sliders", tab == 2, "tab:2")
    )
}

fn build_view(tab: i64, theme_id: i64, gpu_on: bool, vol: i64) -> str {
    if tab == 0 {
        stats := lumina_grid(3, 12,
            lumina_stat_card("GPU FRAME", "2.1 ms", "480 FPS", true)
            + lumina_stat_card("MEMORY", "18.4 MB", "-12%", true)
            + lumina_stat_card("UI DOCTOR", "100/100", "7vp x 24", true)
        )
        chart := lumina_card("Throughput", lumina_area_chart_svg("12,28,45,62,84,96", "Mon|Tue|Wed|Thu|Fri|Sat", "", ""), "Theme-adaptive GPU SVG")
        tbl := lumina_card("Jobs", lumina_table("Task|Status|Time",
            lumina_table_row_action("job-0", "Compile|Done|18 ms", "toast:Compile 18 ms", true)
            + lumina_table_row_action("job-1", "UI Doctor|100/100|4 ms", "toast:UI Doctor 100/100")
        ))
        return lumina_col(14, stats + lumina_grid(2, 14, chart + tbl))
    }
    if tab == 1 {
        return lumina_col(14,
            lumina_page_header("Tasks", "Click any card to inspect", lumina_button("btn-add", "New Task", "primary", "toast:Task created", "plus"))
            + lumina_grid(2, 14,
                lumina_kanban_column("col-todo", "To Do", "1", lumina_kanban_card("t-1", "Review Specs", "Verify user contract", "Core", "accent", "Today", "drawer:t-1"))
                + lumina_kanban_column("col-done", "Done", "1", lumina_kanban_card("t-2", "Dual-Theme Check", "Dark + Light 100/100", "QA", "success", "Shipped", "toast:Shipped!"))
            )
        )
    }
    return lumina_card("Preferences",
        lumina_col(12,
            lumina_theme_picker("app-themes", theme_id, "theme")
            + lumina_switch("sw-gpu", "Hardware D2D 1.1", "GPU-accelerated vector & blur", gpu_on, "toggle:gpu")
            + lumina_slider("sl-vol", "Blur Intensity", 0, 100, vol, 1, "slider:sl-vol")
        )
    )
}

fn main() -> i64 {
    mut theme_id := lumina_theme_id("Linear")
    mut tab := 0
    mut gpu_on := true
    mut vol := 72

    html := lumina_workspace(
        "MyApp", "v1.0", build_nav(tab),
        "Overview", "Native Pure-Vyn Desktop UI",
        lumina_button("btn-run", "Run", "primary", "toast:Build succeeded!", "play"),
        build_view(tab, theme_id, gpu_on, vol),
        theme_id,
        lumina_profile_chip("AX", "Vyn Core", "120 FPS", "online", "#5460CE", "tab:2"),
        "MyApp · Overview", "Theme: Linear"
    )
    mut app := lumina_app("MyApp", 1280, 800, html, theme_id)
    // Mandatory Zero-Drift Gate: 7 viewports x 24 detectors in Dark + Light + Intent Contract!
    if not lumina_verify_dual_theme(mut app, true) { lumina_close(move app); return 1 }
    if not lumina_verify_contract(mut app, "nav-0|nav-1|nav-2|btn-run|job-0", "tab|toast", true) { lumina_close(move app); return 1 }
    if not lumina_open(mut app, true) { lumina_close(move app); return 1 }

    while lumina_step(mut app, true) {
        ev := lumina_poll_event(mut app)
        if not ev.has_event { continue }
        if str_eq(ev.cmd, "tab") {
            tab = parse_i64(ev.arg) or 0
            title := if tab == 0 { "Overview" } else if tab == 1 { "Tasks" } else { "Settings" }
            _ := lumina_switch_view(mut app, build_nav(tab), build_view(tab, theme_id, gpu_on, vol), title, "MyApp · " + title)
        } else if str_eq(ev.cmd, "theme") {
            tid := parse_i64(ev.arg) or 0
            theme_id = lumina_switch_theme(mut app, tid, "app-themes", "theme", "Theme: " + lumina_theme_spec(tid).name)
        } else if str_eq(ev.cmd, "toggle") and str_eq(ev.arg, "gpu") {
            gpu_on = not gpu_on
        } else if str_eq(ev.cmd, "slider") {
            vol = parse_i64(lumina_sync_slider(mut app, ev.arg)) or vol
        } else if str_eq(ev.cmd, "drawer") {
            _ := lumina_drawer_show(mut app, "Task Inspector", lumina_kv_row("Task ID", ev.arg), "right")
        } else if str_eq(ev.cmd, "toast") {
            _ := lumina_toast(mut app, "MyApp", ev.arg, "success")
        }
    }
    lumina_close(move app)
    return 0
}
```

---

## 3. Exact Verified API Cheat Sheet (100% Synced With `std/lumina.vyn` — Never Guess Signatures!)

### App Shell, Managed Overlays & Live Mutators (Zero Boilerplate)
| Exact Signature | Purpose |
|---|---|
| `lumina_workspace(brand, brand_badge, nav_html, title, subtitle, topbar_right, view_html, theme_id=0, sidebar_footer="", status_left="", status_right="", extra_css="")` | Full page + dynamic theme CSS + `#lm-nav`, `#lm-view`, `#lm-content`, `#lm-topbar-title`, `#lm-topbar-subtitle`, `#lm-status-left/right`, `#lm-toasts`, `#lm-modal-slot`, `#lm-drawer-slot`, `#lm-cmd-slot` |
| `lumina_app(title, width_in, height_in, html_code, theme_id_in=0)` | Create `LuminaApp` (headless-ready for verification) |
| `lumina_switch_view(mut app, nav_html, view_html, title="", status_left="", subtitle="") -> bool` | Atomically swaps `#lm-nav` + `#lm-view`, resets `#lm-content` scroll, updates title/subtitle/statusbar |
| `lumina_switch_theme(mut app, theme_id_in, picker_id="", picker_cmd="theme", status_right="") -> i64` | Hot-swaps theme + Win11 DWM titlebar + refreshes `lumina_theme_picker` with zero duplicate IDs |
| `lumina_toast(mut app, title, msg, variant="info") -> bool` | Managed toast (`_lm_toast_dismiss` auto-handled in `lumina_poll_event`) |
| `lumina_modal_show(mut app, title, body_html, footer_html="") -> bool` / `lumina_modal_hide(mut app)` | Managed modal (`_lm_modal_close` auto-handled) |
| `lumina_confirm_modal(mut app, title, message, confirm_label, confirm_action, danger=false) -> bool` | 1-line Cancel + Confirm dialog |
| `lumina_drawer_show(mut app, title, body_html, side="right") -> bool` / `lumina_drawer_hide(mut app)` | Managed inspector drawer (`_lm_drawer_close` auto-handled) |
| `lumina_command_palette_show(mut app, placeholder, items_html) -> bool` / `lumina_command_palette_hide(mut app)` | Managed `Ctrl+K` palette (`_lm_cmd_close` auto-handled) |
| `lumina_sync_slider(mut app, slider_id) -> str` | Reads slider value, updates `<slider_id>-val`, returns value string |
| `lumina_set_value(mut app, elem_id, val) -> bool` | Sets/clears `<input>`/`<textarea>` text & caret flicker-free |
| `lumina_set_progress(mut app, elem_id, pct_in) -> bool` | Live updates progress bar fill width + `<id>-pct` label |
| `lumina_theme_id(name) -> i64` | `"Obsidian"`(0), `"Midnight"`(1), `"Nord"`(2), `"Dracula"`(3), `"Emerald"`(4), `"Daylight"`(5), `"RosePine"`(6), `"TokyoNight"`(7), `"Linear"`(8), `"AppleLight"`(9), `"Catppuccin"`(10), `"AmberGlass"`(11) |
| `lumina_action(cmd, arg="") -> str` | Safe escaped `vyn.invoke('cmd','arg')` (or pass `"cmd:arg"` / `"cmd"` directly to ANY widget!) |

### Zero-Drift Verification Gates
| Exact Signature | Purpose |
|---|---|
| `lumina_verify(mut app, print_report=true) -> bool` | 7 viewports (`390..1920px`) × 24 detectors (layout, overlap, clip, hit-test, WCAG AA, duplicate IDs, broken handlers, unwired controls, unknown icons) |
| `lumina_verify_dual_theme(mut app, print_report=true) -> bool` | Runs `lumina_verify` in BOTH active theme AND opposite polarity (`Linear` Dark <-> `AppleLight` Light), then restores original theme |
| `lumina_verify_contract(mut app, required_ids_pipe, required_cmds_pipe="", print_report=true, required_texts_pipe="") -> bool` | Runs `lumina_verify` + asserts every required widget ID is visible, every required command is wired, AND every required copy snippet is visibly rendered |
| `lumina_verify_click(mut app, elem_id, expected_cmd, expected_arg="") -> bool` | Auto-scrolls `#elem_id` into view, clicks real center `(sx, sy)` via hit-test, asserts dispatched event |
| `lumina_audit_summary(mut app) -> str` | Compact 1-line summary (`PASS 100/100 (7vp, 0C/0E/0W)`) |

### Layout, Chrome & Domain Widgets
- **Layout:** `lumina_kpi_strip(items_html)` (responsive `grid-cols-auto` with empty-track collapse!), `lumina_grid(cols, gap_px, children_html)`, `lumina_auto_grid(min_col_px, gap_px, children_html)`, `lumina_split(left_html, right_html, left_span=1, right_span=2, gap_px=14)`, `lumina_wrap(gap_px, children_html)` (**use for 3+ chips/buttons!**), `lumina_toolbar(left_html, right_html="")`, `lumina_row(gap_px, children_html)`, `lumina_col(gap_px, children_html)`, `lumina_scroll_box(id, max_height_px, children_html)`, `lumina_divider()`
- **Chrome & Headers:** `lumina_nav_section(title, items_html)`, `lumina_profile_chip(initials, name, role="", status="online", color_hex="#5460CE", action="")`, `lumina_page_header(title, subtitle="", actions_html="", breadcrumb_pipe="")`, `lumina_card_header(title, subtitle="", right_html="")`, `lumina_hero_banner(badge, title, subtitle, actions_html="", right_html="")`, `lumina_breadcrumb(items_pipe)`
- **Cards, Lists & Boards:** `lumina_card(title, body_html, subtitle="", footer_html="", id="")`, `lumina_glass_card(title, body_html, accent_hex="#6366F1", id="")`, `lumina_action_card(id, icon_name, title, desc, action, badge="")`, `lumina_list_item(id, title, subtitle="", leading_html="", trailing_html="", action="", active=false)`, `lumina_kanban_column(id, title, count_text, cards_html, footer_html="")`, `lumina_kanban_card(id, title, desc="", tag="", tag_variant="neutral", meta="", action="")`, `lumina_bento_grid(cols, gap_px, tiles_html)`, `lumina_bento_tile(title, desc, body_html, col_span=1, accent_hex="", tilt=true)`, `lumina_pricing_card(tier, price, period, desc, features_pipe, cta_id, cta_label, featured=false, onclick_js="")`
- **Metrics & Tables:** `lumina_stat_card(label, value, delta="", positive=true, value_id="")`, `lumina_stat_card_spark(label, value, delta, positive, values_csv, value_id="")`, `lumina_metric_row(label, value, pct_in=0, variant="accent")`, `lumina_table(cols_pipe, rows_html)`, `lumina_table_row(cells_pipe, highlight=false)`, `lumina_table_row_action(id, cells_pipe, action, highlight=false)`, `lumina_kv_row(key, val, val_id="")`, `lumina_progress(id, pct_in, label="", color_hex="")`, `lumina_code_block(code, lang="vyn")`, `lumina_empty_card(icon, title, subtitle, cta_id="", cta_label="", cta_action="")`, `lumina_empty_state(title, desc, action_html="")`
- **Charts (Smooth Catmull-Rom Bezier + Vertical `<linearGradient>` Fade + Dashed Gridlines; pass `""` for color to auto-match active theme `--lm-accent`!):** `lumina_area_chart_svg(values_csv, labels_pipe="", stroke_hex="#6366F1", fill_hex="#6366F128", w_in=360, h_in=140)`, `lumina_bar_chart_svg(values_csv, accent_hex="#6366F1", w=320, h=120, labels_pipe="")`, `lumina_donut_chart_svg(pct_in, label="", accent_hex="#38BDF8", size_px=96)`, `lumina_sparkline_svg(values_csv, stroke_hex="", fill_hex="", w_in=240, h_in=64)`
- **Badges, Avatars & Feed:** `lumina_badge(text, variant="neutral|accent|success|warn|danger")`, `lumina_status_dot(label, variant="success|warn|danger|accent|neutral")`, `lumina_kbd(keys)`, `lumina_avatar(initials, size_px=36, status="", color_hex="#6366F1")`, `lumina_avatar_group(initials_pipe, size_px=32, max_show=4)`, `lumina_callout(title, body, variant="info|success|warn|danger", icon_name="")`, `lumina_alert(title, msg, variant="info")`, `lumina_chat_bubble(role="user|assistant", author, message, time_str="", avatar_initials="")`, `lumina_timeline(items_html)`, `lumina_timeline_item(title, desc, time_str="", status="accent", is_last=false)`, `lumina_tooltip(content_html, tip_text)`

### Interactive Controls (ALL accept `"cmd:arg"`, `"cmd"`, or `lumina_action(cmd, arg)`!)
- `lumina_nav_item(id, label, icon="", active=false, onclick_js="", badge="")`
- `lumina_button(id, label, variant="primary|secondary|ghost|danger|success", onclick_js="", icon_name="")`
- `lumina_icon_button(id, icon_name, aria_label, variant="ghost", onclick_js="")`
- `lumina_input_bar(input_id, placeholder, btn_id, btn_label, action, value="", btn_icon="")` (wires Enter + button!)
- `lumina_input(id, placeholder, value="", label="", onenter_js="", oninput_js="")`
- `lumina_search_input(id, placeholder="Search commands, files, or settings...", onenter_js="", oninput_js="")`
- `lumina_password_input(id, placeholder="Enter password...", label="", onenter_js="")`
- `lumina_textarea(id, placeholder, value="", label="", rows=4, oninput_js="")`
- `lumina_form_field(label, control_html, hint="", error_msg="")`
- `lumina_switch(id, label, desc="", checked=false, onclick_js="")` / `lumina_checkbox(id, label, checked=false, onchange_js="")` / `lumina_radio_group(name, options_pipe, selected="", onchange_js="")`
- `lumina_slider(id, label, min_v, max_v, val, step=1, onchange_js="")` / `lumina_select(id, label, options_pipe, selected_val="", onchange_js="")`
- `lumina_chip(id, label, active=false, onclick_js="", icon_name="")` / `lumina_tab_bar(id, tabs_pipe, active_idx=0, cmd_name="tab")` / `lumina_segmented_control(id, options_pipe, active_idx=0, cmd_name="segment")` / `lumina_stepper(steps_pipe, active_idx=0)` / `lumina_pagination(id, current_page_in, total_pages_in, cmd_name="page")`
- `lumina_accordion(id, title, body_html, expanded=false, onclick_js="")` / `lumina_dropzone(id, title, subtitle="Click to browse files (.vyn, .json, .png)", onclick_js="")` / `lumina_theme_picker(id, active_theme_id=0, cmd_name="theme")`

### 159 Built-in Lucide Icon Names (`lumina_icon(name, size_px=16, cls="")`, supports `snake_case` & `kebab-case`)
- **Nav & App:** `home`, `dashboard`, `layout-dashboard`, `kanban`, `columns`, `table`, `list`, `grid`, `menu`, `sidebar`, `collapse`, `search`, `filter`, `sliders`, `settings`, `gear`, `cog`, `command`, `layers`, `artifacts`, `package`, `archive`, `bookmark`, `flag`, `tag`, `compass`, `map-pin`, `globe`, `external-link`, `link`
- **Charts & Finance:** `chart`, `bar-chart`, `analytics`, `stats`, `pie-chart`, `activity`, `trending-up`, `trending-down`, `wallet`, `credit-card`, `dollar-sign`, `shopping-cart`, `cart`, `briefcase`, `target`, `award`
- **Actions & Edit:** `plus`, `add`, `minus`, `remove`, `x`, `close`, `check`, `check-circle`, `check-square`, `edit`, `trash`, `delete`, `copy`, `save`, `undo`, `redo`, `refresh`, `download`, `upload`, `share`, `send`, `paperclip`, `maximize`, `minimize`, `more-horizontal`, `more-vertical`, `play`, `pause`, `power`
- **Arrows:** `chevron-down`, `chevron-up`, `chevron-right`, `chevron-left`, `arrow-right`, `arrow-left`, `arrow-up`, `arrow-down`, `arrow-up-right`
- **AI, Dev & System:** `sparkles`, `bot`, `brain`, `rocket`, `code`, `terminal`, `git-branch`, `bug`, `database`, `server`, `cloud`, `cpu`, `monitor`, `wifi`, `wifi-off`, `wrench`, `zap`, `bolt`, `flame`, `shield`, `shield-check`, `lock`, `unlock`, `key`, `eye`, `eye-off`
- **Comms & Status:** `user`, `users`, `user-plus`, `profile`, `account`, `mail`, `message`, `chat`, `inbox`, `bell`, `notification`, `phone`, `calendar`, `clock`, `book`, `docs`, `file`, `file-text`, `folder`, `folder-open`, `image`, `video`, `music`, `volume`, `mic`, `camera`, `sun`, `moon`, `palette`, `theme`, `star`, `heart`, `info`, `help-circle`, `alert`, `alert-triangle`, `alert-circle`, `warn`, `error`, `success`, `x-circle`, `log-in`, `log-out`

---

## 4. Visual Craft & Mandatory Pre-Ship Verification Loop (NEVER Skip!)

**Studio Craft Standards:**
1. **Spacing rhythm:** `lumina_col(14, ...)` between page sections, `gap=12..14` in grids, `gap=10` inside cards, `gap=8` in `lumina_wrap` chip/button toolbars.
2. **Use `lumina_wrap` (NOT `lumina_row`)** whenever placing 3+ chips/buttons horizontally so `390px` mobile wraps instead of overflowing.
3. **Never hardcode colors for text/bg/border** — use `var(--lm-*)` tokens or pass `""` to charts so Dark & Light themes stay 100% cohesive.

**Mandatory Pre-Ship Gates:**
1. **Static Check:** `.\bin\vync.exe check --json <app.vyn>` -> MUST print `{"ok":true` (`0` errors); before committing, `.\bin\vync.exe run tools/strict_gate.vyn` -> `findings=0`.
2. **Dual-Theme + Intent Contract Gate:** Ensure `lumina_verify_dual_theme(mut app, true)` AND `lumina_verify_contract(mut app, required_ids, required_cmds, true, required_texts)` return `true` on **EVERY tab/view** (proves 7 viewports × 24 detectors across Dark + Light AND zero missing features, unwired commands, or dropped copy!). All 12 themes (`0..11`) self-calibrate `--lm-*-ink` for >= 5.0:1 WCAG AA on every badge & status pill.
3. **Interaction Proof:** Run `lumina_verify_click(mut app, elem_id, expected_cmd, expected_arg)` on primary tabs, buttons, list items, and modals before declaring done.
