# 第三方补丁（vendor/）

本目录存放打了局部补丁的第三方 crate 源码副本，通过根 `Cargo.toml` 的 `[patch.crates-io]` 引入。它们已排除在 Cargo 工作区之外（`[workspace] exclude = ["vendor"]`），不受 `cargo fmt` 或 `cargo clippy --workspace` 检查。

每份副本均来自 crates.io 发布的正式版本，除本文列出的改动外与上游源码逐字一致，并移除了 `examples/`、`Cargo.toml.orig`、`.cargo_vcs_info.json` 等与构建无关的文件。所有补丁点在源码中均以 `Wisp patch` 或 `Wisp vendoring` 注释标出。

| crate | 版本 | 上游 commit | 平台 | 解决的问题 |
| --- | --- | --- | --- | --- |
| [wry](#wry-0570) | 0.57.0 | `792d0359ba6501a4fc360ece17de2ae42329a47c` | macOS | 建 WebView 时抢前台；自定义协议处理器泄漏；后台线程完成协议响应导致崩溃 |
| [tao](#tao-0371) | 0.37.1 | `37b7e8bc90a050e93be988df636f322c3ef147b6` | macOS | 销毁窗口后视图与窗口委托对象不释放 |
| [notify](#notify-820) | 8.2.0 | `a1d7c2d8f80786679d58ec6d5986a1d4278bc8cf`（`notify/` 子目录） | Windows | 文件监听线程每 100 ms 空转唤醒 |
| [tray-icon](#tray-icon-0251) | 0.25.1 | `b09ceda9f7357b4a1f6bc361fd912a7dfca077cc` | Windows | 托盘「离开检测」定时器停不下来，UI 线程持续唤醒 |
| [oar-ocr / oar-ocr-core](#oar-ocr--oar-ocr-core-0100) | 0.10.0 | `f755256f260d3760a062a6051d23826958972c33` | 全部 | 只用文字检测与识别，却经特性合并链进全部图片解码器（含 AV1 编码器）和带 C 代码的 `tokenizers`；检测框与识别输入和官方 PaddleOCR 产线有像素级差异 |

**共性处理与守护机制**

- **抑制上游警告**：所有副本都在 `src/lib.rs` 添加了 crate 级 `#![allow(warnings)]`。因为路径依赖不像 registry 依赖那样自动附带 `--cap-lints allow`，不加此属性会导致 CI 的 `RUSTFLAGS=-D warnings` 将上游的弃用或未知 cfg 警告直接判错。
- **升级守护单测**：每个补丁都配有专属单测——一旦 `Cargo.lock` 中对应 crate 不再指向 vendor（出现 `source`）、版本号变化或补丁代码丢失，单测即失败，提醒维护者在升级依赖时评估是否移除或移植补丁。

---

## wry 0.57.0

**1. 遵守 `focused(false)`，建 WebView 时不激活应用**（`src/wkwebview/mod.rs`，`src/lib.rs` 的 `focused` 文档注释）

上游在 macOS 上每次创建 WebView 都会无条件调用 `NSApplication.activate()`，导致 `focused(false)` 失效。Wisp 的面板、截图 Overlay 与固定窗口均为非激活窗口（非激活 NSPanel，上屏不应抢前台），如果创建阶段激活应用，前台会被从用户当前应用夺走、菜单栏也随之切换。补丁将 `activate()` 限制为仅在 `attributes.focused` 为 `true` 时调用；设置与引导窗口仍使用 `focused(true)`，行为不变。

上游相关：[tauri-apps/wry#1866](https://github.com/tauri-apps/wry/pull/1866)（同一问题的修复 PR）、[tauri-apps/tauri#12055](https://github.com/tauri-apps/tauri/issues/12055)、[tauri-apps/tauri#14102](https://github.com/tauri-apps/tauri/issues/14102)。

**2. 修复自定义协议处理器泄漏**（`src/wkwebview/mod.rs`、`src/wkwebview/class/url_scheme_handler.rs`）

每个自定义协议（Wisp 注册了 `wisp`、`tauri`、`ipc` 三个）的处理器由 `new` 创建（引用计数 +1），随后 `setURLSchemeHandler:forURLScheme:` 再次 retain，但上游从未释放 `new` 持有的那次引用，导致每建一个 WebView 泄漏三个处理器对象。补丁在注册后立即释放自身引用，使处理器随 WebView 配置一并销毁；同时为处理器类补上 `dealloc`，释放 `webview_id` 的 C 字符串后再调用 `[super dealloc]`。

**3. 异步协议响应切回主线程完成**（`src/wkwebview/class/url_scheme_handler.rs`）

异步自定义协议（Tauri 的 `ipc://` 运行在异步命令完成线程，以及 Wisp 的 `wisp://`）触发响应闭包时，上游直接在回调线程执行「核对任务有效 → `didReceiveResponse:` / `didReceiveData:` / `didFinish` → 释放 WebView 引用」。若此时主线程正好销毁 WebView（WebKit 先触发 `stopURLSchemeTask:`），后续 `did*` 调用会抛出 Objective-C 异常，在 release 构建（`panic = "abort"`）下直接进程崩溃，且 WebView 的最后一次释放也可能落在后台线程。

补丁在闭包不处于主线程时，将整段逻辑经 `dispatch_async_f(&_dispatch_main_q, …)` 投递到主线程执行（`libdispatch` 属于 `libSystem`，不新增依赖）；若已在主线程（同步处理器、404 路径）则原地执行，与上游一致。

**4. 移除 `[[example]]` 目标**（`Cargo.toml`）：副本不含 `examples/`。

- **守护单测**：`windows::native::tests::wry_is_patched_so_unfocused_webviews_do_not_activate_the_app`（`apps/desktop/src-tauri/src/windows/native/mod.rs`）。
- **升级检查**：升级 tauri / wry 时，核查上游 macOS 实现是否已遵守 `focused`、`url_scheme_handler::create` 后是否释放处理器，以及响应闭包是否在主线程完成 `did*` 调用。若均已修复，删除 `[patch.crates-io]` 的 `wry` 条目与本目录；否则移植仍需的改动。完成后在 macOS 运行一次 window lab（开启 `WISP_WINDOW_LAB_INPUT_PROBE=1` 一并覆盖 `overlay_keys`），确认 Overlay 正常接收按键且 Wisp 未抢占系统前台。

---

## tao 0.37.1

**1. `TaoView::dealloc` 补全 `[super dealloc]`**（`src/platform_impl/macos/view.rs`）

上游覆写的 `dealloc` 只清理了自有状态而未调用 `[super dealloc]`，导致视图对象及 `NSView` 持有的一整套对象（`_NSViewLayoutAux`、`NSTextInputContext`、`NSTrackingArea`、子视图数组等）永久泄漏，每销毁一次窗口（面板回收 / 卸载、Overlay、固定窗口、设置窗口）都会残留一套。补丁先注销 `initWithTao:` 注册的 `NSViewFrameDidChangeNotification` 观察者，再调用 `[super dealloc]`。父类显式写死为 `NSView`，避免对象被 KVO 替换 isa 后动态取父类引发递归。

**2. `TaoWindowDelegate::dealloc` 补全 `[super dealloc]`**（`src/platform_impl/macos/window_delegate.rs`）

同样补上 super 调用（父类为 `NSResponder`），并在之前先从 `NSDistributedNotificationCenter` 注销 `initWithTao:` 注册的主题变化观察者，确保对象释放后不再收到通知。窗口的 `delegate` 在上游 `windowWillClose:` 中已清空，AppKit 不会再向其发消息。

**3. 移除 `[[example]]` 目标**（`Cargo.toml`）：副本不含 `examples/` 与 `Cargo.lock`。

上游相关：[tauri-apps/tao#1327](https://github.com/tauri-apps/tao/issues/1327)（macOS 关闭窗口后 `NSWindow`、wry 父视图与 `TaoWindowDelegate` 不释放）。另注：tao 0.37.1 的 `create_window` 对 `NSWindow` 多做了一次 retain，该问题不在本补丁中修改，由应用层 `windows::native::adopt_window`（`apps/desktop/src-tauri/src/windows/native/macos.rs`）补偿，本补丁不改变窗口引用计数。

- **守护单测**：`windows::native::tests::tao_is_patched_so_destroyed_windows_free_their_views`（`apps/desktop/src-tauri/src/windows/native/mod.rs`）。
- **升级检查**：升级 tauri / tao 时，检查上游 `view.rs` 与 `window_delegate.rs` 的 `dealloc` 是否已调用 super。若已修复则删除 `[patch.crates-io]` 的 `tao` 条目与本目录；否则移植第 1、2 处改动。完成后在 macOS 上用 window lab 跑 `WISP_WINDOW_LAB_RECYCLE_STRESS=220` 观察 malloc 斜率，并带 `NSZombieEnabled=YES` 跑一次完整实验台，确认无过度释放。

---

## notify 8.2.0

**问题背景**

Wisp 常驻一个 `notify` 监听用于设置文件热加载（`settings::watcher`，Windows 侧监听配置目录）。上游 Windows 后端（`ReadDirectoryChangesWatcher`）的服务线程 `notify-rs windows loop` 在循环中调用 `WaitForSingleObjectEx(wakeup_sem, 100, TRUE)`——即便磁盘毫无变化，也每 100 ms 超时唤醒一次去 `try_recv` 命令通道。只要监听存在，进程就会持续产生约 10 次/秒的唤醒（远超 Wisp 空闲主进程 ≤ 0.2 次/秒的预算）。macOS（FSEvents）与 Linux（inotify + mio）后端无此问题；上游 `notify 9.0.0-rc.5` 仍保留该写法。

**1. 改为无限期可警报等待**（`src/windows.rs`，`ReadDirectoryChangesServer::run`）

将超时改为 `INFINITE`（仍为可警报等待）。无需 100 ms 轮询的原因如下：

- 监听句柄发出的每条命令（`watch`、`unwatch` 及 `Drop` 触发的 `Stop`）在 `send` 后都会调用 `ReleaseSemaphore(wakeup_sem)` 立即唤醒服务线程；信号量上限为 1，多条命令只唤醒一次并由 `try_recv` 循环一次取尽；若命令在 `try_recv` 之后、进入等待之前到达，信号量已为 1，等待会立即返回；
- `ReadDirectoryChangesW` 的完成例程（`handle_event`，含目录被删或出错时投递的 `Unwatch`）作为 APC 在可警报等待期间执行，执行完毕返回 `WAIT_IO_COMPLETION`，循环随即回到 `try_recv`。

**2. `configure` 后补发信号量唤醒**（`src/windows.rs`，`ReadDirectoryChangesWatcher::configure`）

上游此处未主动唤醒线程，原靠 100 ms 超时捎带处理；改为无限期等待后若不补发唤醒，`rx.recv()` 将永久阻塞。虽然 Wisp 不调用 `configure`，但补上此步以保证补丁自身语义完整。

**实测效果**：在 Windows 上仅替换 `notify` 做对照测量（`scripts/perf/windows-thread-wakeups.ps1`，120 s 窗口），`notify-rs windows loop` 线程唤醒从约 10 次/秒降至 0，空闲主进程合计从约 10 次/秒降至 ≤ 0.1 次/秒；`settings::watcher` 全部单测（含真实 `ReadDirectoryChangesW` 事件、rename 保存与 `Drop` 停止的端到端用例）均正常通过。

- **守护单测**：`settings::watcher::tests::notify_is_patched_so_the_windows_watcher_sleeps_until_an_event`（`apps/desktop/src-tauri/src/settings/watcher.rs`）。
- **升级检查**：升级 notify 时，查看上游（`notify-rs/notify`，`src/windows.rs` 中 `ReadDirectoryChangesServer::run`）是否已移除 100 ms 超时。若已移除则删掉 `[patch.crates-io]` 的 `notify` 条目与本目录；否则移植第 1、2 处改动，并在 Windows 上运行 `scripts/perf/windows-thread-wakeups.ps1` 复测空闲唤醒。

---

## tray-icon 0.25.1

**问题背景**

`tauri 2.12.2` 所用的托盘实现。Windows 托盘图标收不到 `WM_MOUSELEAVE`，`tray-icon` 因而用 15 ms 定时器（`WM_USER_LEAVE_TIMER_ID`）检测光标离开：悬停期间每次 `WM_MOUSEMOVE` 记录位置并重置定时器，每拍检查光标是否仍在图标矩形内，离开则 `KillTimer` 并发出 `TrayIconEvent::Leave`。

上游定时器回调先执行 `userdata.last_position.take()`，仅在取到 `Some` 时才做检查。光标在图标上静止一拍（15 ms）后，位置已被取走，后续每拍都得到 `None` 并直接返回——**既不检查光标位置，也不关闭定时器**，直到下次 `WM_MOUSEMOVE` 重新写入位置。这会造成三类常驻唤醒：

- 光标停在图标上（例如按 Esc 关闭右键菜单后离开电脑）：定时器永不停止，UI 线程每秒约 64 次 `WM_TIMER`；
- 光标停住后，第一下移动直接落到图标之外（如停在边缘再移走或快速甩出）：壳层不再向托盘窗口发送 `WM_MOUSEMOVE`，定时器从此常驻直到下次悬停；
- 读取光标或图标矩形失败时（安全桌面、图标隐藏、资源管理器重启），上游同样直接返回且保留定时器。

上游 `0.26.1` 仍是相同写法。Wisp 只使用 `Click` 事件（按下时刷新权限或惰性检查更新），不使用 `Enter` / `Move` / `Leave`。

**1. 为离开检测定时器设置上界**（`src/platform_impl/windows/mod.rs`）

- `WM_MOUSEMOVE` 重设定时器时，将已读取到的图标矩形缓存至 `leave_rect` 并将停表计数 `leave_ticks` 清零（上游此处本就要调用 `Shell_NotifyIconGetRect`，缓存无额外开销）；
- `WM_TIMER` 每拍只调用 `GetCursorPos` 与缓存矩形比对，不再每拍跨进程查询资源管理器。若光标不在图标内或读取失败，立即 `KillTimer`、`entered = false` 并发出 `Leave`；若光标仍在图标内，计数递增，连续 `LEAVE_TIMER_STILL_TICKS`（32）拍（约 0.5 s 无新 `WM_MOUSEMOVE`，即光标已静止）后执行 `KillTimer` 并保持 `entered = true`，待下次图标上发生 `WM_MOUSEMOVE` 再重启定时器。定时器最多比悬停多运行约 0.5 s，不会产生常驻周期唤醒；
- **已知代价**：光标停住超过约 0.5 s 后若第一下移动直接落在图标外，会漏掉该次 `Leave`（上游在同样场景下本来也会漏掉，且还会让定时器常驻）。

> **`Cargo.lock` 注意事项**：`tray-icon` 在 `Cargo.lock` 中需保持与 registry 版本一致的依赖解析（`windows-sys 0.61.2`）。路径补丁重解析时 Cargo 会倾向复用工作区已有的 `0.60.2`，需手工改回并确保 `cargo metadata --locked` 通过。

- **守护单测**：`tray::tests::tray_icon_is_patched_so_the_leave_timer_never_outlives_the_hover`（`apps/desktop/src-tauri/src/tray/mod.rs`）。
- **升级检查**：升级 tauri / tray-icon 时，检查上游（`tauri-apps/tray-icon`，`src/platform_impl/windows/mod.rs` 的 `WM_TIMER` 分支）是否已修复。修复后可删除 `[patch.crates-io]` 的 `tray-icon` 条目与本目录；否则移植第 1 处改动。无论哪种情况，升级后都需在 Windows 上跑一次 `scripts/perf/windows-tray-probe.ps1`（`-Mode Input` 与 `-Mode Post`），验证悬停、静止与移开后的 UI 线程唤醒。

---

## oar-ocr / oar-ocr-core 0.10.0

**问题背景**

Wisp 本地 PP-OCRv6 仅在 ORT 工作进程中调用 `oar-ocr` 的 `OAROCRBuilder`（文字检测 + 识别），但上游依赖配置导致以下多余内容被一并打进安装包：

- `oar-ocr` 与 `oar-ocr-core` 默认开启了 `image` 和 `imageproc` 的 default features（`imageproc` 默认又打开 `image/default`）。经 Cargo 特性合并，整个工作区的 `image` 被迫编译全部图片编解码器（avif + `rav1e` 编码器、exr、tiff、webp、gif、qoi 等），`wisp-capture` 的 `image::load_from_memory` 随之将它们全部链接进二进制；
- `oar-ocr-core` 无条件依赖 `tokenizers`（其 `onig` 特性带 Oniguruma C 代码），而该依赖仅用于公式识别；
- 上述传递依赖额外带入 92 个 crate（含 `rav1e`、`exr` 等 BSD 许可项）进入第三方许可清单。

实测对比（相同 release profile 最小程序，macOS arm64，仅解码 PNG + JPEG 基线为 `567 584 B`）：直接依赖上游调用 det + rec 为 `1 959 872 B`（+1.39 MB），应用本补丁后降至 `1 066 304 B`（**+0.50 MB**）。

**1. 新增 `formula` 特性**（两个 crate 的 `Cargo.toml`；`oar-ocr-core/src/domain/adapters/mod.rs`、`oar-ocr-core/src/predictors/mod.rs`、`oar-ocr/src/oarocr/structure.rs`）

将 `oar-ocr-core` 的 `tokenizers` 改为可选依赖，新增 `formula = ["dep:tokenizers"]`，按该特性条件编译公式识别适配器与预测器。`oar-ocr` 同步新增 `formula = ["oar-ocr-core/formula"]`，条件编译 `OARStructureBuilder` 的公式相关字段、构造、`with_formula_recognition` 与识别步骤；关闭时 `recognize_formulas` 返回空且 OCR 前不涂白公式区域（与上游未配置公式模型时行为一致），并同步条件编译三处强依赖公式识别的单测。

**2. 新增 `image-formats` 特性**（两个 crate 的 `Cargo.toml`）

将 `image` 与 `imageproc` 设为 `default-features = false`（OCR 仅处理内存像素，`imageproc` 用到的轮廓、形态学与距离变换均不依赖默认特性），新增 `image-formats = ["image/default"]`（`oar-ocr` 转发至 `oar-ocr-core`）。

以上两个新特性均加入 `default`，默认构建与上游完全兼容；Wisp 以 `default-features = false` 依赖 `oar-ocr` 以同时关闭两者。改动按可回馈上游的形态实现（仅增特性开关与 `#[cfg]`），已在全开与全关两种组合下编译通过。

**3. 清理与补齐许可**：`oar-ocr` 移除 `[[example]]` 目标（副本不含 `examples/` 与 `docs/`）；`oar-ocr-core` 发布包原缺许可证文件，副本补入了同仓库（取自 `oar-ocr` 发布包）的 Apache-2.0 `LICENSE`。两个发布包均无 NOTICE 文件。

**4. 预处理与后处理与官方 PaddleOCR 产线逐像素对齐**（新增 `oar-ocr-core/src/processors/opencv/`；改动 `processors/resize_detection.rs`、`db_bitmap.rs`、`db_score.rs`、`db_postprocess.rs`、`sorting.rs`、`resize_recognition.rs`、`models/recognition/crnn.rs`、`utils/transform.rs`、`utils/mod.rs` 及 `oar-ocr/src/oarocr/processors.rs`）

官方产线（PaddleX 3.7）的输出受 OpenCV 与 `pyclipper` 的定点运算、坐标约定及并列取舍影响，上游近似实现会导致检测框偏移 1–2 像素、边界区域未能通过 `box_thresh` 且识别输入像素不一致（6 张黄金样例图 × tiny / small 仅 317 / 397 行满足「文字一致且 IoU ≥ 0.9」）。补丁将关键步骤按 OpenCV 4.10 / Clipper 6.4.2 通用代码路径移植到 `processors::opencv`（保留出处与许可声明）并接入原管线：

- **检测输入尺寸**：比例与截断改用双精度，32 对齐改用 Python `round()` 语义（银行家舍入：`max(int(round(x / 32) * 32), 32)`）；修正上游 `(x + 16) / 32 * 32` 对 16 奇数倍向上取整的问题（如高度 528 算成 544，官方为 512）；
- **图像缩放**：移植 `cv2.resize` 的 `INTER_LINEAR`（半像素中心、11 位定点系数、纵向移位舍入，恰好 2 倍缩小时走 `INTER_AREA`），取代上游缩小时会加宽抗锯齿核、导致若干灰度级偏差的 image-rs `Triangle`；`DetResizeForTest` 默认使用移植版（`with_filter` 仍支持切回 image-rs 滤波器），识别输入同步切换；
- **DB 后处理**：移植 `cv2.minAreaRect`（Sklansky 凸包 + 旋转卡壳，沿用 float 运算与并列取舍）与 `cv2.boxPoints`；`box_score_fast` 使用 `cv2.fillPoly` 掩码（坐标先截断为整数，含 8 连通边线像素）并以双精度求均值，`box_thresh` 按十进制值比较；`unclip` 改用 `pyclipper` 整数外扩（坐标截断、圆角 `ArcTolerance 0.25`、远离零舍入、起点与 Clipper 一致），取代上游 Clipper2 浮点外扩；轮廓按 `cv2.findContours(RETR_LIST)` 顺序（发现顺序倒序）取前 `max_candidates` 个；缩放回原图采用双精度乘法与银行家舍入；
- **文本行裁剪**：按 PaddleX `CropByPolys.get_minarea_rect_crop` 先取检测框最小外接矩形再裁剪；`get_rotate_crop_image` 输出尺寸取两组对边最大长度的截断（上游为四舍五入），并在整张原图上用 `cv2.warpPerspective(INTER_CUBIC, BORDER_REPLICATE)` 定点双三次（1/32 像素量化、`A = -0.75`、15 位系数）采样，取代上游先裁外接矩形（边缘复制而非取真实邻点）再做浮点 Catmull-Rom（`A = -0.5`）的做法；整数轴对齐框直接拷贝（与定点双三次在整数位置等价）；
- **识别输入宽度**：`int(48 * max_wh_ratio)` 与 `ceil(48 * w / h)` 改用双精度（消除上游 `f32` 偶发差一列），超过 3200 时整批拉到 3200；
- **阅读顺序**：`sort_quad_boxes` 改按第一个顶点（左上角）排序，与 PaddleX `SortQuadBoxes` 一致（上游按外接矩形最小值）。

**移植代码的许可证登记**：OpenCV 4.5.0 起整体采用 Apache-2.0，上述源文件头部仍保留原 3-clause BSD 声明（Intel / Willow Garage / OpenCV Foundation / Itseez），两者均要求二进制分发附带许可与版权声明，因此已在 `scripts/licenses-extra.json` 登记为 `opencv`（`Apache-2.0 AND BSD-3-Clause`）；Clipper 6.4.2 为 `BSL-1.0`（已在 `clipper.rs` 头部保留原声明），同样在清单中登记一项。两份声明原文完整保留于 `processors/opencv/` 源码注释中。

所有改动均以 `Wisp patch` 标出并保持原有公开接口兼容（新增 `processors::opencv`、`utils::get_minarea_rect_crop`、`DBPostProcess::apply_map` / `box_score_fast_cv`、`OCRResize::paddle_widths`、`DetResizeForTest::opencv_linear`），上游单测（除需真实 ONNX Runtime 的一项外）全部通过。对齐结果由 `crates/wisp-local/tests/ocr_opencv_parity.rs` 守护（参考数据位于 `tests/fixtures/ppocr/parity/`，由官方 Python 函数生成）：缩放与裁剪逐字节相同，最小外接矩形逐位相同，外扩顶点序列与 DB 框完全相同；补丁后同一像素输入下的 `ocr_live` 黄金样例在两档模型上文字与框完全一致。

- **守护单测**：`oar_ocr_is_patched_so_unused_image_codecs_and_c_code_stay_out`（`crates/wisp-local/tests/ocr_vendor_patch.rs`，覆盖补丁 1–3）；`crates/wisp-local/tests/ocr_opencv_parity.rs`（覆盖补丁 4，补丁丢失编译失败，行为偏离比对失败）。
- **升级检查**：升级 oar-ocr 时，检查上游是否已提供等价特性开关（`imageproc` 关闭默认特性、`tokenizers` 可选）及等价对齐实现。若有则删除 `[patch.crates-io]` 两行与本目录并改用上游特性；否则将上述补丁移植到新版本，重新执行 `pnpm run licenses`，用 `cargo tree -i rav1e`、`cargo tree -i onig_sys` 确认无多余依赖进入依赖图，并跑通 `ocr_opencv_parity` 与 `ocr_live` 黄金样例。
