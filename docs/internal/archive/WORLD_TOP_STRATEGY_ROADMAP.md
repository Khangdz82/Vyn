# Vyn Global Dominance Strategy & Engineering Roadmap (v1.2 -> v2.0)

> **Mục tiêu:** Đưa **Vyn (`.vyn`)** từ một dự án compiler tự chủ cực kỳ ấn tượng trở thành **ngôn ngữ lập trình top thế giới** — đạt hiệu ứng *"nhìn vào GitHub repo 30 giây là Star + cài đặt dùng thử ngay"* và vượt qua bài kiểm tra khắc nghiệt nhất của cộng đồng kỹ sư hệ thống (Hacker News, Rust/Zig/Go/Python devs, AI Engineers).
>
> **Cơ sở dữ liệu:** Báo cáo này được lập từ kiểm toán mã nguồn trực tiếp toàn bộ repository (`compiler/` 43,200 dòng, `std/` 143 modules / 81,008 dòng, `tests/`, `examples/`, `playground/`, `install.*`, `git` history & các nhánh song song) kết hợp phân tích quy luật bùng nổ của **Zig, Rust, Bun, Gleam, Mojo, Typst**.

---

## 1. Kiểm Toán Thực Chiến (Evidence-Based Audit)

### 1.1. Lợi Thế Cạnh Tranh Độc Quyền Của Vyn (Real Moat — Rất Ít Ngôn Ngữ Có Được)

| Tài sản cốt lõi | Bằng chứng trong Repo | Tại sao đây là "vũ khí hạt nhân"? |
| :--- | :--- | :--- |
| **100% Self-Hosted, Zero-LLVM, Single-Binary Compiler** | [`compiler/`](../../../compiler/) (`19` file, `43,200` dòng `.vyn` -> `2.6 MB` binary), 3-stage deterministic bootstrap, cold build **~17 ms** | Nhanh gấp **30–50x Rust** và **19x Go**, không phụ thuộc LLVM/Clang/GCC/MSVC/link.exe. Giải quyết nỗi đau lớn nhất của Rust/C++: *compile time & toolchain bloat*. |
| **Perceus 0-GC + Second-Class Reference (`&T`)** | [`compiler/sema/driver.vyn`](../../../compiler/sema/driver.vyn) | Hiệu năng không GC pause như Rust/C++, nhưng cú pháp Pythonic sạch sẽ, không có "địa ngục lifetime `'a`". |
| **Compile-Time Security + Capability System** | `E0501` (`RootCap`/`FsCap`/`NetCap`), `E0502` (`tainted[str]`), `E0503` (`unsafe`), `--shield`, [`std/sec_test.vyn`](../../../std/sec_test.vyn) | Không có ngôn ngữ phổ biến nào tích hợp sẵn **Taint Analysis + Capability Security + Greybox Fuzzer/SARIF** ở tầng compiler/stdlib. |
| **AI-Agent-Native Language Đầu Tiên Trên Thế Giới** | `vync mcp` (`19` MCP tools trong [`compiler/tooling/pkg_mcp.vyn`](../../../compiler/tooling/pkg_mcp.vyn)), `vync check --json` (`<1 ms`), [`VYN_LLM_SPEC.md`](../../../VYN_LLM_SPEC.md) | Năm 2026, AI Agents viết phần lớn code. Vyn là ngôn ngữ DUY NHẤT có MCP server & structured JSON feedback tích hợp thẳng trong binary compiler. |
| **Zero-Chromium Native Desktop UI (`Photon-Core`)** | [`std/photon.vyn`](../../../std/photon.vyn), [`std/ui.vyn`](../../../std/ui.vyn), [`std/gui.vyn`](../../../std/gui.vyn) (`<12 MB` RAM Direct2D HTML/CSS/Tailwind/JS) | Đánh thẳng vào nỗi đau Electron (`300–600 MB` RAM) và Tauri (phụ thuộc WebView OS không đồng nhất). |

### 1.2. 10 "Điểm Chết" Đang Chặn Vyn Lên Top Thế Giới (Đã Xác Minh Bằng Mã Nguồn)

Khi một senior engineer từ cộng đồng Rust/Zig/Go/HN mở repo hôm nay, họ mất **chưa tới 2 phút** để thấy 10 lỗ hổng sau — và đó là lý do họ sẽ *chưa* bấm Star hay cài thử ngay:

