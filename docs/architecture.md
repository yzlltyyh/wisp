# 架构

本文面向贡献者，介绍 Wisp 的进程与模块划分、核心数据流，以及贯穿全仓库的设计约束。构建、测试与发版操作见[开发指南](development.md)，模型服务接入细节见[模型服务](providers.md)。

## 目录

- [总览](#总览)
- [仓库结构](#仓库结构)
- [Rust crate](#rust-crate)
- [桌面应用（src-tauri）](#桌面应用src-tauri)
- [前端](#前端)
- [IPC](#ipc)
- [一次划词翻译的路径](#一次划词翻译的路径)
- [窗口体系](#窗口体系)
- [平台层](#平台层)
- [多设备同步](#多设备同步)
- [离线模型与推理进程](#离线模型与推理进程)
- [数据与配置](#数据与配置)
- [安全与隐私](#安全与隐私)
- [性能设计](#性能设计)
- [Cargo feature](#cargo-feature)

## 总览

Wisp 是基于 [Tauri 2](https://tauri.app) 的桌面应用：由一个常驻的 Rust 进程承接全部核心逻辑，界面交由系统自带的 WebView 渲染（macOS 为 WKWebView、Windows 为 WebView2、Linux 为 WebKitGTK）。

```text
Wisp 进程（Rust，tokio 2 个 worker）
  app            启动顺序、运行时、日志、外观、权限、诊断导出、单实例与命令行
  hotkeys        全局快捷键的注册与回退、冲突检测、录制、扩展触发
  orchestrator   翻译 / 输入 / OCR / 截图直接翻译四条流程的状态机，流式请求的登记与回放
  windows        WindowManager：面板显示管线、定位与尺寸、固定窗口、悬浮剪贴板、截图覆盖层、设置窗口、wisp:// 协议
  clipboard_svc  剪贴板监听、记录、检索、识别与变换、统一的粘贴管线、连续粘贴
  settings       settings.json 等配置文件、热加载、钥匙串、模型能力缓存、同步凭据
  sync_svc       多设备同步：改动捕获、触发与去抖、同步状态广播、实时同步的探测任务（同步关闭时不打开任何资源）
  models_svc     离线模型：库存、下载队列、推理进程的槽位与生命周期（没用到离线模型时不创建任何资源）
  tray · updater · ipc · bus
      │ 调用
      ▼
  wisp-llm · wisp-prompts · wisp-clipboard · wisp-capture · wisp-platform · wisp-sync · wisp-local · wisp-text · wisp-types

        │ models_svc 按需启动、闲置释放（没用到离线模型时不存在）
        ▼
推理进程：ORT 工作进程（wisp-desktop --wisp-worker ort）· llama-server（由守护进程或 Job Object 托管）

        ▲ │  Tauri IPC：命令（invoke）· 事件 · Channel 流 · wisp:// 资源
        │ ▼

WebView（React 19 + Motion + Tailwind CSS 4）
  panel（翻译 · OCR · 剪贴板 · 输入 · 提示）· settings / onboarding · pinned · clipfloat · overlay（原生 TS）
```

四条贯穿全局的架构约束：

- **Rust 是唯一事实来源**：流程状态、配置、剪贴板历史与 API Key 均保存在 Rust 进程侧；WebView 仅负责呈现，可随时销毁重建而不丢状态。
- **平台差异收敛在固定边界**：`#[cfg(target_os)]` 只允许写在 `wisp-platform`、`wisp-capture`、`apps/desktop/src-tauri/src/windows/native/` 及 `lib.rs` 的插件注册中，其余业务代码一律通过 trait 调用平台能力。
- **非桌面 crate 不依赖 Tauri**：`crates/*` 均可脱离 WebView 单独运行测试与基准测试；`scripts/check-contract.mjs` 会自动校验该边界及 crate 间的[依赖白名单](#rust-crate)。
- **空闲时不占用额外资源**：不引入常驻周期定时器，窗口按需创建，HTTP 客户端、SQLite 连接与钥匙串句柄均延迟到首次使用时初始化。多设备同步默认仅由本机改动与用户活动触发、不轮询，唯一例外是用户主动开启的实验性「实时同步」（见[多设备同步](#多设备同步)）；离线模型只在用到时才读盘并拉起子进程，闲置后立即释放（见[性能设计](#性能设计)）。

## 仓库结构

```text
wisp/
├── apps/desktop/                 Tauri 应用
│   ├── src/                      前端（React + TypeScript）
│   ├── src-tauri/                Rust 入口（crate 名 wisp-desktop）
│   └── panel.html / settings.html / pinned.html / clipfloat.html / overlay.html   五个页面入口
├── crates/
│   ├── wisp-types/               共享数据类型（IPC、配置、持久化）
│   ├── wisp-text/                确定性的纯文本规则：文字分类、片段与跨行拼接、列表项判定、空白整理、合并段内换行（不依赖任何 crate）
│   ├── wisp-llm/                 四种协议的流式客户端
│   ├── wisp-prompts/             翻译与 OCR 的提示词、风格、语言检测、后处理
│   ├── wisp-clipboard/           剪贴板历史存储（SQLite + FTS5）
│   ├── wisp-capture/             屏幕捕获、裁剪、编码
│   ├── wisp-platform/            操作系统集成层（三端实现）
│   ├── wisp-sync/                多设备同步：端到端加密、WebDAV、本机副本与合并
│   └── wisp-local/               离线模型：目录、下载与校验、本机存储、推理进程的托管、本地与 PaddleOCR 云端的文字识别
├── vendor/                       通过 [patch.crates-io] 引入并打了补丁的上游 crate（wry、tao、tray-icon、notify、oar-ocr / oar-ocr-core）
├── scripts/                      检查、版本号、性能测量、截图、OCR 评测、发布脚本
├── docs/                         文档
└── .github/                      CI 与发布工作流
```

Cargo workspace 包含 `crates/*` 与 `apps/desktop/src-tauri`，pnpm workspace 包含仓库根与 `apps/*`。依赖版本由 `Cargo.lock` 与 `pnpm-lock.yaml` 锁定，Tauri 相关 crate 与前端 npm 包在清单中写明精确版本，Rust 工具链由 `rust-toolchain.toml` 锁定。

## Rust crate

```text
wisp-types  ←── 除 wisp-text 外的 crate 都依赖它（纯数据，只依赖 serde 与 serde_json）
wisp-text   ←── 需要共用文本规则的 crate 依赖它（确定性的纯文本规则，不依赖任何 crate）
wisp-llm       → wisp-types
wisp-prompts   → wisp-types、wisp-text（eval feature 另依赖 wisp-llm）
wisp-clipboard → wisp-types、wisp-text
wisp-capture   → wisp-types
wisp-platform  → wisp-types
wisp-sync      → wisp-types
wisp-local     → wisp-types、wisp-text（`ort` feature 另依赖 ort 与 oar-ocr）
wisp-desktop   → 以上全部 + tauri（wisp-text 只经其他 crate 间接使用）
```

crate 间的横向依赖仅允许指向 `wisp-types` 与 `wisp-text`（`wisp-prompts` 的 `eval` feature 除外），这两个基础 crate 不依赖任何工作区 crate。`wisp-text` 除开发依赖外零外部依赖，只承载确定性的纯文本规则（相同输入必得相同输出、无 I/O），版面与几何逻辑留给调用方。`scripts/check-contract.mjs` 会按上述白名单校验每个 crate 的直接依赖（含 dev / build 依赖）。

| crate | 职责 | 不负责 |
| --- | --- | --- |
| `wisp-types` | 跨 crate、跨 IPC 与持久化共享的数据类型及默认值；事件名常量；宽松配置解析 | 业务逻辑 |
| `wisp-text` | 跨模块共用的确定性纯文本规则。涵盖四个模块：`script`（按书写习惯分类：汉字、假名、全角形式不用空格分词，谚文与拉丁文用空格）；`join`（片段拼接补空格、跨行续接含断词还原/东亚标点直连/中英按全文惯例补空格、列表项判定——OCR 文本行拼装、PaddleOCR-VL 标题折行与剪贴板「合并为一行」共用）；`lines`（统一断行 `split_lines`，`\n`、`\r\n` 与单独 `\r` 处处视为换行，确保各处对「行数」「行首尾空白」口径一致；合并为一行；去空行；默认整理——统一换行符、去行尾空白、压缩连续空行、去首尾空行；合并段内换行 `reflow`——以空行分段，按续接规则连接段内硬换行，保留列表项、表格与对齐列，以及带缩进、提示符、时间戳或 `;` `{` `}` 结尾等明显代码/命令/日志特征的行，不合并独立短行、宁可少合并，详细规则与局限见 `lines::reflow` 文档注释，剪贴板「粘贴为…」与 OCR 排版共用）；`stream`（默认整理的流式版本，结果与整段版本一致） | 版面与几何（视觉行、分栏、缩进、段落边界由调用方判断）；I/O；任何外部依赖 |
| `wisp-llm` | OpenAI Chat Completions、OpenAI Responses、Anthropic Messages、Google Gemini 四种协议的请求构造与 SSE 流式解析；`<think>` 标签剥离；错误归一化；Base URL 规范化；模型列表获取与视觉能力判定；连接测试；参数降级与能力缓存；超时、重试与取消；16 ms 增量合并器；服务模板（含 PaddleOCR 模板；`paddle_ocr` 协议仅作服务商标记，所有 LLM 路径遇到它直接返回「未配置」）；`chat_template_kwargs` 方式关闭思考 | 提示词正文、Key 存储；PaddleOCR 的实际请求（位于 `wisp-local`） |
| `wisp-prompts` | 内置风格与用户覆盖项合并；模板渲染；翻译、词典式、润色、校对、提升译文与 OCR 的提示词装配；语言检测与翻译方向判定；术语匹配；token 估算；流式安全后处理（OCR 逐行与段落模式在末段执行默认整理）；缓存键；离线翻译 Index-Translate 的官方提示词格式（`PromptProfile::IndexTranslate`：单条 user 消息、中文语言名、将术语与风格写成约束）；评测运行器（`eval` feature，OCR 截图样本页面位于 `eval/ocr-pages/`） | 发起网络请求 |
| `wisp-clipboard` | SQLite（WAL）打开与迁移；记录管线（隐私规则 → 规范化 → 去重 → 验证码到期时间 → 写入 → 缓存）；内容类型推断；疑似密钥检测与应用排除名单；FTS5 trigram 全文检索与高亮（含收藏名称）；收藏与命名；保留策略与清理；图片与缩略图文件管理；最近条目的内存缓存；识别历史；`smart/` 智能识别模块：识别器注册表（`recognize.rs`，电话、邮箱、链接、验证码、单号、金额、证件号等各由独立 `Recognizer` 实现）、变换注册表（`transform.rs`，对应「粘贴为…」各项 `Transform`）及验证码检测（`otp.rs`，记录时据此计算到期时间） | 读取系统剪贴板（属于平台层）；识别结果不落库，按需实时计算 |
| `wisp-capture` | 并行捕获所有显示器（macOS 用 ScreenCaptureKit、Windows 用 xcap、X11 用 MIT-SHM / GetImage）；逻辑坐标到物理像素换算与裁剪；按长边缩放；PNG / JPEG 编码与体积回退；窗口列表查询 | 覆盖层窗口管理（属于桌面应用） |
| `wisp-platform` | 取词、粘贴、焦点、权限、应用信息、显示器与外观、剪贴板读写与监听、外部点击、快捷键环境、输入钩子与浮标、在场信息（输入空闲、电源、回到电脑前 / 解锁 / 唤醒）的 trait 及三端实现；系统资源信息（内存、性能核、磁盘空间）、内存压力监听、受托管子进程（守护进程、Job Object、孤儿清扫），详见[平台层](#平台层) | 窗口创建与绘制 |
| `wisp-local` | 离线模型核心实现（见[离线模型与推理进程](#离线模型与推理进程)）：编译进二进制的模型与运行时目录（文件、大小、SHA-256、下载地址）；`models/` 存储布局与安装记录；支持断点续传、多源切换、校验与解包的下载器；设备适配；`llama-server` 参数生成、启动与就绪判定；ORT 工作进程（入口、主进程客户端、帧协议）；PP-OCRv6 识别、版面检测、PaddleOCR-VL 文档流水线、文本行几何拼装（纯文本规则在 `wisp-text`）、OTSL 表格转换；PaddleOCR 云端客户端；引擎结果的流式包装；假引擎（`fake` feature） | 加载与释放策略（属于桌面应用 `models_svc`）；平台相关的进程托管（由桌面应用注入 `Launcher`，实现在 `wisp-platform`） |
| `wisp-sync` | 多设备同步核心实现（见[多设备同步](#多设备同步)）：端到端加密（PBKDF2 主密钥、HKDF 子密钥、ChaCha20-Poly1305 封装与分块流式封装）；混合逻辑时钟；记录、日志段与 head 编解码；`Remote` trait、WebDAV 客户端（reqwest + quick-xml）与测试用内存远端；本机副本 `sync.db`；settings / styles / glossary 的投影与反投影；连接、同步循环、压缩与清除服务器数据；只读探测（`Engine::peek`）与实时同步规划器（`realtime`，纯函数） | 读写本机配置、剪贴板与钥匙串（由桌面应用实现 `LocalStore` 提供）；调度执行同步（规划器只输出建议，由桌面端任务执行） |

提示词模板正文位于 `crates/wisp-prompts/templates/`，编译期通过 `include_str!` 编入二进制；内置风格的权威定义在代码内，用户修改仅持久化与默认值不同的字段。

## 桌面应用（src-tauri）

`apps/desktop/src-tauri/src/lib.rs` 只负责装配运行时、插件、`wisp://` 协议、初始化流程与命令注册。`run()` 第一步先检查子进程模式：当 `argv[1]` 为 `--wisp-worker` 或 `--wisp-guard` 时，直接进入对应工作进程或守护进程入口并在结束后退出，不初始化 Tauri、日志系统与单实例锁（见[离线模型与推理进程](#离线模型与推理进程)）。

各服务之间不互相持有直接引用，统一由 `state.rs` 的 `Deps` 装配，运行时按需经 `app.state::<AppState>()` 获取彼此，避免循环依赖。

| 模块 | 职责内容 |
| --- | --- |
| `app/` | 启动顺序（托盘就绪后所有初始化异步进行）、tokio 运行时与 WebView 创建前环境预检、路径、日志、外观、托盘与通知文案（`i18n.rs`）、权限状态、开机自启、单实例与 `--trigger` 命令行、诊断导出、性能埋点、冒烟模式、设置变更的统一副作用（`reactor.rs`） |
| `bus.rs` | 应用内命令总线：托盘、快捷键、扩展触发、命令行与引导页均将动作投递至此，由 `orchestrator` 统一消费 |
| `orchestrator/` | 负责翻译、输入、OCR、截图直接翻译四条业务流程的状态机（`fsm.rs` 定义「状态 × 事件」转移表）：取词 → 未就绪检查 → 语言与方向 → 词典式判定 → 长文本确认 → 缓存 → 请求 → 后处理 → 合并 → 推送。主要子模块：`registry.rs`（记录各流事件日志，支持回放与面板固定成独立窗口时的所有权转移）、`cache.rs`（翻译结果 LRU 缓存）、`captures.rs`（管理截图冻结帧、裁剪图——离线引擎直接读取缩放后像素以跳过 PNG 编解码——及自动复制回执）、`ocr.rs`（OCR 与截图直接翻译流程，含完成时交付与切换排版后剪贴板跟随）、`env.rs`（外部依赖接缝，供单测用内存实现驱动状态机）。OCR 目标分 LLM（视觉模型）与引擎（离线 PP-OCRv6 / PaddleOCR-VL、PaddleOCR 云端）两类：引擎无法直接翻译，截图直接翻译会拆为识别与翻译两步。离线翻译通过保留的合成服务商 `@offline` 走 `wisp-llm`，`TauriEnv::llm_stream` 是其唯一路由点。模型选择优先级：`本次显式指定 > 本机 offline.* > 风格绑定 > defaults.*` |
| `windows/` | `WindowManager` 与面板显示管线（见[窗口体系](#窗口体系)）；`float.rs` 为悬浮剪贴板；`native/` 存放各平台窗口实现 |
| `hotkeys/` | 根据设置计算各动作候选键位并按「首选 → 备选 → 留空」注册；分层冲突检测（静态表位于 `data/`）；快捷键录制与测试；全局 Esc；扩展触发（浮标、双击修饰键、鼠标键） |
| `clipboard_svc/` | 监听回调 → 工作线程读取 → `wisp-clipboard` 落库 → 广播 `clipboard:changed`（悬浮剪贴板打开时同步推送）；统一粘贴管线（见下文）；连续粘贴（`queue.rs`）；条目检视缓存与验证码到期（`smart.rs`，到期用一次性任务排程，读取时亦过滤过期条目）；拖出数据（`drag.rs`）；来源应用图标；空闲清理；同步接入点（本机改动 sink、远端改动批量应用、将其他设备最新复制写入本机剪贴板的 `remote_copy.rs`） |
| `settings/` | `settings.json`、`styles.json`、`glossary.json`、`state.json` 的原子读写、JSON Merge Patch 与文件监听热加载；系统钥匙串读写；模型能力缓存；同步接入点（改动钩子、`apply_synced`、同步凭据） |
| `models_svc/` | 离线模型桌面端调度：库存惰性读取、单文件串行下载队列（支持暂停、取消，应用退出时自动转为暂停）、三个推理槽位与闲置定时器、内存压力监听、设置订阅（换模型、关闭 GPU、修改闲置时长）、启动时孤儿进程清扫、引擎接线（本地 PP-OCR / VL、云端 PaddleOCR、离线翻译）、`offline_models:changed` 广播、诊断信息与系统通知；`launcher.rs` 基于 `wisp_platform::child` 实现 `wisp-local` 的 `Launcher` |
| `sync_svc/` | 多设备同步桌面端调度：`LocalStore` 适配器（配置、Key、剪贴板、识别历史）、改动日志写入线程、触发与去抖、退避、同步凭据读取、`sync:status` 广播与托盘状态联动、实时同步探测任务（`realtime.rs`）。同步关闭时不打开 `sync.db`，也不创建 HTTP 客户端或后台线程 |
| `ipc/` | 全部 Tauri 命令入口，只做参数校验与分发，不含业务逻辑 |
| `tray/` | 托盘菜单、状态行与角标；按平台、任务栏明暗及状态选图（Windows 依据通知区域实际缩放尺寸挑选等大图标）；Linux 检测不到托盘宿主时退化为打开设置窗口并发系统通知 |
| `updater/` | 更新检查（启动 30 s 后首次检查，之后惰性检查且间隔不少于 24 h）、下载、验签与安装；支持只提示、自动安装、关闭三种策略 |
| `assets.rs` | `wisp://` 协议的资源注册表，服务于截图帧、裁剪图、剪贴板图片与缩略图、应用图标 |

**剪贴板的粘贴管线**

所有粘贴入口统一经由 `clipboard_svc/paste.rs` 的 `PasteRequest` 执行，结构拆分为「来源 × 宿主」：

- **来源**：整条历史条目、经「粘贴为…」变换后的条目、一段纯文本（片段标签中的文本，或 OCR 结果用 ⌘↩ 直接粘贴回去的当前文字），或按顺序合并的多条内容。
- **宿主**：根据调用窗口与面板当前视图推导，分为面板、悬浮剪贴板与连续粘贴三种。历史条目只能在剪贴板视图中粘贴；纯文本片段也支持在显示 OCR 结果的面板中粘贴。
- **去重与焦点交还**：写入系统剪贴板时一律抑制自身监听，因此片段、变换与合并结果不会变成新的历史条目。宿主只决定交还焦点的方式：面板先隐藏再还原焦点并发送粘贴键；悬浮剪贴板先通过 `native::float_yield` 将前台交还给目标应用再发粘贴键；连续粘贴只写入剪贴板，粘贴键由钩子重放用户刚刚按下的那一次。后续新增粘贴入口只需构造 `PasteRequest`。

**连续粘贴（`clipboard_svc/queue.rs`）**

启动连续粘贴时会立即粘贴第一条，随后才通过 `HookSpec.paste_keys` 安装粘贴键拦截钩子。用户在其他应用中按下粘贴键时，钩子会吞掉该按键，交由工作线程写入下一条后再将粘贴键重放给前台应用。

键盘焦点在 Wisp 之外时，快捷键服务临时注册 Esc 和退回键 `Control+Super+KeyZ`。退回键让位于用户绑定、应用复制与粘贴映射及系统快捷键。首次进度提示只展示实际注册成功的退回键。快捷键与托盘回调记录队列的 `epoch`，工作线程确认仍是同一个队列后才退回。退回只移动队列位置。普通面板和悬浮窗都通过 `ClipboardPayload.queue` 取得打开时的进度，后续通过 `clipboard:queue` 接收更新。

钩子**仅在队列进行期间存在**：全部贴完、按下 Esc、10 分钟无操作、锁屏或用户主动取消时立即卸载，平时不拦截任何按键。

**条目检视与文本变换**

`clipboard_inspect`（按条目 ID）与 `text_inspect`（用于 OCR 结果等纯文本）一次返回识别出的片段与适用的变换，供片段标签栏、「提取」与「粘贴为…」共用。检视引擎以内容 hash 为键缓存最近 8 条，智能识别设置变更时整体失效。

`text_transform` 对一段纯文本执行指定变换并返回前端（例如 OCR 结果的排版切换），不适用时原样返回。浏览器 mock 不重复实现变换逻辑，直接查表 `fixtures/consts/TransformCases.json`（由同一套 Rust 函数生成）。

**OCR 段落模式的输出约定**

无论使用视觉模型还是 PP-OCRv6，段落模式都遵循同一套分段规范：

- 段内折行合并为一行（还原英文行尾断词），折行的列表项也合并为一行；
- 段落之间、标题前后各空一行；
- 连续列表项、表格行、短界面元素（按钮、标签、菜单项）以及聊天记录中的昵称、时间与各条消息，每项占一行且彼此不空行，整组与前后正文之间空一行。

视觉模型通过 `wisp-prompts` 的 `templates/ocr/paragraphs.txt` 约束输出（表格同一行的单元格用制表符分隔）；PP-OCRv6（离线与 PaddleOCR 云端）由 `wisp-local` 的 `assemble` 按版面几何判断（见[离线模型与推理进程](#离线模型与推理进程)）。后处理的默认整理只压缩多余空行，不会凭空补出空行。`wisp-prompts` 的段落模式评测样本会重点校验：连续列表项间是否误插空行、短行是否被逐行空行拆散（连续三段及以上仅含单个短行）、模型原始输出是否含连续空行以及断词是否已还原。

**OCR 结果的排版与交付**

- **数据流向**：模型或引擎输出 → `wisp-prompts` 后处理（逐行与段落模式末段经 `wisp_text::stream::BlankSqueezer` 做默认整理，已推给前端的文字不再回改）→ 流事件日志中的识别原文 → 按所选排版得出交付文本与显示文本。
- **排版选项**：逐行与段落模式支持四种排版（`OcrLayout`：原样、去掉空行、合并段内换行、合并为一行），除「原样」外均复用「粘贴为…」中的对应变换；设置项里的默认值只允许选「原样」或「去掉空行」（`OcrLayout::can_be_default`）。各模式可用的排版集合由 `OcrLayout::available_in` 决定（合并段内换行仅用于逐行模式，因段落模式已按段合并）；前端 `shared/ipc/layouts.ts` 与其逐项对齐，并通过 Rust 生成的 `fixtures/consts/OcrLayouts.json` 校验一致。
- **交付口径**：识别完成时，编排器按当前会话排版计算一次交付文本（`orchestrator/ocr.rs` 的 `delivered_text`），自动复制与识别历史共用该结果，与视图经 `text_transform` 展示的文字逐字相同。结构化与直接翻译不做排版；若会话排版在当前模式下不可用（例如先在逐行模式选了「合并段内换行」，随后切到段落模式重新识别），则本次按原样交付与显示，原会话排版保留供下次可用模式继续生效。识别历史只保存完成时交付的那一版，后续切换排版不回改历史。
- **回执与重新识别**：自动复制写入成功后会生成回执（含剪贴板 `change_id`、新建历史条目的 ID 与内容 hash），归属于该截图当前这次识别——每次新识别开始时旧回执作废，识别被取消、失败或自动复制未写入时无回执。同时，每张截图（`orchestrator/captures.rs`）还会保留一份「最近一次写剪贴板回执」（无论源自哪次识别的自动复制还是排版跟随），新识别开始、取消或失败都不会清掉它。下次识别自动复制时，经 `clipboard_svc/paste.rs` 的 `copy_text_replacing` 带入该回执：
  - 若系统剪贴板仍保持上次写入的内容，则用新结果取代并删掉上次新建的历史条目，避免重复识别撑大历史；
  - 若新文字与上次相同，写入只会将原条目置顶（期间该条目被删后又恰好复用了同 ID 与内容时也视为同一条），不执行删除，原条目继续记入新回执供后续跟随替换；
  - 若新文字未进入历史（例如记录已暂停或被隐私规则跳过），同样不删旧条目。
- **切换排版后的跟随**：视图切换排版后，携带当前结果的 `request_id` 调用 `ocr_recopy`。若切换发生在本次自动复制尚未写完之前，Rust 先等待写入完成（最多约 3 秒）再作判断。仅当同时满足「自动复制开启、调用方为面板、`request_id` 仍是当前识别、系统剪贴板仍为上次写入内容」时，才覆写剪贴板并删掉前一次新建的历史条目，使历史中始终只保留一条。
- **删除保护**：取代与跟随的交接判断统一收口在 `succession` 一处。删除全部走标准删除路径（若开启同步会随之同步删除）；已收藏或命名的条目一律保留；内容 hash 不符时不删，防止 SQLite 行号复用引发误删。
- **视图展示**：界面优先显示用户手动编辑的内容，未编辑时显示排版结果。排版结果按「识别文本 × 排版」缓存，切换排版时等新结果返回再替换，期间保留旧文案不闪烁。复制、翻译与固定均采用当前显示文本；翻译是否需要重算只看识别原文与用户编辑，单纯切换排版不视为原文变更。片段标签从当前显示的文字中识别，与所见内容保持一致；可用变换仍基于原始识别文本的检视结果，确保当前生效的排版不会被误置灰。
- **固定窗口**：`PinState.ocr_layers` 将识别原文、当前排版与用户修改一并传给固定窗口；固定窗口可继续切换排版，但不会触发 `ocr_recopy`。

## 前端

```text
apps/desktop/src/
├── entries/        五个页面的入口：panel.tsx、settings.tsx（也承载引导）、pinned.tsx、clipfloat.tsx、overlay.ts
├── panel/          面板外壳：视图路由、进入 / 退出动效、高度上报、拖动
├── views/          translate · ocr · clipboard · input · toast 五个视图（面板与固定窗口共用；剪贴板视图也用于悬浮剪贴板）
├── settings/       设置窗口的各个分组（`offline/` 是离线模型页的模型卡片）
├── onboarding/     首次启动引导
├── pinned/         固定窗口
├── floating/       悬浮剪贴板的窗口外壳（首帧交接、拖动、关闭）
├── overlay/        截图框选（原生 TypeScript + DOM，不加载 React / Motion）
├── shared/
│   ├── ipc/        唯一允许引用 @tauri-apps/* 的目录：命令封装、事件、类型镜像、黄金样例、浏览器 mock
│   ├── motion/     动效令牌与预设（时长、曲线、弹簧参数）
│   ├── styles/     设计令牌（颜色、圆角、阴影等 CSS 变量）
│   ├── ui/         通用组件
│   ├── offline/    离线模型的前端目录（显示顺序、组合、依赖的推理组件）与快照的订阅（`offline_models:changed`）
│   ├── smart/      片段与变换的展示注册表（图标、文案、顺序）与片段标签组件，剪贴板与 OCR 共用
│   ├── stream/     流式文本的追加写入
│   ├── markdown/   增量渲染的 Markdown 子集
│   ├── i18n/ · keys/ · hooks/ · perf/
├── locales/        zh-CN 与 en-US 的界面文案，按命名空间分文件
└── generated/      脚本生成的文件（第三方许可清单），不要手改
```

- **多入口与代码拆分**：Vite（Rolldown）构建五个 HTML 入口并自动拆分公共 chunk。面板的五个视图全部静态导入，首次唤出任何视图都无需额外加载代码；设置与引导页彼此懒加载；固定窗口入口不含剪贴板视图，悬浮剪贴板（`clipfloat`）有独立入口并静态包含剪贴板视图；截图覆盖层入口不引入 React 或 Motion。OCR 结构化结果的表格与公式预览（`views/ocr/structured/`）是唯一的非首屏 chunk：结构化模式开始识别时预取，加载完成前先展示源码。`scripts/check-size.mjs` 守护以上依赖图与体积预算。
- **剪贴板操作注册表**：剪贴板的每项操作（粘贴、收藏、提取、粘贴为、连续粘贴、悬浮等）只在 `views/clipboard/actions/` 声明一次，涵盖标签、图标、快捷键、单选/多选作用域、出现位置、可用条件与执行逻辑。右键菜单、⌘K、「⋯」菜单、头部按钮、提示条与键盘绑定均由该注册表驱动；单测保障 ID 唯一、文案完整、展示快捷键与绑定一致且同层无冲突。面板与悬浮剪贴板的宿主差异（高度、焦点、Esc、提示方式）集中在 `views/clipboard/host.ts`；片段与变换的图标、文案及排序定义在 `shared/smart/specs.ts`（剪贴板与 OCR 共用，文案归 `smart` 命名空间，识别与变换执行都在 Rust 侧）。
- **状态管理**：Zustand 保存视图层状态；配置快照来自 Rust（`settings_get` 与 `settings:changed`），前端不维护第二份权威状态。
- **流式渲染**：Rust 侧已按 16 ms 合并文本增量，前端在 `requestAnimationFrame` 中批量写入文本节点，避免逐 token 触发 React 重渲染。
- **动效与样式**：动效时长和曲线必须引用 `shared/motion/` 令牌或 `--dur-*` / `--ease-*` CSS 变量，颜色必须引用设计令牌。系统或应用开启「减少动效」后，仅保留简短淡入淡出。
- **国际化**：前端用户可见文案一律通过 `t()` 取自 `locales/`；Rust 侧托盘与系统通知文案位于 `src-tauri/src/app/i18n.rs`。
- **浏览器 mock**：`pnpm -C apps/desktop dev:mock` 可在普通浏览器中运行前端；`shared/ipc/mock/` 模拟全部命令与事件，`scenarios/` 按视图提供场景数据（通过 `?label=panel&scenario=…` 切换）。界面调试、README 截图生成与浏览器级测试都基于此运行。

## IPC

前端与 Rust 之间通过四种通道通信：

| 通道 | 方向 | 用途 |
| --- | --- | --- |
| 命令（`invoke`） | 前端 → Rust | 全部交互操作，统一返回 `Result<T, IpcError>` |
| 事件 | Rust → 前端 | 低频状态广播：`panel:prepare`、`clipboard:changed`、`clipboard:queue`、`settings:changed`、`glossary:changed`、`appearance:changed`、`permissions:changed`、`hotkeys:changed`、`update:status`、`sync:status`、`offline_models:changed` 等 |
| Channel 流 | Rust → 前端 | 翻译与 OCR 的流式输出（`StreamEvent`） |
| `wisp://` 协议 | 前端读取 | 截图帧、裁剪图、剪贴板图片与缩略图、应用图标等二进制资源 |

**核心约定**

- **命名规范**：命令名、事件名、字段名与枚举值统一使用 `snake_case`，事件名采用 `域:动作` 格式。前端封装函数用 `camelCase`（如 `api.translateStart(...)`），参数对象键名保持 `snake_case`。
- **命令组织**：命令按领域拆分为 `ipc/cmd_*.rs`（窗口与面板、流式请求与截图覆盖层、剪贴板、设置与风格、模型服务与 Key、离线模型 `cmd_models.rs`、快捷键、应用与权限、更新、同步），清单统一收敛在 `ipc/mod.rs` 的 `commands!` 宏中。其中离线模型命令覆盖 `offline_models_get`、下载 / 暂停 / 取消 / 删除、删除推理组件、释放内存、打开文件夹与重新检测显卡；离线模型的选用走 `settings_patch`（`offline.*`）；下拉菜单中的「下载并使用」会给 `offline_model_download` 传入 `select: true`，安装成功后才写入 `offline.*`（若下载期间用户改过同类别模型则不覆盖）。
- **敏感凭据只进不出**：前端仅能写入或删除 API Key，不存在读回接口，所有模型请求均由 Rust 发起。PaddleOCR 的访问令牌作为服务 Key 共用 `secret_set` / `secret_delete`。WebDAV 应用密码与同步密码同样只进不出，仅作为 `sync_probe` / `sync_connect` / `sync_reset_remote` 参数传入。
- **参数校验**：命令体第一步必须校验字符串、浮点数与集合参数（长度、条数、有限性），不合规直接返回 `invalid_argument`。
- **流式协议**：事件序列严格遵循 `Start` →（`Meta` | `Phase` | `Notice` | `Delta`）* → 恰好一个 `Done` 或 `Error`。`Phase` 同样承载离线模型加载中（`loading_model`）与云端排队（`queued`）状态；`Notice{partial}` 表示 PaddleOCR-VL 文档中存在未能识别而跳过的区域；用户取消以 `Error{code: cancelled}` 收尾。`Delta` 均已完成后端后处理与合并，前端只管追加。`stream_attach` 先回放已有事件再衔接实时推送，固定窗口接管面板中正在生成的流即依赖该机制。

**前后端类型与契约同步**

Rust 类型定义在 `crates/wisp-types`，TypeScript 镜像维护在 `apps/desktop/src/shared/ipc/types.ts`，两边由黄金样例锁定：`cargo test -p wisp-types` 将各类型的标准样例序列化并与 `shared/ipc/fixtures/*.json` 逐字比对，前端单测读取同一批文件。

修改共享类型时需同步更新两端，再执行 `node scripts/gen-fixtures.mjs` 重新生成样例（脚本以 `UPDATE_GOLDEN=1` 逐个运行生成用例，并同步重写 `shared/ipc/fixtures/consts/` 下的常量与变换样例）。命令集合与参数键一致性由 `ipc::contract_tests` 与 `scripts/check-contract.mjs` 双重校验。

## 一次划词翻译的路径

```text
快捷键回调（hotkeys）
  → bus：Command::Action { action: TranslateSelection, … }
  → orchestrator：platform.selection.get()
        先读系统提供的选区（macOS AX、Windows UI Automation、X11 PRIMARY 选区），
        读不到时模拟一次复制并把剪贴板原样还原
  → 未就绪检查（没有模型、没有权限……）→ 语言检测与方向 → 是否词典式 → 是否超长
  → 计算锚点与面板尺寸，窗口在隐藏状态下就位，emit panel:prepare
  → 与此同时发出 LLM 请求，不等窗口显示
前端收到 panel:prepare：同步渲染骨架并测量 → invoke panel_ready
  → Rust 在命令内显示窗口，返回后前端播放进入动效
wisp-llm 的流 → 后处理 → 16 ms 合并 → Channel → 前端追加到文本节点
```

设计目标为「按下快捷键到面板上屏 ≤ 100 ms」：LLM 请求与窗口显示并行推进，面板页面预先加载并持续复用。

## 窗口体系

所有 WebView 窗口均由 `WindowManager` 依据 `tauri.conf.json` 中 `create: false` 的模板按需创建：

| label | 页面 | 用途与行为 |
| --- | --- | --- |
| `panel` | `panel.html` | 全部结果共用的浮动面板。启动后预加载并隐藏复用；显示时不激活应用（翻译 / OCR 视图不抢原应用焦点，剪贴板与输入视图因需打字会成为 key 窗口）；不出现在任务栏与 Alt-Tab。macOS 上是非激活的 NSPanel |
| `pinned-<id>` | `pinned.html` | 将面板结果「固定」出的独立窗口，可拖动、可调大小、默认置顶；关闭即销毁 |
| `clipfloat` | `clipfloat.html` | 悬浮剪贴板（单例）：可拖动、可调大小、默认置顶（可切换），持久化位置、尺寸与置顶状态（`state.json`）；点击条目直接粘贴进当前应用而不抢前台；截图时自动隐藏；关闭即销毁 |
| `settings` | `settings.html` | 设置窗口，按需创建并记住位置与尺寸；macOS 存在期间将应用切换为普通应用（显示在 Dock 与 ⌘Tab） |
| `onboarding` | `settings.html` | 首次启动引导，与设置共用页面入口，通过窗口 label 区分 |
| `overlay-<n>` | `overlay.html` | 截图框选全屏覆盖层，每个显示器独立一个；确认或取消后销毁（Windows 主显示器覆盖层预建并隐藏复用） |
| 浮标 | 原生窗口 | 扩展触发的划词浮标，不使用 WebView，原生绘制 |

**面板显示时序**

Rust 先在隐藏状态下算好锚点位置与宽度并发送 `panel:prepare`；前端在透明状态下同步渲染并测量内容高度，随后调用 `panel_ready`；Rust 在该命令中将窗口上屏，返回后前端再播放进入动效。这样可以避免闪现上一次的残影或短暂白屏。

**两种帧模式（流式高度变化方案）**

- **Native（macOS）**：窗口本身即卡片。前端仅上报目标高度，Rust 使用与前端同参数的弹簧动画逐帧调整窗口尺寸，帧时钟仅在动画进行期存在；材质采用原生 `NSVisualEffectView`。
- **Css（Windows / Linux）**：窗口保持透明，卡片在内部由 CSS 绘制阴影与圆角；窗口按阶梯放大，卡片在窗口内部执行动画。为防止透明区域拦截点击，Windows 在面板可见期间用低级鼠标钩子按光标位置动态切换 `WS_EX_TRANSPARENT`，X11 则在可见期间以 30 Hz 轮询光标位置、光标落在卡片外时整窗穿透；面板隐藏后两者均停止。Wayland 或关闭系统合成时窗口退回不透明，卡片铺满窗口。

**关闭策略**

翻译与 OCR 视图不成为 key 窗口，通过全局 Esc 或外部点击关闭（在原应用中拖选文字不视为外部点击）；剪贴板与输入视图在失去焦点时自动关闭。

**面板焦点控制**

- **默认可激活性**：面板显示前由 `PanelHost::set_focusable` 与 `PanelHost::set_key_on_click` 按视图配置。翻译与 OCR 视图不可激活（Windows 带 `WS_EX_NOACTIVATE`，Linux 设为不可聚焦），需使用键盘时由前端显式调用 `panel_activate`。
- **macOS 非激活面板的点击例外**：AppKit 默认点击非激活 NSPanel 时会使其成为 key 窗口，导致随后的 ⌘V 落入面板自身。因此 OCR 视图通过 `native::panel_set_key_on_click` 开启 `becomesKeyOnlyIfNeeded`（与悬浮剪贴板一致），点击 WebView 按钮不再让面板成为 key，但 `panel_activate`（`makeKeyWindow`）仍正常工作；其余视图维持点击即成为 key。Windows 与 Linux 本就由可激活性控制点击，该函数为空实现（Linux 最终取决于窗口管理器是否遵循）。
- **前端点击规则**：OCR 视图在 `pointerdown` 时调用 `activate()`；带有 `data-keep-focus` 的「单次点击即完成、无需键盘」控件（复制按钮、片段标签、排版按钮左半部分）除外，以将键盘焦点留在原应用；文本框、下拉箭头 ▾、菜单、语言条与风格标签仍正常激活面板。
- **KDE Wayland 剪贴板回退**：当 Rust 指示改由 WebView 写入剪贴板时，`copyText` 会先调用调用方传入的 `focus` 激活面板、待窗口拿到焦点（最多等 250 ms）后再写入，因 WebView 写入仅在获焦时有效。

**悬浮剪贴板**

从面板切换到悬浮剪贴板（⌘P 或头部按钮）时，悬浮窗先完成事件订阅与初始状态读取（继承面板的搜索词、筛选条件与光标位置），首帧渲染完毕再请求上屏；Rust 在同一主线程回调里显示悬浮窗并隐藏面板，全程无空帧。

为了实现「点一下就粘贴进目标应用且不夺前台」，各平台细节封装在 `native::float_*`（`float_attach`、`float_set_on_top`、`float_set_focusable`、`float_yield`，三端签名一致）：

- **macOS**：非激活、可成为 key 的 NSPanel（浮动层级，跨桌面及全屏应用可见）；粘贴前先激活目标应用，待悬浮窗不再是 key 后再发粘贴键，超时则退化为仅复制并在窗内提示。
- **Windows**：常驻 `WS_EX_NOACTIVATE | WS_EX_TOOLWINDOW`，点击不抢前台；仅在搜索框需输入时临时允许激活，粘贴前交还前台给目标窗口。
- **X11**：平时不可聚焦，搜索时放开，粘贴前经 `_NET_ACTIVE_WINDOW` 交还焦点；Wayland 仅复制并提示。

## 平台层

`wisp-platform` 通过 trait 抽象各操作系统能力，上层统一经 `Platform` 门面调用：

| trait | 能力 |
| --- | --- |
| `SelectedText` | 读取当前选中文本（含选区矩形） |
| `Paste` | 写入剪贴板并向目标应用模拟粘贴键 |
| `FocusTracker` | 查询前台应用、激活应用、判断是否以管理员权限运行 |
| `Permissions` | 查询辅助功能、屏幕录制、输入监控状态及打开系统授权入口 |
| `AppInfo` | 获取应用图标、显示名与运行中的应用列表 |
| `CursorScreen` | 查询显示器、光标坐标、系统强调色、减少动效 / 透明度、深色模式及变更监听；Windows 任务栏明暗与通知区域图标尺寸 |
| `ClipboardAccess` | 读取内容、全类型快照与恢复、变更监听及抑制自身写入 |
| `OutsideClick` | 监听外部点击（用于关闭面板） |
| `HotkeyEnv` / `KeyGrab` | 查询系统保留快捷键、键盘布局与 macOS 安全输入状态，订阅会话和输入源变化，管理 X11 事件驱动的快捷键注册 |
| `InputHooks` / `BobberWindow` | 扩展触发的输入钩子与浮标窗口；连续粘贴期间的粘贴键拦截钩子（`HookSpec.paste_keys`）（`mouse-hook` feature） |
| `Presence` | 查询距上次键鼠输入的空闲时长、电池与省电模式状态；订阅「回到电脑前 / 解锁 / 唤醒 / 电源变化」（供实时同步使用，丢弃返回句柄即注销） |

**通用约束**：所有可能阻塞的系统调用（无障碍接口、UI Automation、X11 selection、剪贴板读取）都设硬超时；输入钩子回调只做常数时间操作后转交工作线程；各子能力惰性初始化，`Platform::create` 不阻塞。

| 能力 | macOS | Windows | Linux（X11） |
| --- | --- | --- | --- |
| 取词 | AX，回退模拟 ⌘C | UI Automation，回退模拟 Ctrl+C | PRIMARY 选区，回退模拟复制（终端不发 Ctrl+C） |
| 剪贴板监听 | `changeCount` 轮询（活跃 4 Hz，安静与锁屏时降频） | `AddClipboardFormatListener`，事件驱动 | XFixes，事件驱动 |
| 模拟按键 | CGEvent | SendInput | XTest |
| 截图 | ScreenCaptureKit | xcap（GDI；可选 Windows.Graphics.Capture） | MIT-SHM / GetImage |
| 隐私标记 | `org.nspasteboard.ConcealedType` 等 | `ExcludeClipboardContentFromMonitorProcessing` 等 | `x-kde-passwordManagerHint` |

模拟复制回退前会先对系统剪贴板做全类型快照，取词完毕立即恢复，期间产生的变化不会记入剪贴板历史。

**在场信息（`Presence`）**：仅在实时同步运行时调用，不额外常驻。macOS 的输入空闲与剪贴板轮询共用同一系统时间戳，「回来」与「锁屏 / 解锁」顺带由轮询降频分档变化触发（无额外唤醒），低电量模式接入系统通知；Windows 使用 `GetLastInputInfo` 与 `GetSystemPowerStatus`，仅在订阅期间创建隐藏窗口接收会话锁定 / 解锁与电源广播；X11 经 MIT-SCREEN-SAVER 扩展在单次查询中获取空闲时长与屏保状态（屏保开启视同锁屏），电源状态读 sysfs；Wayland 会话无法读取输入空闲。部分平台建立订阅时需等待新线程创建隐藏窗口，由调用方置于阻塞线程执行。

**连续粘贴按键拦截**：仅在队列进行中安装。macOS 通过 `CGEventTap`、Windows 通过低级键盘钩子吞掉未带 Wisp 标记的粘贴键（含自动重复与抬起事件），由工作线程写入下一条后再带标记重放；X11 将粘贴键加入被动抓取并在抬起时触发，重放前先取消抓取再用 XTest 发送；Wayland 不支持（界面置灰并给出提示）。系统锁屏（macOS 锁屏通知、Windows 桌面切换）会上报信号并立即结束队列。

当 macOS 上存在只带 Option 或 Option 加 Shift 的快捷键时，`HotkeyService` 订阅唤醒、解锁、会话恢复和输入源切换通知。短时间内的通知合并处理，只有明确查到安全输入关闭时才逐个重新注册这些键。可选的剪贴板组合 `Control+Super+KeyV` 在普通绑定之后注册，与主键同时生效时由 `HotkeyStatus.extra` 返回。

**Wayland 限制**：Wayland 会话下取词、全局快捷键、截图与剪贴板监听均不可用，能力状态经 `Platform::info()` 上报给上层与界面。`wayland` feature 提供基于 `wl-clipboard` 与 XDG 门户的降级实现，发布版未编入。

**离线模型专用系统模块**：以下三个模块位于 `wisp-platform`，不挂在 `Platform` 门面上，仅在使用离线模型时调用：

| 模块 | macOS | Windows | Linux |
| --- | --- | --- | --- |
| `system`：内存总量与可用量、性能核数、磁盘可用空间 | `hw.memsize` 与 `host_statistics64`；`hw.perflevel0.physicalcpu`；`statfs` | `GlobalMemoryStatusEx`；`GetLogicalProcessorInformationEx`（仅计最高性能等级核）；`GetDiskFreeSpaceExW` | `/proc/meminfo` 与 cgroup v2 上限取较小值；sysfs 核拓扑去重；`statvfs` |
| `pressure`：内存压力事件，`watch()` 返回句柄丢弃即卸载 | `DISPATCH_SOURCE_TYPE_MEMORYPRESSURE` | 低内存 / 内存充足两个通知对象交替登记一次性等待 | PSI 触发器（`/proc/pressure/memory`）；内核不支持时不安装 |
| `child`：受托管子进程、pid 文件与孤儿清扫 | `--wisp-guard` 守护进程 + 进程组 | Job Object（`KILL_ON_JOB_CLOSE`）、`CREATE_NO_WINDOW`、低优先级 | 同 macOS |

窗口层自身的平台代码位于 `apps/desktop/src-tauri/src/windows/native/{macos,windows,linux}.rs`，负责 NSPanel（借助 `tauri-nspanel`）、原生材质与弹簧动画、WebView2 可见性与内存目标控制、X11 透明区域点击穿透等。

## 多设备同步

`crates/wisp-sync` 实现不依赖 Tauri 的同步引擎（可独立测试），桌面端 `sync_svc/` 负责与本机数据及事件接线。用户可见行为见[使用说明 · 多设备同步](user-guide.md#多设备同步)。

**面向最弱 WebDAV 服务器的远端布局**

协议层仅使用 `PROPFIND`（`Depth: 1`）、`GET`、`PUT`、`DELETE`、`MKCOL`。由于大量 WebDAV 实现忽略 `If-Match` 等条件请求，设计上保证**每台设备只写自己的文件，绝不覆写其他设备的文件**。远端固定存放在用户地址下的 `wisp/` 目录：

```text
wisp/
  vault.json                          明文：格式版本、随机 vault id、密钥派生参数、同步密码的校验值
  <vault>.<device>.head               每台设备一个（密文）：设备信息与本设备的日志段清单
  <vault>/log/<device>/<w>.seg        日志段（密文，不可变；写入编号不复用）
  <vault>/blobs/<device>/<name>.blob  图片等大对象（密文，不可变；只有上传者写和删）
```

**记录模型与无冲突合并**

每个可同步值建模为一个寄存器 `(域, key) → 值`，在捕获本机改动的瞬间分配混合逻辑时间戳（HLC：`物理毫秒 << 16 | 计数`）。合并采用逐 key 的 Last-Writer-Wins，按 `(时间戳, 设备 id)` 排序，满足交换律、结合律与幂等性——无论接收顺序如何或重复投递都能最终收敛，因此不需要冲突对话框。

删除写入墓碑记录；剪贴板与识别历史的清空写入带时间戳的 `@clear` 记录。当前版本不认识的域、key 或值会照常存入本机副本并标为「未应用」，待版本升级后再应用，从而支持不同版本客户端混用。

**域与投影（`projection`）**

| 域 | 内容 |
| --- | --- |
| `cfg` | `settings.json`：每个分组的字段对应一个 key（如 `/translate/primary_lang`），更深层值整体作为一个寄存器；模型服务、排除应用、应用内粘贴键按 ID 拆为独立元素。仅属本机的字段（开机启动、开发者模式、`advanced`、`sync`、`offline`、剪贴板记录开关、疑似密钥检测、识别历史开关）不投影；按系统区分的字段（快捷键、双击修饰键、复制等待、面板材质）带 `@<系统>` 前缀，只在同系统设备间生效；模型条目中本机学到的能力缓存不同步 |
| `sty` | `styles.json`：排序、各内置风格的覆盖项与全部自定义风格；风格快捷键按系统区分 |
| `glo` | 术语表：每条术语以原文为 key |
| `key` | 模型服务的 Key，附带设置该 Key 时服务的 `scheme://host:port`；落盘前核对地址，不一致时不写入 |
| `clip` | 剪贴板条目（按内容 hash；验证码携带到期时间，收到已过期的直接跳过；到期只删本机副本、不写墓碑，防止误删他机收藏）、收藏状态与名称、清空记录；原图作为 blob。「同步验证码」关闭时，未收藏的验证码既不上传也不导入 |
| `ocr` | 识别记录与清空记录；缩略图与原图作为 blob |

反投影始终基于本机当前文件增量应用变更的 key，未识别字段原样保留；`unproject(project(x), x) == x` 由单元测试保障。

**一轮同步与连接判定**

同一时刻只运行一轮同步；运行期间若收到新触发，在当前轮次结束后自动补跑一轮：

1. `PROPFIND wisp/` 复核 vault，仅拉取 ETag 发生变化的 `head`，读取新增日志段并合入本机副本；
2. 按「配置 → 风格 / 术语 → Key → 剪贴板 → 识别历史」顺序应用胜出记录，经桌面端确认写入成功后再标记已应用；
3. 分批推送：「配置与 Key → 剪贴板文本 → 图片与识别记录」，每批生成独立新段并更新 `head`，中途中断不影响已完成批次对其他设备可见；推送前先把「进行中的写入」落盘，失败重试时递增写入编号，保证幂等；
4. 按需压缩：每台设备只重写自己的日志，清理已被取代、删除、清空或超出保留策略的记录，使远端历史有界；不再被引用的 blob 由原上传者删除。

远端无变化时，一整轮仅产生 1 次请求。首次连接（`sync_connect`）不接收模式参数，由引擎根据远端与本机状态自动判断：

- **创建**：远端尚无数据时新建 vault；
- **加入**：远端已有数据、本机无副本时加入——配置以远端为准，本机独有元素、剪贴板与识别历史按各自时间戳发布，且**加入永不删除本机数据**（早于远端已有删除或清空记录的本机条目保留在本地、不上传，避免在其他设备复活；若本机曾经同步过同一份数据则例外，重连后会照常应用离线期间产生的删除与清空）；
- **恢复**：本机副本已归属该远端数据时，仅更新凭据并解锁。

若用户直接拷贝了数据目录到另一台机器，克隆检测会自动为其分配新的设备 ID。

**端到端加密（`crypto`，基于 `ring`）**

- **密钥派生**：主密钥 = PBKDF2-HMAC-SHA256（NFC 规范化的同步密码、随机盐、60 万次迭代），仅在连接时于阻塞线程中计算一次；随后以 `vault id` 为盐，经 HKDF-SHA256 派生数据密钥与命名密钥。
- **元数据与日志段**：`WSY1` 文件头 + 随机 nonce + ChaCha20-Poly1305 密文；AAD 绑定文件头、`vault id` 与逻辑文件名，篡改、调换文件或混入其他 vault 的文件均会解密失败。
- **Blob 流式加密**：按 64 KiB 分块流式封装，每块 nonce 嵌入块序号与「末块」标记以检测截断；加解密与上传下载均基于数据目录 `sync/` 下的临时文件流式完成，不整块加载进内存。blob 文件名为内容身份的 HMAC，不泄露明文特征。
- **凭据保存**：桌面端仅在系统钥匙串中保存派生出的主密钥与 WebDAV 应用密码（合为一条，见[数据与配置](#数据与配置)），不保存同步密码明文。

**桌面端接线**

`SettingsService` 的改动钩子、Key 钩子与剪贴板 / 识别历史 sink 在锁内只做常数时间操作（分配 HLC 时间戳并送入写入线程通道），写入线程在短事务中落盘 `sync.db`。远端变更经专用入口写入（`apply_synced`、`secret_apply_synced`、剪贴板 `apply_remote_*`），这些入口不触发改动钩子，避免回声循环；若配置文件正处于热加载或解析失败状态，则推迟应用。设置页中的模型服务与术语表均采用逐条写入（`provider_save`、`glossary_upsert` 等），避免整组覆盖旧值。

**实时同步（实验性，默认关闭）**

WebDAV 协议本身不支持服务端推送，因此若要在几秒内同步其他设备的新复制，只能在使用电脑期间主动探测。这是全应用「不轮询」约束的唯一例外：仅在用户开启 `sync.realtime` 时生效；关闭时不存在任何任务、计时器或常驻连接，行为与无此功能完全一致。

- **只读探测（`Engine::peek`）**：仅发起 1 次 `PROPFIND`，比对 `vault.json` 与各设备 `head` 的签名（优先 ETag，缺失时用大小与修改时间）和上轮成功同步快照，不写 `sync.db`、不占用阻塞线程；若已有同步轮次在运行则直接返回「忙」而不发请求。只有检测到签名变化时才启动完整同步，并复用本次列目录结果省去一次 `PROPFIND`。若服务器不返回签名，或连续 3 次探测报「有变化」而拉取结果为空（签名不稳定的代理或网盘服务），自动以「不支持」停用实时同步，常规自动同步不受影响。
- **自适应规划器（`wisp_sync::realtime::plan`）**：纯函数实现，桌面端与真实服务器浸泡测试共用。按在场状态分档：
  - **热**（2 s）：剪贴板面板显示中，或悬浮剪贴板显示且 60 s 内有交互；60 s 内收到过其他设备改动；10 s 内本机刚推送过；
  - **活跃**（5 s）：30 s 内有键鼠输入；
  - **安静**（20 s）：输入空闲 30 s–5 min；
  - **离开**（不联网）：≥ 5 min 无输入、锁屏或睡眠；
  - 使用电池时前三档放宽至 3 / 10 / 25 s，省电模式下暂停。
  规划器在此基础上叠加服务商最小间隔（坚果云配额按账号全设备共享：`6 s × 设备数`，30 分钟最多占用账号额度的三成；123 云盘最小间隔 3 s）、30 分钟滑动窗口额度、±15% 抖动、探测失败退避（5 s 起翻倍，最长 5 min，独立于自动同步退避），以及遇 429 / 503 时按 `Retry-After` 进入自动同步退避并在 30 分钟内锁定安静档。
- **桌面端任务（`sync_svc/realtime.rs`）**：单一可取消异步任务，按规划结果执行探测、休眠或暂停。面板与悬浮窗显隐及交互、托盘与设置窗口操作、本机改动及平台「回来 / 解锁 / 唤醒 / 电源变化」事件均以 O(1) 开销唤醒它重新规划。离开电脑时，支持「回来」事件通知的平台不设计时器；不支持的平台（Windows 与 X11 上未锁屏的离开状态）每 10 s 在本机检查一次输入空闲、不联网；Wayland 取不到输入空闲，仅依据 Wisp 自身观测到的活动判断。无变化的探测不推送 `sync:status`（仅静默更新 `checked_ms`），`realtime` 状态（运行中 / 暂停 / 已放慢 / 不支持 / 关闭）仅在变更时推送；每 30 分钟最多记一条纯计数汇总日志。关闭同步、断开连接或凭据失效时，先取消任务并等待退出，再关闭数据库与释放客户端。
- **写回本机剪贴板（`sync.realtime_clipboard`，默认关闭）**：实时同步运行期间，若一轮同步成功拉取了来自其他设备的剪贴板条目，`clipboard_svc/remote_copy.rs` 会用纯函数判定是否写入系统剪贴板（须满足：1 分钟内由对方产生、新于本机最新条目、本机 10 s 内无复制或粘贴、剪贴板无未处理变更、当前不在粘贴或连续粘贴中、非验证码且非截断文本）。写入与粘贴共用同一单飞闸门，写前二次核对剪贴板 `change_id`，并按 Wisp 自身写入抑制监听：不新增历史、不 touch、不回传，杜绝设备间循环同步。

## 离线模型与推理进程

`crates/wisp-local` 实现不依赖 Tauri 的离线模型核心（可独立测试），桌面端 `models_svc/` 负责槽位调度与资源生命周期。用户可见行为见[使用说明 · 离线模型](user-guide.md#离线模型)。

**内置目录（`catalog`）**

五个离线模型与两个推理运行时全部编译进二进制，不拉取远程清单。每个模型文件登记了大小、SHA-256 及 ModelScope / Hugging Face 上锁定具体 commit 的双源地址（内容一致）；运行时只从官方 GitHub Release 下载，记录发布包 SHA-256 与待解压文件列表。更换文件或升级版本时递增 `CATALOG_REVISION`，已安装模型会提示有新版本而不会静默重下。目标平台在运行时按 `std::env::consts` 判断，`wisp-local` 内不写 `#[cfg(target_os)]`。

| 模型 | 运行时 | 文件 |
| --- | --- | --- |
| PP-OCRv6 Tiny / Small | ONNX Runtime 1.28.3（官方 CPU 构建的动态库） | 检测与识别 ONNX 模型，识别模型的 `inference.yml`（内嵌字典） |
| PaddleOCR-VL-1.6 | llama.cpp b11669 + ONNX Runtime | 官方 BF16 GGUF 与 mmproj；整页文档用的版面检测模型 PP-DocLayoutV3（ONNX） |
| Index-Translate 2B / 9B | llama.cpp b11669（官方预编译 `llama-server`） | 官方 Q4_K_M GGUF |

Windows / Linux 采用 llama.cpp 的 Vulkan 构建（内含 CPU 后端，无可用 Vulkan 驱动时自动退回 CPU），macOS 采用 Metal 构建。由于 Windows 的 ONNX Runtime 发布包绝大部分体积为调试符号，下载器会利用 HTTP Range 仅提取 zip 中的 `onnxruntime.dll`（压缩后约 6 MB）并校验解压后哈希；服务器不支持 Range 时自动退回整包下载。

**进程架构**

```text
Wisp 主进程（models_svc）
  ├─ ort 槽位         wisp-desktop --wisp-worker ort         PP-OCRv6、版面检测（ONNX Runtime 只加载在这个进程里）
  ├─ vl 槽位          [守护进程] ─ llama-server             PaddleOCR-VL-1.6
  └─ translate 槽位   [守护进程] ─ llama-server             Index-Translate 2B 或 9B

守护进程：macOS / Linux 上是 wisp-desktop --wisp-guard -- llama-server …；Windows 上直接启动并加入 Job Object
```

- **ORT 工作进程**：ONNX Runtime 动态库一旦加载无法卸载，销毁会话后仍有残留内存；将其隔离到子进程中，闲置时结束进程即可彻底归还内存，且子进程崩溃不会拖垮主进程。工作进程复用 Wisp 自身二进制（无需附带额外可执行文件），经 stdin / stdout 上带两段长度前缀的帧协议通信（JSON 头 + 像素负载），请求串行处理，主进程侧由专用线程读写管道，不占用 tokio worker。环境变量传入动态库绝对路径、线程数与模型目录，并关闭 ONNX Runtime 遥测；单次请求超时 60 秒即终止进程。会话按需创建并在进程内复用：PP-OCRv6 检测与识别调用 `oar-ocr` 并显式传入官方产线参数，版面检测直接调用 `ort`。主进程退出或崩溃导致 stdin 关闭时，工作进程自行退出。
- **`llama-server`**：提供 OpenAI 兼容接口，仅监听 `127.0.0.1`（由 Wisp 先临时绑定端口取号再传入）。每次启动生成 32 字节随机 API Key 并通过环境变量 `LLAMA_API_KEY` 传入（不出现在命令行参数中），离线翻译与 VL 识别凭此访问。工作目录锁定为 `llama-server` 所在目录以防从外部加载未知后端模块，环境变量仅保留必要项；启动参数包含 `--offline`、单并发、8192 上下文、禁用提示缓存与 WebUI，翻译槽位关闭思考，关闭 GPU 加速时传 `-ngl 0`；`--sleep-idle-seconds` 设为闲置时长 + 60 秒，作为进程意外残留时的兜底卸载机制。就绪状态通过直连轮询 `/health` 判定（绕过系统代理），加载超时 120 秒。stdout / stderr 仅匹配固定错误模式（监听端口、致命错误、内存不足、后端初始化失败、缺少动态库）做归类，内存中最多保留末尾 4 KB，绝不写入日志。
- **进程守护与孤儿清扫**：
  - **macOS / Linux**：经 Wisp 二进制的 `--wisp-guard` 模式启动，独立成进程组并按需降至 nice 5，拉起目标进程后先回报 PID 再转发输出；子进程仅获得调用方显式列出的环境变量（值经守护进程自身环境传递，不进命令行）。守护进程监听 stdin，读到 EOF（主进程退出或崩溃）即发送 SIGTERM，最多等 1 秒后发 SIGKILL 并退出；强杀时向整组发 SIGKILL。
  - **Windows**：以挂起状态创建子进程，加入配置了 `JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE` 的 Job Object 后恢复运行，附带 `CREATE_NO_WINDOW` 与 `BELOW_NORMAL_PRIORITY_CLASS`；主进程持有的 Job 句柄一旦关闭（含进程崩溃），内核直接终止整棵进程树。
  - **PID 文件**：每个推理进程落盘 `models/run/<槽位>.pid`（记录 PID、启动时间与可执行文件路径）。启动链中（面板预热之后，且仅当 `models/` 存在并有 pid 文件时）以及首次启动槽位前各执行一次清扫：三项完全匹配才终止，防止误杀复用 PID 的其他进程。
- **槽位生命周期与内存管理（`models_svc`）**：
  - **状态机与防抖**：三个槽位互不阻塞，状态按 `stopped → starting → ready` 流转；同槽位加载单飞，并发请求等待同一次启动。同一模型因同一原因在 30 秒内连续失败时直接报错，防止反复重启抖动。
  - **闲置释放与内存压力**：每次请求开始和结束均重置该槽位的一次性闲置定时器（`offline.idle_release_min`，默认 5 分钟）；无槽位加载时不建定时器。仅当至少有一个槽位处于加载状态时才挂载内存压力监听：收到警告时停掉空闲槽位，收到严重告警时忙碌槽位也在当前请求结束后停止；所有槽位停完即卸载监听。
  - **加载前内存预算**：Windows / Linux 比对系统可用内存（预留 512 MB 余量）；macOS 因「可用内存」不含可回收文件缓存与压缩内存，改为比对总内存（需求超过总内存 70% 或系统内存压力已达严重时拒绝）。仅当加上其他空闲槽位放不下时才先停空闲槽位；仍不足时直接返回「可用内存不足」，不强行拉起。同一槽位更换进程时，新进程严格等旧进程完全退出后再算预算并启动（停止动作在摘除旧进程的同一把锁内登记），避免两份模型权重短暂共存。
  - **切换、热路径与退出**：切换模型、关闭 GPU 加速或点击「立即释放内存」时，正在启动或处理中的槽位待当前请求完成后再停（仅删除模型与退出应用会立即中断）；PP-OCRv6 两档模型间切换无需重启 ORT 工作进程（单进程共用）。支持 GPU 加速的模型安装完毕后，若槽位空闲、内存充裕且无需停掉其他槽位，会自动在后台预热一次以提前完成 Metal / Vulkan 着色器首次编译，就绪后按常规闲置释放（仅集成显卡的设备不预热）。应用退出（及 Windows 安装更新前）关闭所有槽位 stdin，最多等 1 秒再强杀并删除 pid 文件。
- **取消、线程与优先级**：编排器取消令牌直达各槽位——`llama-server` 断开连接即停生成，PP-OCR 耗时极短在取消后直接丢弃结果，VL 流水线在各区域间隙检查取消。线程数取性能核数的一半（`llama-server` 限 2–8，ORT 工作进程限 1–4），进程优先级略低于普通前台应用。
- **设备适配（`fitness`）**：结合总内存、是否 Apple 芯片、显存大小与「使用 GPU 加速」开关，为模型评定「适合 / 较慢 / 内存不足 / 待检测」。Windows / Linux 在安装 llama.cpp 运行时后通过 `llama-server --list-devices` 探测一次显卡并缓存至 `models/runtimes/llama.cpp/devices.json`（绑定运行时版本，支持用户重新检测）；macOS 直接按 Metal 与统一内存评估。集成显卡（按设备名或显存接近系统内存一半判定）的共享显存按 CPU 档评估适配度，实际推理仍交给 llama.cpp 自动卸载。下载「待检测」模型时分两阶段：先装推理组件并探测显卡，若重评变为「较慢」或「内存不足」，下载任务自动暂停，待用户确认后再下载模型权重。

**下载与解包（`download`）**

下载使用独立的 reqwest 客户端，开始下载时创建、结束后立即销毁；仅允许 https，不带鉴权头与 `Referer`，遵守系统代理，最多跟随 5 次重定向。

断点续传通过 `.part` 文件配合 `Range` / `If-Range` 实现；服务器不支持区间请求时从头重下，CDN 签名过期时重新解析地址继续。`auto` 源同时探测 ModelScope 与 Hugging Face，采用先成功响应的一方；遇错或持续 20 秒速度低于 50 KB/s 时自动切源并在原 `.part` 文件上续传。

写盘与 SHA-256 校验在专用线程执行（通过有界通道做背压，避免 GB 级下载阻塞 tokio worker）；单文件校验通过才重命名，全部完成后原子移入模型目录并最后写入 `installed.json`；哈希不符时丢弃文件并换源重试一次。同一时刻只下载一个文件，启动前检查剩余磁盘空间。运行时解包仅提取白名单文件（`llama-server`、依赖动态库与 ggml 后端模块），拒绝绝对路径与 `..` 路径穿越，先解入临时目录、写好记录再整体改名。

**文字识别与离线翻译**

- **PP-OCRv6（`ocr/`）**：输出带四点框与置信度的文本行，丢弃置信度低于 0.5 的行后由 `assemble` 拼装为「纯文本」（按视觉行保留相对缩进）或「段落」（按行距、左边界与行宽合并段内折行并还原英文断词；段间空一行；连续列表项与明显窄于所在栏宽的独立短行之间仅换行，若两组间竖向空白已达逐行模式插空行阈值则仍空一行）。PaddleOCR 云端的 PP-OCRv6 结果共用同一套拼装。PP-OCRv6 不支持结构化模式，编排器会自动回退到段落模式。
- **PaddleOCR-VL（`vl`）**：按官方 PaddleX 产线移植——版面检测（PP-DocLayoutV3，跑在 ORT 工作进程中）→ 阅读顺序排序 → 按区域类别分派提示词（文字、表格、公式；图表与印章默认不识别，页眉页脚等忽略）→ 拼装 Markdown（表格经 OTSL 转为 Markdown 表格，折行标题按「合并为一行」规则还原）。每识别完一个区域即推送增量；单区域失败时跳过（全部失败才报错），所有区域均返回空结果时提示 GPU 加速异常。较小的截图或仅含单个文字区域时直接整图识别一次。
- **PaddleOCR 云端（`cloud`）**：详见[模型服务 · PaddleOCR](providers.md#paddleocr文字识别服务)；依据服务地址自动区分任务接口与独立部署服务，HTTP 客户端在首次识别时按需创建、用完即释放。
- **离线翻译**：编排器通过 `@offline` 合成服务商（OpenAI Chat 协议，槽位就绪后填入回环地址与随机 Key，首字超时 120 秒）走 `wisp-llm`，提示词采用 Index-Translate 官方格式（单条 user 消息、无 system、温度 0）。润色与校对直接返回 `OfflineTaskUnsupported`，「提升译文」与词典式退化为普通翻译，绝不静默改走云端服务。

**默认零成本与补丁 / 权限说明**

- **零常驻开销**：`ModelsService::new` 只初始化内存结构，不读盘、不起线程、不建 HTTP 客户端。首次打开设置页的「离线模型」或首次触发离线推理时才读取库存（只检查 `installed.json` 与文件大小，不重算大文件哈希）；启动链仅在 `models/` 目录已存在时读取库存，供面板切换模型菜单展示。安装包仅含 Rust 代码，ONNX Runtime 以 `load-dynamic` 在工作进程内动态加载，`llama.cpp` 为独立可执行文件，两者均按需下载。
- **oar-ocr 补丁**：`oar-ocr` / `oar-ocr-core` 0.10.0 经 `vendor/` 与 `[patch.crates-io]` 引入，将 `image` / `imageproc` 默认特性与含 C 代码的 `tokenizers` 收入可选特性，避免特性合并将全部图片编解码器链入安装包；详见 [vendor/README.md](../vendor/README.md)。
- **macOS Entitlement**：发布版启用 hardened runtime，默认仅允许加载同 Team ID 签名的动态库，导致 ad-hoc 或自签证书签名（均无 Team ID）的应用拒绝加载外部动态库。因 ORT 工作进程复用主程序二进制且需加载下载的 ONNX Runtime 动态库，主程序附带 `com.apple.security.cs.disable-library-validation`（位于 `apps/desktop/src-tauri/Entitlements.plist`，由 `tauri.conf.json` 的 `bundle.macOS.entitlements` 引用，发布重签脚本 `scripts/release/resign-macos.sh` 同样携带）。该项仅放开 Team ID 库校验，动态库本身仍须具备有效签名，且下载后先通过编译期锁定的 SHA-256 校验才允许加载。`llama-server` 为独立进程，不受此项影响。

## 数据与配置

| 内容 | macOS | Windows | Linux |
| --- | --- | --- | --- |
| 配置：`settings.json`、`styles.json`、`glossary.json`、`state.json` | `~/Library/Application Support/wisp/` | `%APPDATA%\wisp\` | `$XDG_CONFIG_HOME/wisp/` |
| 数据：`clipboard.db`（SQLite，WAL）与 `blobs/`；开启同步时另含 `sync.db`（SQLite，WAL）与 `sync/`（上传下载临时文件） | `~/Library/Application Support/wisp/` | `%LOCALAPPDATA%\wisp\` | `$XDG_DATA_HOME/wisp/` |
| 日志：`wisp.log`，2 MB × 5 滚动 | `~/Library/Logs/wisp/` | `%LOCALAPPDATA%\wisp\logs\` | `$XDG_STATE_HOME/wisp/logs/` |
| 离线模型：数据目录下的 `models/`（运行时、模型、断点续传部分文件、pid 文件） | `~/Library/Application Support/wisp/models/` | `%LOCALAPPDATA%\wisp\models\`（不漫游） | `$XDG_DATA_HOME/wisp/models/` |
| API Key（含 PaddleOCR 访问令牌） | 钥匙串，服务 `wisp`、账户为服务 ID | 凭据管理器，`<服务 ID>.wisp` | Secret Service，服务 `wisp`、账户为服务 ID |
| 同步凭据（单项 JSON：地址、账号、应用密码、vault id、主密钥） | 钥匙串，服务 `wisp-sync`、账户 `account` | 凭据管理器，`account.wisp-sync` | Secret Service，服务 `wisp-sync`、账户 `account` |

- 目录名固定为 `wisp`，不随应用标识变化。
- 所有 JSON 文件采用原子写入（先写临时文件再重命名）。`settings.json` 支持手工编辑并自动热加载：加载时采用宽松解析、不回写原文件；解析失败时保留上一次有效配置并在设置窗口提示。
- `settings.json` 含 `schema_version` 并在启动时迁移；内置风格以代码为准，`styles.json` 只存覆盖项与自定义风格；`state.json` 存运行态信息（引导完成状态、窗口位置、上次检查更新时间等）。
- 模型能力缓存（视觉能力支持情况、被拒参数记录）随模型条目保存在 `settings.json` 中。
- `settings.json` 的 `offline` 分组（所选离线 OCR / 翻译模型、闲置释放时长、GPU 加速、下载源）严格属于本机：同步投影（`LOCAL_GROUPS`）与远端应用阶段均排除该分组；`defaults` 与风格绑定不允许指向保留的 `@offline`，因此同步不会把某台设备从离线切回云端。启用离线模型时，其优先级高于风格绑定与默认模型。
- `models/` 目录包含 `runtimes/<运行时>/<版本>/`、`<模型 id>/`（各附 `installed.json` 记录目录版本、文件名、大小、哈希与安装时间）、`.downloads/`（断点续传 `.part` 与 `.meta`）与 `run/`（pid 文件）。删除操作先重命名为 `.trash-*` 再由阻塞线程异步清理，失败项下次启动重试。启动与检查库存只看 `installed.json` 与文件大小，不重算大文件哈希。开发与冒烟阶段可通过 `WISP_MODELS_DIR` 重定向该目录（发布版忽略）。
- Linux 环境缺少 Secret Service 时，API Key 与同步凭据仅暂存内存（仅当次运行有效），绝不明文落盘。
- `clipboard.db` 含 schema 版本号；若用户从高版本降级到低版本，不会删除或改写高版本数据库，而是停用剪贴板历史并提示。
- 同步远端目录固定位于用户填写的 WebDAV 地址下的 `wisp/`（布局见[多设备同步](#多设备同步)）。
- `sync.db` 作为同步本机副本，存储各 key 的胜出记录与应用状态、远端读取游标、本机日志账本、进行中的写入与已上传 blob 记录。剪贴板与识别历史正文只在等待应用期间暂存，长期数据只存 `clipboard.db`，且绝不以明文保存 Key。同步关闭时不打开，断开同步时删除。
- 同步凭据仅在 `settings.json` 的 `sync.server_url` / `sync.username` 与钥匙串条目完全一致时才读取使用；修改地址或账号后按「缺少凭据」处理，避免把旧密码误发到新服务器。不写入 `stored_keys` 索引。
- `state.json` 另存本机同步设备 ID（16 位随机十六进制，断开重连沿用）。`settings.json` 的 `sync` 分组仅属本机，其中 `enabled`、`server_url`、`username` 只能通过同步专用命令修改，`settings_patch` 拒绝改动。

## 安全与隐私

- **凭据不进 WebView**：前端只持有服务 ID，不接触明文 Key；所有请求、连接测试与模型列表拉取都在 Rust 侧完成。
- **最小权限模型**：`capabilities/default.json` 仅向 WebView 开放事件监听及窗口拖动 / 关闭；不使用插件 JS API，窗口能力全部经由应用自有命令控制。
- **严格 CSP**：禁止加载任何远程资源，脚本仅限应用自身来源，并启用 `freezePrototype`。
- **日志严格脱敏**：只记录耗时、状态码、模型名、取词方式等元数据；原文、译文、剪贴板内容、截图、Key、请求头值与 URL 查询参数均不入日志；导出诊断包时再次脱敏。
- **截图仅驻内存**：冻结帧随截图会话结束立即释放；只有用户主动开启「识别历史」时才会将截图写盘保存。
- **剪贴板隐私保护**：疑似密码、令牌与私钥不入历史；默认排除常见密码管理器；遵守源应用的「不要记录」隐私标记。被隐私规则跳过的复制不留任何痕迹（不抓取图标、不记正文日志）。智能识别全在本机运行，识别片段、变换结果与收藏名称均不记入日志（至多记录数量）；证件号与银行卡号识别默认关闭，展示时自动遮蔽中间几位。
- **网络请求边界**：Wisp 仅在以下四类明确场景联网——
  1. **用户选定的模型服务**（含 PaddleOCR 云端服务：截图发往用户填写的地址，任务接口结果从服务返回的链接下载）；
  2. **检查更新**（可在设置中关闭）；
  3. **可选的多设备同步**（用户自行配置并开启的 WebDAV 服务器，默认关闭）；
  4. **用户点击触发的离线模型下载**（模型权重来自 ModelScope / Hugging Face，推理运行时来自 GitHub 官方发布页）。
  离线推理仅访问 `127.0.0.1` 上的 `llama-server` 与本机管道，`llama-server` 以 `--offline` 模式启动，不访问外网。
- **离线模型安全**：所有下载文件均须通过编译期锁定的大小与 SHA-256 校验方可启用；下载只走 https、不发鉴权头。`llama-server` 仅绑回环地址并校验每次随机生成的 API Key，固定工作目录并收窄环境变量；ONNX Runtime 关闭遥测。离线引擎失败绝不静默切换云端，不支持的任务明确提示；离线模型选择不受同步覆写。日志只记模型 ID、字节数、耗时、状态码与错误类别（下载仅记主机与首段路径，不记签名参数），绝不记录推理进程输出。
- **PaddleOCR 云端安全**：访问令牌按 API Key 同等级管理（仅存 Rust 内存与系统凭据存储）；下载结果链接时不附带令牌；日志仅记主机、接口类型、状态码与耗时，不记任务 ID、结果链接与令牌；错误提示仅使用固定词汇，不回显远端原文；公网地址强制 https。
- **诊断包中的离线模型字段**：仅包含已下载模型 ID、状态与大小、运行时版本、槽位状态、最近失败类型、系统总内存与可用量、是否 Apple 芯片、显卡名称与显存；不含本机路径、端口与 Key。
- **同步端到端加密**：WebDAV 服务器只看到密文以及文件数量、大小与时间戳；明文 `vault.json` 仅含格式版本、随机 vault id、密钥派生参数与校验值。WebDAV 应用密码与主密钥仅存于 Rust 与系统凭据存储，同步密码本身不落盘。
- **同步网络安全**：`http://` 仅放行回环、私有、链路本地地址、`.local` 及单标签主机名，其余一律强制 https（防止 Basic 认证明文走公网）；仅 `GET` 允许跟随重定向（最多 3 次，跨主机限定 https → https），离开源站后自动剥离 `Authorization`，全程不发 `Referer`；其余 HTTP 方法遇重定向直接报错，避免请求体被转发至他处。
- **同步日志与诊断**：仅记阶段、请求数、字节数、耗时、HTTP 状态码与错误类型；服务器地址与主机名、账号、密码、口令、密钥、远端路径与文件名、设备名及同步正文绝不写入日志或错误详情（界面错误详情只由固定词汇拼接）。诊断包将 `sync.server_url` 替换为 `scheme://***`、`sync.username` 替换为 `***`，不打包 `sync.db`；`RuntimeInfo.sync` 亦不含地址、账号与设备名。

安全漏洞私下报告方式见 [SECURITY.md](../SECURITY.md)。

## 性能设计

**核心预算**

| 指标 | 预算 |
| --- | --- |
| 冷启动到托盘就绪 | ≤ 800 ms |
| 按下快捷键到面板出现 | ≤ 100 ms |
| 空闲 CPU | 接近 0（没有周期性唤醒；用户开启的实验性实时同步除外） |
| 前端资源 / 覆盖层入口 | ≤ 1.6 MB / ≤ 15 KB（压缩前） |
| 安装包 | dmg ≤ 12 MB、NSIS ≤ 10 MB、deb / rpm ≤ 15 MB、AppImage ≤ 110 MB |

**关键手段**

- **最小化常驻开销**：tokio 运行时仅开 2 个 worker；托盘、快捷键与剪贴板监听均采用系统事件驱动（macOS 剪贴板是唯一轮询源：活跃 4 Hz，安静 30 秒 / 5 分钟后降至 1 Hz / 0.2 Hz，锁屏或息屏时降至每 30 秒一次）；关闭全部扩展触发时不挂载任何输入钩子。
- **资源按需创建**：设置、引导、固定窗口、悬浮剪贴板与截图覆盖层均按需创建、关闭即销毁；HTTP 客户端、SQLite 连接与钥匙串句柄在首次使用时才初始化。悬浮剪贴板打开期间，列表相对时间仅按「下一次变化时刻」设置一次性定时器，页面不可见时暂停。
- **剪贴板高级能力不常驻**：智能识别与变换仅在需要时计算（检视结果缓存最近 8 条）；验证码到期由一次性任务调度，读取时同时过滤过期条目，无需周期扫描；连续粘贴钩子只在队列运行期存在。
- **同步关闭时近零开销，开启后默认事件驱动**：同步关闭时不建 HTTP 客户端、不开 `sync.db`、不起线程、无计时器、不发请求、不读钥匙串，仅保留两个事件唤醒的空闲异步任务监听设置与状态变化。开启常规同步后，本机有待上传改动时安排一次性去抖（2 s，连续改动封顶 10 s），这是常规同步唯一的计时器；拉取远端改动仅在用户活动时触发（面板显示、托盘打开、设置窗口获焦、再次启动）并按间隔节流；暂时性失败只记录退避截止时刻（1 min 起翻倍，封顶 30 min），不设额外计时器。启动时托盘就绪后只做本机初始化，不联网、不读钥匙串（开启实时同步时例外：在启动后空闲时刻后台读取一次同步凭据）；退出时仅落盘改动日志。无变化轮次只发 1 次请求；独立 HTTP 客户端（reqwest + rustls）在首请求时创建，队列清空后随连接池一起释放；图片等 blob 全程流式加密与传输。
- **实时同步的额外预算（实验性，默认关闭）**：开启后由单个规划器驱动的异步任务在活跃期每 2–25 s 发起一次只读 `PROPFIND`（不写 `sync.db`），离开、锁屏、睡眠与省电模式不联网。探测与同步轮次共享 HTTP 客户端，连接池空闲时限由 30 s 放宽至 90 s 以复用安静档连接，待两者全部停止后再释放。本机去抖缩短至 0.5 s（连续改动封顶 2 s）；在场订阅在阻塞线程建立，电源状态缓存 60 s（遇电源变化或唤醒立即失效）。本机回环 WebDAV（无 TLS）实测活跃档单次探测约 0.4 ms CPU，约 720 次 / h、2.2 MB / h，单核 CPU 占用约 0.009%；关闭后立即回到零额外唤醒、零额外请求。
- **离线模型不常驻**：未启用时不读盘、不起进程与线程、不建客户端、无定时器；推理进程按需拉起、连续使用时复用，闲置超时（一次性定时器，每次使用重置）或内存紧张时终止进程归还内存与显存，模型文件保留在磁盘。内存压力监听仅在存在已加载槽位时开启。下载进度按 ≥ 250 ms 或 ≥ 1% 节流广播。
- **面板预热、复用与回收**：托盘就绪后异步预加载面板并长期复用；隐藏时前端停掉所有 `requestAnimationFrame`、定时器与 Observer 并暂停 CSS 动画，Windows 侧同时将 WebView2 设为不可见并调低内存目标。macOS 面板隐藏约 45 秒后自动回收页面内存，下次唤出重加载仍在 100 ms 预算内；另提供更激进的「空闲时卸载面板」选项。
- **流式合并与热点优化**：流式增量按 16 ms 合并后跨 IPC 发送，前端按帧批量追加。发布构建整体采用体积优先（`opt-level = "s"`），对截图编解码与缩放、哈希、SQLite 等热点 crate 单独启用 `opt-level = 3`。

性能采集与门禁工具位于 `scripts/perf/`：冒烟模式（`WISP_SMOKE=1`）采集启动耗时、内存与 100 次连续唤出延迟分布，由 CI 经 `smoke-gate.mjs` 对照基线把关；`measure-macos.sh` 等脚本用于长时间空闲采样。详细用法见[开发指南 · 性能测量](development.md#性能测量)。

## Cargo feature

| feature | 所在 crate | 默认 | 作用 |
| --- | --- | --- | --- |
| `mouse-hook` | wisp-desktop、wisp-platform | 开 | 编入扩展触发（浮标、双击修饰键、鼠标键，运行时默认关闭）与连续粘贴的按键拦截（仅在连续粘贴期间安装） |
| `fake-llm` | wisp-desktop（→ wisp-llm `fake`、wisp-local `fake`） | 关 | 内置假模型，设置 `WISP_FAKE_LLM=1` 时启用（离线翻译、离线识别与 PaddleOCR 同步改用假引擎，离线模型视为已下载）；供 `pnpm dev`、`pnpm build:debug`、冒烟与性能测试使用，发布版不编入 |
| `ort` | wisp-local | 关（wisp-desktop 依赖时开启） | ONNX Runtime（`ort`，`load-dynamic`）与 `oar-ocr`：负责 PP-OCRv6 与版面检测推理，仅在 ORT 工作进程中执行。关闭时该 crate 其余部分（目录、下载、存储、拼装、云端客户端等）仍可正常编译与测试 |
| `fake` | wisp-local | 关 | 假引擎（固定输出、可配加载延迟与失败），供编排器测试及 `WISP_FAKE_LLM=1` 开发运行使用 |
| `wayland` | wisp-desktop、wisp-platform、wisp-capture | 关 | Wayland 会话降级实现（wl-clipboard、XDG 门户截图） |
| `wgc` | wisp-desktop、wisp-capture | 关 | Windows 截图切换为 Windows.Graphics.Capture（GDI 截图异常时的备选） |
| `eval` | wisp-prompts | 关 | 提示词评测运行器（开发用） |
