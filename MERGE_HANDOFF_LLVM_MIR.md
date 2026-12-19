# TEMPORARY MERGE HANDOFF: `feat/llvm-mir-opt-suite` -> Kiến trúc Mới `compiler/mir/`

> **TỆP TẠM DÙNG CHO AGENT MERGE — XÓA HẲN TỆP NÀY NGAY SAU KHI MERGE XONG VÀ L2 GATE ĐẠT `findings=0`!**
> - Nhánh nguồn: `feat/llvm-mir-opt-suite` (worktree `C:/Users/Admin/Downloads/Languague-llvm-opt`, commit code `0369564` tách từ `master` `5a7fb9f`).
> - Mọi quy tắc dưới đây tuân thủ tuyệt đối `.agents/rules/vyn-no-break-rules.md` và `tools/strict_gate.vyn` (không nới lỏng bất kỳ gate nào).

---

## 1. Nhánh `feat/llvm-mir-opt-suite` đã làm gì?

Bổ sung **5 pass tối ưu MIR chuẩn LLVM 24** hoàn toàn bằng Pure Vyn (0 `unsafe`, độ phức tạp `O(B + I)`, giữ 100% tương đương `-O0`/`-O3`/`-O3 --shield`, 0 lỗi `--verify-ir` trên 4.077 hàm):

| Tệp trên nhánh này | Nội dung chính |
| :--- | :--- |
| `compiler/middle/mir/llvm_passes.vyn` | Module độc lập chứa 5 pass: (1) `mir_pass_llvm_instcombine` (select identities, shift chains, align-down, xor/add-cmp, GVN cho `select`/`unop`), (2) `mir_pass_known_bits` (64-bit `(kz, ko)` + LLVM `computeForAddCarry`, mask/disjoint, non-neg `div`/`mod` pow2 -> `ushr64`/`&`, cmp proving), (3) `mir_pass_bdce` (64-bit backward `DemandedBits` gồm độ rộng ghi u8/u16/u32), (4) `mir_pass_dom_cvp` (Dominator-subtree DFS Fact-Stack `ConstraintElim`-lite + transitivity 1-hop + `mop_in_range`), (5) `mir_pass_interblock_dse` (256-local CFG bitset liveness DSE, fail-closed nếu không hội tụ trong 64 vòng). |
| `compiler/middle/mir/opt.vyn` | Chỉ thêm **16 dòng** (0 dòng xóa): `use compiler::middle::mir::llvm_passes`, helper `mopt_run_llvm_suite` tính `idom`+`uses` 1 lần, và 1 lời gọi trong `mir_optimize_fn` ngay sau `mir_pass_fusion_suite`. |
| `tests/pass/opt_llvm_mir_passes.vyn` | Bộ test differential 3 `@test` + `main()` kiểm tra toàn bộ 5 pass gồm biên `i64::MIN`/`i64::MAX`, số âm, shared-use align-down, `pmode_mut`, `f64` NaN, và `dec`. |
| `tests/README.md` | Tăng đếm `pass/` lên +1 (`295 -> 296`). |
| `tests/pass.win-x64.lock` | Thêm đúng 1 dòng golden hash cho `opt_llvm_mir_passes.vyn` (không sửa bất kỳ hash cũ nào). |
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
   - Giữ nguyên helper `mopt_run_llvm_suite(blks, insts, margs, st, is_shield) -> i64` ngay trước `mir_optimize_fn`.
   - Giữ đúng vị trí gọi trong `mir_optimize_fn`: **NGAY SAU `mir_pass_fusion_suite`** và **TRƯỚC `mir_pass_copy_prop` / `mir_pass_cfg_simplify` / `mir_pass_buf_rce` / `mir_pass_licm` / `mir_pass_auto_vectorize` / `mir_pass_dce`**. Tuyệt đối không đảo thứ tự vì `copy_prop` + `cfg_simplify` + `dce` phía sau dọn toàn bộ `mop_copy` và nhánh chết do 5 pass này sinh ra.
4. Cập nhật danh sách module trong `compiler/README.md` (và `docs/ARCHITECTURE.md` nếu nhánh mới liệt kê từng tệp trong `compiler/mir/`) để ghi nhận `llvm_passes`.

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