| # | Lỗ hổng chí mạng | Bằng chứng cụ thể trong Repo | Tác động thực tế |
| :-: | :--- | :--- | :--- |
| **1** | **Tên Repo & Version Drift gây mất uy tín tức thì** | Remote là `github.com/Khangdz82/my_languague.git` (sai chính tả `languague` + tiền tố `my_`). Version bị loạn: `README`/`vyn.toml` = `v1.2.0`, `install.sh`/`install.ps1` = `v1.0.0`, `vyn.lock` = `v1.1.1`, `examples/hello.vyn` = `v6.0`, `vync lsp`/`repl` in **`v8.0.0`**. | Tạo cảm giác dự án cá nhân chắp vá / AI-generated hype, mất điểm tin cậy ngay 30 giây đầu. |
| **2** | **Benchmark README không thể tái lập & dễ bị HN "xé xác"** | [`README.md`](../README.md) tuyên bố `fib38` nhanh gấp `9.45x Rust -O3` (`11ms vs 96ms`), `alloc4k` gấp `10x` (`1ms vs 10ms`), `gemm512` gấp `5x` — nhưng **source code của `fib38`/`alloc4k`/`divmod50M`/`streq5M` không tồn tại trong repo**. Ngoài ra trong `examples/bench_hard/vyn_hard.vyn`, Vyn dùng `unsafe { ptr_read_f64 }` trong khi `rust_hard.rs` dùng safe `Vec<f64>`. | Trên Hacker News / `r/ProgrammingLanguages`, 1 bảng benchmark thiếu source hoặc không công bằng sẽ phá hủy uy tín của **toàn bộ** dự án dù compiler thực sự rất giỏi. |
| **3** | **Không thể cài trong 1 dòng lệnh + Commit binary vào Git** | `install.sh` / `install.ps1` chỉ copy `./bin/vync` cục bộ (không tải từ GitHub Releases). `bin/vync*` (`6.7 MB` binary) commit thẳng vào git. Chưa có Homebrew / Scoop / Winget / Nix / Docker. `master` chưa có CI `.github/workflows` (nhánh `setup_branch_protection_rules` mới test đúng 1 file trên Ubuntu). | Developer không muốn `git clone` 50MB + chạy binary chưa có chữ ký / không qua CI build minh bạch. |
| **4** | **LSP là stub tĩnh & KHÔNG có VS Code / Tree-sitter** | [`compiler/tooling/pkg_mcp.vyn:1475-1550`](../../../compiler/tooling/pkg_mcp.vyn) chỉ trả **15 completion hardcode**, `hover` trả **cùng 1 đoạn marketing cố định cho mọi vị trí**, `definitionProvider: false`, không có `publishDiagnostics`. Không có `vscode-vyn`, không có `tree-sitter-vyn` (GitHub không highlight nổi file `.vyn`). | **Dealbreaker #1:** Không có syntax highlight + autocomplete thật + goto-def -> dev rời đi sau 5 phút. |
| **5** | **Thiếu 5 trụ cột cú pháp hiện đại bắt buộc** | Xác minh trong [`compiler/frontend/parse/parser.vyn`](../../../compiler/frontend/parse/parser.vyn): **`enum` / Tagged Union = 0 dòng**, **`match` = 0 dòng**, **Closure/Lambda = 0 dòng**, **`defer` = 0 dòng**, **`pub`/visibility = 0 dòng**, không có literal `[1,2,3]` / `{"a":1}` gắn `Vec[T]`/`Map[K,V]`, dừng ở lỗi compile đầu tiên. | Dev từ Rust/Zig/Go/Swift/TS sẽ thấy viết logic nghiệp vụ thực tế bị gò bó như C nâng cấp. |
| **6** | **Package Manager (`vynpm`) chưa giải quyết được dependency** | [`compiler/tooling/pkg_mcp.vyn:268-340`](../../../compiler/tooling/pkg_mcp.vyn) mới có `vync init` và hash file local vào `vyn.lock`. Chưa có `vync add`, chưa tải được package từ Git/Registry, chưa có SemVer solver. | Không chia sẻ & tái sử dụng thư viện cộng đồng được -> không thể hình thành hệ sinh thái. |
| **7** | **Không có Debug Symbols (DWARF/PDB) & REPL mất trạng thái** | `0` DWARF / `0` CodeView-PDB trong `codegen_x86_64.vyn` & `codegen_arm64_rv64.vyn`. `vync repl` (`pkg_mcp.vyn:1558`) biên dịch từng dòng trong file tạm độc lập -> biến khai báo ở dòng 1 biến mất ở dòng 2. | Không đặt được breakpoint trong VS Code/LLDB/GDB -> bị gắn mác "toy language". |
| **8** | **Chênh lệch sâu giữa Windows x64 và ARM64/macOS/Linux** | `codegen_x86_64.vyn` = **`11,394` dòng**, trong khi `codegen_arm64_rv64.vyn` = **`1,279` dòng** (nhỏ hơn ~9 lần). Codegen x64 còn dùng nhiều stack-slot (`rbp`) thay vì SSA + register allocator tổng quát (giải thích khoảng cách ở `B4/B5/B6/B9` trong `BENCHMARK_REPORT.md`). | Hơn 50% dev trên thế giới dùng **Apple Silicon (macOS ARM64)** và **Linux**. Nếu không parity 100% + CI 3 OS xanh toàn bộ test, sẽ mất nửa thị trường. |
| **9** | **Stdlib phình to & trùng lặp (`143` modules trong `std/`)** | Trùng chức năng dày đặc: `net` vs `socket`; `http` vs `requests` vs `fetch` vs `web`; `os` vs `sys` vs `fs` vs `shutil`; `vec` vs `ds` vs `collections`; `json` vs `json_dom`; `log` vs `logging`; `compress` vs `zlib`; `linalg` vs `numpy` vs `ai_math`; `ml` vs `sklearn` vs `torch` vs `ai_nn`; cả `semiconductor.vyn`, `iot.vyn`, `game3d.vyn` nằm chung trong `std/`. | Dev không biết phải import module nào, không thể cam kết ổn định API (`SemVer`), gây cảm giác "rộng nhưng loãng". |
| **10** | **Playground dùng mini-compiler JS riêng & Thiếu "Killer Flagship App"** | [`playground/index.html`](../../../playground/index.html) viết 1 mini-compiler bằng JS (`compileVynToWasm`) khác hoàn toàn `vync` thật. Chưa có 2–3 ứng dụng flagship mã nguồn mở nổi tiếng viết bằng Vyn (như Ghostty/TigerBeetle của Zig hay ripgrep/ruff của Rust). | Thiếu bằng chứng "người thật việc thật" để người xem tin rằng Vyn làm được sản phẩm production. |

