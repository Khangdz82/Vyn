# TEMPORARY MERGE HANDOFF: `feat/llvm-mir-opt-suite` -> Kiến trúc Mới `compiler/mir/`

> **TỆP TẠM DÙNG CHO AGENT MERGE — XÓA HẲN TỆP NÀY NGAY SAU KHI MERGE XONG VÀ L2 GATE ĐẠT `findings=0`!**
> - Nhánh nguồn: `feat/llvm-mir-opt-suite` (worktree `C:/Users/Admin/Downloads/Languague-llvm-opt`, commit code `0369564` tách từ `master` `5a7fb9f`).
> - Mọi quy tắc dưới đây tuân thủ tuyệt đối `.agents/rules/vyn-no-break-rules.md` và `tools/strict_gate.vyn` (không nới lỏng bất kỳ gate nào).

---

## 1. Nhánh `feat/llvm-mir-opt-suite` đã làm gì?

Bổ sung **5 pass tối ưu MIR chuẩn LLVM 24** hoàn toàn bằng Pure Vyn (0 `unsafe`, độ phức tạp `O(B + I)`, giữ 100% tương đương `-O0`/`-O3`/`-O3 --shield`, 0 lỗi `--verify-ir` trên 4.077 hàm):

| Tệp trên nhánh này | Nội dung chính |
| :--- | :--- |
| `compiler/middle/mir/llvm_passes.vyn` | Module độc lập chứa 5 pass LLVM 24 (đã vá lỗi soundness BDCE dual-drop chỉ narrow bằng `mop_const_i64`): `mir_pass_llvm_instcombine`, `mir_pass_known_bits`, `mir_pass_bdce`, `mir_pass_dom_cvp`, `mir_pass_interblock_dse`. |
| `compiler/middle/mir/opt.vyn` | Thêm `mopt_run_llvm_suite` (+16 dòng), vá 3 chỗ đẩy `ibuf_push(margs, ...)` thiếu kiểm tra `< 32768` (`L1231, L1265, L1436`), và khóa `L973` (`not (not inner) -> inner`) bằng `lp_is_strict_bool(insts, inner)` để không miscompile `not (not (5 and 7))`. |
| `compiler/middle/mir/fusion_opt.vyn` | Thêm `mf_is_strict_bool` cho nhánh `not (not x) -> x` (chỉ fold khi opcode sinh chắc chắn `0`/`1`, không tin `ty_bool()` trên `mop_load_local` của `5 and 7`!). |
| `compiler/middle/mir/vectorize.vyn` | Vá 1 dòng (`L453`): thêm kiểm tra `(fl & mflag_no_trap()) != 0` trong `hdr_clean` để không bỏ qua trap chia 0 / overflow ở vòng lặp. |
| `compiler/middle/opt/vynir_opt.vyn` | Tách helper `ir_is_bool_expr` (`<=150` dòng): chỉ fold `not (not x) -> x` khi `inner` chắc chắn kiểu `bool` (chỉ `op_eq..op_gte` trả `true` trực tiếp; cả `op_and` nhận `i64` trả raw `rhs` lẫn `op_or` overload Result fallback đều đệ quy kiểm tra cả 2 vế). |
| `compiler/sema/verify/fortress.vyn`, `compiler/sema/pass_registry.vyn` | Vá `fortress.vyn`: `L832` dùng `ty_pay(ut)` (hết crash `RC=101` khi `--strict`) và `L205` yêu cầu >=2 dấu `.` cho chuỗi `eyJhbGci` (hết FP `E0837` trên `std/jwt.vyn`); nâng trần ring buffer chẩn đoán ở `pass_registry.vyn` từ `32 -> 256` để `SG44` nhìn thấy toàn bộ `E0503`/`E08xx` trên các tệp `std/` lớn. |
| `tools/strict_gate.vyn`, `tools/fuzz_gate.vyn`, `tools/vynsmith_fuzz.vyn`, `std/subprocess.vyn`, `.agents/rules/vyn-no-break-rules.md`, `.github/workflows/ci-protect.yml` | Bịt lỗ hổng bypass `SG04..SG38`, tăng cường `SG22` chống phá companion gate/SAST (`fuzz_gate`, `vynsmith_fuzz`, `alive_check`, `verify_gate`, `sec_sast*`) & `SG23` xóa `bin/*`, bổ sung `SG39..SG42` + **`SG43..SG47`** (`SG43` per-fn coverage & strict neg-oracle, `SG44` standalone `vync check --strict` 256-diag, `SG45` 4-operator mutation-kill có cache baseline, `SG46` `vynsmith_fuzz` gồm `-O3 --shield`, `SG47` `fuzz_gate` `>=2500` ca `-O2 --shield` trên URL/HTTP/JWT/Path/OpenRedirect/WS/gRPC/PB/HPACK/Redis/JSON/SQLBuilder/SCRAM); tối ưu tốc độ mạnh (batch `SG35`, song song `SG31`/`SG42`/GPU-lane/overlapped `SG32`, spin-wait `std/subprocess.vyn`, nâng self-test lên **18 nhóm**). |
| `std/sec_sast.vyn`, `std/sec_sast_flow.vyn`, `std/postgres.vyn`, `std/{webview,actor_mesh,ai_engine,auth,crypto,mysql,tls,kv_acid,fs}.vyn` | Nâng cấp SAST với `std/sec_sast_flow.vyn` (`AX-SAST-028..040`: struct thiếu destructor, nuốt lỗi I/O, CWE-427 fallback `ffi_open`, signed `cur+len<=cap` & 16× `str_split_ranges` DoS, `ffi_sym` chưa check NULL, by-value `*_close` & interior slice, auth FSM bypass & stream-guard desync, wire-length `<= 0` & NUL smuggling, DLL unmap UAF `036`, unchecked `ffi_cstr`/`ffi_wstr`/`ffi_alloc` `037`, 64→32 length truncation `038`, FFI C-string NUL smuggling `039`, thiếu `ffi_sext32` trước `< 0` `040`) + vá trọn bộ 16 lỗi ở `std/postgres.vyn`, 3 điểm CWE-427 ở `std/kv_acid.vyn`, và thêm CA-pinning ở `std/tls.vyn`. |
| `tests/pass/opt_llvm_mir_passes.vyn`, `tests/pass/sec_gate_and_mir_audit_regression.vyn`, `tests/pass/sec_postgres_protocol_audit_regression.vyn`, `tests/pass/stdlib_db_auth_negotiation.vyn`, `tests/pass/dbg_omni_v2_standards_perf.vyn`, `tools/alive_check.vyn` | Test differential 5 pass + bộ regression MIR/stdlib/SAST + bộ regression live-TCP/RFC-5802/Wire-v3/SAST-flow cho `std/postgres.vyn` & `std/sec_sast_flow.vyn` + thay tautology bằng oracle thật + mở rộng `alive_check.vyn`. |
| `tests/README.md` & `tests/pass.win-x64.lock` | Cập nhật số lượng `pass/` (`295 -> 298`) và thêm đúng 3 dòng golden hash mới (0 hash cũ bị sửa). |
| `bin/vync.exe`, `bin/vync_jit.dll`, `bin/vync-linux-x64`, `bin/vync-macos-arm64` | 4 binary rebuild tái tạo được từ 3-stage bootstrap (`SHA256(s2) == SHA256(s3)`). |

