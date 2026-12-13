# Vyn Lumina v6 — Master Architecture, Design & Anti-Bug Guide (For Humans & AI Agents)

> **Audience:** Human application developers, UI engine contributors, and autonomous AI coding agents working in Vyn (`.vyn`).  
> **Scope:** 100% Pure-Vyn Desktop UI/UX Stack (`std::lumina`, `std::ui`, `std::ui_layout`, `std::ui_audit`, `std::html`, `std::css`, `std::ui_tailwind`, `std::ui_svg`, `std::gui`, `std::ui_js`, `std::ui_js_vm`, `std::ui_signal`, `std::ui_3d`, `std::ui_aot`).  
> **Golden Rule:** Build **100% in pure Vyn** using Lumina v5's Zero-Drift Agent Kit (`lumina_workspace`, `"cmd:arg"` action shorthand, `lumina_switch_view`, `lumina_switch_theme`, `lumina_toast`, `lumina_modal_show`, `lumina_confirm_modal`, `lumina_drawer_show`, `lumina_command_palette_show`, `lumina_sync_slider`, `lumina_set_value`, `lumina_table`, `lumina_theme_id`) and **ALWAYS pass `lumina_verify_dual_theme(mut app, true)` + `lumina_verify_contract(...)` (7 viewports `390..1920px` × 24 detectors incl. `E_DUPLICATE_ID`, `E_BAD_EVENT_HANDLER`, `W_UNWIRED_INTERACTIVE`, `W_UNKNOWN_ICON`)** before shipping any UI! See [`.agents/skills/lumina-ui/SKILL.md`](../../.agents/skills/lumina-ui/SKILL.md) for the Intent-First Archetype Selector & zero-boilerplate starter template.

---

## Table of Contents