---

## 2. Định Vị Chiến Lược: Từ "Ngôn Ngữ Làm Mọi Thứ" Thành "2 Mũi Nhọn Không Thể Chối Từ"

Lịch sử các ngôn ngữ bùng nổ (Zig, Rust, Go, Bun, Mojo, Gleam, Typst) chứng minh quy luật sắt:
> **Không ngôn ngữ nào lên top thế giới bằng cách tuyên bố thay thế 10 ngành cùng lúc.** Ngôn ngữ bùng nổ khi thống trị tuyệt đối **1–2 "Killer Wedge" (mũi nhọn sắc bén)** mà mọi lựa chọn hiện tại đều gây đau đớn, rồi mới mở rộng sang các lĩnh vực khác.

### Đề xuất định vị cốt lõi (1-Sentence Hook cho Hero README):
> **"Vyn — Native systems speed in Pythonic syntax: 17 ms zero-LLVM builds, Perceus 0-GC safety, capability-sandboxed packages, and the world's first AI-agent-native compiler (`vync mcp`)."**

### 2 Mũi Nhọn Chủ Lực (Killer Wedges) để kéo triệu người chú ý:

1. **Wedge #1 — "The Fastest Native Language for Humans & AI Agents" (Python Ergonomics + Zero-Wait Native + Compile-Time Security):**
   - **Nỗi đau thị trường:** Python quá chậm & khó đóng gói single-binary; Rust/C++ biên dịch chậm, khó học lifetime, AI agent hay vướng borrow-checker loop; Go có GC pause và không kiểm soát bộ nhớ/SIMD sâu.
   - **Giải pháp Vyn:** Viết sạch như Python, compile native 17 ms (nhanh gấp 30x Rust), 0-GC Perceus, chặn SQLi/CMDi/UAF ngay lúc compile (`E0501–E0503`), AI agent cắm trực tiếp vào `vync mcp` để verify + auto-fix trong `<1 ms`.
   - **Cầu nối xâm nhập không ma sát:** `vync build --py-ext` (tương tự PyO3/Maturin giúp Rust chiếm lĩnh hệ sinh thái Python với `ruff`, `polars`, `uv` — nhưng bằng cú pháp Pythonic và build 17 ms!).

2. **Wedge #2 — "Zero-Electron Native Desktop & Single-Binary Cross-Compilation" (`Photon-Core` + 11 Targets):**
   - **Nỗi đau thị trường:** App desktop HTML/Tailwind (Electron) ngốn `400 MB` RAM và nặng `150 MB` cài đặt; cross-compile C/Rust sang Linux/macOS/Windows/WASM cực kỳ phiền toái với sysroot/SDK.
   - **Giải pháp Vyn:** Từ **1 file compiler `2.6 MB` duy nhất**, cross-compile ra Windows/Linux/macOS/WASM mà không cần cài thêm SDK; viết app Desktop bằng HTML + Tailwind + Vyn chạy Native `<12 MB` RAM, khởi động `<50 ms`.

---

## 3. Kiến Trúc 6 Trụ Cột Phát Triển Lên Top Thế Giới

```mermaid
flowchart TD
    P1["Pillar 1: Trust, Brand & CI\n(Repo rename, 1-line install,\nFair benchmarks, 3-OS CI)"]
    P2["Pillar 2: Language v2.0\n(enum/match, closures, defer,\npub, Vec/Map literals, multi-error)"]
    P3["Pillar 3: World-Class DX\n(Real LSP, VS Code, Tree-sitter,\nDWARF/PDB Debugger, Stateful REPL)"]
    P4["Pillar 4: Compiler Core v2.0\n(True SSA + RegAlloc, ARM64/macOS\n100% Parity, Self-Hosted vync.wasm)"]
    P5["Pillar 5: Core Std + vynpm v2\n(28-mod Stable Std, Official Packages,\nCapability-Sandboxed Registry)"]
    P6["Pillar 6: Killer Flagships & Launch\n(Photon App <12MB, Python Ext Bridge,\nLive Godbolt Playground, Show HN)"]

    P1 --> P2
    P1 --> P3
    P2 --> P3
    P2 --> P4
    P4 --> P5
    P3 --> P6
    P5 --> P6
```

---

### PILLAR 1: Niềm Tin, Thương Hiệu & First-Impression 30 Giây *(Ưu tiên tuyệt đối — Làm trước mọi chiến dịch public)*

Mục tiêu: **Không một kỹ sư nào có thể chê tính chuyên nghiệp hay nghi ngờ sự trung thực của repo.**

1. **Chuyên nghiệp hóa Brand & Repo:**
   - Tạo GitHub Organization **`vyn-lang`** -> chuyển repo từ `Khangdz82/my_languague` thành **`vyn-lang/vyn`** (kèm domain `vyn-lang.dev`).
   - **Single Source of Truth cho Version:** 1 hằng số duy nhất (`VYN_VERSION = "1.2.0"` -> `"2.0.0"`) sinh đồng bộ cho CLI, LSP, REPL, `install.sh`, `install.ps1`, `vyn.toml`, `vyn.lock`, `README.md`, `examples/hello.vyn`. Xóa toàn bộ dấu vết version lệch (`v6.0`, `v8.0.0`, `v1.0.0`, `v1.1.1`).