---

## 2. Quy tắc Merge & Chuẩn hóa vào Kiến trúc Mới (`refactor/unified-mir-pipeline`)

Nhánh `refactor/unified-mir-pipeline` đã dời `compiler/middle/mir/* -> compiler/mir/*`, `compiler/codegen/* -> compiler/backend/*`, và thêm opcode `mop_pair_hi() = 29` cùng intrinsic Wave 2A (`mintr_str_byte = 45` .. `mintr_sys_target_os = 61`). Khi merge `feat/llvm-mir-opt-suite`, **BẮT BUỘC làm đúng từng bước sau để không sai**:

### Bước 1 — Dời tệp & chuẩn hóa đường dẫn module (`compiler/mir/`)
1. Dời `compiler/middle/mir/llvm_passes.vyn` -> **`compiler/mir/llvm_passes.vyn`** (xóa sạch thư mục cũ `compiler/middle/` nếu git tạo lại).
2. Trong `compiler/mir/llvm_passes.vyn`:
   - Sửa dòng import: `use compiler::middle::mir::build` -> **`use compiler::mir::build`**.
   - Sửa đường dẫn trong comment đầu tệp -> `compiler/mir/llvm_passes.vyn`.
3. Trong `compiler/mir/opt.vyn`:
   - Thêm `use compiler::mir::llvm_passes` ngay sau `use compiler::mir::vectorize`.
   - Giữ nguyên helper `mopt_run_llvm_suite(blks, insts, margs, st, is_shield) -> i64` ngay trước `mir_optimize_fn`, giữ 3 chốt chặn `and ibuf_len(margs) + 2 < 32768` trước `ibuf_push(margs, ...)` trong `mir_pass_sccp_gvn_strength`, và giữ khóa `lp_is_strict_bool(insts, inner)` ở nhánh `not (not inner)` (`mopt_fold_unop`).
   - Giữ đúng vị trí gọi trong `mir_optimize_fn`: **NGAY SAU `mir_pass_fusion_suite`** và **TRƯỚC `mir_pass_copy_prop` / `mir_pass_cfg_simplify` / `mir_pass_buf_rce` / `mir_pass_licm` / `mir_pass_auto_vectorize` / `mir_pass_dce`**.
