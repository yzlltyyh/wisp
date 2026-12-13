# scripts/perf —— 性能采集、冒烟与门禁

本目录包含三端空闲开销采集脚本、`WISP_SMOKE` 冒烟运行器、性能记录格式定义（`wisp.perf/1`）以及基线比对门禁。CI（`.github/workflows/ci.yml`）的冒烟、会话后测量与面板回收对照作业均调用这里的脚本，门禁基线位于 `baselines/`。

| 文件 | 作用 |
| --- | --- |
| `measure-macos.sh` / `measure-linux.sh` / `measure-windows.ps1` | 各平台空闲采样脚本（分别采集主进程与 WebView 进程的 RSS、CPU、唤醒频率），交由 `record.mjs` 汇总。三端均支持 `--dry-run`（`-DryRun`，CI 在对应 runner 上验证），也支持 `--exercise` / `--settle`（`-Exercise` / `-Settle`）测量「用过之后」的空闲，并自动把应用日志传给 exercise（`WISP_LOG`）与 `record.mjs` 核对（`idle.session`）。传入 `--app` 时附带 `--autostart` 启动：macOS / Linux 默认隔离 HOME（Linux 同时隔离 XDG 目录）并写入测量设置（`--settings preset`：关闭更新检查、日志级别 `debug`，见 `exercise.mjs`）；**Windows 无法隔离**（Wisp 使用系统已知文件夹），使用 `-App` 时必须显式加 `-UseRealProfile` 确认。macOS 另提供 `--window-end`，可将采样终点钉在 exercise 结束后的固定秒数 |
| `exercise.mjs` | 会话后测量的「模拟使用」脚本：往剪贴板写入一批典型条目（文本 / 代码 / 链接 / 颜色值 / 长文 / PNG），再依次唤出并关闭输入面板与剪贴板面板；**每一步通过应用 debug 日志核对状态**（防止面板因失焦提前隐藏、再次 `--trigger` 反而重新打开），结束时确保无面板残留在屏幕上。支持 `--write-settings <settings.json>` 写入测量设置 |
| `macos-thread-wakeups.py` / `linux-thread-wakeups.py` / `windows-thread-wakeups.ps1` | 空闲唤醒的**按线程归因工具**：在采样窗口首尾各读一次各线程的唤醒 / 上下文切换与 CPU，列出活跃线程、唤醒次数及等待点。Windows 版无需管理员权限，输出线程名（`GetThreadDescription`）、起始模块 + 偏移及等待原因；`-Stacks <文件>` 可经 `cdb` 非侵入附加转储等待栈，`-SelfTest` 用于自检 |
| `windows-tray-probe.ps1` | Windows 托盘图标「离开检测」定时器的专项复测（对应 `vendor/tray-icon` 补丁）：定位 Wisp 托盘窗口与图标，按 `-Mode Input`（`SendInput` 经资源管理器转发，最贴近真实悬停）或 `-Mode Post`（直接投递托盘回调消息）执行「停在图标上」「停 100 ms 后移开」两个场景，只统计托盘 UI 线程的上下文切换。需要交互式桌面，运行期间会移动光标并在结束时复位；退出码 `0` 通过、`1` 定时器未停、`2` 资源管理器未转发（结论无效） |
| `macos-webkit.py` | macOS 上按「负责进程」筛选归属于 Wisp 的 WebKit XPC 进程并采集 `phys_footprint`（由 `measure-macos.sh`、`run-smoke.mjs` 调用） |
| `compare-records.mjs` | 将多份性能记录的空闲指标并排成对比表（用于 CI 会话后测量及 `panel-recycle` 作业摘要） |
| `macos-webview-probe.swift` | macOS `--dry-run` 使用的最小 WKWebView 探针，用于验证 WebView 归属及 CPU / 唤醒采样 |
| `record.mjs` | 将原始采样汇总为 `wisp.perf/1` 性能记录，按 JSON Schema 校验后输出到 `target/perf/<date>-<os>.json`（可用 `--out` 指定路径） |
| `latency-report.mjs` | 从 Wisp 日志或冒烟报告统计 `prepare→shown` 的 p50 / p95；支持按 `page=` 分组（单列冷唤出）、拆分 `ready→窗口上屏 / 成为 key`，并统计每次启动后的首次唤出与 Overlay 上屏耗时 |
| `run-smoke.mjs` | 以 `WISP_SMOKE=1 WISP_FAKE_LLM=1` 启动构建产物，等待其写出冒烟报告并退出；传入 `--webview`（默认关闭）时会在 macOS / Linux 上每秒采样 WebView 内存并写入报告的 `webview` 段（仅记录，见下文） |
| `smoke-gate.mjs` | 将冒烟报告或性能记录与基线比对的门禁脚本（`--ci` 为 CI 口径；`--require-webview` / `--expect-state` / `--expect-views` / `--webview-gate` 见[门禁规则](#门禁规则smoke-gatemjs)） |
| `perf-record.schema.json` / `smoke-report.schema.json` | 性能记录与冒烟报告的正式 Schema（JSON Schema 2020-12） |
| `lib.mjs` | 脚本公共模块：统计计算、日志解析与 JSON Schema 校验（仅依赖 Node 内置模块） |
| `baselines/` | 门禁基线目录（见[基线](#基线)）：`macos.json`（本机 macOS 26）、`macos-15.json`（GitHub `macos-15` runner） |
| `examples/` | 格式样例与自检用的真实记录（`smoke-gate.mjs --self-test` 会校验）：`smoke-report.failed-run.json` 是一份未通过的真实冒烟输出（`TranslateText` 未被处理，按预期失败；`log_file` 改为相对路径）；`perf-post-{hot,recycled}.macos-15.json` 是构建 runner 基线所用的两份会话后记录 |

## 常用命令

```bash
# 本机 600 s 空闲测量：经 LaunchServices 启动 release 包（WebView 精确归属）→ 预热 30 s → 测量 → 退出。
# 默认以隔离的 HOME（临时目录）与 --autostart 启动：不读写真实配置 / 剪贴板历史、不弹引导（--home / --app-args 可改）；
# 本机已有 Wisp 在运行时用另一个 identifier 构建，否则新实例会经单实例锁转发给已有的 Wisp
pnpm tauri build --config src-tauri/tauri.no-updater.conf.json --config '{"identifier":"io.github.yzlltyyh.wisp.perf"}'
bash scripts/perf/measure-macos.sh --app target/release/bundle/macos/Wisp.app --idle 600 --settle 60
#   测量已在运行的实例：--pid <pid>（从访达 / open 启动的实例才能精确归属 WebView）
#   可加 --latency-log ~/Library/Logs/wisp/wisp.log 与 --smoke target/smoke-report.json（可重复）

# 冒烟：fake-llm 构建 → 运行 → 门禁
pnpm tauri build --debug --no-bundle --features fake-llm --config src-tauri/tauri.no-updater.conf.json
node scripts/perf/run-smoke.mjs --profile debug
node scripts/perf/smoke-gate.mjs target/smoke-report.json scripts/perf/baselines/macos.json        # 本机门禁
node scripts/perf/smoke-gate.mjs target/perf/<date>-macos.json scripts/perf/baselines/macos.json   # 空闲记录与基线比较

# 会话后的 WebView 内存（macOS 预算 ≤ 55 MiB）：exercise.mjs 灌剪贴板（30 条文本 + 3 张 PNG）、用一次输入面板与
# 剪贴板面板，然后测两个窗口（在仓库根目录运行；会改写系统剪贴板，本机运行时灌完写回原来的文本）——
#   回收前：静置 5 s，采样终点钉在 exercise 结束后 32 s（--window-end；起点随脚本开销浮动，约 7–10 s），离回收（最后一次
#           隐藏 + 45 s ≈ exercise 后 43 s）留约 11 s；
#   回收后：静置 60 s、采样 60 s（约 63–125 s）。CI 的 macOS 冒烟作业跑的就是这两段。
# --expect-state 由应用日志核对：采样窗口里面板已隐藏（debug 日志）、窗口的实际状态是预期的那一种（回收时长
# windows::manager::panel_recycle_after 变了会直接失败）；--expect-views 核对两个视图都用到了；--require-webview 要求 WebView
# 精确归属且 3 个进程都测到；--webview-gate hard 才是硬门禁：回收后按 55 MiB，回收前按 100 MiB 防退化上限。给了基线时
# 主进程按基线的 gate.session_rss_main 判退化、核对 launch_env=true（MallocSpaceEfficient 生效；CI 在 runner 上用
# baselines/macos-15.json）。隔离 HOME 里的测量设置关闭了更新检查；预热 35 s
EX='node scripts/perf/exercise.mjs --views input,clipboard --texts 30 --images 3'
bash scripts/perf/measure-macos.sh --app target/release/bundle/macos/Wisp.app --warmup 35 --exercise "$EX" --settle 5 --idle 25 --window-end 32 --out target/perf-post-hot.json
node scripts/perf/smoke-gate.mjs target/perf-post-hot.json scripts/perf/baselines/macos.json --ci --require-webview --expect-state hot --expect-views input,clipboard --webview-gate hard
bash scripts/perf/measure-macos.sh --app target/release/bundle/macos/Wisp.app --warmup 35 --exercise "$EX" --settle 60 --idle 60 --out target/perf-post-recycled.json
node scripts/perf/smoke-gate.mjs target/perf-post-recycled.json scripts/perf/baselines/macos.json --ci --require-webview --expect-state recycled --expect-views input,clipboard --webview-gate hard
node scripts/perf/compare-records.mjs 回收前=target/perf-post-hot.json 回收后=target/perf-post-recycled.json

# 给已有的基线补 / 刷新冒烟段（空闲段原样保留）
node scripts/perf/record.mjs --update scripts/perf/baselines/macos.json --smoke target/smoke-release.json --smoke target/smoke-debug.json

# 自检（不需要应用）
bash scripts/perf/measure-macos.sh --dry-run      # 编译 WKWebView 探针，验证 WebView 归属与采样
node scripts/perf/record.mjs --self-test
node scripts/perf/smoke-gate.mjs --self-test
node scripts/perf/latency-report.mjs --self-test
node scripts/perf/run-smoke.mjs --self-test
node scripts/perf/compare-records.mjs --self-test
node scripts/perf/exercise.mjs --self-test
```

### WebView 进程的归属与测量

主进程与 WebView 进程的内存、CPU 和唤醒频率**分别**采集：前端在面板隐藏后必须停掉所有 `rAF`、定时器、Observer 与 CSS 动画，否则造成的空闲泄漏只会暴露在 WebView 进程上。

| 平台 | 归属方式 | `webview_attribution` |
| --- | --- | --- |
| macOS | 在 `com.apple.WebKit.*` 进程中筛选「负责进程」（`responsibility_get_pid_responsible_for_pid`）为 Wisp 的项。只有经 LaunchServices 启动（访达、`open`、登录项、`--app <Wisp.app>`）时 Wisp 才是自身负责进程，匹配结果精确；若从终端或 IDE 直接启动二进制（`./target/release/wisp-desktop`、`pnpm dev`），负责进程为终端，只能按「同一负责进程且启动不早于 Wisp」近似匹配，可能混入同终端启动的其他 WebKit 应用 | `responsible` / `responsible-approx`（门禁告警） |
| Linux | 主进程后代中进程名以 `WebKit` 开头的进程（`WebKitWebProcess`、`WebKitNetworkProcess`） | `descendants` |
| Windows | 主进程后代中的 `msedgewebview2.exe` | `descendants` |

如果未能匹配到任何 WebView 进程，所有 WebView 指标均记为 **`null`**（而非 `0`），原因写入 `notes`。门禁会据此判定为「WebView 预算未验证」（本机门禁失败、CI 告警），不会误作 `0 MiB` 放行。

## 性能记录 `wisp.perf/1`

`record.mjs` 输出的记录（默认 `target/perf/<date>-<os>.json`）与 `baselines/<os>.json` 共用此格式。完整 Schema 见 `perf-record.schema.json`，样例见 `examples/perf-record.example.json`。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `schema` | `"wisp.perf/1"` | 格式版本号 |
| `ts` | string | 生成时间（ISO 8601，UTC） |
| `os` | `macos` / `windows` / `linux` | 目标平台 |
| `os_version`、`arch`、`machine` | string \| null | 系统版本、CPU 架构、机型（用于解释基线差异） |
| `version` | string | 应用版本（默认读取 `apps/desktop/package.json`） |
| `build` | `release` / `debug` / null | 空闲测量对应的构建类型 |
| `idle` | object \| null | 空闲测量数据，见下表 |
| `latency` | object \| null | 唤出延迟统计，见下表 |
| `smoke` | object \| null | 冒烟摘要，**按构建类型分组**：`{ release?: {…}, debug?: {…} }`，见下文 |
| `gate` | object（可选，仅基线） | 门禁覆盖参数：`max_ready_timeouts`（默认 0）、`regression`（退化比例阈值，默认 0.1）、`floor`（各指标噪声下限，逐项覆盖默认值，见「门禁规则」）、`session_rss_main`（会话后窗口即含 `idle.session` 记录的主进程内存参考值，MiB：取同环境实测回收前 / 回收后两窗口较大者，按 `regression` 与 `floor.rss` 判退化） |
| `notes` | string[]（可选） | 备注信息 |

**`idle` 字段**

| 字段 | 单位 | 说明 |
| --- | --- | --- |
| `duration_s`、`samples` | s、个 | 采样总时长与样本数 |
| `memory_metric` | string | `rss_*` 统计口径：macOS 为 `phys_footprint`（`proc_pid_rusage`，与活动监视器「内存」一致，不含共享系统框架页；缺少系统 `python3` 时退回 `rss`）、Linux 为 `rss`、Windows 为 `working_set`；缺此字段的旧记录按 `rss` 处理。门禁仅在口径一致时比较内存 |
| `rss_main`、`rss_main_max` | MiB | 主进程内存平均值与峰值（macOS `phys_footprint`、Linux `VmRSS`、Windows `WorkingSet64`） |
| `rss_webview`、`rss_webview_max` | MiB \| null | WebView 进程内存总和的平均值与峰值（同口径） |
| `webview_processes` | 个 \| null | 计入统计的 WebView 进程数（峰值） |
| `webview_attribution` | string \| null | WebView 归属方式，见上节 |
| `cpu_avg`、`cpu_max` | % | 主进程 CPU（单核百分比）：窗口内累计 CPU 时间差 ÷ 墙钟时间；`cpu_max` 为相邻采样间隔峰值 |
| `cpu_webview_avg`、`cpu_webview_max` | % \| null | WebView 进程合计 CPU，仅对相邻样本均存活的进程求差，防止进程增减引起跳变 |
| `cpu_total_avg` | % \| null | 主进程与 WebView 合计 CPU，空闲 CPU 预算（< 0.1%）按此项判定 |
| `wakeups`、`wakeups_webview` | 次/s \| null | 主进程与 WebView 合计唤醒频率；不可得时为 `null`，原因写入 `notes` |
| `wakeups_method` | string \| null | 采集方法：`top-idlew`（macOS 无 sudo）、`powermetrics-idlew`（macOS sudo，仅取 `idle_wakeups`，与 IDLEW 同口径——`intr_wakeups` 已包含它不可相加）、`nr_wakeups`（Linux schedstats）、`voluntary_ctxt_switches`（Linux 近似）、`context-switches`（Windows 近似：按线程求上下文切换差值，窗口内退出的线程不计入以避免累计数误减） |
| `notes` | string[] | 测量过程说明（含本次运行的更新检查次数、启动后时刻及是否落在采样窗口内） |
| `launch_env` | boolean \| null（可选） | macOS 专用：取自应用日志 `preflight … launch_env=`，反映经 LaunchServices / LaunchAgent 启动时 `Info.plist` 的 `LSEnvironment`（`MallocSpaceEfficient=1`）是否生效（读不到日志、旧版本或其他平台为 `null`）。从终端直接启动时为 `false`（分配器配置未生效，macOS 26 上主进程约多占 8 MiB） |
| `session` | object \| null（可选） | 会话后空闲（`--exercise`）核对信息，由样本文件时刻（`meta exercise_start_ms` / `exercise_end_ms` / `settle_s`）与应用日志（`--app-log`）联合生成，时刻均为 exercise 结束后的秒数。基础字段：`settle_s`、`window_s`（采样区间 `[起, 止]`）、`traces` / `shown`（exercise 后日志中的 perf 追踪数与面板显示次数，读不到日志为 `null`）、`recycles_s` / `unloads_s`（回收 / 空闲卸载时刻）、`state`（`hot` 采样结束前未回收/卸载、`recycled` / `unloaded` 采样开始前已发生且窗口内无新发生、`mixed` 窗口内发生、`unknown` 读不到日志）、`log`（日志文件名）。debug 级日志补充字段（测量设置默认开启 `advanced.log_level = debug`，无 debug 行时为 `null` / `unknown`）：`panel`（`hidden` 窗口开始前已开始隐藏且期间未上屏、`visible` 测到可见面板、`unknown`）、`views`（按顺序上屏过的视图）、`hides`（隐藏原因计数，`unlogged` 表示 Rust 内部直接隐藏）、`last_hide_s`（最后一次开始隐藏时刻）、`clipboard`（应用记录到的新剪贴板条目按类型计数；若内容与已有历史重复只置顶不新增，记为 `touched`，常见于 Windows 真实目录连测）、`log_lines`（采样窗口内写出的日志行数） |
| `activity` | object（可选） | 采样窗口内的用户活动（从 debug 日志解析）：macOS 剪贴板轮询各档时长（`tiers_s`）、复制次数（`copies`）及无法用 exercise 解释的活跃档时长（`user_active_s`）。检测到有人操作时，`smoke-gate` 会将 CPU 与唤醒判定降为告警 |

**`latency` 字段**

公共字段包括：`source`（`log` / `smoke`）、`metric`（固定为 `prepare_to_shown_ms`）、`count`（面板显示次数）、`p50`、`p95`、`max`、`mean`（单位 ms，冒烟来源无 `mean`）、`ready_timeouts`、`first_token_p50`、`first_token_p95`（仅日志来源）。分位数统一采用最近秩法（排序后取第 ⌈p·n⌉ 个样本，不插值）。日志来源另含以下扩展字段：

| 字段 | 说明 |
| --- | --- |
| `overlay_count`、`overlay_p50` / `p95` / `max` | 截图流程的 `overlay_ms`（触发到首块屏 Overlay 上屏，预算 ≤ 150 ms） |
| `pages.{warm,recycled,cold}` | 按 perf 日志 `page=` 分组的 `count`、`prepare→shown` 分位数（`p50` / `p95` / `max`）与 `ready_timeouts`，分别对应热页面、回收后的新页面与空闲卸载后重建的冷唤出（预算 ≤ 150 ms）。**冷唤出不计入主指标**（主指标 100 ms 预算面向热/回收页面）；无 `page=` 字段的旧日志全计入主指标。`pages.cold.window` 为冷唤出原生外壳上屏耗时（`prepare→window_ms`），冷唤出硬门禁以此为准 |
| `split.{ready_to_window,ready_to_key,ready_to_shown}` | `ready` 之后的 Rust 侧细分耗时：`window_ms − ready_ms`（原生窗口上屏）、`key_ms − ready_ms`（输入 / 剪贴板视图成为 key 窗口）、`shown_ms − ready_ms`，各自包含 `count`、`p50`、`p95`、`max` |
| `first_show` | 每次启动后的首次面板唤出：`count`（启动次数）、`ready_timeouts`、`not_shown`、`max`（`prepare→shown` 最大值）。每次启动取带 `prepare` 埋点且 `trace id` **最小**的记录（perf 日志在追踪结束时落盘，首次唤出可能晚于后续追踪写出）。启动边界以 `startup stage=tray_ready` 切分；若日志被截断完全没有 stage 行，才回退为按重复 `trace id` 切分 |

**`smoke.<build>` 字段**

由冒烟报告转换而来：`ok`、`cold_start_ms`（即 `startup.tray_ready_ms`，从内核建进程起算）、`panel_prewarm_ms`、`rss_main`（`rss_kb.end`，单位 MiB）、`rss_main_peak`（`rss_kb` 三值峰值）、`prepare_to_shown_p95`、`trigger_to_shown_p95`、`windows_end`、`memory_metric`（同冒烟报告）、`os_version`（录制系统版本，与当前报告系统大版本不同时 RSS 退化仅告警），以及 `rss_webview` / `rss_webview_peak` / `webview_attribution`（由 `run-smoke.mjs --webview` 采集的 WebView 合计 MiB，仅记录不比对）。

**会话后的空闲测量要点**

面板用过之后，Wisp 主进程与 WebKit 进程都必须回到零唤醒空闲状态。`measure-macos.sh --exercise "<命令>" --settle <秒>` 会在预热后先运行指定命令（以 `bash -e -c` 执行，任意步骤失败即终止；注入 `WISP_PID` / `WISP_BIN` / `WISP_LOG`），静置 `--settle` 秒（默认 30）再开始采样，记录的 `idle.notes` 会标明「会话后空闲」并在 `idle.session` 中写入核对数据。

- **为什么必须用 `exercise.mjs`**：不要用「同一 `--trigger` 连发两次来开关面板」的裸命令——第二次 `--trigger` 拉起临时实例时可能导致面板先失焦隐藏，随后的触发反而把面板再次打开，导致采样时面板仍停在屏幕上。`exercise.mjs` 每步核对 debug 日志并在必要时补关，`smoke-gate --expect-state` 再二次核查 `session.panel`。
- **使用画像边界**：`exercise.mjs` 模拟的是「写入几十条剪贴板内容 + 唤出输入面板与剪贴板面板」，**不包含翻译流程**（未覆盖流式渲染与 `markdown-lite` 的内存占用，因 CLI 无带文本触发参数）；翻译后的内存表现需另行测量。
- **回收前与回收后两个窗口**：macOS 面板在末次隐藏 45 s 后自动回收（`windows::manager::panel_recycle_after`），因此同一次 exercise 后的空闲分为**回收前**（采样在回收前结束）与**回收后**（回收为新页面后的长期常驻状态）。静置后脚本还需约 3–4 s 获取 WebKit 归属与唤醒基数，实际窗口以 `session.window_s` 为准，测量「回收前」时须用 `--window-end` 将终点锁在回收时刻之前。冒烟报告自带的 `post_session_idle`（全部窗口隐藏/关闭后静置 10 s 的主进程 CPU 与唤醒）同样由 `smoke-gate` 按空闲预算把关。

## 基线

`baselines/<os>.json` 与普通性能记录格式相同。CI 的「选基线」步骤在 macOS 上优先查找 `baselines/macos-<系统大版本>.json`（按 `sw_vers` 主版本号），找不到再退回 `baselines/<平台>.json`；若基线文件不存在，门禁仅检查不依赖基线的预算项（CI macOS 冒烟会告警「RSS 退化门禁没有生效」）。目前仅 macOS 维护了基线：

| 文件 | 环境 | 内容 |
| --- | --- | --- |
| `macos.json` | 本机 macOS 26.4（Apple Silicon） | 空闲段为 600 s「从未显示」（fake-llm release `.app` 经 LaunchServices 启动、`launch_env=true`、屏幕解锁、无人操作）；冒烟段含 `smoke.release` / `smoke.debug`；延迟段含冷唤出；`gate.session_rss_main = 15.4` |
| `macos-15.json` | GitHub `macos-15` runner（macOS 15 / `VirtualMac2,1`，Apple 虚拟机：WebKit 无 GPU 进程、软件合成） | `smoke.release` 来自 runner release 冒烟；空闲段采用会话后 ② 回收后窗口（runner 无「从未显示」采样）并**保留 `idle.session`（`state = recycled`）**——`smoke-gate` 据此识别口径，拿「从未显示」记录与其对比时只判主进程内存；`gate.session_rss_main = 13.3`（两会话后窗口主进程较大者）；延迟段置空（虚拟机延迟不代表真机）；`gate.max_ready_timeouts = 2`（虚拟机 100 次连发偶发撞上 40 ms ready 兜底） |

两份基线的具体测量条件均写在各自 `notes` 字段中。由于 debug 构建未经优化，其 RSS 与耗时远高于 release，因此冒烟摘要按构建类型分开存放，门禁严格只与**同构建类型**比对：

- `smoke.release`：CI 的 macOS 冒烟为 release 构建，冒烟 RSS 硬门禁与它比对，必须来自 release 冒烟；
- `smoke.debug`：本机 debug 冒烟与它比对。

**录制本机基线**

```bash
# 两种冒烟各跑一次（release 先构建：pnpm tauri build --no-bundle --features fake-llm --config src-tauri/tauri.no-updater.conf.json）
node scripts/perf/run-smoke.mjs --profile release --out target/smoke-release.json
node scripts/perf/run-smoke.mjs --profile debug --out target/smoke-debug.json
# 空闲测量 + 两份冒烟 → 基线（fake-llm 的 release .app：pnpm tauri build --bundles app --features fake-llm --config src-tauri/tauri.no-updater.conf.json）
bash scripts/perf/measure-macos.sh --app target/release/bundle/macos/Wisp.app --idle 600 \
  --smoke target/smoke-release.json --smoke target/smoke-debug.json --out scripts/perf/baselines/macos.json
# 录完用 prettier 格式化（scripts/ 下的 JSON 由 pnpm format:check 检查）
pnpm exec prettier --write scripts/perf/baselines/
```

`record.mjs` 只接收 `ok: true` 的冒烟报告，且同一构建类型只能提供一份。若已有基线仅缺冒烟段或口径变更，用 `record.mjs --update <基线> --smoke …` 仅替换对应构建类型的冒烟段。当基线存在但缺少 `smoke` 段或缺少同构建类型冒烟段时，本机门禁与 CI macOS 冒烟均直接**失败**。若基线冒烟段的 `os_version` 与当前报告系统大版本不一致（例如用 macOS 26 基线去比 `macos-15` runner），RSS 退化比较降为告警（跨大版本 `phys_footprint` 不可直接横向比对），宽松绝对上限照常硬判——这也是 runner 需要独立基线的原因。

**录制或更新 runner 基线**（runner 镜像升级如换到 `macos-16` 时重做）：

1. 手动触发 CI（勾选 macOS 与冒烟），从产物 `smoke-macos` 下载 `smoke-report.json`、`perf-post-hot.json`、`perf-post-recycled.json`（确认会话后应用日志中含 `launch_env=true`）；
2. 以上述冒烟报告为冒烟段，按 runner 系统大版本另存基线：
   `node scripts/perf/record.mjs --update scripts/perf/baselines/macos.json --smoke <smoke-report.json> --out scripts/perf/baselines/macos-<大版本>.json`
   （`--update` 只替换 release 冒烟段，并随报告更新 `os_version`）；
3. 用 `perf-post-recycled.json` 的 `idle` 段替换空闲段并**保留 `idle.session`**，同步改写顶层 `os_version` / `machine`；将 `gate.session_rss_main` 设为两份会话后记录主进程内存的较大者；延迟段置空；在 `notes` 中写明来源与条件；
4. 提交新基线后手动再跑 2 次 CI，确认 runner 上冒烟 RSS 与会话后主进程内存波动在 10 % 以内（超出则在 `gate.regression` / `gate.floor` 中放宽并注明）。

如需恢复「从未显示」记录对 runner 基线的 WebView / CPU / 唤醒比对，可在 runner 上另录一段从未显示的空闲数据替换 `idle` 段并移除 `idle.session`。

## 冒烟报告（`app::smoke` 的格式，`schema: 1`）

设置 `WISP_SMOKE=1` 时，应用自动执行冒烟流程（启动 → 首次翻译 → 100 次连续触发 → 开关设置窗口与 Overlay → 会话后空闲），并将 JSON 报告写入 `WISP_SMOKE_REPORT` 指定路径（`run-smoke.mjs` 总会传入绝对路径；未设置时写到可执行文件所在 `target/` 下的 `smoke-report.json`），同时把冒烟日志复制到同目录同名 `.log`。只要报告写入成功，进程退出码即为 `0`（流程不通过体现在 `ok: false` 与 `failures` 中）；仅当写不出报告时以非 0 退出。

权威结构见 `apps/desktop/src-tauri/src/app/smoke.rs`，正式 Schema 见 `smoke-report.schema.json`（允许新增未列出字段），样例见 `examples/smoke-report.example.json`。

| 字段 | 说明 |
| --- | --- |
| `schema` | 数字 `1` |
| `ok`、`failures` | 流程是否通过；失败原因列表（英文） |
| `ts` | 写报告时间戳（Unix 毫秒） |
| `os`、`os_version`、`arch`、`version` | 平台、系统版本、CPU 架构、应用版本 |
| `debug_build` | 是否为 debug 构建（门禁据此区分 release / debug 口径） |
| `fake_llm` | 是否开启 `WISP_FAKE_LLM=1` |
| `duration_ms`、`log_file` | 冒烟总耗时；冒烟日志路径 |
| `startup.tray_ready_ms` | 冷启动到托盘就绪耗时（ms，从内核创建进程算起，含 exec / dyld / 首次 Gatekeeper 扫描）；`startup.pre_main_ms` 为其中到 `run()` 第一条语句的部分（取不到内核时刻时为 `null`，改从 `run()` 起算）；`startup.stages` 为按时间排序的 `[{ name, ms }]` |
| `panel_prewarm_ms` | 面板预热完成时刻（ms，自进程启动算起；失败为 `null`） |
| `first_translate` | 首次 `TranslateText`：`shown_ms`、`first_token_ms`（自触发起算）、`finished`（假流结束）、`elapsed_ms`；无追踪时整体为 `null` |
| `triggers` | 连续触发统计：`count`（100）、`shown`（面板显示次数）、`ready_timeouts`（触发 40 ms ready 兜底的次数）、`hangs`（3 s 内既未显示也未 ready 超时的次数）、`prepare_to_shown_ms` / `trigger_to_shown_ms` 均为 `{ p50, p95, max }`（最近秩法，无样本为 `null`） |
| `settings_window` | `opened`、`open_ms`、`closed`、`close_ms` |
| `windows` | `peak`（全程峰值窗口数）、`end`（结束时窗口数）、`labels_end`（结束时窗口 label 列表） |
| `post_session_idle` | 会话后空闲：全部窗口隐藏 / 关闭后静置 `seconds`（10 s）的主进程 `cpu_pct`（单核百分比）与 `wakeups_per_s`（仅 macOS，其他平台为 `null`） |
| `memory_metric` | `rss_kb` 口径：`phys_footprint`（macOS）、`working_set`（Windows）、`rss`（Linux）；旧报告缺此字段按 `rss` 处理 |
| `rss_kb` | 主进程内存（KiB，口径见 `memory_metric`，字段名沿用 schema 1）：`after_startup`、`after_triggers`、`end`；取不到时为 `null` |
| `webview` | **由 `run-smoke.mjs --webview` 写入**（默认关闭，因采样本身会扰动同次冒烟的延迟判定）：冒烟期间每秒采样的 WebView 进程合计内存（KiB，口径同 `memory_metric`）。含 `hot_kb`（会话后 10 s 空闲跳过前 2 s 的中位数）、`peak_kb`（全程峰值）、`processes`、`attribution`（macOS `responsible` / `responsible-approx`，Linux `descendants`）、`samples` / `hot_samples`、`series`（逐秒 `[距写报告秒数, KiB, 进程数]`）及 `notes`。Windows 不采样（无此段）。**仅记录不门禁**：冒烟在 20 s 内连发 100 次并频繁开关与面板共享 WebContent 进程的设置窗口和 Overlay，会话后几秒内 JS 堆尚未充分回收，读数随 GC 时机在 140–370 MiB 波动，与会话后测量的「回收前 / 回收后」不是同一口径 |

## 延迟日志格式（latency-report.mjs 的输入）

应用 `PerfMarks::finish` 每次追踪结束写一行 info 日志（macOS 位于 `~/Library/Logs/wisp/wisp.log`），未到达的阶段记为 `-`，所有毫秒数均从触发时刻起算：

```
2026-10-10T08:00:00.000Z INFO  wisp_desktop_lib::app::perf: perf trace=3 origin=hotkey session=7 method=ax selection_ms=4 prepare_ms=6 ready_ms=12 shown_ms=27 first_token_ms=310 ready_timeout=false
```

同时兼容 `perf latency {LatencyMarks 的 JSON}` 行；`perf paste …`、`startup stage=…` 等其他日志自动忽略。面板未显示（`shown_ms=-`）的追踪不计入分位数，但计入 `ready_timeouts`。

## 门禁规则（smoke-gate.mjs）

**退化判定公式**：超过 `基线 × 1.1`（可通过 `gate.regression` 调整）**且**超过 `基线 + 噪声下限`。许多空闲指标本身接近 0（如基线 0.01% CPU 多出 0.002 个百分点就是 +20%，基线 0 次/s 唤醒任何非零值都是无穷大），仅按比例会被测量噪声淹没，因此引入噪声下限：

| 指标 | 噪声下限（`gate.floor` 键名） | 取值依据 |
| --- | --- | --- |
| RSS（主进程 / WebView / 冒烟） | 0.5 MiB（`rss`） | 分配器页对齐与缓存抖动 |
| 空闲 CPU（主进程 / WebView） | 0.01 个百分点（`cpu`） | 600 s 内 60 ms CPU 时间；`ps` 计时粒度 10 ms |
| 空闲唤醒（主进程 / WebView） | 0.2 次/s（`wakeups`） | 10 分钟内 120 次偶发唤醒 |
| `prepare→shown` p95 | 2 ms（`latency`） | 计时与调度抖动 |
| 冷启动 | 20 ms（`cold_start`） | 进程创建与磁盘缓存抖动 |

以上下限基于测量分辨率确定，并经同机重复实测校验；必要时可在基线 `gate.floor` 中逐项覆盖（例如 `"gate": { "floor": { "cpu": 0.005 } }`）。

**绝对预算（不依赖基线）**

- **主进程空闲 RSS**：≤ 40 / 40 / 50 MiB（macOS / Windows / Linux）；冒烟结束时另设宽松上限：release ≤ 80 / 80 / 100 MiB，debug ≤ 256 / 256 / 320 MiB。
- **WebView 空闲内存**：≤ 55 / 80 / 60 MiB（macOS 判定「回收后」即用过后的常驻状态；「回收前」的 45 s 按 100 MiB 防退化上限判定；开启「空闲时卸载面板」可进一步降到接近 0，默认关闭）。
- **空闲 CPU（主进程 + WebView 合计）**：< 0.1%。
- **主进程空闲唤醒**：≤ 5 / 0.2 / 0.2 次/s（macOS 唯一周期源为 4 Hz 剪贴板 `changeCount` 轮询，额外留 1 次/s 给系统事件；Windows / X11 无自建周期唤醒源，留 0.2 次/s 容忍偶发事件——任何新增 ≥ 0.2 Hz 定时器都会触发超限；Windows 启动后 1–5 分钟内由 WebView2 转来的零星唤醒计入此项）。
- **启动与唤出延迟**：冷启动 ≤ 800 ms；`prepare→shown` p95 ≤ 100 ms（不含冷唤出）；冷唤出（`page=cold`）p95 ≤ 150 ms；`ready→窗口上屏 / 成为 key` p95 ≤ 100 ms；启动后首次唤出 `prepare→shown` ≤ 100 ms 且不允许 `ready` 超时；Overlay 上屏 p95 ≤ 150 ms。

**门禁处理矩阵**

| 检查项 | 本机门禁（默认） | `--ci`（GitHub runner） |
| --- | --- | --- |
| 报告格式、`ok`、`failures` 为空、fake LLM、启动与预热、首次翻译完成、100 次触发全显示、0 卡死、ready 超时 ≤ 上限、设置窗口开关后无残留窗口 | 失败 | 失败 |
| 启动后首次唤出触发 ready 超时（冒烟的首次翻译 / 连续触发第 1 次；性能记录的 `first_show`），不受 `gate.max_ready_timeouts` 放宽 | 失败 | 失败 |
| 性能记录 `first_show` 中存在未显示记录（真实日志中可能由 `NotReady` 等正当原因引起） | 告警 | 告警 |
| 冒烟主进程 RSS 超出宽松上限 | release 失败，debug 告警 | 同左 |
| 冒烟 RSS 退化（对比同构建类型基线；或基线缺少该构建类型冒烟段） | 失败 | macOS 失败，其他告警；基线冒烟段系统大版本不同时两种模式均降为告警 |
| 冒烟冷启动退化 | 告警 | 告警（runner 时间抖动较大） |
| `prepare→shown` p95 超预算 / 退化 | release 构建失败，debug 告警 | 告警 |
| 冷启动超预算 | release 构建失败，debug 告警 | 告警 |
| 空闲 RSS / CPU（主进程 + WebView 合计）/ 主进程唤醒超预算，或 RSS / CPU / 唤醒 / 延迟 p95 退化（性能记录） | 失败 | 告警；macOS release 且 WebView 精确归属（`responsible`，即经 LaunchServices 启动）时，主进程内存预算与退化比较失败 |
| 会话后窗口（含 `idle.session`）比对基线：跳过 WebView / CPU / 唤醒（口径不同：基线空闲段为「从未显示」或另一种会话状态）；主进程按 `gate.session_rss_main` 判退化（基线缺该项时告警），顶层 `os_version` 大版本不同时仅告警 | 失败 | 同左（经 LaunchServices 启动的 macOS release 记录；其他告警） |
| 从未显示记录（无 `idle.session`）比对会话后空闲基线（含 `idle.session`，如 runner 基线）：仅比对主进程内存（同环境从未显示不高于用过后，属偏宽上限），跳过 WebView / CPU / 唤醒并在摘要注明 | 主进程退化失败 | 同左（经 LaunchServices 启动的 macOS release 记录；其他告警） |
| 经 LaunchServices 启动的 macOS release 记录（`responsible`）启动环境未生效（`idle.launch_env = false`：`.app` 的 `Info.plist` 丢失 `LSEnvironment` 的 `MallocSpaceEfficient=1`，主进程会从约 13 MiB 涨回约 21 MiB）；记录缺 `launch_env` | 失败；缺少该项时仅 `--require-webview` 下失败，否则告警 | 同左 |
| 空闲 WebView 内存超预算（macOS 回收后 55 MiB；回收前按 100 MiB 防退化上限） | 失败 | 告警；传入 `--webview-gate hard` 时失败（CI 两段会话后窗口均传 hard） |
| 采样窗口内存在用户操作（`idle.activity` 检出复制或 exercise 无法解释的剪贴板轮询活跃档） | 空闲 CPU / 唤醒的预算与退化判定降为告警 | 同左 |
| `--require-webview`（`--webview-gate hard` 隐含）：未测到 WebView、归属不可靠（macOS 非 `responsible`）、进程数低于下限（macOS 3 / Linux 2 / Windows 3）、macOS 非 release | 失败 | 失败 |
| `--expect-state <hot\|recycled\|unloaded>`：无会话信息、读不到应用日志、exercise 未唤出面板、采样期间面板仍在屏或无法核对（`session.panel` 非 `hidden`，缺 debug 日志同算）、实际状态不符预期 | 失败 | 失败 |
| `--expect-views <视图,…>`：exercise 后指定视图未上屏（`session.views`；不限次数，面板重开时 `exercise.mjs` 会补关），或记录无视图信息 | 失败 | 失败 |
| 性能记录附加延迟项：冷唤出 p95、`ready→窗口上屏 / 成为 key` p95、首次唤出耗时、Overlay 上屏 p95 超预算 | 失败 | 告警 |
| 虚拟机记录：Apple 虚拟机（`machine` 以 `VirtualMac` 开头，即 `macos-15` runner）与 Hyper-V 虚拟机（Windows / Linux 且 `machine` = `Virtual Machine`，即 GitHub Windows / Linux runner）的 ready 超时次数、首次唤出 ready 超时与延迟预算（共享 vCPU、无 GPU、软件合成，延迟不代表真机，须以真机为准）。内存、CPU、唤醒与测量有效性照常判定；Apple 虚拟机 WebView 进程下限放宽为 2（无 GPU 进程） | 告警 | 告警 |
| 冒烟 WebView 合计（`run-smoke.mjs` 采样） | 只记录 | 只记录 |
| 未测到 WebView 进程（指标为 `null` 且未传 `--require-webview`） | 失败 | 告警 |
| WebView 归属为近似匹配（`responsible-approx`） | 告警 | 告警 |

若对比双方的唤醒测量方法不同，则跳过唤醒比对；主进程与 WebView 的 CPU 及唤醒各自独立与基线比较。

## 面板回收对照

目前 macOS 面板在末次隐藏 45 s 后回收并替换为干净页面，而 Windows / Linux 默认不回收（见 `windows::manager::panel_recycle_after`）。手动运行 CI 时勾选 `panel_recycle`（默认关闭，需同时保留 `linux_windows`）会触发 `panel-recycle` 作业，在 Linux（`ubuntu-22.04`）与 Windows（`windows-latest`）分别运行 `scripts/ci/panel-recycle-linux.sh` / `panel-recycle-windows.ps1`，为跨平台回收策略提供实测依据：

- 使用 release + `fake-llm` 构建与测量设置（关闭更新检查、日志级别 `debug`）；先做一次 20 s 不采样热身启动（预热二进制、共享库、WebView2 用户数据目录与磁盘缓存，确保三段起点一致），随后依次采集「从未显示」「用过之后（当前默认，不回收）」「用过并回收（`WISP_PANEL_RECYCLE_SECS=45`）」三段各 120 s 空闲（显式预热：Linux 60 s、Windows 40 s）；
- 每段均执行 `smoke-gate --require-webview`，后两段追加 `--expect-state` 与 `--expect-views`；**单段无效不中断流程**，待三段全测完、结果与 `compare-records.mjs` 对照表写入摘要后再按需以非零退出，记录与应用日志随产物上传（Linux 约 25 分钟，Windows 约 50 分钟）；
- Linux 运行在 `dbus-run-session` + Xvfb 中，由 `scripts/ci/sni-watcher.py` 在会话总线提供最小 `StatusNotifierWatcher`——否则 Wisp 会走「托盘不可用 → 打开设置窗口」的退化路径，将设置窗口 WebView 混入采样（日志出现该退化即判该段无效）；exercise 经 `xclip` 写入剪贴板；
- Windows 使用 runner 真实用户目录（见下文[Windows 的数据目录](#windows-的数据目录)），测量设置写入 `%APPDATA%\wisp\settings.json`，exercise 经 `powershell.exe`（STA）写入剪贴板；两端的剪贴板灌入均带 `--seed-optional`（失败只告警，实际写入条数记入 `session.clipboard`）；
- runner 属于共享 vCPU、无 GPU 虚拟机，其数据仅用于判断「用过之后是否回到从未显示的水平」，绝对值不作真机基线。

**决策口径**：若「用过之后」的 WebView CPU / 唤醒（`cpu_webview_avg`、`wakeups_webview`）回落到与「从未显示」相同水平（≈ 0）且 WebView 内存未明显高出一截，则保持不回收；否则在对应平台开启 `panel_recycle_after`（「用过并回收」即开启后的预期状态），并复测回收后的首次唤出延迟。

真机复测命令（与 CI 同为三段，可按需调长 `--idle`，均在仓库根目录执行）：

```bash
# Linux（X11 桌面会话里；release 构建：pnpm tauri build --no-bundle --features fake-llm --config src-tauri/tauri.no-updater.conf.json；灌剪贴板要 xclip）
EX='node scripts/perf/exercise.mjs --views input,clipboard --texts 30 --images 3'
bash scripts/perf/measure-linux.sh --app target/release/wisp-desktop --idle 300 --out target/panel-recycle-never.json
bash scripts/perf/measure-linux.sh --app target/release/wisp-desktop --exercise "$EX" --settle 30 --idle 300 --out target/panel-recycle-used.json
WISP_PANEL_RECYCLE_SECS=45 bash scripts/perf/measure-linux.sh --app target/release/wisp-desktop --exercise "$EX" --settle 60 --idle 300 --out target/panel-recycle-recycled.json
node scripts/perf/compare-records.mjs 从未显示=target/panel-recycle-never.json 用过之后=target/panel-recycle-used.json 用过并回收=target/panel-recycle-recycled.json
```

Linux 默认隔离 HOME，同时把 `XDG_CONFIG` / `DATA` / `CACHE` / `STATE` 重定向到临时目录并写入测量设置；`XAUTHORITY` 未设时沿用真实 `~/.Xauthority`。因隔离环境下 GTK / fontconfig / Mesa 用户缓存为冷状态，默认预热 60 s（可用 `--warmup` 调整）以确保缓存构建开销在采样开始前结束。`--exercise` 与应用共用同一套环境。

```powershell
# Windows（PowerShell 7；会读写当前用户真实的配置与数据，见下）。exercise.mjs 读 debug 级别的面板事件：先写入测量设置
# （改写真实的 settings.json：更新检查关闭、日志级别 debug），测完在设置里改回
node scripts/perf/exercise.mjs --write-settings "$env:APPDATA\wisp\settings.json"
$ex = 'node scripts/perf/exercise.mjs --views input,clipboard --texts 30 --images 3'
./scripts/perf/measure-windows.ps1 -App target/release/wisp-desktop.exe -UseRealProfile -Warmup 40 -Idle 300 -Out target/panel-recycle-never.json
./scripts/perf/measure-windows.ps1 -App target/release/wisp-desktop.exe -UseRealProfile -Warmup 40 -Exercise $ex -Settle 30 -Idle 300 -Out target/panel-recycle-used.json
$env:WISP_PANEL_RECYCLE_SECS = '45'; ./scripts/perf/measure-windows.ps1 -App target/release/wisp-desktop.exe -UseRealProfile -Warmup 40 -Exercise $ex -Settle 60 -Idle 300 -Out target/panel-recycle-recycled.json; Remove-Item Env:WISP_PANEL_RECYCLE_SECS
```

### Windows 的数据目录

Windows 端**无法隔离数据目录**：Wisp 通过 `dirs::config_dir()` 与 `dirs::data_local_dir()`（底层调用 `SHGetKnownFolderPath`）解析配置、数据与日志路径，WebView2 用户数据目录同样走系统已知文件夹，两者都不受 `%APPDATA%` / `%LOCALAPPDATA%` 环境变量影响。

因此 `measure-windows.ps1 -App` 启动的 Wisp 会直接读写当前用户的真实 `settings.json`、`clipboard.db`、WebView2 数据与日志，测量结果也受现有设置影响。脚本强制要求显式传入 `-UseRealProfile` 确认，建议只在专用测试账户、虚拟机或 CI runner 中运行。