2. **Phân phối 1 dòng lệnh chuẩn công nghiệp (Zero-Friction Install):**
   - Gỡ file binary `bin/vync*` ra khỏi git tracking (dùng GitHub Releases tự động tạo bởi CI + bootstrap tarball tối giản cho contributor).
   - Viết lại `install.sh` và `install.ps1` để tải bản release chính thức kèm xác thực **SHA-256 checksum**:
     - Linux/macOS: `curl -fsSL https://vyn-lang.dev/install.sh | sh`
     - Windows: `irm https://vyn-lang.dev/install.ps1 | iex`
   - Đóng gói sẵn cho **Homebrew** (`brew install vyn-lang/tap/vyn`), **Scoop**, **Winget**, **Nix Flake**, **Docker** (`ghcr.io/vyn-lang/vyn`).
3. **Minh bạch tuyệt đối về Benchmark (Vượt ải Hacker News):**
   - Xóa ngay các dòng số liệu không có source code trong `README.md` (`fib38`, `alloc4k`, `divmod50M`, `streq5M`) HOẶC đưa **100% source code + script chạy 1 lệnh** vào `benchmarks/` để bất kỳ ai cũng tự chạy lại trên máy họ (`./benchmarks/run_all.sh`).
   - **Luật công bằng (Apples-to-Apples):** Không so code Vyn `unsafe ptr_read` với code Rust safe `Vec`! Tách rõ 2 hạng mục: **(a) Safe Idiomatic Code** và **(b) Low-Level / SIMD Tuning**.
   - **Công khai cả nơi Vyn THUA** (ví dụ: Rust/C++ đang nhanh hơn ở scalar hash probing hay SHA-256 do chưa có full SSA register allocator, kèm link issue theo dõi). Trên HN, sự trung thực kỹ thuật tạo uy tín gấp 100 lần bảng toàn số màu xanh!
4. **CI 3 Hệ Điều Hành Chạy Full Test Suite + Reproducible Bootstrap:**
   - Merge và mở rộng workflow từ nhánh `setup_branch_protection_rules`: chạy matrix `windows-latest`, `ubuntu-latest`, `macos-latest` (Apple Silicon).
   - Mỗi PR bắt buộc pass: `86/86` `tests/pass/*` + `42/42` `tests/fail_compile/*` + 3-stage deterministic bootstrap check + `safe-anything` security scan.
5. **Tái thiết kế `README.md` chuẩn Viral Open-Source:**
   - Top of fold (trong 1 màn hình đầu tiên): Logo sắc nét + 1 câu định vị + Badges xanh (CI 3-OS, Release, Live Playground, Discord, License) + **GIF/Video 10 giây** (17ms native build + Photon Desktop App `<12 MB` RAM so với Electron) + **10 dòng code Vyn đẹp nhất** + **1 lệnh cài đặt** + **Link chạy thử ngay trên trình duyệt không cần cài**.

---

### PILLAR 2: Nâng Cấp Ngôn Ngữ v2.0 (Ergonomics Khiến Dev "Nghiện" Viết Vyn)

Mục tiêu: Giữ nguyên triết lý đơn giản & Pythonic, nhưng bổ sung đủ các mảnh ghép mà mọi lập trình viên hiện đại coi là tiêu chuẩn bắt buộc.

| Tính năng v2.0 | Tác động & Thiết kế chuẩn Vyn | Khu vực mã nguồn cần chạm |
| :--- | :--- | :--- |
| **`enum` (Tagged Unions / ADTs) + Exhaustive `match`** | Thay thế mã lỗi số nguyên (`i64`) và struct flag rườm rà; compiler kiểm tra đủ nhánh (exhaustiveness) ngay lúc compile. | `tokens_ast.vyn`, `lexer.vyn`, `parser.vyn`, `sema_perceus.vyn`, `codegen_*` |
| **Closures / Lambdas (`\|x\| x * 2` hoặc `fn(x) => x * 2`)** | Bắt buộc cho callback UI/HTTP/async, iterator pipeline, comparator sort, và test suite sạch đẹp. Captures tuân thủ thẳng Perceus ownership (0-GC). | `parser.vyn`, `sema_perceus.vyn`, `codegen_calls.vyn` |
| **`defer` Statement** | Tự động giải phóng tài nguyên (file, socket, lock, buffer) khi thoát scope/early return — giải quyết ngay nỗi đau phải nhớ gọi `buf_free(move b)` ở mọi nhánh `if/return`. | `lexer.vyn`, `parser.vyn`, `sema_perceus.vyn`, `ir_opt.vyn` |
| **Module Visibility (`pub` / private mặc định)** | Encapsulation thật sự cho thư viện & package lớn; tránh ô nhiễm namespace toàn cục. | `lexer.vyn`, `parser.vyn`, `main.vyn`, `sema_perceus.vyn` |
| **First-Class Collection Literals & Iterators** | Hỗ trợ cú pháp ngắn gọn `[1, 2, 3]` -> `Vec[i64]`, `{"a": 1}` -> `Map[str, i64]`, `for item in items` qua `Iterable` interface, thay vì ép dev gọi `ibuf_new` / `smap_set` kiểu C. | `parser.vyn`, `generics.vyn`, `std/collections.vyn` |
| **Error Propagation `?` & Multi-Error Recovery** | Giữ `or return`/`or val`, bổ sung `?` ngắn gọn cho chain call dài; sửa parser & sema tiếp tục gom **tối đa 20 lỗi / lần compile** thay vì dừng ngay lỗi đầu tiên + gợi ý `"did you mean 'foo'?"` (Levenshtein). | `parser.vyn`, `sema_perceus.vyn`, `diagnostics.vyn` |
| **Trait / Interface Generics Bounded (`fn sort[T: Ord]`)** | Cho phép viết thư viện generic thực sự sạch sẽ (`Vec[T]`, `HashMap[K: Hash + Eq, V]`, `Serializer`). | `generics.vyn`, `sema_perceus.vyn` |