4. Port 3 bản vá soundness ngắn vào các tệp đã dời sang `compiler/mir/`:
   - `compiler/mir/fusion_opt.vyn`: thêm `mf_is_strict_bool(insts, inner)` ở nhánh `not (not x) -> x` (không dùng `ty_bool()` vì `build.vyn` gắn `ty_bool()` cho `mop_load_local` của `5 and 7` trả raw `7`!). Tương tự trong `llvm_passes.vyn` luôn giữ `lp_is_strict_bool`.
   - `compiler/mir/vectorize.vyn`: trong `hdr_clean`, thêm `or (op == mop_binop() and (fl & mflag_no_trap()) == 0)` để không vectorize vòng có lệnh binop có thể trap ở header.
   - `compiler/mir/opt/vynir_opt.vyn`: tách `ir_is_bool_expr` và chỉ fold `not (not x) -> x` khi `inner` là `nk_bool`/`nk_in_range`/`uop_not`/`op_eq..op_gte`, còn `op_and` và `op_or` bắt buộc đệ quy `ir_is_bool_expr(lhs) and ir_is_bool_expr(rhs)` (vì `5 and 7` trả `7` còn `res or default` trả `T`).
5. Cập nhật danh sách module trong `compiler/README.md` (và `docs/ARCHITECTURE.md` nếu nhánh mới liệt kê từng tệp trong `compiler/mir/`) để ghi nhận `llvm_passes`.
   *(Lưu ý: `compiler/sema/verify/fortress.vyn`, `tools/strict_gate.vyn`, `std/sec_sast.vyn`, `std/{webview,actor_mesh,ai_engine,auth,crypto,mysql,tls,kv_acid,fs}.vyn`, `.agents/rules/vyn-no-break-rules.md` đều KHÔNG xung đột với `refactor/unified-mir-pipeline`. Ngoài ra, sau khi merge, agent merge nên thêm chốt phòng thủ `f_cnt > 62` ở `compiler/mir/build.vyn` (`mir_sroa_rhs_kind`) và `cur_seg < 0 or cur_seg >= 63` ở `compiler/mir/coroutine.vyn` (`coro_analyze_cf_inline`/`coro_analyze_cf_stmt`) — 4 điểm `AX-SAST-012` được phát hiện nhưng cố tình không sửa ở nhánh này để tránh xung đột với `compiler/mir/*`.)*

