# Giáo Trình Học Vyn Toàn Diện — Từ Cơ Bản Đến Nâng Cao (`LEARN_VYN_VI.md`)

> **Phiên bản Vyn Flow Syntax (`v1.2.7`)** — Cú pháp riêng độc đáo, **dễ học hơn cả Python**, không lỗi thụt lề (`IndentationError`), biên dịch trong ~15 ms ra mã máy native AVX2/FMA3/NEON/WASM-SIMD128 với **Perceus 0-GC**, bảo mật **Fail-Closed** và **143 thư viện chuẩn thuần Vyn (`3,208` hàm public)**.

---

## Mục Lục

### Phần I — Cú Pháp Thuần Cơ Bản (Zero → Viết Được Ngay Trong 1 Giờ)
- [Bài 1: Cài Đặt, CLI & Chương Trình Đầu Tiên 1 Dòng (Zero-Boilerplate)](#bài-1-cài-đặt-cli--chương-trình-đầu-tiên-1-dòng-zero-boilerplate)
- [Bài 2: Biến, Hằng Số, Kiểu Dữ Liệu, Chuỗi & Hệ Cơ Số](#bài-2-biến-hằng-số-kiểu-dữ-liệu-chuỗi--hệ-cơ-số)
- [Bài 3: Toán Tử, So Sánh Nối Chuỗi & Kiểm Tra Khoảng Giá Trị](#bài-3-toán-tử-so-sánh-nối-chuỗi--kiểm-tra-khoảng-giá-trị)
- [Bài 4: Điều Kiện, `guard`, `unless` & Pattern Matching `when`](#bài-4-điều-kiện-guard-unless--pattern-matching-when)
- [Bài 5: Vòng Lặp Trực Quan (`for`, `..=`, `step`, `down`, `repeat`, `until`, `loop`)](#bài-5-vòng-lặp-trực-quan-for--step-down-repeat-until-loop)
- [Bài 6: Hàm, Tham Số Nhóm, Arrow `=>`, `do ... end`, Tuple & Pipeline `|>`](#bài-6-hàm-tham-số-nhóm-arrow--do--end-tuple--pipeline-)
- [Bài 7: List Literals `[...]`, `enum`, `data`, `struct`, `impl` & `interface`](#bài-7-list-literals--enum-data-struct-impl--interface)

### Phần II — Cú Pháp Thuần Trung Cấp & Nâng Cao (Systems, Performance & Security)
- [Bài 8: Xử Lý Lỗi Không Exception — Zero-Cost Error Unions (`T ! E`)](#bài-8-xử-lý-lỗi-không-exception--zero-cost-error-unions-t--e)
- [Bài 9: Quản Lý Bộ Nhớ Perceus 0-GC, `move`, FBIP & Luật Tham Chiếu Bậc 2](#bài-9-quản-lý-bộ-nhớ-perceus-0-gc-move-fbip--luật-tham-chiếu-bậc-2)
- [Bài 10: Generics Zero-Cost (Monomorphization Không Tốn RAM)](#bài-10-generics-zero-cost-monomorphization-không-tốn-ram)
- [Bài 11: Lập Trình Hướng Dữ Liệu `Table[T]` SoA, Auto-SIMD AVX2 & Đa Luồng (`par_for`, `spawn`, `async`/`await`)](#bài-11-lập-trình-hướng-dữ-liệu-tablet-soa-auto-simd-avx2--đa-luồng-par_for-spawn-asyncawait)
- [Bài 12: Thực Thi Lúc Biên Dịch (`comptime`, `to_json`) & FFI C Trực Tiếp (`@cImport`, `std.ffi`, `--shared`)](#bài-12-thực-thi-lúc-biên-dịch-comptime-to_json--ffi-c-trực-tiếp-cimport-stdffi---shared)
- [Bài 13: Bảo Mật Fail-Closed (`tainted[str]`, `std.cap`, `unsafe`, `@no_alloc`, `@nan_guard`, `--shield`)](#bài-13-bảo-mật-fail-closed-taintedstr-stdcap-unsafe-no_alloc-nan_guard---shield)
- [Bài 14: GPU Compute (`@gpu_kernel`), WebAssembly (`wasm32`), Cross-Compile 11 Nền Tảng & Debugging](#bài-14-gpu-compute-gpu_kernel-webassembly-wasm32-cross-compile-11-nền-tảng--debugging)

### Phần III — Làm Chủ Toàn Bộ 143 Thư Viện Chuẩn (`std.*`)
- [Bài 15: Nhóm Core, Chuỗi, Regex, Định Dạng & Thời Gian (`prelude`, `str`, `fmt`, `regex`, `encoding`, `binary`, `difflib`, `uuid`, `time`, `datetime`)](#bài-15-nhóm-core-chuỗi-regex-định-dạng--thời-gian)
- [Bài 16: Nhóm Cấu Trúc Dữ Liệu Động, Thuật Toán & Đồ Thị (`ds`, `algo`, `graph`, `vec`, `collections`, `itertools`, `linq`, `ringbuf`, `cache`, `bench`, `test_kit`)](#bài-16-nhóm-cấu-trúc-dữ-liệu-động-thuật-toán--đồ-thị)
- [Bài 17: Nhóm Hệ Điều Hành, File, Process, CLI & C FFI (`fs`, `os`, `sys`, `path`, `shutil`, `glob`, `tempfile`, `subprocess`, `cli`, `terminal`, `log`, `logging`, `ffi`, `memory`, `mem_guard`)](#bài-17-nhóm-hệ-điều-hành-file-process-cli--c-ffi)
- [Bài 18: Nhóm Toán Học, Đại Số Tuyến Tính, Khoa Học Dữ Liệu & Machine Learning (`math`, `decimal`, `bigint`, `linalg`, `numeric`, `prob`, `rand`, `dataframe`, `stats`, `ml`, `numpy`, `sklearn`, `csv`, `json`, `json_dom`, `toml`, `configparser`, `data`, `compress`, `zlib`)](#bài-18-nhóm-toán-học-đại-số-tuyến-tính-khoa-học-dữ-liệu--machine-learning)
- [Bài 19: Nhóm Mạng, HTTP/TLS, Web, WebSockets, gRPC, MCP & Cơ Sở Dữ Liệu (`net`, `socket`, `tls`, `http`, `requests`, `fetch`, `url`, `ws`, `web`, `grpc`, `mcp`, `mcp_python`, `async_io`, `sqlite`, `postgres`, `mysql`, `redis`, `kv_acid`, `db_pool`)](#bài-19-nhóm-mạng-httptls-web-websockets-grpc-mcp--cơ-sở-dữ-liệu)
- [Bài 20: Nhóm Xác Thực, Mật Mã, Kiểm Thử Bảo Mật SecTest v3.0 & Đa Luồng (`crypto`, `auth`, `os_auth`, `secrets`, `jwt`, `cap`, `taint`, `shield`, `sec_*`, `threading`, `futures`, `sync`, `crdt`)](#bài-20-nhóm-xác-thực-mật-mã-kiểm-thử-bảo-mật-sectest-v30--đa-luồng)
- [Bài 21: Nhóm Desktop GUI Native (Photon-D2D & WebView) & Game 2D/3D + Phần Cứng (`photon`, `ui`, `gui`, `html`, `css`, `ui_*`, `webview`, `game*`, `math3d`, `audio`, `kernel`, `ring_bridge`, `iot`, `semiconductor`)](#bài-21-nhóm-desktop-gui-native-photon-d2d--webview--game-2d3d--phần-cứng)
- [Bài 22: Nhóm AI, LLM, CUDA GPU, Lượng Tử Hóa & Agent Harness (`ai*`, `agent_toolkit`, `cuda`, `npu`, `faiss`, `llama`, `vllm`, `transformers`, `torch`, `onnx`, `safetensors`, `tiktoken`, `quant`)](#bài-22-nhóm-ai-llm-cuda-gpu-lượng-tử-hóa--agent-harness)

### Phụ Lục Tham Chiếu Nhanh
- [Phụ Lục A: Danh Sách Built-In Intrinsics & Từ Khóa](#phụ-lục-a-danh-sách-built-in-intrinsics--từ-khóa)
- [Phụ Lục B: Từ Điển Mã Lỗi Biên Dịch (`E0010`–`E0605`)](#phụ-lục-b-từ-điển-mã-lỗi-biên-dịch-e0010e0605)
- [Phụ Lục C: Lộ Trình Tự Học Chuẩn 4 Tuần & Bảng Liên Kết Đủ 143 Module](#phụ-lục-c-lộ-trình-tự-học-chuẩn-4-tuần--bảng-liên-kết-đủ-143-module)

---

# PHẦN I — CÚ PHÁP THUẦN CƠ BẢN

## Bài 1: Cài Đặt, CLI & Chương Trình Đầu Tiên 1 Dòng (Zero-Boilerplate)

### 1.1. Triết lý của Vyn Flow Syntax
Vyn được thiết kế để **người mới học có thể viết code ngay trong 60 giây**, không vướng vào hai cực đoan của các ngôn ngữ cũ:
- Không rườm rà thủ tục như C/Java/Rust (`fn main() -> i32 { ... return 0 }`, dấu `;`, ngoặc nhọn dày đặc, lifetime `'a`).
- Không mong manh như Python (lỗi thụt lề `IndentationError`, biến ngầm mutable dễ gây bug, lỗi kiểu chỉ nổ lúc chạy, chậm 200×).

### 1.2. Chương trình đầu tiên (Literally 1 dòng!)
Tạo file `hello.vyn`:

```vyn
show "Xin chào, Vyn Flow!"
```

Chạy ngay lập tức (biên dịch trong bộ nhớ trong ~15 ms và chạy native, tự dọn file tạm):

```powershell
.\bin\vync.exe run hello.vyn
```

### 1.3. Ba kiểu viết khối lệnh (Tự chọn theo sở thích — 0 lỗi thụt lề!)
Vyn cho phép trộn linh hoạt **3 kiểu khối lệnh** hoàn toàn tương thích nhau:
1. **Mũi tên 1 dòng (`=>`)** — cho hàm ngắn, nhánh `if`, vòng lặp 1 dòng:
   `if x > 0 => show "Dương"`
2. **Khối ngoặc nhọn (`{ ... }`)** — chuẩn, gọn gàng, rõ ràng:
   `if x > 0 { show "Dương" }`
3. **Khối không ngoặc (`do ... end`)** — đọc như văn xuôi, không bao giờ lỗi thụt lề khi copy-paste:
   ```vyn
   x := 5
   if x > 0 do
       show "Dương"
   end
   ```

### 1.4. Các lệnh CLI cốt lõi của `vync`

```powershell
.\bin\vync.exe check app.vyn             # Kiểm tra tĩnh kiểu, bộ nhớ, bảo mật (< 1 ms)
.\bin\vync.exe check --json app.vyn      # Xuất JSON diagnostics cho IDE / AI Agent
.\bin\vync.exe run app.vyn -- arg1 arg2  # Biên dịch & chạy ngay, truyền tham số sau `--`
.\bin\vync.exe test app.vyn              # Tự tìm và chạy mọi hàm gắn @test
.\bin\vync.exe build app.vyn -O3 -o a.exe # Tạo file thực thi độc lập tối ưu cực đại
.\bin\vync.exe fmt app.vyn -w            # Định dạng code đẹp chuẩn
.\bin\vync.exe repl                     # Môi trường tương tác dòng lệnh
```

---

## Bài 2: Biến, Hằng Số, Kiểu Dữ Liệu, Chuỗi & Hệ Cơ Số

### 2.1. Bất biến mặc định (`:=`) vs Có thể thay đổi (`var` / `mut`) vs Hằng biên dịch (`const`)

```vyn
// 1. Bất biến (immutable) — mặc định an toàn, tránh sửa nhầm biến
name := "Vyn"               // suy luận tự động kiểu str
age: int = 2026              // khai báo tường minh kiểu (dùng `:` và `=`)
let version = 120            // kiểu `let` truyền thống vẫn được hỗ trợ

// 2. Có thể thay đổi (mutable) — dùng `var` (hoặc `mut`)
var score = 10               // có thể gán lại
mut bonus := 5               // tương đương `var`
score += bonus
score = 100

// 3. Hằng số tính sẵn lúc biên dịch (`const` / `comptime`)
const MAX_USERS = 10_000
const TAX: dec = 0.08d

// 4. Khai báo nhiều biến & hoán đổi song song (không cần biến tạm!)
x, y := 10, 20
var a = 1
var b = 2
a, b = b, a                  // a = 2, b = 1 (an toàn tuyệt đối!)

show `name={name}, score={score}, a={a}, b={b}`
```

> **Lưu ý quan trọng:** Nếu bạn cố tình thay đổi biến khai báo bằng `:=` (không có `var`/`mut`), trình biên dịch chặn ngay lập tức với lỗi **`E0301`**.

### 2.2. Các kiểu dữ liệu nguyên thủy (Primitive Types)

| Kiểu dễ đọc (Vyn Flow) | Kiểu hệ thống (Systems) | Ý nghĩa | Ví dụ |
| :--- | :--- | :--- | :--- |
| `int` | `i64` (và `i32`, `i16`, `i8`, `u64`, `u32`, `u16`, `u8`, `usize`) | Số nguyên 64-bit có dấu | `42`, `-7`, `1_000_000` |
| `float` | `f64` (và `f32`, `f16`, `bf16`) | Số thực IEEE-754 64-bit | `3.14`, `1e6`, `2.5e-3` |
| `dec` | `dec` | Số thập phân cố định 4 chữ số (tài chính **không sai số**!) | `19.99d`, `0.10d + 0.20d == 0.30d` |
| `bool` | `bool` | Logic đúng/sai | `true`/`false` (hoặc `True`/`False`) |
| `str` | `str` | Chuỗi UTF-8 bất biến | `"Vyn"`, `'JSON'`, `` `Hi {x}` `` |
| `byte` | `u8` | Byte đơn (0–255) | `65` |
| `IntList` | `IntBuf` | Danh sách số nguyên sở hữu | `[10, 20, 30]` |
| `ByteList` | `ByteBuf` | Bộ đệm byte sở hữu | `ByteList[65, 66, 67]` |
| `None` / `NoneType` | `void` | Không có giá trị trả về | `fn log(s: str)` |

### 2.3. Hệ cơ số & Ký hiệu số học

```vyn
dec_num := 1_000_000         // Dấu `_` phân tách cho dễ đọc
hex_num := 0xFF_00_AB        // Hệ 16 (Hex)
bin_num := 0b1010_0101       // Hệ 2 (Binary = 165)
oct_num := 0o755             // Hệ 8 (Octal = 493)
sci_big := 1.5e6             // Khoa học = 1,500,000.0
sci_eps := 2.5e-4            // Khoa học = 0.00025
money   := 49.95d            // Tài chính chính xác tuyệt đối!
```

### 2.4. Năm kiểu viết chuỗi cực tiện trong Vyn Flow

```vyn
user := "Minh"

// 1. Backtick Template String (đặc trưng Vyn Flow — nội suy {expr} không cần tiền tố `f`, hỗ trợ nhiều dòng!)
greeting := `Xin chào {user}!
2 + 3 = {2 + 3}`

// 2. Chuỗi thường `"..."` (giữ nguyên dấu `{` `}` — hoàn hảo cho JSON/SQL/Regex)
plain := "hello world"

// 3. Chuỗi nháy đơn `'...'` (không cần escape dấu `"` bên trong!)
json_s := '{"user": "Minh", "active": true}'

// 4. Chuỗi thô Raw `r"..."` / `r'...'` (không xử lý dấu `\`, cực tiện cho đường dẫn Windows & Regex!)
win_path := r"C:\Users\dev\Documents\app.vyn"

// 5. Chuỗi ba nháy `"""..."""` và `f"""..."""` (nhiều dòng)
doc := """Dòng 1
Dòng 2"""

// 6. Nối chuỗi bằng `+`, đo độ dài bằng `len(s)`, so sánh bằng `==` / `!=`
full := "Hello, " + user
show greeting, len(full), win_path
```

### 2.5. Ép kiểu tường minh (`as`)
Vyn không ép kiểu ngầm gây mất dữ liệu — dùng `as` rõ ràng:

```vyn
i := 42
f := i as float       // 42.0
back := (3.99) as int // 3
```

### 2.6. Chú thích (Comments)
Hỗ trợ cả 3 kiểu: `// 1 dòng`, `# 1 dòng`, và `/* nhiều dòng */`.

---

## Bài 3: Toán Tử, So Sánh Nối Chuỗi & Kiểm Tra Khoảng Giá Trị

### 3.1. Toán tử số học, lũy thừa & Wrapping
- Số học chuẩn: `+`, `-`, `*`, `/`, `%`, `**` (lũy thừa: `2 ** 10 == 1024`).
- Cộng/trừ/nhân xoay vòng 64-bit có chủ đích (dùng cho hash/PRNG, không bẫy tràn số khi bật `--shield`): `+%`, `-%`, `*%`.
- Gán kết hợp đầy đủ: `+=`, `-=`, `*=`, `/=`, `%=`, `**=`, `&=`, `|=`, `^=`, `<<=`, `>>=`.

### 3.2. Toán tử logic bằng tiếng Anh (Rất dễ đọc!)
- **LUÔN** dùng `and`, `or`, `not` (tuyệt đối KHÔNG dùng `&&`, `||`, `!` cho boolean — ký hiệu `!` dành cho kiểu lỗi `T ! E`!).

### 3.3. So sánh nối chuỗi kiểu toán học & Kiểm tra khoảng (`in` / `not in`)

```vyn
score := 85

// So sánh nối chuỗi tự nhiên như toán học!
if 0 <= score <= 100 => show "Điểm hợp lệ!"
if 80 <= score < 90  => show "Học lực Khá-Giỏi"

// Kiểm tra thuộc khoảng: `..` (không gồm cuối) và `..=` (gồm cả đầu và cuối!)
if score in 0..=100    => show "Trong [0, 100]"
if score not in 0..60  => show "Đã đạt!"
```

### 3.4. Toán tử Bitwise

```vyn
var flags = 0b0001
flags |= 0b0100       // bật bit 2 -> 0b0101
flags &= 0b0111       // lọc mask
flags ^= 0b0001       // đảo bit 0 -> 0b0100
flags <<= 1           // dịch trái -> 0b1000
flags >>= 2           // dịch phải có dấu -> 0b0010
// Dịch phải KHÔNG dấu (logical shift): ushr64(x, k); Đếm số bit 1: popcnt64(x)
```

---

## Bài 4: Điều Kiện, `guard`, `unless` & Pattern Matching `when`

### 4.1. `if / elif / else` & Biểu thức 3 ngôi

```vyn
temp := 28

if temp >= 35 {
    show "Rất nóng"
} elif temp >= 25 {
    show "Ấm áp"
} else {
    show "Mát mẻ"
}

// Dạng mũi tên 1 dòng siêu gọn:
if temp > 30 => show "Bật quạt" else => show "Tắt quạt"

// Biểu thức điều kiện (trả về giá trị):
label := "Nóng" if temp > 30 else "Dễ chịu"
tag   := if temp > 30 { "hot" } else { "cool" }
```

### 4.2. `guard ... else` và `unless` — Xóa bỏ "kim tự tháp lồng nhau"!
Thay vì lồng 4 tầng `if` làm code lệch hết sang phải, dùng `guard` để thoát sớm ngay trên cùng 1 cột:

```vyn
fn process_age(age: int) -> int {
    guard age >= 0 else return -1
    guard age <= 150 else {
        show "Tuổi không hợp lệ!"
        return -2
    }
    unless age >= 18 => show "Chưa đủ 18 tuổi"
    return age
}
```

### 4.3. Pattern Matching `when` — Vũ khí thay thế hoàn hảo chuỗi `if / elif`!

**Dạng 1: `when` khớp giá trị (hỗ trợ nhiều giá trị `,`, khoảng `..`, khoảng đóng `..=`, và `else`/`_`)**:

```vyn
fn http_category(code: int) -> str => when code {
    200, 201, 204 => "Thành công"
    301, 302      => "Chuyển hướng"
    400..=499     => "Lỗi phía Client"
    500..=599     => "Lỗi phía Server"
    else          => "Không xác định"
}
```

**Dạng 2: `when` không chủ ngữ (chuỗi điều kiện sạch sẽ)**:

```vyn
fn bmi_status(bmi: float) -> str => when {
    bmi < 18.5 => "Thiếu cân"
    bmi < 25.0 => "Bình thường"
    bmi < 30.0 => "Thừa cân"
    else       => "Béo phì"
}
```

**Dạng 3: Câu lệnh `when` thực thi khối hành động**:

```vyn
cmd := "start"
when cmd {
    "start" => show "Đang khởi động dịch vụ..."
    "stop"  => {
        show "Đang dọn tài nguyên..."
        show "Đã dừng."
    }
    _ => show `Lệnh lạ: {cmd}`
}
```

---

## Bài 5: Vòng Lặp Trực Quan (`for`, `..=`, `step`, `down`, `repeat`, `until`, `loop`)

Vyn Flow loại bỏ hoàn toàn các bẫy `range(1, n+1)` hay `for _ in range(5):` của Python:

```vyn
// 1. Khoảng mở `a..b` (0, 1, 2, 3, 4 — tự động vector hóa AVX2!)
for i in 0..5 => show i

// 2. Khoảng đóng `a..=b` (1, 2, 3, 4, 5 — gồm cả 5, không bao giờ nhầm off-by-one!)
var sum = 0
for i in 1..=10 => sum += i       // sum = 55

// 3. Bước nhảy `step` (0, 2, 4, 6, 8, 10 — an toàn tuyệt đối với `continue` và `break`!)
for i in 0..=10 step 2 {
    if i == 4 => continue
    show i
}

// 4. Đếm ngược bao gồm mốc cuối `down` (+ tùy chọn `step`)
for n in 5 down 1 => show `Đếm ngược: {n}`
for k in 10 down 0 step 2 => show k

// 5. Lặp đúng N lần không cần biến giả `_`: `repeat`
repeat 3 => show "Vyn!"

// 6. `while`, `until` (lặp cho đến khi điều kiện đúng), và `loop` (vòng lặp vô hạn)
var n = 1
until n >= 16 => n *= 2           // n = 16

var ticks = 0
loop {
    ticks += 1
    if ticks == 3 => break
}

// 7. Vẫn hỗ trợ `range(n)` / `range(a, b)` / `range(a, b, step)` và `pass`
for j in range(0, 10, 3) => show j
```

> **Lưu ý:** Không đặt tên biến là `pass` vì `pass` là từ khóa lệnh rỗng (no-op).

---

## Bài 6: Hàm, Tham Số Nhóm, Arrow `=>`, `do ... end`, Tuple & Pipeline `|>`

### 6.1. Định nghĩa hàm gọn sạch
- **Hàm 1 dòng với mũi tên `=>` (tự suy luận kiểu trả về tĩnh nếu bỏ `-> Type`!)**:

```vyn
fn double(x: int) => x * 2                      // Tự suy luận `-> int`
fn add(a, b, c: int) => a + b + c               // Gom kiểu tham số `a, b, c: int`!
fn greet(name: str) => show `Chào {name}!`      // Tự suy luận void!
```

- **Hàm nhiều dòng (`{ ... }` hoặc `do ... end`) + tham số mặc định & truyền theo tên (`=`)**:

```vyn
fn connect(host: str, port: int = 8080, tls: bool = true) -> str do
    proto := "https" if tls else "http"
    return `{proto}://{host}:{port}`
end

url1 := connect("vyn.dev")
url2 := connect(port = 443, host = "api.vyn.dev")  // Truyền không cần đúng thứ tự!
```

### 6.2. Tham số truyền vào có thể sửa tại chỗ (`mut`)
Để tránh hiệu ứng phụ ẩn, cả nơi định nghĩa VÀ nơi gọi hàm đều ghi rõ `mut`:

```vyn
fn add_bonus(mut total: int, extra: int) {
    total += extra
}

var pts = 50
add_bonus(mut pts, 25)   // pts = 75
```

### 6.3. Trả về nhiều giá trị bằng Tuple

```vyn
fn min_max(a, b: int) -> (int, int) {
    if a <= b => return (a, b)
    return (b, a)
}

lo, hi := min_max(99, 12)   // Giải nén trực tiếp không cần ngoặc!
// Hoặc: (lo, hi) := min_max(99, 12)
```

### 6.4. Toán tử đường ống Pipeline `|>`
Thay vì lồng hàm ngược `format(scale(add_one(x), 3))`, đọc xuôi tự nhiên từ trái sang phải:

```vyn
fn inc(x: int) => x + 1
fn scale(x, k: int) => x * k

result := 10 |> inc |> scale(3)   // scale(inc(10), 3) = 33
```

---

## Bài 7: List Literals `[...]`, `enum`, `data`, `struct`, `impl` & `interface`

### 7.1. List Literals (`[...]` và `ByteList[...]`) — Tự động thu hồi 0-GC bởi Perceus!

```vyn
nums := [10, 20, 30, 40]          // Kiểu `IntList` (`IntBuf`), tự giải phóng khi hết scope!
raw  := ByteList[65, 66, 67]      // Kiểu `ByteList` (`ByteBuf`) chứa byte 'A', 'B', 'C'

show `len={len(nums)}, first={nums[0]}, last={nums[3]}`
nums[1] = 25                  // Có thể gán phần tử (bounds-checked!)
ibuf_push(nums, 50)           // Thêm phần tử mới
```

### 7.2. `enum` — Hằng định danh an toàn, chi phí thực thi 0

```vyn
enum Role {
    Guest,          // 0
    User,           // 1
    Admin = 10,     // 10
    Owner           // 11
}

fn can_delete(r: Role) -> bool => r == Role.Admin or r == Role::Owner
```

> `Role.Admin` và `Role::Admin` đều hợp lệ và được gập trực tiếp thành hằng số nguyên ngay lúc biên dịch trên cả 11 nền tảng!

### 7.3. `data` (1 dòng siêu gọn) & `struct` + `impl`

```vyn
// Khai báo 1 dòng với gom kiểu — thay thế hoàn hảo @dataclass rườm rà!
data Point(x, y: float)

// Hoặc dạng struct đầy đủ:
struct Rect {
    origin: Point
    w: float
    h: float
}

// Gắn phương thức cho kiểu bằng `impl` (`{ ... }` hoặc `do ... end`):
impl Point do
    fn length_sq(self) -> float => self.x * self.x + self.y * self.y
end

p := Point(3.0, 4.0)              // Khởi tạo theo vị trí
q := Point(y = 8.0, x = 6.0)      // Hoặc theo tên trường (dùng `=`)
show `|p|^2 = {p.length_sq()}`
```

### 7.4. `interface` Đa Hình Kiểu Vịt (Duck-Typed — 0 Heap Boxing!)
Bất kỳ `struct`/`data` nào có đủ phương thức khớp chữ ký đều tự động thỏa `interface` mà không cần khai báo `implements`:

```vyn
interface Area {
    fn area(self) -> float
}

data Square(side: float)
impl Square {
    fn area(self) -> float => self.side * self.side
}

fn print_area(shape: Area) => show `Area = {shape.area()}`
print_area(Square(5.0))
```

### 7.5. Nhập Module (`use`)

```vyn
use std.str                  // Dạng dấu chấm gọn gàng
use std::math                // Dạng `::` truyền thống
use std.{str, math, ds, fs}  // Nhập nhiều module trên 1 dòng!
```

---

# PHẦN II — CÚ PHÁP THUẦN TRUNG CẤP & NÂNG CAO

## Bài 8: Xử Lý Lỗi Không Exception — Zero-Cost Error Unions (`T ! E`)

Vyn không dùng `try/except` (vốn che giấu luồng nhảy và cấp phát stack trace tốn kém). Mọi hàm có thể thất bại khai báo rõ kiểu trả về `GiáTrị ! MãLỗi` truyền trực tiếp trong thanh ghi CPU (`RAX`/`RDX`):

```vyn
fn parse_port(n: int) -> int ! int do
    guard 1 <= n <= 65535 else return err(400)
    return ok(n)
end

fn boot_server(raw_port: int) -> int ! int {
    // 3 cách mở hộp Error Union siêu rõ ràng:
    p1 := parse_port(-1) or 8080              // 1. Giá trị dự phòng (fallback)
    p2 := parse_port(raw_port) or return      // 2. Lan truyền lỗi lên hàm gọi
    p3 := parse_port(443)?                    // 3. Viết tắt của `or return`
    return ok(p1 + p2 + p3)
}

port_sum := boot_server(80) or -1             // Mở hộp ngoài script / hàm thường
show `port_sum = {port_sum}`
```

---

## Bài 9: Quản Lý Bộ Nhớ Perceus 0-GC, `move`, FBIP & Luật Tham Chiếu Bậc 2

Vyn đạt tốc độ cấp phát nhanh gấp **10× Rust** và **150× Go/Java** với **0 Garbage Collector** và **0 chú thích lifetime (`'a`)** nhờ 4 quy tắc đơn giản:

1. **Giá trị cơ bản** (`int`, `float`, `dec`, `bool`, `str` slice, `struct` nhỏ) nằm trên stack/thanh ghi — sao chép tự do, không tốn heap.
2. **Sở hữu tuyến tính (Linear Ownership)** cho container heap (`ByteBuf`, `IntBuf`, `Table[T]`, `DynIntVec`, `StrMap`...): mỗi vùng nhớ có đúng **1 chủ sở hữu**.
   - Với `nums := [10, 20, 30]` hoặc `b := buf_new(64)` không thoát ra khỏi hàm, **Perceus tự động chèn lệnh giải phóng ở cuối scope** — thậm chí tái sử dụng luôn vùng nhớ cũ trong vòng lặp (**Loop Self-FBIP**)!
   - Khi chuyển quyền sở hữu (`buf_free(move b)`, `buf_to_owned_str(move b)`), đọc lại `b` sau `move` sẽ bị chặn ở lúc biên dịch (**`E0201`**).
   - Không được `move` biến bên ngoài vào trong vòng lặp nhiều lần (**`E0203`**).
3. **Luật Tham Chiếu Bậc 2 (Second-Class References):** Không bao giờ lưu `&T` trong `struct` (**`E0101`**) và không bao giờ trả `&T` ra khỏi hàm (**`E0102`**) → triệt tiêu 100% con trỏ treo (dangling pointer) mà không cần borrow checker phức tạp!

```vyn
use std.str

fn make_banner(title: str) -> str {
    b := buf_new(128)
    buf_push_str(b, "[ ")
    buf_push_str(b, title)
    buf_push_str(b, " ]")
    return buf_to_owned_str(move b)   // Chuyển quyền 0-copy, không cần copy chuỗi!
}
```

---

## Bài 10: Generics Zero-Cost (Monomorphization Không Tốn RAM)

Vyn hỗ trợ Generic cho cả `data`/`struct` và `fn` với dấu `[T]`, biên dịch chuyên biệt hóa (monomorphize) ngay lúc dịch — **0 boxing, 0 vtable**:

```vyn
use std.vec

data Entry[K, V](key: K, value: V)

fn pick_larger[T](a, b: T) -> T {
    if a >= b => return a
    return b
}

e := Entry[str, int]("port", 8080)
hi := pick_larger(10, 42)               // Tự suy luận T = int!
hi_f := pick_larger[float](3.14, 2.71)  // Chỉ định tường minh T = float
o := some[int](99)
show `entry={e.key}:{e.value}, hi={hi}, opt={unwrap_or(o, 0)}`
```

---

## Bài 11: Lập Trình Hướng Dữ Liệu `Table[T]` SoA, Auto-SIMD AVX2 & Đa Luồng

### 11.1. `Table[T]` (Structure-of-Arrays) + Auto-Vectorization AVX2/NEON
Khi lưu hàng triệu thực thể trong `Table[T]`, Vyn tự động bố trí từng trường thành mảng cột liên tiếp, tự loại cột không dùng (**Dead-Column Elimination**), và biên dịch vòng lặp `for`/`par_for` thành lệnh **256-bit AVX2 FMA3 / 128-bit NEON**:

```vyn
struct Particle {
    x: f32
    y: f32
    vx: f32
    vy: f32
}

fn step_physics(world: Table[Particle], dt: f32) {
    // Chạy đa nhân OS + SIMD song song; sửa biến ngoài sẽ bị chặn bằng E0204!
    par_for p in world {
        p.x += p.vx * dt
        p.y += p.vy * dt
    }
}
```

### 11.2. `spawn`, `isolated`, `async` / `await`
- `spawn { ... }` chạy tác vụ nền; biến `isolated` bắt buộc truyền bằng `move` (ngăn race condition với **`E0202`**).
- `async fn` & `await expr` hạ tầng coroutine không cấp phát heap kết hợp Win64 `IOCP` (`std.async_io`).
- Đa luồng OS không GIL: `std.threading`, `std.futures`, `std.sync`.

---

## Bài 12: Thực Thi Lúc Biên Dịch (`comptime`, `to_json`) & FFI C Trực Tiếp (`@cImport`, `std.ffi`)

### 12.1. `comptime` — Chạy code Vyn thật ngay lúc biên dịch!
Không cần hệ thống macro khó đọc: bạn dùng chính cú pháp Vyn trong `const`, `comptime fn`, `comptime { comptime_assert(...) }`:

```vyn
comptime fn fib_ct(n: int) -> int {
    if n <= 1 => return n
    return fib_ct(n - 1) + fib_ct(n - 2)
}

const FIB10 = fib_ct(10)
comptime {
    comptime_assert(FIB10 == 55, "fib(10) must be 55")
}

// `to_json(struct_val)` sinh mã serialize JSON lúc biên dịch (0 reflection!)
data Metric(name: str, value: int)
show to_json(Metric("fib10", FIB10))
```

### 12.2. Gọi thư viện C / DLL / SO trực tiếp
- **Cách 1 (`@cImport`):** Đọc thẳng file `.h` C không cần viết binding tay:
  `@cImport("sqlite3.h", link = "sqlite3.dll")`
- **Cách 2 (`std.ffi`):** Mở động bất kỳ `.dll`/`.so`/`.dylib` nào (0–16 tham số, hỗ trợ cả Win64 & SysV ABI, gọi an toàn không cần `unsafe`!).
- **Xuất thư viện chia sẻ cho Python/C (`--shared`):**
  Gắn `@py_export` hoặc `@export` trước hàm rồi build với `vync build mod.vyn --shared -o mod.dll`.

---

## Bài 13: Bảo Mật Fail-Closed (`tainted[str]`, `std.cap`, `unsafe`, `@no_alloc`, `--shield`)

Vyn đưa các lớp phòng thủ bảo mật thẳng vào trình biên dịch:

| Cơ chế | Cú pháp | Mã lỗi khi vi phạm | Tác dụng |
| :--- | :--- | :---: | :--- |
| **Taint Tracking** | `raw: tainted[str] = env_input_tainted("USER")` | `E0502` | Cấm đưa dữ liệu chưa làm sạch vào `sql_exec`, `shell_exec`, `os_exec`, `fs_read_file`, `dll_load` cho đến khi qua bộ lọc `std.taint` |
| **Object Capabilities** | `use std.cap` (`RootCap`, `FsCap`, `NetCap`) | `E0501` | Cấm I/O ngầm khi không được cấp quyền rõ ràng |
| **Ranh giới `unsafe`** | `unsafe { ptr_read_i64(p, 0) }` / `unsafe fn` | `E0503` | Mọi truy cập con trỏ thô, Ring-0/MMIO, `dll_*` đều bị khóa trong `unsafe` — toàn bộ 143 `std.*` gọi an toàn 100%! |
| **HFT / Audio Zero-Alloc** | `@no_alloc fn tick() { ... }` | `E0601` | Cấm mọi cấp phát heap trong đường dẫn thời gian thực |
| **AI NaN Guard** | `@nan_guard fn infer(...)` | Exit `254` | Bẫy phần cứng ngay khi xuất hiện `NaN`/`Inf` kèm dòng code chính xác |
| **Tinh chế kiểu `where`** | `idx: int where idx >= 0` | Static elision | Loại bỏ kiểm tra biên (bounds check) không tốn chi phí |
| **Chống dịch ngược** | `@shield`, `@whitebox`, `@secret("...")`, `--shield` | Runtime trap | Bẫy tràn số học, kiểm tra toàn vẹn `.text` MAC đa hình, chống debug |

---

## Bài 14: GPU Compute, WebAssembly, Cross-Compile 11 Nền Tảng & Debugging

```powershell
# Biên dịch chéo 1 lệnh cho mọi nền tảng (không cần cài SDK/linker ngoài!)
.\bin\vync.exe build app.vyn --target linux-x64          -o app_linux
.\bin\vync.exe build app.vyn --target linux-arm64        -o app_arm64
.\bin\vync.exe build app.vyn --target macos-arm64        -o app_mac_m
.\bin\vync.exe build app.vyn --target wasm32             -o app.wasm
.\bin\vync.exe build kernel.vyn --target unikernel-x64   -o kernel.elf
.\bin\vync.exe build gpu.vyn --emit-gpu --target spirv   -o gpu.spv
.\bin\vync.exe build gpu.vyn --emit-gpu --target ptx     -o gpu.ptx
```

- **Stack Backtrace tự động:** Mọi lỗi vượt biên mảng (OOB), chia 0, tràn số (`--shield`) hoặc con trỏ NULL đều tự in dấu vết ngăn xếp (`#0 fn -> #1 caller -> #2 main`, mã thoát `101`). Dùng `--emit-map` để xuất file `.map` ánh xạ địa chỉ ↔ dòng code.

---

# PHẦN III — LÀM CHỦ TOÀN BỘ 143 THƯ VIỆN CHUẨN (`std.*`)

> **Tài liệu API đầy đủ từng module (143/143 module, 3,208 hàm public):** xem [`docs/STDLIB_FULL_REFERENCE.md`](../STDLIB_FULL_REFERENCE.md).

## Bài 15: Nhóm Core, Chuỗi, Regex, Định Dạng & Thời Gian
**10 modules:** `std.{prelude, str, fmt, regex, encoding, binary, difflib, uuid, time, datetime}`

- `std.prelude`: tiện ích khởi đầu (`abs_i64`, `clamp_i64`, `lerp_f64`, `parse_int_or`, `format_bytes`, `read_text_or`, `write_text`, `stopwatch_ns`, `elapsed_ms`).
- `std.str`: thao tác chuỗi nhanh (`str_trim`, `str_find`, `str_contains`, `str_starts_with`, `str_replace`, `str_split`, `parse_i64`, `buf_to_owned_str`).
- `std.fmt`: định dạng số (`fmt_hex`, `fmt_bin`, `fmt_commas`, `fmt_f64`, `fmt_bytes_human`).
- `std.regex`: biểu thức chính quy có giới hạn bước chống ReDoS.
- `std.encoding` & `std.binary`: Base64, Hex, UTF-8, đọc/ghi nhị phân Little/Big Endian (`bw_u16_le`, `bw_u32_be`, `bw_u64_le`).
- `std.difflib`, `std.uuid`, `std.time`, `std.datetime`: so sánh diff văn bản, sinh UUIDv4, bấm giờ `Stopwatch`, chuyển đổi Unix ↔ lịch `DateTime`.

```vyn
use std.{prelude, str, fmt, uuid, datetime}

t0 := stopwatch_ns()
s := str_trim("   Vyn v1.2.7   ")
dt := dt_from_unix(1764280000)
show `s='{s}', hex=0x{fmt_hex(255, true, 4)}, commas={fmt_commas(9876543)}`
show `year={dt.year}, elapsed={elapsed_ms(t0)} ms`
```

---

## Bài 16: Nhóm Cấu Trúc Dữ Liệu Động, Thuật Toán & Đồ Thị
**11 modules:** `std.{ds, algo, graph, vec, collections, itertools, linq, ringbuf, cache, bench, test_kit}`

- `std.ds`: container tự phình 2× không giới hạn dung lượng — `DynIntVec` (`dvec_*`), `StrVec` (`svec_*`), `DynMap` (`dmap_*`), `StrMap` (`smap_*`), `IntDeque` (`deque_*`), `BitSet` (`bitset_*`).
- `std.algo`: sắp xếp $O(N)$ LSD Radix Sort (`sort_i64`), tìm kiếm nhị phân (`bsearch_i64`, `lower_bound_i64`, `upper_bound_i64`), Heap min/key-value (`heap_*`), Union-Find (`dsu_*`).
- `std.graph`: đồ thị có trọng số — `graph_bfs`, `graph_dijkstra`, `graph_toposort` (tự phát hiện chu trình!).
- `std.vec`, `std.collections`, `std.itertools`, `std.linq`, `std.ringbuf`, `std.cache` (`LruCache`, `BloomFilter`), `std.bench`, `std.test_kit`.

```vyn
use std.{ds, algo, graph}

var cfg = smap_new()
smap_set_str(mut cfg, "mode", "flow")
smap_set_i64(mut cfg, "workers", 8)
show `mode={smap_get_str(cfg, "mode")}, workers={smap_get_i64(cfg, "workers")}`
smap_free(move cfg)

arr := [99, -5, 42, 7, 1000]
sort_i64(arr)
show `min={arr[0]}, pos(42)={bsearch_i64(arr, 42)}`
```

---

## Bài 17: Nhóm Hệ Điều Hành, File, Process, CLI & C FFI
**15 modules:** `std.{fs, os, sys, path, shutil, glob, tempfile, subprocess, cli, terminal, log, logging, ffi, memory, mem_guard}`

- `std.fs`, `std.path`, `std.shutil`, `std.glob`, `std.tempfile`: đọc/ghi file an toàn chống mất điện (`fs_atomic_write`), đọc từng dòng (`fs_read_lines`), duyệt thư mục (`fs_list_dir`), chống symlink attack (`O_NOFOLLOW`), tìm file theo pattern `glob`.
- `std.sys`, `std.os`, `std.subprocess`: biến môi trường (`sys_env_get`/`set`), `sys_cwd`, `sys_pid`, gọi tiến trình con không qua shell tránh Command Injection (`subproc_spawn`).
- `std.cli`, `std.terminal`, `std.log`, `std.logging`: phân tích cờ dòng lệnh, màu ANSI terminal, ghi log có cấu trúc.
- `std.ffi`: gọi bất kỳ hàm C trong `.dll`/`.so`/`.dylib` lên tới 16 tham số (`ffi_open`, `ffi_sym`, `ffi_call0`..`ffi_call8`, `ffi_call_arr`).
- `std.memory` & `std.mem_guard`: `FrameArena`, `ObjectPool`, `LeakGuard`.

```vyn
use std.{fs, sys, path}

dir := fs_temp_dir() + "/vyn_learn_demo"
fs_mkdir_all(dir)
fpath := dir + "/hello.txt"
fs_atomic_write(fpath, "Dòng 1\nDòng 2")
content := fs_read_text(fpath) or ""
show `PID={sys_pid()} | file={path_basename(fpath)} | len={len(content)}`
```

---

## Bài 18: Nhóm Toán Học, Đại Số Tuyến Tính, Khoa Học Dữ Liệu & Machine Learning
**20 modules:**
- **Toán & Số học:** `std.{math, decimal, bigint, linalg, numeric, prob, rand}`
  - `std.linalg`: ma trận dày `MatF64` (LU, Cholesky, Householder QR, Least-Squares, Jacobi Eigen, SVD) & ma trận thưa `CsrMat` (`CG`, `BiCGSTAB`).
  - `std.numeric`: hàm siêu việt không cần `libm`, số phức `Complex`, Radix-2 `FFT`/`IFFT`, tích phân 16-điểm Gauss-Legendre, `CubicSpline`, `BrentSolver`, giải ODE `Rk4State`, tối ưu `LbfgsState`, quy hoạch tuyến tính `Simplex LP`.
  - `std.prob` & `std.bigint`: 8 phân phối xác suất (`norm_ppf`, `student_t_cdf`, `chi2_sf`), số nguyên lớn tùy ý `BigInt`, kiểm tra nguyên tố Miller–Rabin, phân số chính xác `Rational`.
- **Khoa học dữ liệu, ML & Định dạng dữ liệu:** `std.{dataframe, stats, ml, numpy, sklearn, csv, json, json_dom, toml, configparser, data, compress, zlib}`
  - `std.dataframe`: bảng dữ liệu dạng cột kiểu Arrow (`CSV`, `JSONL`, nhị phân `AXDF` IPC, `df_groupby_agg`, `df_join`, `df_describe`).
  - `std.stats`: kiểm định giả thuyết `welch_ttest`, `anova_1way`, `ks_2samp`, hồi quy `ols_fit_summary`, chuỗi thời gian `Holt-Winters`.
  - `std.ml` & `std.sklearn` & `std.numpy`: `PCA`, `Ridge`, `Lasso`, `Logistic`, `DecisionTree`, `RandomForest`, `GBDT`, `KMeans++`, `DBSCAN`, `KNN`, `GaussianNB`, `ROC-AUC`/`F1`.
  - `std.json`, `std.json_dom`, `std.csv`, `std.toml`, `std.configparser`, `std.compress`, `std.zlib`.

```vyn
use std.{decimal, bigint, toml}

bill := apply_tax(120.00d, rate_pct = 0.10d)
a := bi_from_i64(123456789)
sq := bi_mul(a, a)
show `bill={bill} | a^2={bi_to_str(sq)}`
bi_free(move a)
bi_free(move sq)
```

---

## Bài 19: Nhóm Mạng, HTTP/TLS, Web, WebSockets, gRPC, MCP & Cơ Sở Dữ Liệu
**19 modules:**
- **Mạng & Web:** `std.{net, socket, tls, http, requests, fetch, url, ws, web, grpc, mcp, mcp_python, async_io}`
  - `std.net` & `std.socket`: TCP/UDP/DNS thuần WinSock2 & POSIX.
  - `std.tls`: HTTPS out-of-the-box trên Windows (WinHTTP Schannel) + OpenSSL 3.x trên Linux/macOS (`https_get`, `https_post_json`, TLS 1.2/1.3, ALPN `h2`).
  - `std.http`, `std.requests`, `std.fetch`, `std.web`, `std.ws`, `std.url`: HTTP client/server, phiên cookie, SSE streaming, router `:param`, WebSocket RFC 6455, tường lửa chống SSRF IPv4/IPv6 (`url_str_is_public_http`).
  - `std.grpc`: Protobuf v3 + HTTP/2 + HPACK + Unary RPC.
  - `std.mcp` & `std.mcp_python`: SDK xây dựng MCP Server JSON-RPC 2.0 / FastMCP & bộ đọc thư viện/AST Python thuần Vyn.
- **Cơ sở dữ liệu:** `std.{sqlite, postgres, mysql, redis, kv_acid, db_pool}`
  - `std.sqlite`: SQLite3 nhúng sẵn (`winsqlite3.dll`/`libsqlite3`).
  - `std.postgres`: Giao thức dây PG Wire v3.0 thuần Vyn + **PostgreSQL 14–17 `SCRAM-SHA-256`**.
  - `std.mysql`: MySQL/MariaDB Wire v10 thuần Vyn.
  - `std.redis`: Redis RESP2/RESP3 + `RedisPipeline`.
  - `std.kv_acid` & `std.db_pool`: Kho KV ACID nhúng không cần DLL với WAL CRC-32 (`begin`/`commit`/`rollback`), `SqlBuilder` chống SQLi, `SqlitePool` & `db_migrate_sqlite`.

```vyn
use std.{sqlite, url, web}

assert(not url_str_is_public_http("http://169.254.169.254/latest/meta-data/"))
assert(web_route_match("GET", "/api/v1/users/7", "GET", "/api/v1/users/:id"))

db := sqlite_open(":memory:") or return
_ := sqlite_exec(db, "CREATE TABLE items (id INTEGER PRIMARY KEY, name TEXT);")
_ := sqlite_exec(db, "INSERT INTO items (name) VALUES ('Vyn Flow');")
st := sqlite_prepare(db, "SELECT id, name FROM items WHERE id = ?1;") or return
_ := sqlite_bind_i64(st, 1, 1)
if sqlite_step(st) == 100 => show `DB: #{sqlite_col_i64(st, 0)} = {sqlite_col_text(st, 1)}`
sqlite_finalize(st)
sqlite_close(db)
```

---

## Bài 20: Nhóm Xác Thực, Mật Mã, Kiểm Thử Bảo Mật SecTest v3.0 & Đa Luồng
**20 modules:**
- **Crypto, Auth & OS Identity:** `std.{crypto, auth, os_auth, secrets, jwt, cap, taint, shield}`
  - `std.auth`: RFC 9106 **`Argon2id` `v=19`**, `BLAKE2b`, `PBKDF2`, `HKDF`, `TOTP`/`HOTP`, `OAuth2 PKCE`, `RbacPolicy`.
  - `std.os_auth`: Kernel CSPRNG (`BCryptGenRandom`/`getentropy`), `SID`/`UID`, Win32 DPAPI, Credential Vault.
  - `std.crypto`, `std.secrets`, `std.jwt`: SHA-256, so sánh hằng thời gian `ct_eq_str`, sinh token ngẫu nhiên mật mã, ký & xác thực JWT HS256.
- **Deep Security Testing (`SecTest v3.0`):** `std.{sec_test, sec_fuzz, sec_oracle, sec_sast, sec_corpus, sec_meta, sec_instr, sec_mutate}`
  - Greybox fuzzer 64KB-bitmap + REDQUEEN CmpLog + LibAFLGo directed fuzzing + SAST v2 (16 luật CWE) + xuất báo cáo SARIF 2.1.0 + Dudect kiểm tra rò rỉ thời gian + Mutation Tester.
- **Đa luồng & Phân tán:** `std.{threading, futures, sync, crdt}`
  - Luồng OS không GIL, `ThreadPool`/`Future`, `AtomicI64`, `SpinLock`, `RwLock`, và cấu trúc hội tụ `CRDT` (`GCounter4`, `LWWReg`).

---

## Bài 21: Nhóm Desktop GUI Native (Photon-D2D & WebView) & Game 2D/3D + Phần Cứng
**23 modules:**
- **Desktop GUI (11 modules):** `std.{photon, ui, gui, html, css, ui_tailwind, ui_layout, ui_render, ui_js, ui_signal, webview}`
  - **Photon-D2D (`std.ui` + `std.gui` + `std.photon`):** Ứng dụng desktop thuần HTML5 + CSS3 + Tailwind + JS với tăng tốc phần cứng Direct2D HiDPI, tốn **< 12 MB RAM**, **0 Electron / 0 WebView**! Xem mẫu hoàn chỉnh tại [`examples/ui/antigravity_ui.vyn`](../../examples/ui/antigravity_ui.vyn) và [`examples/ui/responsive_dashboard.vyn`](../../examples/ui/responsive_dashboard.vyn).
  - **WebView (`std.webview`):** Host Chromium/Edge nhẹ gọn khi cần đầy đủ chuẩn trình duyệt.
- **Game Engine & Audio (8 modules):** `std.{game, game2d, game3d, game_ecs, game_physics, game_render, math3d, audio}` — ECS hướng dữ liệu, vật lý vật rắn, toán học 3D SIMD (`vec3`, `vec4`, `quat`, `mat4`), âm thanh WASAPI.
- **Hệ điều hành, IoT & Bán dẫn (4 modules):** `std.{kernel, ring_bridge, iot, semiconductor}` — thanh ghi Ring-0/MMIO, cầu nối giao tiếp, mô phỏng mạch/IoT.

---

## Bài 22: Nhóm AI, LLM, CUDA GPU, Lượng Tử Hóa & Agent Harness
**25 modules:** `std.{ai, ai_math, ai_nn, ai_autograd, ai_engine, ai_gguf, ai_quant, ai_lora, ai_local, ai_serve, ai_agent, ai_harness, ai_eval, agent_toolkit, cuda, npu, faiss, llama, vllm, transformers, torch, onnx, safetensors, tiktoken, quant}`

- **Suy luận & Huấn luyện LLM/ML:** `std.ai_gguf` (đọc GGUF), `std.safetensors`, `std.onnx`, `std.ai_quant` / `std.quant` (lượng tử 1-bit BitNet/BNN, Q4_0, Q8_0 chạy nhân AVX2), `std.ai_lora` (LoRA + AdamW 8-bit), `std.vllm` (`PagedKvCache`), `std.llama`, `std.transformers`, `std.torch`, `std.tiktoken` (BPE tokenizer), `std.faiss` (tìm kiếm vector L2).
- **GPU & NPU:** `std.cuda` (biên dịch JIT PTX trực tiếp qua `nvcuda.dll`/`libcuda.so` không cần `nvcc`!), `std.npu`.
- **AI Agent Production:** `std.ai_harness`, `std.ai_agent`, `std.agent_toolkit` (công cụ file/grep/edit có sandbox), `std.ai_eval` (chấm điểm tự động), `std.ai_serve` (router & prompt cache).

---

# PHỤ LỤC THAM CHIẾU NHANH

## Phụ Lục A: Danh Sách Built-In Intrinsics & Từ Khóa

- **Từ khóa lõi:** `fn`/`def`, `struct`, `data`/`record`, `enum`, `interface`, `impl`, `use`, `const`/`comptime`, `var`/`mut`/`let`, `move`, `isolated`, `if`, `elif`, `else`, `unless`, `guard`, `when`, `for`, `par_for`, `in`, `step`, `down`, `repeat`, `while`, `until`, `loop`, `break`, `continue`, `return`, `pass`, `do`, `end`, `and`, `or`, `not`, `as`, `where`, `true`/`false`/`True`/`False`, `spawn`, `async`, `await`, `unsafe`, `show`, `Table`.
- **Built-in Intrinsics hay dùng:**
  - Nhập/xuất & Kiểm thử: `show`, `print`, `println`, `assert`, `stdin_read_line`, `args_count`, `args_get`.
  - Độ dài & Bộ đệm: `len`, `str_len`, `str_byte`, `str_slice`, `str_eq`, `buf_new`, `buf_push`, `buf_push_str`, `buf_get`, `buf_set`, `buf_len`, `buf_free`, `ibuf_new`, `ibuf_push`, `ibuf_get`, `ibuf_set`, `ibuf_len`.
  - Kết quả & Hệ thống: `ok`, `err`, `to_json`, `fs_read_file`, `fs_write_file`, `clock_ns`, `sleep_ms`, `sqrt_f64`, `abs_f64`, `ushr64`, `popcnt64`, `cpu_threads`, `cpu_simd_tier`.

## Phụ Lục B: Từ Điển Mã Lỗi Biên Dịch (`E0010`–`E0605`)

| Mã lỗi | Ý nghĩa | Cách sửa nhanh |
| :---: | :--- | :--- |
| `E0010` / `E0020` | Lỗi từ vựng / cú pháp | Kiểm tra chuỗi chưa đóng, từ khóa `pass`, hoặc dấu `:` trong `struct` |
| `E0030` | Không tìm thấy module `use` / `@cImport` | Kiểm tra tên module `use std.<tên>` hoặc đường dẫn `.h` |
| `E0101` / `E0102` | Lưu `&T` trong `struct` hoặc trả `&T` khỏi hàm | Trả theo giá trị hoặc dùng `T ! E` |
| `E0201` | Đọc lại biến sau khi đã `move` | Chỉ dùng biến trước khi `move` hoặc nhân bản trước |
| `E0202` | Dùng biến `isolated` trong `spawn` không có `move` | Ghi rõ `move x` khi chuyển vào `spawn` |
| `E0203` | `move` biến ngoài vào trong vòng lặp | Cấp phát bên trong vòng lặp hoặc không `move` biến ngoài |
| `E0204` | Sửa biến ngoài trong `par_for` (Data Race) | Chỉ ghi vào phần tử rời rạc `p.field` hoặc `arr[i]` |
| `E0301` | Sửa biến khai báo bất biến (`:=` / `let`) | Đổi sang `var x = ...` hoặc `mut x := ...` |
| `E0401`–`E0404` | Sai kiểu / sai kiểu trả về / tên chưa khai báo / sai số tham số | Khớp kiểu, thêm `use std.<mod>`, kiểm tra chữ ký hàm |
| `E0405` | Hàm có kiểu trả về nhưng thiếu `return` ở nhánh rơi qua | Thêm `return` hoặc nhánh `else` đầy đủ |
| `E0406` / `E0407` / `E0408` | Chia 0 hằng số / `break` ngoài vòng lặp / `struct` đệ quy vô hạn | Sửa mẫu số, đặt `break` trong vòng lặp, tách đệ quy |
| `E0501` | Thiếu Capability I/O (`std.cap`) | Truyền `FsCap` / `NetCap` hợp lệ |
| `E0502` | Đưa `tainted[str]` chưa làm sạch vào sink nguy hiểm | Làm sạch qua `std.taint` (`sanitize_sql_id`, `sanitize_shell_arg`...) |
| `E0503` | Gọi thao tác `unsafe` ngoài khối `unsafe { ... }` | Dùng API an toàn trong `std.*` hoặc bọc trong `unsafe { ... }` |
| `E0601` | Cấp phát heap bên trong hàm `@no_alloc` | Bỏ cấp phát động hoặc bỏ `@no_alloc` |
| `E0602` | Lệch kích thước hình học `Tensor` lúc biên dịch | Sửa chiều `[B, S, D]` khớp công thức |
| `E0603` / `E0604` | Lỗi VM `comptime` hoặc thất bại `comptime_assert` | Kiểm tra biểu thức hằng và điều kiện assert |

## Phụ Lục C: Lộ Trình Tự Học Chuẩn 4 Tuần & Bảng Liên Kết Đủ 143 Module

- **Tuần 1 — Thành thạo Cú Pháp Thuần Vyn Flow (Bài 1–8):**
  Chạy `examples/basics/flow_syntax_showcase.vyn`, luyện `:=`/`var`, `data`, `enum`, `fn =>`, `when`, `guard`, `1..=n`, `step`/`down`, `repeat`, `[...]`, `|>`, `T ! E`. Làm bài tập CLI bằng `std.{fs, cli, str, fmt}`.
- **Tuần 2 — Perceus 0-GC, Containers & Thuật Toán (Bài 9–11, 15–17):**
  Làm chủ `move`, `ByteBuf`/`IntBuf`, `std.ds` (`DynIntVec`, `StrMap`), `std.algo` (`sort_i64`, `heap`, `dsu`), `std.graph` (`graph_dijkstra`), Generics `std.vec`, và `Table[T]` SIMD.
- **Tuần 3 — Full-Stack Web, Database, Security & Desktop GUI (Bài 12–13, 19–21):**
  Dựng REST API + SQLite/PostgreSQL + JWT + SSRF guard (`std.{net, web, sqlite, postgres, jwt, url}`), kiểm thử bảo mật bằng `std.sec_test`, và dựng app Desktop `< 12 MB` bằng Photon-D2D (`examples/ui/antigravity_ui.vyn`).
- **Tuần 4 — Data Science, AI/LLM, GPU & Production Ship (Bài 14, 18, 22):**
  Xử lý bảng dữ liệu với `std.{dataframe, stats, linalg, ml}`, chạy AI/CUDA/Agent (`std.{ai_gguf, cuda, ai_harness, mcp}`), đo hiệu năng bằng `std.bench`, và phát hành binary cứng hóa bằng `vync build -O3 --shield --emit-map`.

> **Tra cứu chi tiết toàn bộ 143/143 module chuẩn (`std/*.vyn`) theo bảng chữ cái và theo từng domain:** mở [**`docs/STDLIB_FULL_REFERENCE.md`**](../STDLIB_FULL_REFERENCE.md).
