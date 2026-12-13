# 开发指南

本文说明如何在本机搭建开发环境、运行与调试 Wisp、执行本地与真机测试，以及完成正式发版。参与贡献的协作约定（issue、PR、代码风格、提交信息）见 [CONTRIBUTING](../CONTRIBUTING.md)，系统设计与模块划分见[架构](architecture.md)。

## 目录

- [环境要求](#环境要求)
- [获取代码](#获取代码)
- [运行与构建](#运行与构建)
- [macOS 开发签名](#macos-开发签名)
- [测试与检查](#测试与检查)
- [调试](#调试)
- [目录约定](#目录约定)
- [CI](#ci)
- [性能测量](#性能测量)
- [README 截图](#readme-截图)
- [发布流程](#发布流程)
- [更新器密钥与代码签名](#更新器密钥与代码签名)

## 环境要求

| 工具 | 版本 | 说明 |
| --- | --- | --- |
| Rust | 1.96.1 | 由 `rust-toolchain.toml` 锁定，`rustup` 会自动安装。`Cargo.toml` 中的 `rust-version = "1.95"` 为声明的最低版本（clippy 据此判断可用 API），CI 仅使用锁定的 1.96.1 构建 |
| Node | ≥ 24.15，或 22.x 中 ≥ 22.22.2 | 对应 `package.json` 的 `engines`（`^22.22.2 \|\| >=24.15`），CI 使用 Node 24 |
| pnpm | ≥ 12.3.4 | 对应 `package.json` 的 `packageManager`（12.3.4）；执行 `corepack enable` 后会自动匹配该版本 |
| macOS | 14 或更新，Xcode Command Line Tools | 应用支持的最低系统版本为 macOS 14 |
| Windows | Visual Studio 生成工具（C++ 桌面开发）、WebView2 运行时 | Windows 11 已自带 WebView2 |
| Linux | WebKitGTK 4.1、AppIndicator 等系统库 | Ubuntu / Debian 上执行 `bash scripts/ci/linux-deps.sh` 安装（与 CI 共用同一份清单） |

> Linux 平台限制：完整功能需要 X11 会话。在 Wayland 会话下可以正常编译和启动，但取词、全局快捷键、截图与剪贴板监听均不可用。

## 获取代码

```bash
git clone https://github.com/yzlltyyh/wisp.git
cd wisp
corepack enable
pnpm install --frozen-lockfile
```

Rust 依赖会在首次执行 `cargo` 或 `pnpm dev` 时自动下载。`vendor/` 目录存放了通过 `[patch.crates-io]` 替换的几个上游 crate（`wry`、`tao`、`tray-icon`、`notify`、`oar-ocr` / `oar-ocr-core`），已随仓库检出，无需额外步骤；各补丁的内容与原因见 [vendor/README.md](../vendor/README.md)。

## 运行与构建

| 命令 | 作用 |
| --- | --- |
| `pnpm dev` | 开发模式运行（`tauri dev`，启用 `fake-llm` feature）。前端支持热更新，Rust 代码修改后自动重新编译 |
| `WISP_FAKE_LLM=1 pnpm dev` | 同上，并启用内置假模型：无需 API Key，返回固定文本、延迟可配，适合调试界面与交互流程。离线翻译、离线识别与 PaddleOCR 识别同步切换为假引擎，编排器将离线模型视为已下载，不会触发下载或拉起推理进程 |
| `pnpm -C apps/desktop dev:mock` | 仅启动前端与浏览器 mock，在普通浏览器中开发界面，无需编译 Rust（详见下文） |
| `pnpm build:debug` | 构建 debug 安装包（启用 `fake-llm`，关闭更新器产物，无需更新器私钥） |
| `pnpm tauri build --config src-tauri/tauri.no-updater.conf.json` | 在本机构建 release 安装包，不生成更新器签名 |

构建产物输出在 `target/<debug|release>/bundle/`。正式的 release 安装包只由 CI 的发布工作流产出（见[发布流程](#发布流程)）。

**浏览器 mock**

执行 `dev:mock` 后，可在浏览器打开类似 `http://localhost:1420/panel.html?scenario=translate.streaming-learn` 的地址进行界面开发。常用 URL 参数：

- `label`：窗口类型，支持 `panel` / `settings` / `onboarding` / `pinned` / `clipfloat` / `overlay`
- `scenario`：场景 ID，定义在 `apps/desktop/src/shared/ipc/mock/scenarios/`（ID 前缀即文件名）
- `theme=dark`：切换深色外观
- `os=windows|linux|macos`：模拟目标操作系统外观与交互
- `lang=en-US`：切换界面语言
- `reduced=1`：开启减少动效
- `material=solid`：使用纯色背景材质
- `frame=native|css`：切换面板帧模式

**本机已安装 Wisp 时的运行方式**

Wisp 是单实例应用。若本机正在运行安装版，使用相同 identifier 启动开发构建时，请求会直接转交给已运行的实例，开发进程随即退出。开发前建议先退出安装版。

若确实需要并行运行，可为开发构建指定临时 identifier：

```bash
pnpm dev --config '{"identifier":"io.github.yzlltyyh.wisp.dev"}'
```

需注意：配置、数据与日志目录不随 identifier 变化，两个实例仍会共用同一份配置文件与剪贴板数据库，并争抢相同的全局快捷键。

**命令行触发**

运行 `wisp-desktop --trigger <动作>` 可让正在运行的实例直接执行指定动作（`translate_selection`、`translate_input`、`ocr`、`ocr_translate`、`clipboard`），便于绕过全局快捷键单独调试业务流程。

## macOS 开发签名

每台 Mac 首次开发前，先执行一次初始化：

```bash
scripts/dev-sign-macos.sh --init
```

脚本会在登录钥匙串中创建自签代码签名证书「Wisp Dev」并设为信任（系统会提示输入登录密码）。初始化完成后即可使用：

```bash
scripts/dev-sign-macos.sh --dev                        # 代替 pnpm dev：每次启动 wisp-desktop 前自动用该证书签名
pnpm build:debug && scripts/dev-sign-macos.sh          # debug 安装包：构建后重签
scripts/dev-sign-macos.sh --check                      # 查看证书与产物的签名状态
```

**为什么要做开发签名**

macOS 的隐私授权（辅助功能、屏幕录制、输入监控）绑定在应用签名的 designated requirement 上。默认的 ad-hoc 签名没有证书，其 designated requirement 就是二进制哈希；每次重新编译哈希都会变化，导致已有授权全部失效，不得不反复去系统设置重新勾选。改用固定证书签名后，授权在重新编译后依然有效。首次签名时钥匙串若询问 `codesign` 能否访问私钥，选择「始终允许」。

**注意事项**

- `--dev` 仅对当次运行生效。不要把 `CARGO_TARGET_*_RUNNER` 写入 shell 配置文件，否则会影响本机所有 Rust 项目。
- 从终端经 `pnpm dev` 启动进程时，系统授权会归属到终端应用名下。若需验证 Wisp 自身的权限申请流程，请用 `pnpm build:debug` 构建 `.app`、重签后从访达或使用 `open` 启动。
- 开发签名脚本重签时不开启 hardened runtime，也不附带 entitlements，因此开发构建不受动态库校验限制。发布构建则先由 tauri 按 ad-hoc 签名打包，再经 `scripts/release/resign-macos.sh` 用固定证书重签，并启用 hardened runtime 与 `src-tauri/Entitlements.plist`（见下文 [macOS 证书](#macos-证书)；离线模型的 ORT 工作进程需加载下载的 ONNX Runtime 动态库，原理见[架构 · 离线模型与推理进程](architecture.md#离线模型与推理进程)）；可用 `codesign -d --entitlements - <Wisp.app>` 核查。

## 测试与检查

提交 PR 前，请在本机跑完以下基础检查：

```bash
# Rust
cargo fmt --all --check
cargo clippy --workspace --all-targets --locked -- -D warnings
cargo test --workspace --locked

# 前端
pnpm lint && pnpm format:check && pnpm typecheck && pnpm test

# 一致性检查
pnpm i18n:check        # 两种语言的文案 key 与占位符一致；Rust 下发的 key 都有文案；没有硬编码的界面文字
pnpm check:contract    # 前后端命令清单一致；@tauri-apps/* 只在 shared/ipc 引用；动效没有魔法数；crates/* 不依赖 Tauri，彼此只横向依赖 wisp-types / wisp-text
pnpm check:size        # 生产构建前端，检查体积预算与入口依赖图
node scripts/bump.mjs --check   # 各处版本号一致
```

按改动范围补充运行以下检查：

| 改动范围 | 补充命令与说明 |
| --- | --- |
| 依赖（`Cargo.lock`、`pnpm-lock.yaml`） | 运行 `pnpm run licenses` 重新生成第三方许可清单并一并提交；CI 通过 `node scripts/licenses.mjs --check` 核对 |
| `cfg(windows)` / `cfg(linux)` 代码（在 macOS 上开发时） | 运行 `pnpm check:cross`（调用 `scripts/cross-check.sh` 对 Windows / Linux 目标执行类型检查与 clippy，不链接） |
| `wisp-types` 类型或其他生成前端样例的 Rust 代码 | 运行 `node scripts/gen-fixtures.mjs` 重写 `apps/desktop/src/shared/ipc/fixtures/` 下的样例；仅核对差异加 `--check` |
| 发布脚本、`cliff.toml`、`CHANGELOG.md` | `node scripts/release/self-test.mjs` |
| GitHub 工作流或 shell 脚本 | `actionlint`、`shellcheck` |
| 假模型、提示词评测 | `cargo test -p wisp-llm --features fake --locked`、`cargo test -p wisp-prompts --features eval --locked`；若改动 `scripts/eval-ocr.mjs`，加跑 `node scripts/eval-ocr.mjs --self-test` |
| 文本规则（`crates/wisp-text`） | 运行 `cargo test -p wisp-text --locked` 与 `cargo test -p wisp-local --locked`：后者会将 PP-OCRv6 黄金样例与构造版面拼装成文本，与 `crates/wisp-local/tests/fixtures/assemble/` 逐字比对。规则有意变更时，先审阅差异，确认后运行 `UPDATE_GOLDEN=1 cargo test -p wisp-local --test assemble_golden` 重写；若「粘贴为…」结果随之改变，再执行 `node scripts/gen-fixtures.mjs` 更新浏览器 mock 用的 `fixtures/consts/TransformCases.json` |
| 离线模型（`crates/wisp-local`、`models_svc/`、`wisp-platform` 的 `system` / `pressure` / `child`） | 运行 `cargo test -p wisp-local --features ort,fake --locked` 与 `cargo test -p wisp-platform --locked`（含 `child_guard`）；改到 Windows / Linux 平台代码时加跑 `pnpm check:cross`。真实运行时、模型与 PaddleOCR 服务的测试见下文[离线模型与 PaddleOCR 的真机测试](#离线模型与-paddleocr-的真机测试) |
| 多设备同步（`crates/wisp-sync`） | 运行 `cargo test -p wisp-sync --locked`（覆盖加解密与篡改检测、投影往返、合并性质 proptest、内存远端多设备收敛模拟及 wiremock WebDAV 客户端，无需真实账号）。针对真实 WebDAV 服务器的集成测试与实时同步浸泡测试见下文[多设备同步的真机与浸泡测试](#多设备同步的真机与浸泡测试) |
| 界面交互（焦点、键盘、逐帧布局） | 浏览器级用例：首次执行 `pnpm -C apps/desktop exec playwright install webkit chromium`，之后运行 `pnpm -C apps/desktop exec playwright test`（配置见 `apps/desktop/playwright.config.ts`，运行 `src/**/__e2e__/*.e2e.ts`） |
| Linux 平台层 | `xvfb-run -a cargo test -p wisp-platform --test smoke_linux -- --ignored --test-threads=1`（需先用 `bash scripts/ci/linux-deps.sh smoke` 安装依赖） |

**测试放置约定**

- Rust 单元测试放在模块内的 `#[cfg(test)]`，集成测试放在 crate 的 `tests/`；需要系统权限或真实 GUI 的用例标注 `#[ignore = "原因"]`。
- 前端单元测试放在被测代码旁的 `__tests__/`，浏览器级用例放在 `__e2e__/`。

### 多设备同步的真机与浸泡测试

针对真实 WebDAV 服务器的测试默认标记为 `#[ignore]`，凭据仅从环境变量读取，**不要把真实服务器地址或账号写入仓库**。

**传输冒烟与端到端同步**

```bash
WISP_SYNC_TEST_URL=https://… WISP_SYNC_TEST_USER=… WISP_SYNC_TEST_PASS=… \
  cargo test -p wisp-sync --locked --test live_webdav --test live_engine -- --ignored
```

- `live_webdav`：传输层冒烟，只在目标地址下 `wisp/` 中的随机子目录读写。
- `live_engine`：驱动两台模拟设备经真实服务器完整走完连接、加入、同步、删除与清空、清除服务器数据；测试在地址下独立的 `e2e-<随机 id>/` 目录内进行，不会触碰真实的同步数据。
- 两项测试结束时（无论成功或失败）都会自动清理自己创建的目录。

**实时同步浸泡测试（`live_realtime`）**

```bash
WISP_SYNC_TEST_URL=https://… WISP_SYNC_TEST_USER=… WISP_SYNC_TEST_PASS=… \
  cargo test -p wisp-sync --release --locked --test live_realtime -- --ignored --nocapture
```

- 检查侧设备使用与桌面端相同的规划器与只读探测，运行在 2 个 worker 的 tokio 运行时上，按 `hot` / `active` / `quiet` / `away` / `traffic` 各阶段真实计时。
- `traffic` 阶段由另一台设备按泊松分布发起复制（约十分之一为 200 KB 图片）并推送。
- 每个阶段输出一行只包含计数与耗时的 `SOAK phase {…}`（请求数、实际间隔、列目录延迟与「慢」的次数、进程 CPU、从复制到拉取到的延迟），结束后输出 `SOAK done {…}`。
- **失败判定**：在无改动的阶段中，若探测报告了变化（紧随 `traffic` 的阶段允许 1 次），测试即失败——这意味着该服务器的文件签名不稳定，实时同步在其上会被判为不支持。
- **环境与配额**：按服务器主机名自动套用服务商的最小间隔与额度（在坚果云上不会比桌面端更频繁）。默认各阶段总计 11 分钟，含准备与清理通常在 20 分钟内完成；同样只在 `e2e-<随机 id>/` 下读写并在结束时删除。

可选环境变量：

| 变量 | 作用 |
| --- | --- |
| `WISP_SOAK_PHASES` | 各阶段名称与时长（秒），默认 `hot:120,active:120,quiet:120,traffic:300` |
| `WISP_SOAK_COPY_EVERY_S` | `traffic` 阶段平均复制间隔（秒），默认 `60` |
| `WISP_SOAK_A_USER`、`WISP_SOAK_A_PASS` | 为发起复制的模拟设备指定另一账号，便于在自建服务器的访问日志中区分两台设备 |

### 离线模型与 PaddleOCR 的真机测试

`crates/wisp-local` 的默认测试无需网络、真实模型或访问令牌，已完整覆盖：下载器（wiremock 与脚本化服务器：断点续传、换源、校验失败、区间提取等）、解包安全检查、存储布局、设备适配、`llama-server` 参数与输出解析、帧协议与工作进程、文本拼装（黄金输出）、OTSL 表格、版面后处理及 PaddleOCR 两种云端接口（wiremock）。`wisp-platform` 的 `child_guard`（`harness = false`，测试二进制自身充当守护进程）覆盖守护进程、Job Object 与孤儿进程清扫。

针对真实运行时、模型与线上服务的测试均标注了 `#[ignore]`，需按需手动运行。**模型与运行时文件不得提交进仓库。**

**准备素材**

在一个被 `.gitignore` 忽略的目录（推荐 `artifacts/local-models/`）中按如下布局存放官方原件。下载地址与 SHA-256 以 `crates/wisp-local/src/catalog.rs` 为准，下载后逐个核对哈希（`shasum -a 256 <文件>`）：

```text
artifacts/local-models/
  raw/
    runtime/llama-b11669-bin-macos-arm64.tar.gz       运行时的发布包（解包测试用）
    runtime/onnxruntime-osx-arm64-1.28.3.tgz
    PP-OCRv6_tiny_det_onnx/inference.onnx             以模型仓库名为目录，放仓库里的原文件
    PP-OCRv6_tiny_rec_onnx/inference.onnx、inference.yml
    PP-OCRv6_small_det_onnx/…、PP-OCRv6_small_rec_onnx/…（同上）
    PP-DocLayoutV3_onnx/inference.onnx
    PaddleOCR-VL-1.6-GGUF/PaddleOCR-VL-1.6-GGUF.gguf、PaddleOCR-VL-1.6-GGUF-mmproj.gguf
    Index-Translate-2B-GGUF/Index-Translate-2B.Q4_K_M.gguf
    Index-Translate-9B-GGUF/Index-Translate-9B.Q4_K_M.gguf
  rt/
    llama-b11669/   把 llama.cpp 的发布包解在这里，得到 rt/llama-b11669/llama-b11669/llama-server
    ort-1.28.3/     把 ONNX Runtime 的发布包解在这里，得到 rt/ort-1.28.3/onnxruntime-osx-arm64-1.28.3/lib/…
```

这些真机测试按 macOS（Apple Silicon）的发布包编写；Linux 使用对应的发布包，解包后的目录结构一致。测试会通过硬链接在素材目录下临时搭出 Wisp 的 `models/` 布局（不占额外磁盘空间），结束后自动清理；输出仅打印耗时、内存与计数，不打印任何识别或翻译正文。

| 变量 | 作用 |
| --- | --- |
| `WISP_LOCAL_TEST_DIR` | 素材目录的绝对路径；真机测试均从此读取，临时目录也建在此处 |
| `WISP_LAYOUT_TEST_IMAGE` | 版面检测与 VL 流水线使用的图片（可选，默认 `docs/images/ocr-light.png`） |
| `WISP_VL_TEST_URL`、`WISP_VL_TEST_KEY` | VL 流水线连接的 `llama-server` 地址（例如 `http://127.0.0.1:8111`）及其 API Key（可选）；设置 `WISP_VL_TEST_PRINT=1` 时打印识别结果 |
| `WISP_TEST_DESKTOP_EXE` | 桌面端集成测试使用的 Wisp 可执行文件（可选，默认取同一 target 目录下的 `wisp-desktop`） |
| `WISP_PADDLE_TEST_TOKEN`、`WISP_PADDLE_TEST_URL` | PaddleOCR 云端测试的访问令牌与服务地址（地址可选，默认 AI Studio 的任务接口）。令牌只从环境变量读取，切勿写入任何文件 |
| `WISP_MODELS_DIR` | 指定开发构建的离线模型存放目录，避免写入真实数据目录；只在 debug 构建或 `WISP_SMOKE=1` 时生效，发布版忽略 |

```bash
export WISP_LOCAL_TEST_DIR=$PWD/artifacts/local-models

# 守护进程、强制结束父进程与孤儿清扫，对真实的 llama-server（Index-Translate 2B）
cargo test -p wisp-platform --test child_guard -- --ignored
# llama-server：2B / 9B / VL 的冷热启动、一次翻译、常驻内存、API Key 生效、加载中取消、停止后无进程、--list-devices 的输出
cargo test -p wisp-local --test llama_live -- --ignored --nocapture --test-threads=1
# 官方发布包的解包
cargo test -p wisp-local --test runtime_extract -- --ignored --nocapture
# 真实网络的下载：PP-OCRv6 Tiny 连同运行时的完整安装、大文件续传、Hugging Face 源、Windows ONNX Runtime 的区间提取
cargo test -p wisp-local --test download_live -- --ignored --nocapture --test-threads=1

# PP-OCRv6 与官方产线输出的对比、延迟与内存；版面检测。先编译测试用的工作进程
cargo build -p wisp-local --features ort --example ort_worker
cargo test -p wisp-local --features ort --test ocr_live -- --ignored --nocapture ppocr_matches
cargo test -p wisp-local --features ort --test ocr_live -- --ignored --nocapture layout_detection

# VL 文档流水线：先在另一个终端启动加载 PaddleOCR-VL 的 llama-server，测完结束它
LLAMA_API_KEY=<随机字符串> $WISP_LOCAL_TEST_DIR/rt/llama-b11669/llama-b11669/llama-server \
  -m $WISP_LOCAL_TEST_DIR/raw/PaddleOCR-VL-1.6-GGUF/PaddleOCR-VL-1.6-GGUF.gguf \
  --mmproj $WISP_LOCAL_TEST_DIR/raw/PaddleOCR-VL-1.6-GGUF/PaddleOCR-VL-1.6-GGUF-mmproj.gguf \
  --host 127.0.0.1 --port 8111 -c 8192 -np 1 --no-webui --jinja --offline
WISP_VL_TEST_URL=http://127.0.0.1:8111 WISP_VL_TEST_KEY=<同一个字符串> \
  cargo test -p wisp-local --features ort --test ocr_live -- --ignored --nocapture vl_pipeline

# 桌面端：经模型服务跑翻译与 PP-OCRv6 的冷热路径、闲置释放与退出（不启动 GUI，测得的数字写到素材目录的 live-metrics.json）
cargo build -p wisp-desktop --bin wisp-desktop
cargo test -p wisp-desktop --lib -- --ignored live_translation_and_ppocr

# PaddleOCR 云端：三个预置模型各识别一张截图、连接测试（真实网络与令牌）
WISP_PADDLE_TEST_TOKEN=<令牌> cargo test -p wisp-local --test cloud_live -- --ignored --nocapture

# 结束后确认没有残留的推理进程
pgrep -fl 'llama-server|wisp-worker|wisp-guard'
```

在开发构建中手动测试离线模型下载与设置页时，建议设置 `WISP_MODELS_DIR=<临时目录>` 隔离文件，测试完毕直接删除该目录。

## 调试

- **日志**：日志文件路径分别为 macOS `~/Library/Logs/wisp/wisp.log`、Windows `%LOCALAPPDATA%\wisp\logs\wisp.log`、Linux `~/.local/state/wisp/logs/wisp.log`；debug 构建同时输出到终端。日志级别可在「设置 → 通用 → 高级 → 日志级别」调整并立即生效。按设计，日志绝不记录正文内容与 Key。
- **开发者模式**：开启「设置 → 通用 → 高级 → 开发者模式」后，面板底部会显示各阶段延迟与帧率。
- **WebView 开发者工具**：debug 构建默认支持打开 WebView 开发者工具（由 Tauri 在 debug 构建中开启）。
- **假模型**：`WISP_FAKE_LLM=1` 仅对编入 `fake-llm` feature 的构建生效（`pnpm dev`、`pnpm build:debug`），发布版会直接忽略。
- **冒烟模式**：以 `WISP_SMOKE=1 WISP_FAKE_LLM=1` 启动 fake-llm 构建，应用会在隔离的临时目录中自动完成启动、翻译、连续唤出面板、开关设置窗口等流程，写出 `target/smoke-report.json` 后退出，不碰真实配置与数据。`node scripts/perf/run-smoke.mjs` 封装了这一流程。
- **配置与数据重置**：配置文件支持直接编辑，保存后自动热加载。需要恢复干净状态时，先退出 Wisp，再备份并移走配置目录与数据目录（路径见[架构 · 数据与配置](architecture.md#数据与配置)）。
- **跨平台窗口排查**：定位窗口层问题前，先确认目标平台的帧模式（macOS 为 Native，Windows / Linux 为 Css）；浏览器 mock 中可通过 `frame=native|css` 模拟两种模式的前端表现。

### 开发用环境变量

除特别说明外，下表变量仅在 debug 构建或启用 `fake-llm` feature 的构建（`pnpm dev`、`pnpm build:debug`）中生效，发布版均忽略。

| 变量 | 作用 |
| --- | --- |
| `WISP_FAKE_LLM=1` | 改用内置假模型，无需 API Key |
| `WISP_SMOKE=1` | 开启冒烟模式（配合 `WISP_FAKE_LLM=1`，见上文）；`WISP_SMOKE_REPORT=<路径>` 可指定报告输出路径，默认 `target/smoke-report.json` |
| `WISP_PANEL_RECYCLE_SECS=<秒>` | 覆盖面板回收延迟（macOS 默认隐藏 45 s 后回收，Windows / Linux 默认不回收）；设为 `0` 或 `off` 可关闭回收 |
| `WISP_PANEL_THROTTLING=throttle\|suspend\|disabled` | 覆盖面板 WebView 的后台节流策略（发布版固定为 `disabled`），用于对比空闲唤醒表现 |
| `WISP_DEV_UPDATER=1` | debug 构建默认跳过自动检查更新；设置后恢复检查，用于调试更新流程 |
| `WISP_DEV_AUTOSTART=1` | debug 构建默认不登记开机自启；设置后照常登记 |
| `WISP_WEBVIEW_DEVKEYS=1` | Windows：解除对 WebView2 浏览器快捷键（F12 开发者工具、F5 刷新等）的屏蔽；默认屏蔽，防止误刷新打断面板会话 |
| `WISP_X11_HOTKEYS=plugin` | Linux X11：将全局快捷键注册切换为 `tauri-plugin-global-shortcut`（默认使用平台层 `XGrabKey`）。**发布版同样生效**，可作为特定桌面环境下快捷键失灵时的退路 |
| `WISP_WINDOW_LAB=1`、`WISP_FRAME_LAB=<模式>` | 启用窗口层实验台或面板帧模式实验台（见下文） |
| `WISP_MODELS_DIR=<目录>` | 将离线模型与推理组件改存到指定目录（默认位于数据目录下的 `models/`）；仅在 debug 构建或冒烟模式生效 |
| `WISP_E2E_PORT=<端口>` | 浏览器级用例 preview 服务端口，默认 `1479` |
| `WISP_EVAL_KEY_<ID>`、`WISP_EVAL_KEY` | 提示词评测运行器使用的 API Key；后者仅由 `pnpm eval:ocr` 读取并转交给其选中的服务（见下文） |

### 开发者工具

- **组件展示页**：在浏览器 mock 中打开 `panel.html?scenario=shell.gallery`，可集中查看设计令牌、各组件状态及动效预设，支持通过 URL 参数切换 `theme` 与 `os`。源码位于 `apps/desktop/src/panel/shell/gallery/`。
- **视觉稿**：`panel.html?scenario=design.<视图>`（如 `design.translate-done`、`design.ocr-done`、`design.clipboard-list`）以及 `design.settings-models`、`design.onboarding-permissions`，为各视图、设置与引导窗口提供静态视觉基准，便于实现改动后逐项对照。源码位于 `apps/desktop/src/panel/shell/design/`。
- **窗口层实验台**：先执行 `pnpm -C apps/desktop build`，再以 `WISP_WINDOW_LAB=1 WISP_WINDOW_LAB_EXIT=1` 启动带 `tauri/custom-protocol` 的 debug 构建（`target/debug/wisp-desktop`）。实验台绕过业务流程，直接使用真实窗口层依次验证面板、固定窗口、覆盖层、设置窗口及面板回收路径，每步输出 `window_lab step=… ok|fail` 并检测窗口泄漏；配置与数据位于隔离临时目录。实验台另提供纯测量模式（内存、冷唤出、延迟等），全部开关见 `apps/desktop/src-tauri/src/windows/window_lab.rs` 的模块注释。
- **帧模式实验台**：以 `WISP_FRAME_LAB=native|native-css-fill|css` 运行，让面板反复执行进入、流式增长、收缩与退出，便于录屏核对及逐帧耗时度量。详细参数见 `apps/desktop/src-tauri/src/windows/frame_lab.rs` 的模块注释。
- **提示词评测**：运行 `cargo run -p wisp-prompts --features eval --bin wisp-eval -- --provider-json <文件> --styles all`，可用指定服务将内置样本按各风格翻译一遍。报告默认输出到 `target/eval-runs/`（可通过 `--out` 修改），自动断言汇总通过率，其余维度留待人工检视。
  - API Key 从 `WISP_EVAL_KEY_<ID>` 读取（`ID` 为服务 id 的大写形式，非字母数字字符替换为 `_`）；详细用法见 `crates/wisp-prompts/src/eval/mod.rs` 模块注释。
  - 支持图片的模型会额外运行 OCR 截图样本（`--ocr-only` 仅跑 OCR、`--ocr-samples O5,O6` 指定样本）。PNG 截图默认从 `--ocr-dir`（`<out>/ocr-samples/`）读取，缺失样本自动跳过，文件名与期望见同目录 `samples.rs` 的 `OCR_SAMPLES`。仓库不存放截图，只维护用于生成截图的 HTML 页面：`crates/wisp-prompts/eval/ocr-pages/`（仅使用系统字体、不联网，样本对应关系见该目录 README）。
- **一条命令跑 OCR 评测**：`pnpm eval:ocr` 串联了截图渲染与模型评测（首次运行需先执行 `pnpm -C apps/desktop exec playwright install chromium`）：
  1. 用 Playwright 将上述页面渲染为截图；
  2. 只读解析 Wisp 本机的 `settings.json`，读取 OCR 默认模型并运行段落模式的四个样本（O5–O8）；若 OCR 默认模型不属于模型服务的视觉模型（例如离线模型、PaddleOCR 云端或标记为不支持图片），则自动改用第一个已启用且支持图片的模型（都没有时选用视觉能力未知的模型），并在终端打印实际采用的模型；
  3. 终端输出按样本汇总的结果，完整报告写入 `target/eval-runs/`。
  - 常用选项：`--model <服务 id>/<模型 id>` 指定模型；`--all` 跑全部 OCR 样本；`--samples O5,O6` 仅跑指定样本；`--dry-run` 只渲染截图、装配提示词并列出计划（不读 Key、不发请求）；`--render-only` 只生成截图；`--settings <文件>` 指定读取的设置文件；`--out <目录>` 指定报告目录（截图写入其下的 `ocr-samples/`）；`--` 后的参数原样透传给 `wisp-eval`。
  - Key 查找顺序：环境变量 `WISP_EVAL_KEY_<ID>` 优先于 `WISP_EVAL_KEY`；若均未设置，则读取系统钥匙串中 Wisp 保存的 Key（macOS 经 `security` 读取，**可能弹出钥匙串授权框，点击「允许」即可**；Linux 经 `secret-tool`；Windows 跳过）；若仍为空，则在终端隐藏输入。Key 仅通过环境变量传递给评测器，不打印、不落盘。

## 目录约定

| 内容 | 放置位置与规则 |
| --- | --- |
| 操作系统集成代码 | `crates/wisp-platform`（trait 与三端实现）、`crates/wisp-capture`（截图）；窗口层实现放 `apps/desktop/src-tauri/src/windows/native/`。`#[cfg(target_os)]` 只允许出现在这三处及 `lib.rs` 的插件注册中（见[架构 · 总览](architecture.md#总览)） |
| 跨 crate、跨 IPC 或持久化类型 | `crates/wisp-types`，改动时同步更新 `apps/desktop/src/shared/ipc/types.ts` 与黄金样例 |
| 跨 crate 复用的纯文本规则（空格、断词、列表项等） | `crates/wisp-text`：不依赖任何 crate，只放确定性的纯文本规则；版面与几何逻辑留在调用方 |
| 新增 Tauri 命令 | 在 `apps/desktop/src-tauri/src/ipc/cmd_*.rs` 实现并登记到 `ipc/mod.rs` 的 `commands!`；前端封装在 `apps/desktop/src/shared/ipc/commands.ts`；命令体第一步先做参数校验 |
| 提示词模板 | `crates/wisp-prompts/templates/` |
| 离线模型目录（文件、大小、SHA-256、下载地址、运行时版本） | `crates/wisp-local/src/catalog.rs`；更换文件或版本时将 `CATALOG_REVISION` 加一，并同步更新设置页与文档中的体积说明 |
| 界面文案 | 同时维护 `apps/desktop/src/locales/zh-CN/` 与 `en-US/`；托盘与系统通知文案在 `apps/desktop/src-tauri/src/app/i18n.rs` |
| 动效时长与曲线 | 使用 `apps/desktop/src/shared/motion/` 的令牌，不写字面数值 |
| 颜色与视觉常量 | 使用 `apps/desktop/src/shared/styles/` 的设计令牌 |
| 自动生成的文件 | `apps/desktop/src/generated/`（第三方许可清单）、`apps/desktop/src/shared/ipc/fixtures/`（黄金样例）：均由脚本生成，切勿手改 |
| 第三方 crate 补丁 | `vendor/<crate>/`；改动内容、原因与升级处理方式记入 [vendor/README.md](../vendor/README.md)，源码处加 `Wisp patch` 注释 |

## CI

工作流定义在 `.github/workflows/ci.yml`：

| 触发条件 | 运行作业 |
| --- | --- |
| push 到 `main`、PR | `lint`（Linux：actionlint、shellcheck、版本号、oxlint、prettier、tsc、i18n、rustfmt、两组 feature 的 clippy、契约检查、许可清单）；`test (linux)`、`test (windows)`（clippy、cargo test、vitest，Linux 另跑 feature 测试、X11 平台层用例、前端体积与脚本自检）；汇总作业 `test` |
| 改动涉及前端 | 追加 `e2e`：在 Playwright 官方容器中运行 WebKit 与 Chromium 双引擎的浏览器级用例 |
| 仅修改文档（`docs/**`、`*.md`、`LICENSE`） | 仅跑变更判定与汇总作业，跳过其余耗时任务 |
| 手动触发（Actions → ci → Run workflow） | 可按需勾选 macOS 的 clippy / test、三端冒烟（`WISP_SMOKE` + 基线对比门禁）、视觉 QA 截图矩阵，以及 Windows / Linux 面板回收对照（`panel_recycle`，见 [scripts/perf/README.md](../scripts/perf/README.md)） |

PR 合并前要求 `lint` 与 `test` 均通过。同一分支推送新提交时，CI 会自动取消该分支上正在运行的旧流水线。

## 性能测量

性能采集与门禁脚本位于 `scripts/perf/`，完整用法见 [scripts/perf/README.md](../scripts/perf/README.md)。常用入口如下：

```bash
# 冒烟：fake-llm 构建 → 启动 → 100 次连续唤出 → 写报告 → 与基线比较
pnpm tauri build --debug --no-bundle --features fake-llm --config src-tauri/tauri.no-updater.conf.json
node scripts/perf/run-smoke.mjs --profile debug

# macOS 长时间空闲：经 LaunchServices 启动 release 包，在隔离的 HOME 里预热后测量 CPU、唤醒与内存
pnpm perf:mac --app target/release/bundle/macos/Wisp.app --idle 600
```

在 macOS 上测量 WebView 进程内存时，Wisp 必须经 LaunchServices（访达或 `open`）启动，否则系统无法将 WebKit 进程准确归属到 Wisp。若本机已运行安装版，测量构建请改用不同的 identifier（见[运行与构建](#运行与构建)）。

**公开性能数字的出处与条件**

README 与 CHANGELOG 中公布的性能数据测自一台 Apple Silicon Mac（Mac17,2，macOS 26.4），完整测量条件与原始读数记录在 `scripts/perf/baselines/macos.json`（详见其中的 `notes` 字段）：

- **空闲**：release 构建经 LaunchServices 启动（`pnpm perf:mac --app …`），使用隔离的 HOME、关闭更新检查，在屏幕解锁且无人操作状态下采样。面板从未显示时预热 30 s、采样 600 s；「用过之后」先通过 `--exercise` 唤出输入与剪贴板面板各一次，再分别采样面板回收前与回收后的空闲段。实测读数：主进程约 13 MiB（用过之后约 15 MiB），WebView 进程合计约 49 MiB（回收前约 84 MiB、回收后约 53–54 MiB），空闲 CPU 合计约 0.01 %。
- **延迟**：冒烟模式下连续唤出 100 次，从触发到面板上屏的 p95 约 30 ms；启动后首次唤出及回收后重新加载面板的耗时均在 100 ms 以内。
- **口径说明**：公开数字做了取整，且在多次测量中取偏大的读数。不同机型与系统版本会有差异；Windows 与 Linux 目前尚未公布同等条件下的测量数字。

具体采样参数（`--warmup`、`--settle`、`--idle`、`--exercise`）与基线录制步骤见 [scripts/perf/README.md](../scripts/perf/README.md)。

## README 截图

`docs/images/` 下的界面截图全部由脚本按清单生成，请勿手工截取或裁切：

```bash
pnpm -C apps/desktop exec playwright install webkit   # 第一次
pnpm qa:shots --readme                                # 重新生成全部 README 截图
pnpm qa:shots --readme --filter clipboard             # 只重做部分文件；--out <目录> 先输出到别处对比
```

截图清单维护在 `scripts/qa/readme-shots.ts`（定义场景、主题、视口、裁切框与输出宽度）。脚本基于浏览器 mock 场景，用 WebKit 以 2× 像素密度渲染后缩放，并在最后核对 `README.md` 引用的每张图片均由清单产出。界面出现可见变化时请重新生成截图，并检查 README 中的 alt 描述是否仍然准确。

> **连带更新提示**：`translate-light`、`ocr-dark`、`settings-providers-light`、`clipboard-light`、`dictionary-dark` 这五张图同时用作离线 PP-OCRv6 测试的输入图片。重新生成这五张图后，需要按 `crates/wisp-local/tests/fixtures/ppocr/README.md` 使用官方产线重做对应的黄金样例 JSON，再审阅并更新文本拼装的黄金输出。该步骤需要下载模型与官方 Python 产线；若暂不具备环境，可先仅重做其余截图。

## 发布流程

版本号遵循 SemVer。正式发布由 `.github/workflows/release.yml` 驱动：推送 `v*` tag 后，工作流在 GitHub 创建一份**草稿** Release，三端并行构建、核对并上传产物，最后生成 `latest.json` 并将各文件 SHA-256 写入说明。待人工核对无误并手动发布草稿后，已安装的客户端才会收到更新提示。

### 1. 发版前检查

先运行发布前置校验与[测试与检查](#测试与检查)中的全套命令：

```bash
node scripts/bump.mjs --check
node scripts/release/self-test.mjs                          # 发布脚本、更新器配置、CHANGELOG 段落格式
node scripts/release/prepare.mjs --dry-run --tag v<版本>     # 预览 Release 说明（不访问 GitHub）
```

同时人工确认三项：

- 主分支 CI 状态全绿；
- `README.md` 与 `README.en.md` 中的版本号、安装包文件名与系统要求一致，两份内容保持同步；
- 若界面有可见变化，README 截图已同步更新。

**本机更新演练**：如果本次改到了更新器、打包配置，或升级了 `tauri` / `tauri-plugin-updater`，请在 macOS（Apple Silicon）上执行一次 `scripts/release/updater-rehearsal.sh`。脚本会构建两个版本，用本机 HTTP 服务器模拟 GitHub Release，完整验证检查、下载、验签、安装与重启链路，并测试篡改包、错误密钥与改写版本号三种拒绝路径。演练全程使用一次性测试密钥、隔离 HOME 与一次性钥匙串，不影响本机真实数据；加 `--interactive` 参数可由人工在界面操作走完流程。注意：该演练基于 ad-hoc 签名的 tauri 产物，不覆盖发布时的 macOS 证书重签与重打包更新包（见下文 [macOS 证书](#macos-证书)），这一段需在正式发布后由上一版执行真实更新加以验证。

### 2. 版本号与更新日志

```bash
node scripts/bump.mjs 0.2.0      # 同步根与 apps/desktop 的 package.json、Cargo.toml、Cargo.lock、tauri.conf.json
npx --yes git-cliff@2.14.2 --unreleased --tag v0.2.0 --prepend CHANGELOG.md
```

`git-cliff` 会根据上一个正式版以来的提交在 `CHANGELOG.md` 顶部生成草稿（仅收录 `feat` / `fix` / `perf` / `refactor` / `revert`）。**生成后务必人工审定**：

- 按功能模块归类、合并同类变更，从用户视角描述结果；
- **不要写 Markdown 链接与 HTML**：该段落会原样用作 GitHub Release 说明与应用内「更新内容」，应用内不会渲染链接；
- 段落末尾附上 `### English summary` 小节，用几条英文概括本版本面向用户的变更（Release 说明与应用内更新弹窗都会原样展示双语）。

审定后运行 `self-test.mjs` 确认当前版本段落存在且格式合规，随后将版本号与 `CHANGELOG.md` 放入同一提交：`chore(release): v0.2.0`。

### 3. 打 tag

```bash
git tag -a v0.2.0 -m "Wisp 0.2.0"
git push origin main v0.2.0
```

带 `-` 的 tag（例如 `v0.2.0-beta.1`）会自动标记为预发布；若 `CHANGELOG.md` 中尚无该版本段落，工作流将由 `git-cliff` 自动生成说明。

### 4. 发布工作流

```text
prepare（ubuntu）
  发布脚本自检（含更新器配置守卫）→ 版本号与 tag 校验 → 生成 Release 说明 → 建或复用草稿
build（并行，单个平台失败不影响其他平台）
  macOS  macos-15        aarch64-apple-darwin      dmg、app.tar.gz(.sig)
  Windows windows-latest x86_64-pc-windows-msvc    NSIS exe(.sig)
  Linux  ubuntu-22.04    x86_64-unknown-linux-gnu  deb、rpm、AppImage(.sig)
  构建 →（macOS）用固定证书重签 → 签名信息、启动环境、体积与 Linux 依赖核对 → 上传到草稿
finalize（ubuntu）
  核对产物清单 → 用 tauri.conf.json 的公钥校验每个 .sig → 生成 latest.json → 把 SHA-256 写进说明
```

- **前置拦截**：出现以下任一情况时，`prepare` 会直接中止——更新器配置不是正式配置、tag 与版本号不一致、tag 指向的提交与本次构建提交不同、该版本已经发布过、正式 tag 仅勾选了部分平台。
- **单平台重试**：若个别平台构建失败，修复后在运行页面点击 **Re-run failed jobs**，产物会继续上传到同一份草稿，`finalize` 会随之自动重跑。
- **手动触发演练**（Actions → release → Run workflow）：tag 留空时会生成测试草稿 `v<版本>-ci.<运行号>`（不建 git tag，验证完直接删除）。手动触发允许只构建单个平台，也可模拟缺少更新器私钥或 macOS 证书以演练降级分支。

### 5. 核对草稿

发布前逐项核对以下清单：

- tag 为 `v<版本>` 且 Actions 全绿；`finalize` 摘要显示产物齐全、签名全部校验通过；
- 草稿附件严格包含：`Wisp_<v>_aarch64.dmg`、`Wisp_<v>_aarch64.app.tar.gz(.sig)`、`Wisp_<v>_x64-setup.exe(.sig)`、`Wisp_<v>_amd64.deb(.sig)`、`Wisp-<v>-1.x86_64.rpm(.sig)`、`Wisp_<v>_amd64.AppImage(.sig)`、`latest.json`；
- Release 说明包含变更段落、下载表、系统要求、首次打开说明与 SHA-256 表；预发布标记与 tag 类型一致；
- 至少在一个平台上下载安装并启动，同时核对安装包的 SHA-256；
- **macOS 签名身份一致**：检查 `build (macos)` 作业「签名信息（macOS）」一步的输出（运行摘要中的「macOS 签名」），确认 `Authority` 为 `Wisp Release`；下载并挂载 dmg 后运行 `codesign -d -r- <Wisp.app>`，确认其 designated requirement（`identifier "io.github.yzlltyyh.wisp" and certificate root = H"<证书 SHA-1>"`）与上一版完全一致。**任一项不符均禁止发布**，否则所有 macOS 用户更新后都需要重新授权；
- 变更说明与主分支 `CHANGELOG.md` 一致（草稿正文取自 **tag 上**的 `CHANGELOG.md`）。

**编辑草稿说明**

变更说明位于 `<!-- wisp:notes:start -->` 与 `<!-- wisp:notes:end -->` 之间，可直接在草稿页编辑，但必须保留 `notes` 与 `checksums` 两对注释标记。`latest.json` 中的 `notes` 是 `finalize` 运行时从草稿正文读取的：如果在 `finalize` 完成后又改了说明，需单独对 `finalize` 执行一次 **Re-run job**。人工改过说明后若需重试失败作业，用 **Re-run failed jobs**（**Re-run all jobs** 会重生成标记之外的部分）。修改后的措辞请同步回 `CHANGELOG.md`。

### 6. 发布与发布之后

在 GitHub 草稿页点击「Publish release」，或通过命令行发布：

```bash
gh release edit v<版本> -R yzlltyyh/wisp --draft=false --latest
```

发布后做两项收尾验证：

1. 确认更新端点 `https://github.com/yzlltyyh/wisp/releases/latest/download/latest.json` 无需凭据即可访问，且内容与草稿中的 `latest.json` 一致；
2. 确认已安装的旧版本在启动约 30 秒后（或点击托盘「检查更新」）能检测到新版本。

**版本不可覆写**：已发布的版本不可重新发布，发现问题请递增版本号重发。若草稿尚未发布但需要基于新提交出包，可删除草稿与远程/本地 tag，在新提交上重新打 annotated tag 并推送。

### 常见问题

| 现象 | 处理方式 |
| --- | --- |
| `更新器配置不是正式的那一份` | 端点、公钥或 no-updater 配置被改动（常见于误将本机演练的 `--config` 写回配置文件）。请恢复原配置，**切勿更换公钥或端点**——已安装客户端只认当前这一对 |
| `tag … 与版本号 … 不一致` | 先执行 `node scripts/bump.mjs <版本>` 并提交，删除旧 tag 后重打 |
| `self-test` 失败 | 通常是因为 `CHANGELOG.md` 缺少当前版本段落，或段落内出现了 Markdown 链接 / HTML |
| 配置了私钥但口令为空 | `prepare` 会直接失败；补齐 `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` 后重跑 |
| 上传前核对失败、无文件上传 | 查看日志中的 `::error::` 定位缺失文件：配置私钥时，每个更新器产物都必须配有 `.sig` |
| `finalize`：签名的 key id 与配置公钥不一致 | Secrets 中的私钥与 `tauri.conf.json` 的公钥不匹配；请放回正确私钥，不要修改公钥 |
| 草稿 tag 变成 `untagged-…` | 执行 `gh api -X PATCH repos/yzlltyyh/wisp/releases/<id> -f tag_name=v<版本>` 改回后再发布 |
| Linux 依赖核对失败 | 补充 `tauri.conf.json` 的 `bundle.linux.deb.depends` / `rpm.depends`，或同步更新 `scripts/ci/linux-deps.sh` |
| 安装包体积超限 | 体积预算见 `scripts/check-size.mjs`（dmg ≤ 12 MB、NSIS ≤ 10 MB、deb / rpm ≤ 15 MB、AppImage ≤ 110 MB） |

## 更新器密钥与代码签名

**应用标识发布后不可修改**：productName `Wisp`、identifier `io.github.yzlltyyh.wisp`、仓库 `yzlltyyh/wisp`。变更 identifier 会导致用户已授予的系统权限、钥匙串条目、开机自启与自动更新全部失效；变更仓库名则需同步更新 `tauri.conf.json` 中的更新端点。

### Secrets

| Secret | 作用 | 缺失时的行为 |
| --- | --- | --- |
| `TAURI_SIGNING_PRIVATE_KEY`、`TAURI_SIGNING_PRIVATE_KEY_PASSWORD` | 生成更新器签名（`.sig` 与 `latest.json`） | 仍会构建全部安装包，但无 `.sig` 与 `latest.json`，Release 说明顶部出现警告，旧版本无法自动更新到此版 |
| `MACOS_SELF_SIGNED_P12_BASE64`、`MACOS_SELF_SIGNED_P12_PASSWORD`（正式发布必需） | 为 macOS 产物签上固定自签证书，确保更新后系统授权继续有效 | 正式发布（推送 tag，或手动触发时填写了 tag）会在 `prepare` 阶段直接失败；tag 留空的测试草稿退回 ad-hoc 签名（也可勾选「模拟未配置 macOS 自签证书」演练该分支） |

### 更新器密钥

更新器密钥对**仅在项目初始化时生成一次，后续不可更换**：已安装客户端只信任 `apps/desktop/src-tauri/tauri.conf.json` 中 `plugins.updater.pubkey` 的公钥，`self-test` 也会核验公钥的 key id 与更新端点。生成方式留作参考：

```bash
pnpm tauri signer generate -w <仓库之外的路径>/wisp.key   # 交互式设置口令
```

公钥写入 `plugins.updater.pubkey`；私钥内容与口令分别存入上述两个 GitHub Secret（例如 `gh secret set TAURI_SIGNING_PRIVATE_KEY < <私钥文件>`，口令通过 `gh secret set TAURI_SIGNING_PRIVATE_KEY_PASSWORD` 交互录入）。

**保管与使用原则**

- 私钥与口令只存放在仓库之外，严禁打印到终端日志、提交入库或粘贴到 issue。
- **正式私钥只在 CI 中使用**。本机演练签名时，用 `pnpm tauri signer generate` 生成一次性测试密钥对，并通过 `--config` 同时覆盖公钥与端点（`updater-rehearsal.sh` 即采用此法），不要用正式私钥在流水线之外签名任何产物。
- 本机向 `tauri build` / `tauri bundle` 传入私钥时，将私钥文件的**绝对路径**写入 `TAURI_SIGNING_PRIVATE_KEY`（`TAURI_SIGNING_PRIVATE_KEY_PATH` 对它们无效），并将口令限定在该条命令的环境变量内。
- 若私钥丢失，只能更换新公钥，并发布一个需用户手动下载安装的新版本。

**构建期的私钥暴露面**

`tauri-cli` 在打包阶段完成签名，因此发布工作流的「构建」步骤必须持有私钥；同一步骤会运行 Vite 插件及所有依赖的 `build.rs` 与过程宏，这些代码都能访问到私钥。当前通过锁文件（`pnpm install --frozen-lockfile`、cargo `--locked`）降低供应链风险；`GITHUB_TOKEN` 不进入构建进程，只在「上传到草稿」步骤注入。

macOS 在构建后还包含「用固定证书重签」一步：该步同样持有更新器私钥（用于重签更新包），并将证书私钥解压到 runner 临时目录，期间运行 `rcodesign`（`release.yml` 已锁定其版本与 SHA-256）与 `tauri-cli`（`signer sign`）。由于构建期代码既能修改工作区，也能写入 `$GITHUB_ENV` / `$GITHUB_PATH` 影响后续步骤，此处的防护边界同样止步于依赖版本锁定。**引入新依赖时请务必审慎评估。**

### macOS 证书

发布所用的自签证书（CN「Wisp Release」，有效期 20 年）已生成并配置为上述两个 Secret，由维护者在仓库之外保管与备份。它与更新器密钥同样**只生成一次、不可更换**：系统授权（辅助功能、屏幕录制、输入监控）与钥匙串条目均绑定签名身份，一旦更换证书或退回 ad-hoc 签名，所有用户更新后都必须重新授权——这也是正式发布缺少该证书时工作流直接失败的原因。

> 生成方式参考（仅执行过一次）：使用系统自带的 `/usr/bin/openssl`（LibreSSL）生成 RSA 3072、扩展用途为 `codeSigning` 的自签证书（配置同 `scripts/dev-sign-macos.sh` 的 `create_p12`，仅证书名与有效期不同），经 `openssl pkcs12 -export` 导出 p12 后分别写入 Secret：`base64 -i <p12> | gh secret set MACOS_SELF_SIGNED_P12_BASE64`、`gh secret set MACOS_SELF_SIGNED_P12_PASSWORD < <口令文件>`。

**发布工作流的签名流程**

系统自带的 `codesign` 只允许使用受信任的身份签名，自签证书须先设为「代码签名：始终信任」，而 GitHub 的 macOS runner（macos-15 起）不允许无人值守地修改信任设置。因此发布流程分两步完成：

1. `tauri` 先以 ad-hoc 签名完成打包；
2. `scripts/release/resign-macos.sh` 使用 [rcodesign](https://github.com/indygreg/apple-platform-rs)（`release.yml` 中已锁定版本与 SHA-256）直接拿证书与私钥重签 `Wisp.app`（启用 hardened runtime 并附带 `Entitlements.plist`），再用重签后的 `.app` 重新打包更新包、重算更新器签名，并替换 dmg 内的 `.app`；每步均通过系统 `codesign` 复核。

重签时将 designated requirement 显式固定为 `identifier "io.github.yzlltyyh.wisp" and certificate root = H"<证书 SHA-1>"`——系统授权据此识别应用，后续每个版本都必须保持一致。证书与私钥仅在重签一步临时解出，用完即删。

> 工作流中切勿写入 `APPLE_CERTIFICATE*` / `APPLE_SIGNING_IDENTITY: ${{ secrets.… }}` 这类映射：未配置的 Secret 会展开为空字符串，导致 `tauri-cli` 用空串覆盖配置里的 ad-hoc 签名。后续若接入 Apple Developer ID 签名公证或 Windows 代码签名，接入位置见 `release.yml`「构建」步骤的注释。

**改用 Apple 开发者证书签名时的核对项**

离线模型依赖主程序的 `com.apple.security.cs.disable-library-validation`（用于在 hardened runtime 下加载下载来的 ad-hoc 签名 ONNX Runtime 动态库，原因见[架构 · 离线模型与推理进程](architecture.md#离线模型与推理进程)）。更换签名方式后，请逐项确认：

1. `codesign -d --entitlements - <Wisp.app>` 输出中仍包含该 entitlement。当前由 `scripts/release/resign-macos.sh` 通过 `rcodesign` 的 `--code-signature-flags runtime` 与 `--entitlements-xml-file` 注入；若改回系统 `codesign` 或其他工具，同样须带上 hardened runtime（`--options runtime`）与 `apps/desktop/src-tauri/Entitlements.plist`；
2. 公证通过（`xcrun notarytool submit … --wait` 返回 `Accepted`），且 `spctl --assess --type execute -v <Wisp.app>` 校验通过；
3. 在一台干净机器上（无开发证书、未下载过模型）实测一次：下载 PP-OCRv6 并完成一次离线识别（验证 ORT 工作进程能正常加载动态库），再下载 Index-Translate 2B 并完成一次离线翻译（验证 `llama-server` 能正常启动），结束后确认无残留推理进程。