### Bước 2 — Bắt buộc chuẩn hóa cho Opcode & Intrinsic mới của `refactor/unified-mir-pipeline`
1. **BẮT BUỘC xử lý `mop_pair_hi()` (`op = 29`) trong `compiler/mir/llvm_passes.vyn`:**
   - Trong `lp_bdce_backprop_op`: thêm `or op == mop_pair_hi()` vào nhánh demand `-1`:
     ```vyn
     if op == mop_unop() or op == mop_field() or op == mop_cast() or op == mop_await() or op == mop_alloc_buf() or op == mop_pair_hi() {
         lp_dem_or(dem, a, -1, vid); return
     }
     ```
   - **CẤM** thay thế operand `a`, fold thành hằng, hoặc tách `mop_pair_hi()` khỏi lệnh 2-slot ngay trước nó (đảm bảo `mop_pair_hi()` KHÔNG bao giờ được đưa vào `lp_cvp_subst_inst` hay danh sách fold của `mir_pass_known_bits`).
   - Xác nhận `mopt_count_uses` trong `compiler/mir/opt.vyn` vẫn đếm `mop_pair_hi()` (đã có sẵn ở nhánh `refactor/unified-mir-pipeline`).
2. **Nên bổ sung chuẩn hóa nhẹ cho intrinsic Wave 2A trong `compiler/mir/llvm_passes.vyn`:**
   - Trong `lp_kb_transfer_intr`:
     - Thêm `or iid == mintr_str_byte()` vào nhánh trả `0..255` (`-256`).
     - Thêm `or iid == mintr_args_count()` vào nhánh trả số không âm (`1 << 63`).
     - Thêm `if iid == mintr_str_eq() { ibuf_set(out_kb, 0, -2); return }`.
   - Trong `lp_bdce_seed_intr`: `mintr_mem_set(dst, val, n)` chỉ dùng 8 bit thấp cho `val` (`0xFF`), hoặc để mặc định `-1` (an toàn bảo thủ). Các intrinsic có tác dụng phụ mới (`mintr_buf_push_str`, `mintr_print_*`, `mintr_exit_process`, `mintr_assert`, `mintr_mem_copy`, `mintr_mem_set`) đã tự được bảo vệ qua `mir_intr_has_side_effect(iid)`.
3. **Kiểm tra lại giới hạn `MirArena` (`margs` cap):**
   - Trong `llvm_passes.vyn`, các chỗ gọi `ibuf_push(margs, ...)` hiện kiểm tra `< 32700` khớp `MirArena` (`ibuf_new(32768)`). Nếu nhánh mới thay đổi sức chứa `margs` nhỏ hơn `32768`, phải giảm ngưỡng kiểm tra tương ứng để không bao giờ OOB.
4. **Quy tắc an toàn tuyệt đối (không được làm mất khi resolve conflict):**
   - Mọi tối ưu số nguyên trong `llvm_passes.vyn` dùng **whitelist `lp_is_int_ty(t)` (`ty_int()` / `ty_bool()`)** — tuyệt đối không đổi thành `t != ty_float()` vì sẽ làm hỏng `ty_dec()` và `ty_str()`.
   - Khi sửa hằng số tại chỗ (`lp_rewrite_nonneg_divmod`, `lp_ic_binop`, `lp_ic_ushr_chain`): luôn giữ nguyên khóa `uses[b] == 1` -> gán `uses[b] = 99` + cập nhật `kz[b]`/`ko[b]`; riêng align-down phải giữ cả `uses[b] == 1 and uses[br] == 1`.
   - Trong `mir_pass_interblock_dse`: luôn giữ nhánh fail-closed `converged` và bảo vệ `vol_mask` (`mflag_volatile() | mflag_stack_buf()` + `mop_drop` + `mop_volatile_zero`) để không xóa nhầm `pmode_mut` writeback hay `@secret` wipe.
   - Mọi hàm mới/sửa phải `<= 150` dòng (`SG33`), không copy-paste `>= 8` dòng (`SG34`), không hàm chết (`SG35`), không tăng `unsafe` (`SG36`).