---

### PILLAR 3: Hệ Sinh Thái IDE, LSP, Debugger & REPL Đẳng Cấp Công Nghiệp

> *Thực tế từ cộng đồng: "Ngôn ngữ lập trình là 10% cú pháp/compiler và 90% trải nghiệm tooling hàng ngày."*

1. **Real Semantic `vync lsp` (Xóa bỏ hoàn toàn stub tĩnh trong `compiler/tooling/pkg_mcp.vyn`):**
   - Kết nối trực tiếp vào pipeline `lexer -> parser -> sema_perceus` của compiler (chạy in-memory `< 5 ms` mỗi keystroke nhờ kiến trúc siêu nhẹ sẵn có!).
   - Hỗ trợ đầy đủ 8 năng lực cốt lõi:
     1. `textDocument/publishDiagnostics` (gạch đỏ live khi gõ, hiển thị mã lỗi `E0101–E0604` + quick-fix).
     2. `textDocument/definition` & `textDocument/typeDefinition` (Ctrl+Click nhảy tới định nghĩa kể cả vào `std/*.vyn`).
     3. `textDocument/hover` (hiện kiểu suy luận thật, signature hàm, doc-comment `///`, và trạng thái Perceus/unsafe).
     4. `textDocument/completion` (context-aware: field sau `.`, symbol sau `std::`, biến cục bộ, hàm trong scope).
     5. `textDocument/references` & `textDocument/rename` (refactor an toàn toàn workspace).
     6. `textDocument/inlayHint` (hiện kiểu ẩn cho `x := ...` và tên tham số).
     7. `textDocument/semanticTokens` + `textDocument/codeAction` (auto-import `use std::...`, thêm `mut`, bọc `unsafe`).
2. **`tree-sitter-vyn` (1 mũi tên trúng 5 đích):**
   - Xây dựng repo riêng `vyn-lang/tree-sitter-vyn` -> đăng ký **GitHub Linguist** để mọi file `.vyn` trên GitHub tự có syntax highlighting đẹp; đồng thời tự động hỗ trợ **Neovim, Zed, Helix, Emacs, GitHub Code Search**.
3. **Official VS Code / Cursor / Antigravity Extension (`vyn-lang.vscode-vyn`):**
   - Xuất bản lên cả **VS Code Marketplace** và **OpenVSX** (cho Cursor, Windsurf, Antigravity, VSCodium).
   - Tích hợp: TextMate/Tree-sitter highlight, tự quản lý `vync lsp`, nút bấm **Run / Debug `@test`** ngay trên lề editor, tích hợp 1-click cấu hình `vync mcp` cho AI coding agents.
4. **Native Debug Info (DWARF v5 + CodeView/PDB) + DAP:**
   - Phát sinh bảng ánh xạ dòng nguồn + biến cục bộ (`.debug_info`/`.debug_line` cho ELF/Mach-O, CodeView/PDB cho PE32+ Windows).
   - Kết quả: Lập trình viên đặt breakpoint, Step Over/Into, xem Call Stack & Watch biến trực tiếp trong **VS Code, LLDB, GDB, WinDbg**!
5. **Stateful `vync repl` + AST `vync fmt` + `vync doc` + `vync lint`:**
   - `vync repl`: Giữ trạng thái khai báo biến/hàm/struct xuyên suốt phiên tương tác (tích lũy session context + JIT/fast-compile).
   - `vync fmt`: Chuyển từ bộ căn lề theo dòng sang AST-based canonical formatter chuẩn như `gofmt`/`rustfmt`.
   - `vync doc`: Đọc doc-comment `///` sinh website tài liệu có ô tìm kiếm (kiểu `rustdoc`/`pkg.go.dev`) tự động deploy cho stdlib và mọi package.

---

### PILLAR 4: Kiến Trúc Compiler Core v2.0 — SSA, Register Allocator, 3-OS Parity & Self-Hosted `vync.wasm`