1. [Why Lumina & Core Performance Envelope](#1-why-lumina--core-performance-envelope)
2. [Engine Architecture & Exact Module Map](#2-engine-architecture--exact-module-map)
3. [Quick Start: Production Multi-Tab Desktop App Template](#3-quick-start-production-multi-tab-desktop-app-template)
4. [The 12 Curated WCAG 2.1 AA Themes & Design Tokens](#4-the-12-curated-wcag-21-aa-themes--design-tokens)
5. [Complete Component Cookbook (40+ Widgets)](#5-complete-component-cookbook-40-widgets)
6. [66 Lucide Vector SVG Icons & Responsive Chart Engine](#6-66-lucide-vector-svg-icons--responsive-chart-engine)
7. [Live DOM Reactivity, Events, Forms, Streaming & 3D](#7-live-dom-reactivity-events-forms-streaming--3d)
8. [The Anti-Bug Playbook & Hall of Infamy (12 Root Causes Fixed Forever)](#8-the-anti-bug-playbook--hall-of-infamy-12-root-causes-fixed-forever)
9. [Lumina UI Doctor: 7 Viewports × 20 Automated Defect Detectors](#9-lumina-ui-doctor-7-viewports--20-automated-defect-detectors)
10. [Security Contract (CWE-79, CWE-400, CWE-672)](#10-security-contract-cwe-79-cwe-400-cwe-672)
11. [Extreme Performance Playbook (0% Idle CPU, <3 ms GPU, <40 MB RAM)](#11-extreme-performance-playbook-0-idle-cpu-3-ms-gpu-40-mb-ram)
12. [Mandatory Pre-Ship Verification Checklist (Humans & AI Agents)](#12-mandatory-pre-ship-verification-checklist-humans--ai-agents)

---

## 1. Why Lumina & Core Performance Envelope

Vyn Lumina is a **zero-Chromium, zero-Electron, zero-WebView, zero-GC** native desktop UI engine written 100% in pure Vyn (`.vyn`). You author UI using familiar HTML5 + CSS3 + Tailwind utility classes + 40+ typed Vyn widget builders, and Lumina compiles and renders directly through **Direct2D 1.1 + Direct3D 11 + DXGI 1.2 + DirectWrite ClearType** on Windows (with software Canvas + SDL2 fallback on Linux/macOS).

| Metric | Electron / Chromium | Vyn Lumina v4 (Measured) |
|---|---|---|
| **Cold Startup (Parse + Style + Layout)** | 400–1,200 ms | **1.18 – 2.0 ms** |
| **Idle RAM (Headless / Active GPU Window)** | 180–450 MB | **5.6 MB idle / 38–42 MB GPU** |
| **Idle CPU Usage** | 0.5% – 3.0% | **0.00%** (event-driven `MsgWaitForMultipleObjectsEx`) |
| **GPU Frame Render Time (1280×800 / 1920×1080)** | 6–16 ms | **2.3 – 2.7 ms (~370–423 FPS)** |
| **StyleCache Pass (full dashboard)** | N/A | **288 – 419 µs** (48-int packed Stylo-style cache) |
| **Flexbox + CSS Grid Layout Pass** | N/A | **485 µs** (zero-realloc flat `LayoutTree`) |
| **3D PBR Software Viewport (`std::ui_3d`)** | WebGL | **302 – 404 µs (~2,500–3,300 FPS)** |
| **Binary Distribution Footprint** | 120–250 MB | **Single native `.exe` (< 2 MB)** |

---

## 2. Engine Architecture & Exact Module Map

Every frame flows through a deterministic, zero-GC, flat-arena pipeline:

```text
  HTML5 + CSS3 + Tailwind / lumina_*() builders
                       │
                       ▼
  ┌────────────────────────────────────────────────────────┐
  │ 1. std/html.vyn — Flat-Arena FCNS DomTree               │
  │    • 16 ints/node (tag, id, class, style, text,        │
  │      parent, first_child, next_sibling, type, onclick) │
  │    • O(1) FNV-1a open-addressed ID hash map            │
  │    • O(1) arena slot recycling + placeholder tombstones│
  │    • Strict trust split: html_parse vs trusted host vs │
  │      untrusted JS innerHTML (CWE-79 / CWE-400)         │
  └──────────────────────────┬─────────────────────────────┘
                             ▼
  ┌────────────────────────────────────────────────────────┐
  │ 2. std/css.vyn + std/ui_tailwind.vyn — Stylo StyleCache  │
  │    • W3C CSS3 specificity, combinators, :hover/:focus/ │
  │      :active, ::before/::after, CSS vars (--lm-*),     │
  │      @media breakpoints, @keyframes, @font-face, calc()│
  │    • 48-int packed flat StyleCache (384 bytes/node)    │
  │    • Incremental subtree invalidation + layout hash    │
  └──────────────────────────┬─────────────────────────────┘
                             ▼
  ┌────────────────────────────────────────────────────────┐
  │ 3. std/ui_layout.vyn — Flexbox + CSS Grid Layout Engine │
  │    • 4 ints/node LayoutTree (x, y, w, h) + content_wh  │
  │    • Block, Flex (row/col/wrap/reverse/order/grow/     │
  │      shrink/auto-margin), Inline-Flex, CSS Grid        │
  │      (auto-fit minmax, fr/px tracks, col/row-span)     │
  │    • Position: relative, absolute, fixed, sticky       │
  │    • UTF-8 + Vietnamese diacritic-aware line metrics   │
  └──────────────────────────┬─────────────────────────────┘
                             ▼
  ┌────────────────────────────────────────────────────────┐
  │ 4. std/ui.vyn + std/ui_js.vyn + std/ui_js_vm.vyn          │
  │    • Zero-alloc direct-pointer hit-testing (scroll +   │
  │      overflow clip + z-index stacking)                 │
  │    • W3C bubbling click dispatch, disabled ancestor    │
  │      guard, HTML5 <label> click forwarding             │
  │    • Native <input>/<textarea>/<select>/<checkbox>/    │
  │      <radio>/<range> + Vietnamese Telex/VNI IME caret  │
  │    • Embedded ES6+ JS VM + Canvas2D + timers +         │
  │      zero-IPC `vyn.invoke(cmd, arg)` event bridge     │
  └──────────────────────────┬─────────────────────────────┘
                             ▼
  ┌────────────────────────────────────────────────────────┐
  │ 5. std/gui.vyn + std/ui_svg.vyn + std/ui_render.vyn       │
  │    • Direct2D 1.1 + D3D11 + DXGI 1.2 FLIP_DISCARD      │
  │    • DirectWrite ClearType + private @font-face loader │
  │    • Pooled ID2D1Layer rounded clips & backdrop blur   │
  │    • 64-entry compiled GPU SVG PathGeometry cache      │
  │    • Native GPU floating tooltips + pill switches      │
  │    • Per-Monitor DPI v2 + Win11 DWM Dark/Light/Mica    │
  └──────────────────────────┬─────────────────────────────┘
                             ▼
  ┌────────────────────────────────────────────────────────┐
  │ 6. std/ui_audit.vyn + std/lumina.vyn — UI Kit & Doctor   │
  │    • 12 WCAG-AA themes, 66 Lucide icons, 40+ widgets   │
  │    • Lumina UI Doctor: 7 viewports (390..1920px) ×     │
  │      20 automated visual/layout/interactive detectors  │
  └────────────────────────────────────────────────────────┘
```

### Exact File-by-File Responsibilities

| File | Responsibility |
|---|---|
| `std/lumina.vyn` | Unified public API: `LuminaApp`, event loop (`lumina_step`), 12 themes, 66 Lucide icons, 40+ widget builders, `lumina_set_html`/`lumina_set_text`/`lumina_stream_append`, `lumina_ui_doctor*` |
| `std/html.vyn` | HTML5 tokenizer, FCNS `DomTree`, O(1) `id_map`, dynamic fragment parser (`dom_parse_fragment_into`), SVG/URI/CSS sanitizers, arena recycling & compaction |
| `std/css.vyn` | CSS3 parser, `@media`, CSS custom properties (`var(--*)`), selector matching, `ComputedStyle`, 48-int packed `StyleCache` |
| `std/ui_tailwind.vyn` | Zero-alloc Tailwind utility resolver (`flex`, `grid-cols-*`, `w-full`=`-1100`, `w-fit`=`-3`, `sm:`/`md:`/`lg:` responsive prefixes, colors, spacing, shadows) |
| `std/ui_layout.vyn` | Flexbox, CSS Grid, inline-flex, out-of-flow `absolute`/`fixed`, `sticky`, intrinsic controls (`checkbox`, `radio`, `range`, `select`), UTF-8/Vietnamese text measurement |
| `std/ui.vyn` | `UiApp`, dirty tracking, `_ui_compute_doc_height`, direct-pointer `ui_hit_test`, `ui_dispatch_click_node` (`<label>` forwarding, disabled ancestor guard), keyboard/IME caret, deferred DOM mutators |
| `std/ui_js.vyn` | Legacy DSL actions, `vyn.invoke` queue (`JsStateStore`), `document_set_inner_html` (untrusted) & `document_set_inner_html_trusted` (host) |
| `std/ui_js_vm.vyn` | Full ES6+ JavaScript VM (`let`/`const`, arrows, classes, template literals, `Array`/`String`/`JSON`/`Math`, W3C `Element`, `addEventListener`, `Canvas2D`, `setTimeout`/`rAF`) |
| `std/ui_svg.vyn` | Pure-Vyn SVG path/shape parser (`M/L/H/V/C/S/Q/T/A/Z`, `<circle>`, `<rect>`, `<line>`, `<polyline>`, `<polygon>`, elliptical arcs) |
| `std/gui.vyn` | Native Win32 + SDL2 windowing, Direct2D 1.1 / 1.0 renderer, DirectWrite text, SVG `PathGeometry` cache, DWM titlebar & Mica/Acrylic backdrop, GPU tooltips, smooth transitions |
| `std/ui_render.vyn` | Pure-Vyn software Canvas rasterizer (Linux/macOS/headless pixel proof) |
| `std/ui_audit.vyn` | 20-rule headless visual/layout/WCAG/hit-test/responsive audit engine (`ui_audit_viewport`, `ui_audit_responsive`, `ui_audit_doctor`, `ui_auto_responsive_repair`) |
| `std/ui_signal.vyn` | Fine-grained reactive signals (`SignalGraph`) with direct text/style patching |
| `std/ui_3d.vyn` | Pure-Vyn 3D PBR software rasterizer + OrbitControls + picking (`scene3d_*`) |
| `std/ui_aot.vyn` | AOT binary web bundle compiler/verifier/unpacker (`.axwb` zero-parse hydration) |

---

## 3. Quick Start: Production Multi-Tab Desktop App Template

Every production multi-tab Lumina desktop app follows **5 golden patterns**:
1. Wrap the page with `lumina_page(title, lumina_shell(sidebar, topbar, content, statusbar) + toast_stack, theme_id)`.
2. Put stable container IDs around dynamic regions (`#studio-nav`, `#studio-view`, `#studio-toasts`, `#studio-theme-wrap`).
3. On tab switch, update `#studio-nav` + `#studio-view` via `lumina_set_html`, reset scroll via `lumina_scroll_reset(mut app, "lm-content")`, and update `#lm-topbar-title` + `#lm-status-left` via `lumina_set_text`.
4. Use `lumina_set_theme(mut app, theme_id)` for instant live dark/light + Win11 DWM titlebar hot-swap.
5. In tests/CI, assert `lumina_ui_doctor_assert(mut app)` across all 7 viewports (`390..1920px`)!

```vyn
use std::os
use std::str
use std::lumina

fn build_nav(tab: i64) -> str {
    return lumina_nav_item("nav-home", "Overview", "home", tab == 0, "vyn.invoke('tab','0')", "")
        + lumina_nav_item("nav-stats", "Analytics", "chart", tab == 1, "vyn.invoke('tab','1')", "Live")
        + lumina_nav_item("nav-prefs", "Settings", "sliders", tab == 2, "vyn.invoke('tab','2')", "")
}

fn build_view(tab: i64, theme_id: i64, gpu_on: bool) -> str {
    if tab == 1 {
        return lumina_col(14,
            lumina_grid(2, 14,
                lumina_card("Throughput (FPS)",
                    lumina_area_chart_svg("120,160,210,290,423", "Mon|Tue|Wed|Thu|Fri", "#38BDF8", "#38BDF828", 440, 150),
                    "100% responsive vector chart")
                + lumina_card("Benchmarks",
                    lumina_bar_chart_svg("92,98,95,100,96,99", "#5460CE", 440, 150),
                    "Zero-GC Direct2D 1.1")
            )
        )
    }
    if tab == 2 {
        return lumina_col(14,
            lumina_card("Theme Palette", "<div id='theme-wrap'>" + lumina_theme_picker("tp", theme_id, "theme") + "</div>", "Live 12-theme hot-swap")
            + lumina_card("Controls", lumina_col(10,
                lumina_switch("sw-gpu", "Hardware Direct2D 1.1", "GPU swap chain + pooled layers", gpu_on, "vyn.invoke('toggle','gpu')")
                + lumina_slider("sld-fps", "Target FPS Cap", 30, 240, 120, 10, "vyn.invoke('slider','sld-fps')")
            ), "Accessible native controls")
        )
    }
    return lumina_col(14,
        lumina_grid(4, 12,
            lumina_stat_card("GPU Frame", "2.3 ms", "423 FPS", true)
            + lumina_stat_card("Working Set", "38.5 MB", "-11%", true)
            + lumina_stat_card("Idle CPU", "0.00%", "Event-driven", true)
            + lumina_stat_card("UI Doctor", "100/100", "7 viewports", true)
        )
        + lumina_card("Welcome", lumina_callout("Zero Chromium", "100% Pure Vyn native desktop UI.", "info", "sparkles"), "")
    )
}

fn tab_name(tab: i64) -> str {
    if tab == 1 { return "Analytics" }
    if tab == 2 { return "Settings" }
    return "Overview"
}

fn main() -> i64 {
    mut theme_id := 8 // Linear dark default
    mut tab := 0
    mut gpu_on := true

    sb := lumina_sidebar(
        "My App", "v4.0",
        "<div id='studio-nav' class='flex flex-col gap-1'>" + build_nav(tab) + "</div>",
        lumina_row(10,
            lumina_avatar("AX", 32, "online", "#5460CE")
            + "<div class='flex flex-col flex-1 min-w-0'><span class='text-xs font-semibold truncate'>Vyn Core</span><span class='lm-card-muted truncate'>120 FPS</span></div>"
        )
    )
    tb := lumina_topbar(
        tab_name(tab), "Pure Vyn · Direct2D 1.1 GPU",
        lumina_search_input("top-q", "Search...")
        + lumina_icon_button("btn-th", "palette", "Next Theme", "secondary", "vyn.invoke('next_theme','1')")
        + lumina_button("btn-go", "Deploy", "primary", "vyn.invoke('toast','Deployed in 320 ms!')")
    )
    body := lumina_shell(
        sb, tb,
        "<div id='studio-view'>" + build_view(tab, theme_id, gpu_on) + "</div>",
        lumina_statusbar("Ready · Overview", "Theme: Linear")
    ) + lumina_toast_stack("studio-toasts", "")

    mut app := lumina_app("My App", 1280, 800, lumina_page("My App", body, theme_id), theme_id)
    _ := lumina_set_backdrop(mut app, 1) // Win11 Mica when available

    if not lumina_open(mut app, true) { lumina_close(move app); return 1 }
    while lumina_step(mut app, true) {
        ev := lumina_poll_event(mut app)
        if ev.has_event {
            if str_eq(ev.cmd, "tab") {
                tab = parse_i64(ev.arg) or 0
                _ := lumina_set_html(mut app, "studio-nav", build_nav(tab))
                _ := lumina_set_html(mut app, "studio-view", build_view(tab, theme_id, gpu_on))
                _ := lumina_scroll_reset(mut app, "lm-content")
                _ := lumina_set_text(mut app, "lm-topbar-title", tab_name(tab))
                _ := lumina_set_text(mut app, "lm-status-left", "Ready · " + tab_name(tab))
            } else if str_eq(ev.cmd, "theme") or str_eq(ev.cmd, "next_theme") {
                theme_id = if str_eq(ev.cmd, "theme") { parse_i64(ev.arg) or 0 } else { (theme_id + 1) % 12 }
                _ := lumina_set_theme(mut app, theme_id)
                _ := lumina_set_html(mut app, "theme-wrap", lumina_theme_picker("tp", theme_id, "theme"))
                _ := lumina_set_text(mut app, "lm-status-right", "Theme: " + lumina_theme_spec(theme_id).name)
            } else if str_eq(ev.cmd, "toggle") {
                if str_eq(ev.arg, "gpu") { gpu_on = not gpu_on }
            } else if str_eq(ev.cmd, "slider") {
                _ := lumina_set_text(mut app, ev.arg + "-val", lumina_get_text(app, ev.arg))
            } else if str_eq(ev.cmd, "toast") {
                _ := lumina_set_html(mut app, "studio-toasts", lumina_toast_item("My App", ev.arg, "success", "vyn.invoke('dismiss_toast','1')"))
            } else if str_eq(ev.cmd, "dismiss_toast") {
                _ := lumina_set_html(mut app, "studio-toasts", "")
            }
        }
    }
    lumina_close(move app)
    return 0
}
```

---

## 4. The 12 Curated WCAG 2.1 AA Themes & Design Tokens

Every theme is verified for **WCAG 2.1 AA contrast** (`>= 4.5:1` body text, `>= 3.0:1` large/bold text) and automatically synchronizes Win11 DWM caption, border, text color (`DWMWA_TEXT_COLOR=36`), and `app.ui.sheet.dark_mode`:

| ID | Name | Mode | Palette Character | Accent |
|---:|---|---|---|---|
| `0` | **Obsidian** | Dark | Sleek neutral zinc dark | Indigo `#6366F1` |
| `1` | **Midnight** | Dark | Deep navy slate | Electric Sky `#38BDF8` |
| `2` | **Nord** | Dark | Arctic polar night | Frost Cyan `#88C0D0` |
| `3` | **Dracula** | Dark | Velvet charcoal | Vibrant Violet `#BD93F9` |
| `4` | **Emerald** | Dark | Carbon terminal | Emerald `#34D399` |
| `5` | **Daylight** | Light | Crisp high-contrast light | Royal Blue `#2563EB` |
| `6` | **RosePine** | Dark | Warm obsidian plum | Rose Gold `#EBBCBA` |
| `7` | **TokyoNight** | Dark | Deep storm indigo | Blue-Violet `#7AA2F7` |
| `8` | **Linear** | Dark | Ultra-crisp carbon monochrome (Flagship) | Linear Indigo `#5E6AD2` |
| `9` | **AppleLight** | Light | macOS Sonoma frosted light | Apple Blue `#0071E3` |
| `10` | **Catppuccin** | Dark | Catppuccin Mocha velvety dark | Pastel Mauve `#CBA6F7` |
| `11` | **AmberGlass** | Dark | Warm editorial charcoal | Vibrant Amber `#F59E0B` |

### Semantic CSS Custom Properties (Always Use Tokens — Never Hardcode Hex for Backgrounds/Text!)

```css
--lm-bg            /* Main viewport background */
--lm-surface       /* Cards, sidebar, topbar, statusbar */
--lm-surface-2     /* Hover states, secondary buttons, badges, inputs */
--lm-border        /* 1px crisp borders & dividers */
--lm-text          /* Primary body text (WCAG AA guaranteed on bg/surface) */
--lm-muted         /* Secondary descriptions & captions */
--lm-accent        /* Primary brand action color */
--lm-accent-hover  /* Hover accent state */
--lm-on-accent     /* Automatically chosen #FFFFFF or #0B0F17 for >=4.5:1 contrast on accent! */
--lm-accent-soft / --lm-accent-border / --lm-accent-glow
--lm-hero-from / --lm-hero-via / --lm-nav-tint
--lm-success / --lm-on-success / --lm-success-soft / --lm-success-border
--lm-warn / --lm-warn-soft / --lm-warn-border
--lm-danger / --lm-on-danger / --lm-danger-soft / --lm-danger-border
--lm-glass-bg / --lm-glass-border
```

**Rule for Agents:** Whenever you write custom inline CSS inside a Lumina app, ALWAYS use `var(--lm-text)`, `var(--lm-surface)`, `var(--lm-border)`, `var(--lm-accent)`, `var(--lm-on-accent)` — never hardcode `#FFFFFF` text or `#111111` backgrounds, or Light themes (`Daylight` #5, `AppleLight` #9) will become unreadable!

---

## 5. Complete Component Cookbook (40+ Widgets)

All Lumina builders automatically HTML-escape user-facing strings (`lumina_escape`) and attribute values (`_lumina_escape_attr_dq`) to prevent CWE-79 injection.

### 5.1 App Shell & Navigation
- `lumina_page(title, body_html, theme_id = 0, extra_css = "", script_js = "") -> str`  
  Generates the full HTML5 document with active theme tokens, responsive `@media` breakpoints (`1024px`, `768px`, `520px`), and sanitized extra CSS/JS.
- `lumina_shell(sidebar_html, topbar_html, content_html, statusbar_html = "") -> str`  
  Creates `.lm-shell` (`100vh; overflow: hidden`) + `.lm-main` + scrollable `<div id='lm-content' class='lm-content'>` + optional statusbar.
- `lumina_sidebar(brand, brand_badge, items_html, footer_html = "") -> str`  
  Fixed `236px` desktop sidebar (`200px` at `<=1024px`, stacks vertically at `<=768px`) with scrollable nav area (`flex-1 overflow-y-auto`) and pinned footer.
- `lumina_nav_item(id, label, icon = "", active = false, onclick_js = "", badge = "") -> str`  
  Sidebar navigation button with Lucide SVG icon, active border highlight, and optional pill badge.
- `lumina_topbar(title, subtitle = "", right_html = "") -> str`  
  `54px` header with `<div id='lm-topbar-title'>` (update dynamically with `lumina_set_text`) and shrink-safe right controls.
- `lumina_statusbar(left_text, right_text = "") -> str`  
  `28px` footer with `<span id='lm-status-left'>` and `<span id='lm-status-right'>`.
- `lumina_tabs(items_html) -> str` / `lumina_tab_bar(id, tabs_pipe, active_idx = 0, cmd_name = "tab") -> str`  
  Horizontal tab bar (`lumina_tab_bar` accepts pipe-delimited labels in 1 line!).
- `lumina_breadcrumb(items_pipe) -> str`  
  Hierarchical breadcrumb trail (`"Workspace|Projects|Lumina v5"`).
- `lumina_nav_section(title, items_html) -> str` / `lumina_profile_chip(initials, name, role = "", status = "online", color_hex = "#5460CE", action = "") -> str`
- `lumina_pagination(id, current_page_in, total_pages_in, cmd_name = "page") -> str`  
  Accessible Prev/Next + numbered page buttons (auto-disables Prev on page 1 and Next on last page).
- `lumina_segmented_control(id, options_pipe, active_idx = 0, cmd_name = "segment") -> str`  
  macOS-style pill segmented switcher.

### 5.2 Layout, Cards & Domain Primitives
- `lumina_grid(cols, gap_px, children_html) -> str` / `lumina_auto_grid(min_col_px, gap_px, children_html) -> str` / `lumina_split(left_html, right_html, left_span = 1, right_span = 2, gap_px = 14) -> str`  
  Responsive CSS Grid (`cols = 1..6`) and 2-pane Master-Detail split that automatically collapse cleanly on mobile/tablet.
- `lumina_wrap(gap_px, children_html) -> str` / `lumina_toolbar(left_html, right_html = "") -> str` / `lumina_scroll_box(id, max_height_px, children_html) -> str`  
  Wrapping chip/button bars, filter toolbars, and bounded scroll boxes (always use `lumina_wrap` for 3+ horizontal chips/buttons!).
- `lumina_row(gap_px, children_html) -> str` / `lumina_col(gap_px, children_html) -> str`  
  Clean flex-row / flex-col containers with explicit pixel gap.
  > **Pro Tip (Wide Screens):** Inside a `lumina_row`, put `shrink-0` (or explicit width) on fixed-size items like donuts/avatars, and put `<div class='flex flex-col gap-3 flex-1'>` on the fluid content column so it expands cleanly from `1024px` to `2560px`!
- `lumina_card(title, body_html, subtitle = "", footer_html = "", id = "") -> str` / `lumina_glass_card(title, body_html, accent_hex = "#6366F1", id = "") -> str` / `lumina_action_card(id, icon_name, title, desc, action, badge = "") -> str`  
  Rounded `14px` elevated cards with subtle top specular rim on dark themes (`backdrop-filter: blur(14px)` for glass).
- `lumina_page_header(title, subtitle = "", actions_html = "", breadcrumb_pipe = "") -> str` / `lumina_hero_banner(badge, title, subtitle, actions_html = "", right_html = "") -> str`
- `lumina_list_item(id, title, subtitle = "", leading_html = "", trailing_html = "", action = "", active = false) -> str`
- `lumina_kanban_column(id, title, count_text, cards_html, footer_html = "") -> str` / `lumina_kanban_card(id, title, desc = "", tag = "", tag_variant = "neutral", meta = "", action = "") -> str`
- `lumina_stat_card(label, value, delta = "", positive = true, value_id = "") -> str` / `lumina_stat_card_spark(label, value, delta, positive, values_csv, value_id = "") -> str` / `lumina_metric_row(label, value, pct_in = 0, variant = "accent") -> str` / `lumina_status_dot(label, variant = "success") -> str`
- `lumina_accordion(id, title, body_html, expanded = false, onclick_js = "") -> str`  
  Collapsible disclosure card with animated chevron icon.
- `lumina_divider() -> str` / `lumina_skeleton(width_css = "100%", height_px = 18, rounded_cls = "rounded-lg") -> str` / `lumina_empty_card(icon, title, subtitle, cta_id = "", cta_label = "", cta_action = "") -> str` / `lumina_empty_state(title, desc, action_html = "") -> str`

### 5.3 Buttons, Inputs & Native Form Controls
- `lumina_button(id, label, variant = "primary", onclick_js = "", icon_name = "") -> str`  
  Variants: `"primary"`, `"secondary"`, `"ghost"`, `"danger"`, `"success"` with optional leading Lucide icon.
- `lumina_icon_button(id, icon_name, aria_label, variant = "ghost", onclick_js = "") -> str`  
  Crisp `32×32px` icon button with built-in native GPU hover tooltip (`data-tooltip`).
- `lumina_chip(id, label, active = false, onclick_js = "", icon_name = "") -> str`  
  Pill filter/tag chip (`inline-flex`, auto-fits text width).
- `lumina_input_bar(input_id, placeholder, btn_id, btn_label, action, value = "", btn_icon = "") -> str` (wires Enter + button click in 1 line!)
- `lumina_input(id, placeholder, value = "", label = "", onenter_js = "", oninput_js = "") -> str`
- `lumina_search_input(id, placeholder = "Search commands, files, or settings...", onenter_js = "", oninput_js = "") -> str`
- `lumina_password_input(id, placeholder = "Enter password...", label = "", onenter_js = "") -> str` (renders Unicode bullet mask `•`, grapheme-safe caret!)
- `lumina_textarea(id, placeholder, value = "", label = "", rows = 4, oninput_js = "") -> str`
- `lumina_form_field(label, control_html, hint = "", error_msg = "") -> str`
- `lumina_select(id, label, options_pipe, selected_val = "", onchange_js = "") -> str`  
  Clicking cycles `<option>` values cleanly and fires `onchange_js`.
- `lumina_slider(id, label, min_v, max_v, val, step = 1, onchange_js = "") -> str`  
  Full-width (`w-full` = `100%`) theme-accent native Direct2D slider with live `<span id='{id}-val'>` badge.
- `lumina_switch(id, label, desc = "", checked = false, onclick_js = "") -> str`  
  Apple/Shadcn pill toggle wrapped in W3C `<label>` — clicking **either** the pill or the label text toggles the checkbox cleanly AND fires `onclick_js` once!
- `lumina_checkbox(id, label, checked = false, onchange_js = "") -> str`  
  Wrapped in W3C `<label>` with automatic WCAG AA checkmark ink across all 12 themes.
- `lumina_radio_group(name, options_pipe, selected = "", onchange_js = "") -> str`  
  Mutually exclusive radio group by `name`, wrapped in `<label>`s.
- `lumina_dropzone(id, title, subtitle = "Click to browse files (.vyn, .json, .png)", onclick_js = "") -> str`
- `lumina_theme_picker(id, active_theme_id = 0, cmd_name = "theme") -> str`  
  1-line live visual palette switcher displaying all 12 curated themes with color dots and GPU hover tooltips.

### 5.4 Data, AI Chat & Telemetry
- `lumina_table(cols_pipe, rows_html)` / `lumina_table_header(cols_pipe)` / `lumina_table_row(cells_pipe, highlight = false)` / `lumina_table_row_action(id, cells_pipe, action, highlight = false)` / `lumina_virtual_table(...)` (O(visible) DOM for 100k+ rows!)
- `lumina_progress(id, pct_in, label = "", color_hex = "") -> str` (live-updatable via `lumina_set_progress`)
- `lumina_chat_bubble(role, author, message, time_str = "", avatar_initials = "") -> str`  
  Natural fit-content (`w-fit`, `max-width: 82%`) user (right-aligned accent) & assistant (left-aligned surface) chat bubbles with avatars.
- `lumina_timeline(items_html)` + `lumina_timeline_item(title, desc, time_str = "", status = "accent", is_last = false)`
- `lumina_avatar(initials, size_px = 36, status = "", color_hex = "#6366F1")` (always `shrink-0` + auto WCAG ink!) + `lumina_avatar_group(initials_pipe, size_px = 32, max_show = 4)`
- `lumina_badge(text, variant = "neutral")` / `lumina_kbd(keys)` / `lumina_kv_row(key, val, val_id = "")` / `lumina_code_block(code, lang = "vyn")`

### 5.5 Overlays & Notifications
- `lumina_toast(mut app, title, msg, variant = "info")` / `lumina_toast_stack(slot_id = "lumina-toasts", items_html = "")` + `lumina_toast_item(title, msg, variant = "info", dismiss_js = "")`  
  Fixed bottom-right at `bottom: 42px; right: 16px; z-index: 90;` — sits cleanly **14px above** the `28px` statusbar and collapses to `0px` height when empty (never steals clicks!).
- `lumina_callout(title, body, variant = "info", icon_name = "")` / `lumina_alert(title, msg, variant = "info")`
- `lumina_modal_show(mut app, title, body_html, footer_html = "")` / `lumina_confirm_modal(mut app, title, message, confirm_label, confirm_action, danger = false)` / `lumina_modal(id, title, body_html, footer_html = "", visible = false)`
- `lumina_drawer_show(mut app, title, body_html, side = "right")` / `lumina_drawer(id, title, body_html, side = "right", open = false, close_js = "")`
- `lumina_command_palette_show(mut app, placeholder, items_html)` / `lumina_command_palette(id, placeholder, items_html, open = false, close_js = "")` (auto-wired to `Ctrl+K` -> `lumina:command_palette` event!)
- `lumina_dropdown_menu(id, items_html, open = false)` + `lumina_menu_item(id, label, shortcut = "", danger = false, onclick_js = "")`

---

## 6. 155+ Lucide Vector SVG Icons & Responsive Chart Engine

### Built-In Lucide Vector Icons (`lumina_icon(name, size_px = 16, cls = "")`)
Cached in Direct2D 1.1's **64-entry compiled GPU `ID2D1PathGeometry` cache** (0 CPU tessellation after frame 1!). Automatically normalizes `snake_case`, spaces, and uppercase (`check_circle` -> `check-circle`), and `svg_has_builtin_icon(name)` powers UI Doctor Detector #24 (`W_UNKNOWN_ICON`).

### Responsive Vector Charts (Zero Chart-Library Dependency!)
- `lumina_area_chart_svg(values_csv, labels_pipe = "", stroke_hex = "#6366F1", fill_hex = "#6366F128", w_in = 360, h_in = 140)`  
  Catmull-Rom smooth cubic Bezier curve + vertical `<linearGradient>` fade + dashed horizontal gridlines + luminous latest-point beacon! Pass `""` for `stroke_hex`/`fill_hex` to auto-match `--lm-accent`.
- `lumina_bar_chart_svg(values_csv, accent_hex = "#6366F1", w = 320, h = 120, labels_pipe = "")`  
  Full-width glossy vertical-gradient rounded bars (peak bar highlighted!) with dashed gridlines, optional X-axis labels (`labels_pipe`), and theme-adaptive `""` accent support.
- `lumina_donut_chart_svg(pct_in, label = "", accent_hex = "#38BDF8", size_px = 96)`  
  True W3C elliptical arc (`A 80 80 ...`) with CW-wound Direct2D geometry (zero vertex holes!), theme-adaptive `accent_hex = ""` support, centered percentage label, and fixed `shrink-0` outer width (`sz + 16px`).
- `lumina_sparkline_svg(values_csv, stroke_hex = "", fill_hex = "", w_in = 240, h_in = 64)`  
  100% responsive fluid sparkline (zero `max-width` stunting!) with theme-adaptive `""` accent default.

---

## 7. Live DOM Reactivity, Events, Forms, Streaming & 3D

| Operation | Exact API | Performance & Behavior |
|---|---|---|
| **Replace subtree HTML (Trusted Host)** | `lumina_set_html(mut app, "id", html)` | Preserves `onclick`/`onchange`/`onsubmit`/`onenter`, still blocks `<script>`/`<style>`/`onerror`/`onmouseover`/unsafe URIs, recycles arena slots, clears stale placeholders/scrolls/focus/hover, sets `layout_dirty = true` + `urgent_present = true` |
| **Append subtree HTML (Trusted Host)** | `lumina_append_html(mut app, "id", html)` | O(1) tail append + forced relayout |
| **Update text only** | `lumina_set_text(mut app, "id", txt)` | Fast-path boxes-only relayout (skips StyleCache rebuild!) |
| **Stream AI tokens / logs** | `lumina_stream_append(mut app, "id", chunk, autoscroll_id, max_bytes)` | O(len) in-place tail append, 256 KB rolling cap, smart stick-to-bottom autoscroll (never yanks user who scrolled up!), VSync coalesced |
| **Reset container scroll** | `lumina_scroll_reset(mut app, "lm-content")` | Resets vertical scroll of `#lm-content` to `0` (MUST call on tab switch!) |
| **Read input/slider/select value** | `lumina_get_text(app, "input-id")` | Returns current UTF-8 text or numeric string value |
| **Hot-swap theme** | `lumina_set_theme(mut app, theme_id)` | Updates `--lm-*` tokens, `dark_mode`, DWM titlebar, and clears transition buffer so every element updates uniformly on Frame 1 |
| **Win11 Backdrop** | `lumina_set_backdrop(mut app, mode)` | `0`=None, `1`=Mica, `2`=Acrylic, `3`=Tabbed |
| **Poll `vyn.invoke` events** | `ev := lumina_poll_event(mut app)` | Zero-IPC in-process queue (`ev.has_event`, `ev.cmd`, `ev.arg`) |
| **Run ES6+ JavaScript** | `lumina_eval_es6(mut app, js_code)` | Executes inside sandboxed `JsVm` (note: JS `el.innerHTML` strips ALL `on*` for CWE-79!) |
| **3D PBR Viewport** | `lumina_viewport_3d` + `lumina_bind_3d` + `lumina_sync_3d` | Embeds interactive OrbitControls 3D scene inside any HTML card |
| **AOT `.axwb` Bundle** | `ui_aot_compile_bundle` + `lumina_from_bundle` | Zero-parse instant binary hydration |

### Built-In Desktop Keyboard & Mouse Shortcuts (Automatic in `lumina_step`)
- `Ctrl+K` -> pushes `("lumina:command_palette", "toggle")`
- `Ctrl+S` -> pushes `("lumina:save", "")`, `Ctrl+F` -> pushes `("lumina:find", "")`
- `Ctrl+A` / `Ctrl+C` / `Ctrl+X` / `Ctrl+V` / `Ctrl+Z` / `Ctrl+Y` + Arrow/Home/End/Shift-Select + **Full Vietnamese Telex/VNI/UniKey/EVKey UTF-16 & NFD grapheme caret** on focused `<input>` / `<textarea>`!
- Right-click -> `("lumina:contextmenu", id)`, Double-click -> `("lumina:dblclick", id)` (and word-select inside inputs).
- `Escape` -> blurs focused input first (`escape_consumed = true`), exits only when nothing is focused.

---

## 8. The Anti-Bug Playbook & Hall of Infamy (12 Root Causes Fixed Forever)

> **MANDATORY FOR ALL AI AGENTS & ENGINE CONTRIBUTORS:** Every item below was a real production bug encountered and permanently resolved at the engine level. Understand **why** each happened so you never reintroduce the same bug class!

| # | Bug Symptom | Root Cause (Engine Layer) | Permanent Root-Cause Fix | Rule to Never Break It |
|---:|---|---|---|---|
| **1** | **Clicking a tab works ONCE, then ALL tabs & newly rendered buttons become 100% dead** | `dom_parse_fragment_into` conflated untrusted JS `el.innerHTML` with trusted host `lumina_set_html` and stripped ALL `onclick`/`onchange` handlers | Split trust domains: `allow_trusted_events: bool = false` default (JS `el.innerHTML` still strips ALL `on*`), `document_set_inner_html_trusted` (`true`) preserves ONLY `onclick`/`onchange`/`onsubmit`/`onenter` while still blocking `<script>`/`<style>`/`onerror`/`onload`/`onmouseover`/unsafe URIs | NEVER strip `onclick` inside `lumina_set_html`, and NEVER pass `allow_trusted_events = true` from `std/ui_js_vm.vyn`! |
| **2** | **Single `lumina_set_html` (toast/theme bar) skips layout or leaves stale boxes** | `ui_set_html_deferred` set `style_dirty` on single `nid` WITHOUT `app.layout_dirty = true`; recycled slots had identical CSS hashes so `layout_compute_into` was skipped | `ui_set_html_deferred`, `ui_append_html_deferred`, and trusted variants ALWAYS set `app.layout_dirty = true` | Any DOM-structure mutation MUST set BOTH `style_dirty` AND `layout_dirty = true` |
| **3** | **Recycled DOM slots inherit dead node's input type (`__type:range`), scroll offset, focus, or hover** | `_dom_detach_subtree` cleared `attrs` but forgot `tree.placeholders`; `ui_set_html_deferred` forgot `node_scrolls`/`focused_idx`; `lumina_set_html` kept `hovered` | Tombstone & reuse `tree.placeholders` in `_dom_detach_subtree` + `dom_set_placeholder`; clear `node_scrolls`/`focused_idx` in `_ui_clear_subtree_runtime_state`; reset `hovered`/`active_node` in `lumina_set_html` + auto-re-hit-test in `lumina_step` | Whenever adding ANY per-node auxiliary table keyed by `node_idx`, ALWAYS clean it on subtree detach! |
| **4** | **`<input type="range" class="w-full">` & `<select class="w-full">` stuck at tiny `160px`/`180px` width** | `w-full` in `ui_tailwind.vyn` & `width: 100%` in `css.vyn` set `-1` (same as `auto`), AND `ui_layout.vyn` checked `if box_w < 0` instead of `if box_w == -1` | Encoded `w-full` & `width: 100%` as `-1100` (100%); intrinsic fallbacks in `ui_layout.vyn` trigger ONLY when `box_w == -1` | NEVER conflate `auto` (`-1`) with `100%` (`-1100`)! Caught forever by `E_FULLWIDTH_STUNTED` |
| **5** | **Area/Bar SVG charts stop halfway across wide `1920px` cards while X-axis labels span 100%** | `lumina_area_chart_svg` / `lumina_bar_chart_svg` emitted `max-width:{w}px` on `<svg>` while X-axis `<div>` had no `max-width`; `<circle>` markers stretched into ovals | Removed fixed `max-width` from responsive chart SVGs (`width:100%;height:{h}px`); kept small `<circle r<=8>` markers uniform in `ui_svg.vyn` | NEVER put fixed `max-width` on a responsive chart `<svg>` inside a fluid card! Caught forever by `E_FULLWIDTH_STUNTED` + `W_CHART_AXIS_MISMATCH` |
| **6** | **Bottom row of `flex-wrap` chips becomes unclickable at `390px`/`640px`** | `ui_layout.vyn` applied global `items-center` `cross_shift = (total_wrapped_h - item_h)/2` to multi-line `flex-wrap` children, pushing lower rows out of their card onto sibling cards | Skipped global single-line alignment shift whenever `wrapped_total_h > 0` | NEVER apply single-line cross-axis centering across wrapped multi-line flex rows! Caught forever by `E_DEAD_INTERACTIVE` |
| **7** | **Phantom root scrollbar & fixed `100vh` shell scrolling on desktop** | `_ui_compute_doc_height` looped over every node `0..tree.count`, ignoring `.lm-shell { overflow: hidden }` and `#lm-content { overflow-y: auto }` | Replaced flat loop with tree walk `_ui_doc_height_rec` that stops descending at `display: none`, `overflow: hidden`, and `overflow-y: auto` | Caught forever by `E_PHANTOM_ROOT_SCROLL` |
| **8** | **SVG donut gauges have geometric holes/notches in Direct2D 1.1** | `_p2d_build_svg_stroke_pg` drew stroke quads CCW while end-cap octagons were CW -> `D2D1_FILL_MODE_WINDING` cancelled overlapping areas to 0! | Flipped stroke quad winding to CW to match octagon caps in both `_p2d_build_svg_stroke_pg` and `_p2d_build_svg_multi_pg` | All sub-figures merged into one `D2D1_FILL_MODE_WINDING` `PathGeometry` MUST share identical CW winding |
| **9** | **`flex-col` puts `<span>` children side-by-side; `inline-flex` badges stretch to 100% width** | `display: inline-flex` was missing in `css.vyn`; `has_inline_flow` triggered on `flex-col` containers; `w-fit` didn't clamp single-line height | Added `inline-flex`/`inline-grid` + `width: fit-content` (`-3`); restricted `has_inline_flow` to `display == 0` (`block`); added `shrink-0` to donuts/avatars | Use `lumina_donut_chart_svg` (`shrink-0`) + `flex-1` fluid sibling inside wide `lumina_row`s |
| **10** | **Theme hot-swap leaves cards stuck in old theme color for 1–2 frames** | `lumina_set_theme` set `trans_count = 0` without `buf_truncate(trans_entries, 0)` | Added `photon_d2d_reset_transitions(mut app.d2d)` (`trans_count = 0` + `buf_truncate`) | Always reset transition buffers on instant theme switches |
| **11** | **Toast notifications cover the `28px` statusbar at bottom-right** | `.lm-toast-stack` used `bottom: 16px` directly on top of `.lm-statusbar` (`28px`) | Raised `.lm-toast-stack` to `bottom: 42px; right: 16px;` | Caught forever by `E_OVERLAY_STATUSBAR_CLASH` |
| **12** | **Clicking switch/checkbox text doesn't toggle; clicking icon inside `disabled` button still fires** | Switches/checkboxes wrapped in `<div>` instead of `<label>`; `disabled` only checked leaf `node_idx` | Switched to W3C `<label>` + HTML5 label-to-input click forwarding & ancestor `disabled` guard in `ui_dispatch_click_node` | Use `<label>` wrappers for checkbox/radio/switch controls |
| **13** | **Badges (`v4.0`, `Live`, `3`), `Ctrl K` kbd, avatars (`AI`) & donut `%` appear shifted left by 4–10px; donut arcs look polygonal** | Pills lacked `display:inline-flex;align-items:center;justify-content:center;text-align:center;`; inline spans had `+16..+20px` right bloat drawn left-aligned; SVG arcs capped at 24 segments (`15°` flats) | Enabled hardware DirectWrite `ha=2`/`va=2` centering for single-line flex pills, `w-full text-center` on avatar/donut labels, tightened centered pill padding, upgraded SVG arcs/circles to 64 segments & `viewBox="0 0 200 200"` with sleek `stroke-width="13"` | ALWAYS put `text-align:center` + `display:inline-flex;align-items:center;justify-content:center;` on badges/kbds/avatars/pills and `white-space:nowrap` on chips! |

---

## 9. Lumina UI Doctor: 7 Viewports × 20 Automated Defect Detectors

**Lumina UI Doctor** (`std/ui_audit.vyn` + `std/lumina.vyn`) is a built-in, zero-window, sub-10ms headless verification engine designed specifically so **neither humans nor AI agents can ever ship a broken, clipped, low-contrast, stunted, or unclickable UI again**.

### 9.1 One-Line Usage in Tests & CI

```vyn
// 1. Strict pass/fail gate (returns true ONLY when 0 critical & 0 error across all 7 viewports 390..1920px!)
if not lumina_ui_doctor_assert(mut app) {
    println(lumina_ui_doctor_markdown(mut app))
    return 1
}

// 2. Detailed report object (for custom score thresholds / telemetry)
rep := lumina_ui_doctor(mut app)
println(ui_audit_report_json(rep)) // Machine-readable RFC-8259 JSON for AI agents
ui_audit_report_free(move rep)
```

### 9.2 The 7 Swept Canonical Viewports
1. `390 × 844` — Mobile Portrait
2. `640 × 720` — Compact / Split Window
3. `768 × 1024` — Tablet Portrait
4. `1024 × 700` — Small Laptop
5. `1280 × 800` — Standard Desktop
6. `1600 × 900` — Wide Desktop
7. `1920 × 1080` — Full HD Maximized

### 9.3 All 20 Automated Defect Detectors

| ID | Code | Severity | What It Automatically Catches |
|---:|---|---|---|
| 1 | `E_OVERFLOW_X` | Error | Element overflows viewport horizontally (`bx + bw > vp_w`) |
| 2 | `E_PARENT_CLIP` | Error | Child overflows non-scrollable parent horizontally or clipped vertically |
| 3 | `E_OVERLAP` | Error | In-flow sibling elements collide by `>= 15%` area |
| 4 | `E_TEXT_CLIP` | Error | Single-line button/text overflows its inner box width |
| 5 | `E_TEXT_HEIGHT_CLIP` | Error | Multi-line text clipped vertically inside fixed-height `overflow: hidden` box |
| 6 | `E_COLLAPSED` | Error | Visible content node collapsed to `0px` width or height |
| 7 | `E_OFFSCREEN` | Error | Element rendered completely outside viewport |
| 8 | `E_INVISIBLE_TEXT` | Critical | Text alpha = 0 or blends into background (`contrast < 1.15:1`) |
| 9 | `E_LOW_CONTRAST` | Error/Crit | Fails WCAG 2.1 AA (`< 4.5:1` normal text, `< 3.0:1` large/bold text) |
| 10 | `E_BROKEN_UTF8` | Critical | Corrupted UTF-8 / `U+FFFD` replacement sequences |
| 11 | `W_VN_DIACRITIC_CLIP` | Warning | Vietnamese diacritics (`ă/â/đ/ê/ô/ơ/ư`, combining marks) risk vertical clipping |
| 12 | `W_SMALL_TARGET` | Warning | Clickable control smaller than `24×22px` |
| 13 | `W_TINY_FONT` | Warning | Text smaller than `10px` |
| 14 | `W_CRUSHED_CARD` | Warning | Card squeezed into narrow unreadable vertical tower (`< 115px` wide, `> 3×` taller) |
| 15 | `W_A11Y_LABEL` | Warning | Interactive control missing visible text, placeholder, or `aria-label` |
| **16** | **`E_FULLWIDTH_STUNTED`** | **Error** | **`w-full` / `width:100%` `<input type="range">`, `<select>`, or `<svg>` chart stunted to `< 75%` of parent width** |
| **17** | **`E_DEAD_INTERACTIVE`** | **Error** | **Visible enabled clickable control cannot be hit-tested at its center `(cx, cy)` (e.g. covered by overflow/wrapped sibling/overlay!)** |
| **18** | **`E_PHANTOM_ROOT_SCROLL`** | **Error** | **Fixed `100vh; overflow: hidden;` app shell still produces `doc_height > vp_h + 4` (phantom root scrollbar)** |
| **19** | **`E_OVERLAY_STATUSBAR_CLASH`** | **Error** | **Non-empty fixed toast/overlay collides with bottom-pinned `<footer>`/`.lm-statusbar`** |
| **20** | **`W_CHART_AXIS_MISMATCH`** | **Error** | **Chart `<svg>` width diverges `> 25%` from its sibling X-axis label row** |
| **21** | **`E_DUPLICATE_ID`** | **Error** | **Two visible DOM nodes share the same `id` (breaks `dom_find_by_id` & `lumina_set_html`)** |
| **22** | **`E_BAD_EVENT_HANDLER`** | **Error** | **Invalid `onclick`/`onchange`/`oninput` handler (unbalanced quotes, missing `vyn.invoke`, or undefined JS fn)** |
| **23** | **`W_UNWIRED_INTERACTIVE`** | **Warning** | **Visible non-disabled clickable button/nav/chip/action-card has no action handler** |
| **24** | **`W_UNKNOWN_ICON`** | **Warning** | **Unrecognized Lucide icon name (renders as fallback empty circle instead of vector icon)** |

### 9.4 Mandatory E2E Mouse-Coordinate Click Testing Pattern (For Multi-Tab / Dynamic Apps)

Never test dynamic clicks by calling your event handler directly — **always simulate real mouse coordinates through `ui_dispatch_click` AFTER `lumina_set_html`!**

```vyn
// Flush layout, read real box center, click via real hit-test + bubbling + JS invoke:
_ := ui_flush_layout(mut app.ui)
nid := dom_find_by_id(app.ui.tree, "nav-analytics")
cx := layout_get_x(app.ui.layout, nid) + layout_get_w(app.ui.layout, nid) / 2
cy := layout_get_y(app.ui.layout, nid) + layout_get_h(app.ui.layout, nid) / 2
_ := ui_dispatch_click(mut app.ui, cx, cy)
ev := lumina_poll_event(mut app)
assert(ev.has_event and str_eq(ev.cmd, "tab") and str_eq(ev.arg, "1"))

// Apply lumina_set_html, THEN click BACK to "nav-dash" and forward to "nav-ai" & "nav-settings"!
// This guarantees onclick handlers, arena slot reuse, placeholders, and hit-testing survive!
```

---

## 10. Security Contract (CWE-79, CWE-400, CWE-672)

1. **Two Strict Trust Domains:**
   - **Untrusted JS VM (`el.innerHTML`, `document_set_inner_html`, `dom_parse_fragment_into` default `allow_trusted_events = false`):**
     - Strips `<script>`, `<style>`, `srcdoc`, **ALL `on*` attributes** (including `onclick`, `onchange`, `onerror`, `onload`, `onmouseover`), unsafe URIs (`javascript:`, `vbscript:`, `data:text/html`), and unsafe CSS (`expression()`, `@import`, `behavior:`, `url(javascript:...)`).
     - Hard-capped at **64 KB** fragment size and **32,768** DOM nodes (CWE-400).
   - **Trusted Vyn Host (`lumina_set_html`, `lumina_append_html` -> `allow_trusted_events = true`):**
     - Preserves **ONLY** the 5 explicit interactive UI handlers (`onclick`, `onchange`, `oninput`, `onsubmit`, `onenter`) so host-built buttons/tabs/sliders/search inputs remain interactive.
     - **STILL strips** `<script>`, `<style>`, `srcdoc`, `onerror`, `onload`, `onmouseover`, `onfocus`, unsafe URIs, and unsafe CSS!
     - Never interpolate raw untrusted user strings directly into raw HTML tags — ALWAYS pass user strings through `lumina_*` builders (which call `lumina_escape`) or call `lumina_escape(user_str)` explicitly!
2. **Attribute & Recycled-Slot Isolation (CWE-672):**
   - `_dom_detach_subtree` tombstones both `tree.attrs` AND `tree.placeholders` so a recycled DOM slot can NEVER inherit a previous node's `data-*` attribute or `__type:range`/`__type:checkbox` type tag.
   - `dom_set_attr` blocks `srcdoc`, whitespace-padded ` onclick`, and unsafe URI attributes.
3. **File & Resource Caps (CWE-400):**
   - `lumina_from_file` rejects HTML files `> 16 MB`; `dom_parse_fragment_into` caps trusted views at `512 KB`, untrusted at `64 KB`; DOM nodes capped at `32,768`; attributes compacted & capped at `16,384`.

---

## 11. Extreme Performance Playbook (0% Idle CPU, <3 ms GPU, <40 MB RAM)

1. **Always use `lumina_step(mut app, true)`** (`wait_idle = true`) in GUI loops — sleeps at `0.00%` CPU on `MsgWaitForMultipleObjectsEx` whenever no input, timer, smooth scroll, or animation is active, and automatically wakes at exact VSync cadence (`120 FPS` default, configurable via `lumina_set_fps`) during motion.
2. **Use `lumina_set_text` for text-only updates** (status bars, counters, slider values) — skips full StyleCache rebuild (`~5-10×` faster than `lumina_set_html`).
3. **Use `lumina_stream_append` for AI token streaming & live logs** — O(chunk) in-place tail append with automatic rolling `256 KB` cap, anti-freeze `8 ms` OS event pump, and smart stick-to-bottom autoscroll.
4. **Use `lumina_virtual_table` for large tables (> 100 rows)** — renders O(visible) DOM nodes regardless of whether the dataset has 10,000 or 1,000,000 rows.
5. **Leverage the 64-entry GPU SVG PathGeometry cache** — reuse `lumina_icon("...")` names with consistent sizes (`14px`, `16px`, `20px`) so icons hit the compiled Direct2D cache in `< 2 µs` with 0 tessellation.
6. **Precompile static dashboards into `.axwb` AOT bundles** (`ui_aot_compile_bundle` + `lumina_from_bundle`) for instant sub-millisecond cold hydration.

---

## 12. Mandatory Pre-Ship Verification Checklist (Humans & AI Agents)

Before committing **any** change to `std/lumina.vyn`, `std/ui*.vyn`, `std/html.vyn`, `std/css.vyn`, `std/gui.vyn`, or any Lumina app:

- [ ] **Gate 1 — Static Safety Check:** `bin\vync.exe check path\to\app.vyn` exits `0` (Perceus 0-GC, Taint `E0502`, Unsafe `E0503`, `@no_alloc` clean).
- [ ] **Gate 2 — Lumina UI Doctor (7 Viewports × 24 Detectors):** `lumina_verify_dual_theme(mut app, true)` & `lumina_verify_contract(mut app, ids, cmds, true, texts)` return `true` (`0 critical, 0 error`, score `100/100`) on **EVERY tab/view** and **BOTH Dark & Light themes** (all 12 themes `0..11` self-calibrate `--lm-*-ink` for >= 5.0:1 WCAG AA)!
- [ ] **Gate 3 — E2E Mouse-Coordinate Click Loop:** Simulate clicking EVERY interactive tab/button/toast/switch/slider via `lumina_verify_click` / `ui_dispatch_click(mut app.ui, cx, cy)` **AFTER** `lumina_set_html` replacements — verify you can switch forward AND back repeatedly (`0 -> 1 -> 2 -> 3 -> 0`).
- [ ] **Gate 4 — Security Boundary Check:** Verify JS VM `el.innerHTML` still strips `onclick`/`onerror`/`<script>` and trusted `lumina_set_html` still strips `onmouseover`/`onerror`/`<script>`/`javascript:`.
- [ ] **Gate 5 — Real Visual Inspection:** Capture rendered screenshots at **BOTH `1280×800` AND `1920×1080`** (testing wide-screen charts, sparklines, sliders, chat bubbles, donuts, callouts, toasts, and statusbar!) and inspect them visually.
- [ ] **Gate 6 — Full UI Regression Suite:** Run all `tests\pass\*ui*.vyn` suites — **100% PASS (44/44)** with zero performance regression.

```powershell
# Quick one-liner to run ALL 44 UI regression suites on Windows:
Get-ChildItem tests\pass\*ui*.vyn | Sort-Object Name | ForEach-Object {
    .\bin\vync.exe test $_.FullName
    if ($LASTEXITCODE -ne 0) { throw "FAILED: $($_.Name)" }
}
```