### Bước 3 — Resolve xung đột `bin/`, `tests/README.md`, và `tests/*.lock`
1. **`bin/*` (`vync.exe`, `vync_jit.dll`, `vync-linux-x64`, `vync-macos-arm64`):**
   - **CẤM** chọn bừa `--ours` hoặc `--theirs` rồi commit!
   - Phải biên dịch lại từ mã nguồn sau khi merge bằng **3-stage deterministic bootstrap** chạy tại repo root với đường dẫn tương đối (`NB-103`, `NB-104`, `NB-109`):
     ```powershell
     .\bin\vync.exe build compiler/main.vyn -Os -o s1.exe
     .\s1.exe build compiler/main.vyn -Os --verify-ir -o s2.exe
     .\s2.exe build compiler/main.vyn -Os --verify-ir -o s3.exe
     # Kiểm tra bắt buộc: SHA256(s2.exe) == SHA256(s3.exe)
     .\s2.exe build compiler/main.vyn -Os -o bin/vync.exe
     .\bin\vync.exe build compiler/jit/dll_api.vyn --shared -Os -o bin/vync_jit.dll
     .\bin\vync.exe build compiler/main.vyn --target linux-x64 -Os -o bin/vync-linux-x64
     .\bin\vync.exe build compiler/main.vyn --target macos-arm64 -Os -o bin/vync-macos-arm64
     Remove-Item s1.exe,s2.exe,s3.exe
     ```
2. **`tests/README.md` (`SG09`):**
   - Đếm đúng số tệp thực tế hiện có trong `tests/pass/` và `tests/fail_compile/` sau merge rồi cập nhật chính xác 2 con số đó (không cộng nhẩm mù!).
3. **`tests/pass.win-x64.lock` (`SG27`, `SG29`):**
   - Giữ đủ dòng của cả 2 nhánh (bao gồm `opt_llvm_mir_passes.vyn`). Không được sửa tay hash; nếu có test mới cần thêm, chỉ dùng `.\bin\vync.exe run tools/strict_gate.vyn -- --exec --bless` và xác nhận `git diff tests/pass.win-x64.lock` **không thay đổi bất kỳ hash cũ nào**.

---

## 3. Checklist Xác minh Bắt buộc Sau Merge (NB-109 — L2 Đầy đủ)

Chỉ được coi merge thành công khi **TẤT CẢ** lệnh sau thoát `0` trên cây mã nguồn cuối cùng (chạy bằng `bin/vync.exe` mới rebuild):

1. `.\bin\vync.exe test tests/pass/opt_llvm_mir_passes.vyn` -> `passed: 3`
2. `.\bin\vync.exe run tools/alive_check.vyn` -> `[ALIVE2-LITE] PASS`
3. `.\bin\vync.exe run tools/vynsmith_fuzz.vyn` -> `20/20 differential programs MATCHED`
4. `.\bin\vync.exe run tools/strict_gate.vyn -- --exec --repro` -> **`findings=0`**
5. `.\bin\vync.exe run tools/verify_gate.vyn` -> `pass=N/N | fail_compile=M/M`
6. `.\bin\vync.exe run tools/verify_gate.vyn -- --audit-seh=bin/vync.exe --strict-seh` -> `0 under-described prologues (S1) | 0 malformed`

---

## 4. Dọn dẹp Sau Khi Merge Xong (Bắt buộc!)

Ngay trước hoặc ngay sau khi tạo commit merge sạch (và chạy lại `strict_gate.vyn` đạt `findings=0`):
1. **Xóa tệp tạm này:** `git rm MERGE_HANDOFF_LLVM_MIR.md` (không để lại trong `master`).
2. **Xóa worktree & nhánh tạm** sau khi đã merge vào `master`:
   ```powershell
   git worktree remove C:/Users/Admin/Downloads/Languague-llvm-opt
   git branch -d feat/llvm-mir-opt-suite
   ```