1. **Nâng cấp `VynIR` (`compiler/middle/vynir_opt.vyn`) thành True CFG + SSA + Linear-Scan Register Allocator:**
   - **Vấn đề hiện tại:** `ir_opt.vyn` đang tối ưu trực tiếp trên cây AST và `codegen_x86_64.vyn` dựa nhiều vào stack slots (`rbp`), gây chậm ở code scalar phức tạp (`B4` SPSC ringbuf, `B5` SHA-256, `B6` HashMap, `B9` HTTP/JSON).
   - **Giải pháp v2.0:** Hạ tầng `AST -> Typed SSA IR (Basic Blocks + Phi/Block Params) -> Optimizations (GVN, LICM, Escape Analysis, Auto-Vec, Perceus Reuse) -> Linear-Scan Register Allocator -> Thin Target Backends (x86_64, ARM64, RV64, WASM32)`.
   - **Tác động kép:**
     - **Tốc độ:** Code *safe, idiomatic* đạt ngang ngửa `rustc -O3` / `clang -O3` trên MỌI bài test (kể cả HashMap, Crypto, Parser, HTTP) mà vẫn giữ tốc độ compile `< 30 ms`!
     - **Kiến trúc:** Codegen cho x86_64/ARM64/RV64/WASM32 giảm độ phức tạp đi 5x, loại bỏ tình trạng phải lặp lại logic AST-lowering ở 4 backend khác nhau.
2. **ARM64 (macOS Apple Silicon + Linux ARM64) Đạt 100% Parity Với x86_64:**
   - Đưa backend ARM64 từ trạng thái subset (`1,279` dòng) lên **Tier-1 Target** ngang hàng Windows x64 và Linux x64: pass 100% `tests/pass/*`, đầy đủ structs/generics/enums/closures/FFI/NEON SIMD/syscalls/TLS/HTTP.
3. **Biên Dịch Chính `vync` Thành `vync.wasm` Cho Playground Trình Duyệt (Viral Weapon!):**
   - Thay thế hoàn toàn mini-compiler viết tay bằng JS trong [`playground/index.html`](../../../playground/index.html) bằng **chính compiler `vync` thật được self-compile sang `wasm32`** (`~1.5 MB` brotli `~400 KB`)!
   - Tính năng "gây nghiện" của `play.vyn-lang.dev`:
     - Chạy 100% client-side, không cần server, compile + chạy code Vyn thật trong `<20 ms`.
     - **Nút "Inspect Assembly / VynIR / Perceus"** (giống Compiler Explorer / Godbolt): xem trực tiếp mã máy x86_64/ARM64/WASM sinh ra và nơi Perceus tự chèn reuse/free!
     - **Nút "Share Link"** (encode code vào URL hash) để dev chia sẻ snippet lên X/HN/Reddit/Discord.
4. **Incremental & Parallel Compilation (`.vyn-cache/`):**
   - Cache AST/Type/IR theo content-hash từng module -> dự án 100,000+ dòng chỉ recompile module thay đổi trong `< 10 ms`.

---

### PILLAR 5: Tinh Gọn Core `std` & Xây Dựng `vynpm` v2 — Package Manager An Toàn Nhất Thế Giới

1. **Tái cấu trúc 143 Modules `std/` Thành Kiến Trúc 2 Tầng Sắc Nét:**
   - **Tầng 1 — Stable Core `std` (~28 module chuẩn mực, 0 trùng lặp, cam kết SemVer 1.x/2.x):**
     - `core`, `collections` (hợp nhất `vec`+`ds`+`collections` -> `Vec[T]`, `Map[K,V]`, `Set[T]`, `Deque[T]`, `BitSet`), `str`, `fmt`, `algo`, `graph`, `io`, `fs` (hợp nhất `fs`+`shutil`+`glob`+`tempfile`), `path`, `env` (hợp nhất `os`+`sys`), `process` (`subprocess`), `net` (hợp nhất `net`+`socket`), `http` (hợp nhất `http`+`requests`+`fetch`+`web`+`url`+`ws`), `tls`, `sync`, `thread` (`threading`+`futures`), `time` (`time`+`datetime`), `math` (`math`+`decimal`+`rand`), `crypto` (`crypto`+`secrets`+`auth`), `json` (hợp nhất `json`+`json_dom`), `toml`, `regex`, `compress` (hợp nhất `compress`+`zlib`), `log` (hợp nhất `log`+`logging`), `ffi`, `test` (`test_kit`+`bench`), `cap`, `taint`.
     - Giữ các module cũ dưới dạng `@deprecated` re-export alias 1 chu kỳ release để không gãy code cũ.
   - **Tầng 2 — Official First-Party Packages (tách thành repo/package chính chủ cài qua `vynpm`):**
     - `vyn-photon` (Zero-Chromium Native Desktop UI: `photon`, `ui_*`, `gui`, `html`, `css`, `webview`)
     - `vyn-ai` (DataFrame, ML, GGUF, CUDA, LoRA, Autograd, FAISS, TikToken, AI Harness)
     - `vyn-db` (Postgres SCRAM, SQLite, MySQL, Redis, Embedded ACID KV, Migrations)
     - `vyn-sec` (SecTest v3: Greybox Fuzzer, SAST v2, SARIF, Mutation Testing, Dudect)
     - `vyn-mcp` (MCP SDK + Python Library Reader)
     - `vyn-game` (ECS, 2D/3D, Physics, Audio)
     - `vyn-embedded` (Kernel, Ring0/3, IoT, Semiconductor)
