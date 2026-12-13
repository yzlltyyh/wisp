# 参与贡献

简体中文 · [English](CONTRIBUTING.en.md)

无论是反馈问题还是提交代码，都欢迎参与改进 Wisp。本文说明报告问题、发起 PR 以及代码、提交与测试的约定。

- 环境搭建、构建与完整命令：见[开发指南](docs/development.md)
- 代码目录与模块边界：见[架构](docs/architecture.md)

## 报告问题

请到 [GitHub Issues](https://github.com/yzlltyyh/wisp/issues/new/choose) 选择对应模板：

- **问题报告**：
  - 提供 Wisp 版本（「设置 → 关于」）、操作系统与版本（Linux 请写明桌面环境及 X11 / Wayland 会话）、复现步骤、期望与实际结果。
  - 尽量附上**诊断包**：在「设置 → 关于 → 诊断信息」点击「导出诊断包」。导出的 zip 只包含脱敏后的日志与设置，不含 API Key 及任何原文、译文或剪贴板内容（具体清单见[使用说明](docs/user-guide.md#诊断导出与反馈)）。排查前可先把日志级别临时调到「调试」，复现一次后再导出。
- **功能建议**：
  - 先说明你在什么场景下遇到了什么问题，而不是只提界面方案。
  - 提交前请先查看 README 的[不做什么](README.md#不做什么)——Wisp 刻意只聚焦划词翻译、截图 OCR 与剪贴板三件事。

**隐私与安全提醒**：

- **不要在 issue、截图或日志里贴出 API Key**；截图里如有 Key、个人信息或剪贴板内容，请先遮挡。
- **安全漏洞请勿公开提交**，请按 [SECURITY.md](SECURITY.md) 私下报告。
- 参与本项目的所有成员均应遵守[行为准则](CODE_OF_CONDUCT.md)。

## 提交改动

1. **先讨论大改动**：涉及新功能、行为变化或新增依赖时，请先开 issue 确认方向，避免白费精力。
2. **拉取独立分支**：Fork 仓库后从 `main` 切出功能分支，每个 PR 只解决一件事。
3. **写完并自检**：按后文约定编写代码与测试，提交前在本地跑完[测试与检查](docs/development.md#测试与检查)。
4. **写清 PR 说明**：按模板写明改了什么、为什么这样改以及如何验证；涉及界面改动请附前后截图或录屏，并注明验证过的平台。
5. **等待审阅与合并**：CI 的 `lint` 与 `test` 全部通过后，由维护者审阅并合并。

如果改动影响用户可见行为，请在同一 PR 中同步更新对应文档：[README](README.md)、[README.en.md](README.en.md)、[使用说明](docs/user-guide.md)与[模型服务](docs/providers.md)。

## 代码约定

### 通用

- **注释与命名**：注释用简体中文，标识符用英文。注释用来解释「为什么」（设计取舍、平台怪癖、隐藏约束），不要复述代码本身。
- **协作语言**：issue、PR 描述与提交信息用中文或英文均可。
- **文案走 i18n**：所有用户可见文字不得硬编码。界面文案需在 `apps/desktop/src/locales/zh-CN/` 与 `en-US/` 同步添加；托盘与系统通知文案写在 `apps/desktop/src-tauri/src/app/i18n.rs`。`pnpm i18n:check` 会拦截硬编码文字。
- **平台差异收敛**：`#[cfg(target_os)]` 只允许出现在 `crates/wisp-platform`（取词、粘贴、焦点等系统能力）、`crates/wisp-capture`（截图）、`apps/desktop/src-tauri/src/windows/native/`（窗口）以及 `lib.rs` 的插件注册处，其余代码一律通过 trait 调用（见[架构 · 总览](docs/architecture.md#总览)）。
- **隐私边界**：日志只记录元数据（耗时、状态码、模型名等），严禁写入原文、译文、剪贴板内容（含识别出的片段与变换结果）、截图、API Key、请求头的值、URL 查询参数，以及同步服务器的地址、账号与密码。
- **依赖管理**：新增依赖需说明理由并锁定精确版本；修改 lockfile 后，运行 `pnpm run licenses` 重新生成第三方许可清单并一并提交。

### Rust

- **格式与静态检查**：`cargo fmt --all` 与 `cargo clippy --workspace --all-targets --locked -- -D warnings` 必须全部通过。
- **文档与 unsafe**：公开项写中文文档注释；每个 `unsafe` 块前必须写 `// SAFETY:` 注释，说明安全性为何成立。
- **错误与日志**：错误类型用 `thiserror`，日志统一使用 `log` 宏。
- **避免阻塞异步运行时**：无障碍接口、剪贴板、X11 等可能阻塞的系统调用必须设置超时，并放进 `spawn_blocking` 或工作线程，不要在 async 上下文里直接阻塞。
- **Crate 边界**：`crates/*` 不得依赖 Tauri，确保能脱离 WebView 测试。各 crate 之间只能横向依赖 `wisp-types` 与 `wisp-text`（`wisp-prompts` 的 `eval` feature 例外）；`wisp-text` 除开发依赖外不依赖任何 crate，只放确定性的纯文本规则。`pnpm check:contract` 会检查这条约束。
- **跨 IPC 类型同步**：跨 IPC 的类型统一定义在 `crates/wisp-types`；修改后需同步更新 `apps/desktop/src/shared/ipc/types.ts`，并运行 `node scripts/gen-fixtures.mjs` 重新生成黄金样例。

### 前端

- **类型与格式**：启用 TypeScript 严格模式；`pnpm lint`（oxlint）与 `pnpm format:check`（Prettier）必须通过。
- **Tauri 调用边界**：`@tauri-apps/*` 只能在 `apps/desktop/src/shared/ipc/` 中引用，其他模块一律通过该目录的封装调用。
- **动效与配色令牌**：动效时长与曲线只引用 `shared/motion/` 令牌或 `--dur-*` / `--ease-*` CSS 变量，颜色只使用设计令牌；`pnpm check:contract` 会自动校验。
- **无障碍与减少动效**：交互组件须支持键盘操作，配齐 `aria-*` 属性与可见焦点环；开启「减少动效」时只保留简短的淡入淡出。

## 提交信息

提交标题遵循 [Conventional Commits](https://www.conventionalcommits.org/zh-hans/)：

```text
<type>(<scope>): <描述>
```

- **type**：`feat`（新功能）、`fix`（修复）、`perf`（性能）、`refactor`（重构）、`revert`、`docs`、`test`、`ci`、`build`、`chore`、`style`。
- **scope**（可选）：受影响的模块，例如 `panel`、`overlay`、`clipboard`、`llm`、`macos`、`windows`、`linux`。
- **描述**：一句话概括改了什么，中英文均可，末尾不加句号；背景与原因写在正文里。
- **破坏性变更**：在类型后加 `!`（如 `feat(settings)!: …`），或在正文注明 `BREAKING CHANGE: …`。

`feat`、`fix`、`perf`、`refactor`、`revert` 会由 git-cliff 自动收集进下一版更新日志草稿，请从用户视角撰写描述；其余类型以及 scope 为 `ci`、`build`、`deps`、`e2e`、`qa` 的提交不会收录。

## 测试要求

- **随改动补测**：新功能须附带测试，缺陷修复须附带可复现该缺陷的回归测试。
- **Rust 测试**：单元测试写在模块内的 `#[cfg(test)]`，集成测试放在对应 crate 的 `tests/`；依赖系统权限或真实 GUI 的测试标上 `#[ignore = "原因"]`。
- **前端测试**：组件与逻辑测试用 Vitest，放在被测代码旁的 `__tests__/`；jsdom 无法复现的交互（真实焦点、组合按键、逐帧布局）写成 Playwright 用例，放在被测代码旁的 `__e2e__/`，用 `pnpm -C apps/desktop exec playwright test` 运行全部。
- **跨平台验证**：涉及平台差异的改动，请注明手工验证过的系统。若本机只能验证一个平台，至少运行 `pnpm check:cross` 确认另外两个平台能通过类型检查。

## README 中英同步

`README.md`（简体中文）与 `README.en.md`（English）保持一节对一节、内容同等完整。改动其中一份时，请在同一 PR 中同步更新另一份，重点核对：

- 版本号与安装包文件名
- 系统要求与已知限制
- 默认快捷键、设置项与按钮名称

英文版里的界面名称请直接对照应用实际文案（`apps/desktop/src/locales/en-US/`、`apps/desktop/src-tauri/src/app/i18n.rs`）。中文 README 的标题锚点（如 `#安装`）已被 Release 说明和使用说明引用，请勿改名。

## 许可

提交到本仓库的贡献均按 [MIT 许可](LICENSE) 发布。