2. **`vynpm` v2 — Package Manager Giải Quyết Nỗi Ám Ảnh Supply-Chain Toàn Cầu:**
   - Lệnh đầy đủ: `vync init`, `vync add <pkg>`, `vync remove`, `vync update`, `vync build`, `vync publish`, `vync audit`.
   - Hỗ trợ dependency từ: Registry trung tâm (`pkg.vyn-lang.dev`), Git URL + commit pin, và local workspace path.
   - Lockfile xác thực **SHA-256 content-addressable** + PubGrub SemVer solver.
   - **KILLER FEATURE CHƯA AI LÀM ĐƯỢC Ở TẦNG COMPILE-TIME — Capability-Sandboxed Dependencies:**
     - Kết nối trực tiếp với hệ thống `E0501` (`RootCap`/`FsCap`/`NetCap`) có sẵn của Vyn!
     - Trong `vyn.toml`, mọi dependency mặc định **chỉ được phép chạy pure compute (không đọc file, không mở mạng, không gọi FFI/unsafe)** trừ khi chủ dự án cấp quyền tường minh:
       ```toml
       [dependencies]
       fast-json = { version = "1.0", caps = [] }                 # 100% pure, KHÔNG THỂ đánh cắp ~/.ssh hay gọi mạng!
       pg-driver = { version = "1.2", caps = ["net"] }            # Chỉ được mở socket mạng
       ```
     - **Tác động viral:** Sau hàng loạt thảm họa supply-chain trên npm/PyPI/Cargo, đây là tính năng khiến **CISO, doanh nghiệp và cả trang nhất Hacker News phát cuồng**!

---

### PILLAR 6: 3 Ứng Dụng Flagship "Gây Bão" & Kịch Bản Ra Mắt Top Thế Giới

Một ngôn ngữ không bao giờ thắng chỉ bằng tài liệu — nó thắng bằng **những công cụ thực tế khiến người dùng thốt lên *"cái này viết bằng gì mà nhanh/nhẹ kinh khủng vậy?!"***:

1. **Flagship #1 — `PhotonDB` (hoặc `Photon Studio`): App Desktop Quản Trị SQLite/Postgres/Redis + AI MCP Inspector:**
   - Viết 100% bằng **Vyn + HTML/Tailwind trên `Photon-Core`**.
   - **Con số gây sốc đặt ngay trên README & X/HN:** File tải về **`< 4 MB`**, RAM khi mở **`< 12 MB`** (so với DBeaver `650 MB`, TablePlus/Electron apps `350 MB`), khởi động lạnh **`< 40 ms`**.
   - Ai dùng cũng muốn xem source code -> phát hiện code UI viết bằng Tailwind + Vyn siêu gọn -> tải Vyn ngay!
2. **Flagship #2 — `vyn-py` (`vync build --py-ext`): Vũ Khí Đánh Chiếm Cộng Đồng Python/Data/AI:**
   - Cho phép lập trình viên Python viết 1 file `fast_kernel.vyn` với cú pháp giống Python 90%, chạy `vync build fast_kernel.vyn --py-ext` trong `20 ms`, rồi `import fast_kernel` trực tiếp trong Python nhanh gấp **50–300x** — KHÔNG cần học Rust/C++, KHÔNG cần cài Cargo/MSVC/CMake!
   - Đây là con đường ngắn nhất để đưa Vyn vào hàng triệu dự án production thực tế mà **không bắt ai phải rewrite cả codebase**.
3. **Flagship #3 — Demo "AI Agent + Vyn Zero-Trust Shipping in 30 Seconds":**
   - Video 30 giây: 1 AI Agent (Claude Code / Cursor / Antigravity) kết nối `vync mcp`, tạo một REST API + SQLite + JWT có lỗi SQL injection -> `vync check --json` chặn đứng ngay lập tức bằng `E0502` trong `0.8 ms` -> agent tự sửa qua `vyn_fix` -> biên dịch thành 3 binary native cho Windows, Linux, macOS trong `50 ms`!
   - Đánh trúng 100% xu hướng lớn nhất của ngành phần mềm 2026: **AI-Generated Code Needs Compile-Time Proof & Sub-Millisecond Feedback.**

---

## 4. Lộ Trình Thực Thi Theo Giai Đoạn (Sequenced Execution Plan)

| Giai đoạn | Thời lượng đề xuất | Hạng mục bàn giao (Deliverables) | Tiêu chí hoàn thành (Definition of Done) |
| :--- | :---: | :--- | :--- |
| **Phase 0: Trust & Credibility Reset** | **Tuần 1–2** | Đổi tên `vyn-lang/vyn`, đồng bộ version `1.2.0` toàn repo, gỡ binary khỏi git, làm CI 3-OS (`Win/Linux/macOS`) chạy full test, làm sạch benchmark 100% reproducible & công bằng, viết `install.sh`/`install.ps1` tải từ GitHub Releases, viết lại `README.md` + `SECURITY.md` + `CONTRIBUTING.md`. | 1 lệnh cài chạy được trên cả 3 OS; CI xanh 100%; bất kỳ dev nào clone chạy `./benchmarks/run_all.sh` ra đúng số trên README. |
| **Phase 1: Developer Love (DX + Language Core)** | **Tuần 3–6** | Implement `enum` + exhaustive `match`, `defer`, `pub`, closures/lambdas, multi-error diagnostics; xây **Real Semantic `vync lsp`** (diagnostics, goto-def, hover, completion); phát hành **`tree-sitter-vyn`** & **VS Code/OpenVSX extension**; sửa stateful `vync repl`. | Mở dự án Vyn trong VS Code/Cursor/Neovim có highlight chuẩn, gạch đỏ live, Ctrl+Click nhảy định nghĩa, hover đúng kiểu, viết code có `enum`/`match`/`defer`/lambda. |
| **Phase 2: Compiler v2.0 & Real Browser Playground** | **Tháng 2–3** | Refactor `VynIR` sang **True SSA + Linear-Scan RegAlloc**; nâng **ARM64/macOS & Linux** đạt 100% parity (pass full test suite); phát sinh **DWARF/PDB debug symbols** (breakpoint trong VS Code/LLDB); self-compile **`vync.wasm`** cho `play.vyn-lang.dev` (kèm Godbolt Assembly/IR viewer). | Đặt breakpoint debug được file `.vyn` trong VS Code; macOS M-series chạy pass 100% test; mở link Playground biên dịch Vyn thật trong 20 ms ngay trên browser. |
| **Phase 3: Stable Core `std` + Capability-Safe `vynpm` v2** | **Tháng 3–4** | Tinh gọn `std` về **~28 module cốt lõi** sạch sẽ; tách `vyn-photon`, `vyn-ai`, `vyn-db`, `vyn-sec`, `vyn-mcp` thành official packages; hoàn thiện `vynpm` v2 (`vync add/publish`, Git/Registry deps, SHA-256 lockfile, **per-package `caps = [...]` sandboxing**); hoàn thiện `vync doc`. | `vync add` cài được package từ Git/Registry; package không có quyền `caps = ["net"]` bị compiler từ chối biên dịch nếu gọi socket/HTTP. |
| **Phase 4: Flagships, Python Bridge & Global Launch** | **Tháng 5–6** | Ra mắt `vync build --py-ext` (Python native extension bridge); ra mắt **PhotonDB / Photon Studio** (`<12 MB` RAM Desktop App); hoàn thiện Website `vyn-lang.dev` (Tour of Vyn + Interactive Docs + Bench Dashboard); tổ chức chiến dịch **Show HN + GitHub Trending + X/Reddit/YouTube Deep-Dive**. | Top #1 Hacker News frontpage & GitHub Trending; `>10,000` stars ban đầu; cộng đồng bắt đầu đóng góp PR & package trên `pkg.vyn-lang.dev`. |

---

## 5. Checklist "Sống Sót & Bùng Nổ" Khi Ra Mắt Trên Hacker News / GitHub Trending

Trước ngày đăng bài *"Show HN: Vyn — A self-hosted Pythonic native language with 17ms builds, Perceus 0-GC, capability-sandboxed packages, and built-in MCP"*, bắt buộc đạt **10/10 dấu tick**:

- [ ] Tên repo sạch (`vyn-lang/vyn`), không lỗi chính tả, version đồng nhất 100% mọi nơi.
- [ ] Cài đặt thật trong **1 dòng lệnh** (`curl | sh` / `irm | iex` / `brew`) trên **Windows, Linux, macOS Apple Silicon**.
- [ ] **Live Playground** chạy compiler `vync.wasm` thật ngay trên trình duyệt — người đọc HN bấm vào chạy thử trong 5 giây mà không cần tải gì.
- [ ] **VS Code extension + `tree-sitter-vyn`** đã xuất bản và hoạt động mượt với real LSP (diagnostics + hover + goto-def).
- [ ] Có **DWARF/PDB debug info** để demo đặt breakpoint trong VS Code/LLDB.
- [ ] Mọi con số benchmark đều có **1 lệnh tái lập công khai**, so sánh **cùng độ an toàn (safe vs safe)**, và **minh bạch luôn cả chỗ Rust/C++ đang nhanh hơn**.
- [ ] Có tối thiểu **1 ứng dụng desktop/CLI flagship** ấn tượng (kèm GIF so sánh RAM/startup thật) + demo `vync build --py-ext` tăng tốc Python trong 20 ms.
- [ ] Core `std` gọn gàng (~28 module), không gây cảm giác "nhồi 143 file chồng chéo".
- [ ] Bài viết launch kể câu chuyện kỹ thuật sâu sắc (*Tại sao tự viết compiler không dùng LLVM? Perceus 0-GC giải bài toán lifetime ra sao? Capability-sandboxed packages chặn supply-chain attack như thế nào?*).
- [ ] Có `CONTRIBUTING.md`, `good first issue` rõ ràng, Discord/GitHub Discussions mở sẵn để đón làn sóng contributor đầu tiên.

---

## 6. Bước Tiếp Theo Đề Xuất Thực Thi Ngay Trên Nhánh Này

Nhánh `roadmap/vyn-world-top-strategy` hoàn toàn tách biệt với `master` và các nhánh khác. Có thể chọn thực thi ngay 1 trong 3 gói công việc có tỷ suất tác động cao nhất (High-Leverage Quick Wins):

1. **Track A — Phase 0 (Credibility & Polish Sprint):** Đồng bộ version toàn repo, nâng cấp `install.sh`/`install.ps1` hỗ trợ GitHub Releases + checksum, xây bộ benchmark công bằng 100% reproducible, viết lại `README.md` chuẩn viral + CI matrix 3 OS.
2. **Track B — Phase 1A (Real Semantic `vync lsp` + `tree-sitter-vyn` + VS Code Extension):** Thay stub LSP trong `compiler/tooling/pkg_mcp.vyn` bằng live AST diagnostics/hover/goto-def/completion + dựng bộ khung `editors/vscode-vyn` & `editors/tree-sitter-vyn`.
3. **Track C — Phase 1B (Language v2.0 Core — `enum`/`match` + `defer` + `pub`):** Nâng cấp trực tiếp frontend & backend compiler để Vyn có Algebraic Data Types, pattern matching và `defer` ngay trong tuần tới.
