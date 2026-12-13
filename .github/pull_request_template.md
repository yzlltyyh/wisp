## 改了什么 / What

<!-- 说明本次改动解决了什么问题、做了哪些调整；关联 issue 请写 Closes #123 / Describe what changed and why; link issues with Closes #123 -->

## 怎么验证的 / How was it tested

<!-- 列出运行过的测试与检查命令，并勾选实际验证过的平台 / List the tests and checks you ran, and check the platforms you verified -->

- [ ] macOS
- [ ] Windows
- [ ] Linux（X11 / Wayland）

## 截图或录屏 / Screenshots

<!-- 涉及界面改动时，请附上改动前后的截图或录屏 / For UI changes, attach before/after screenshots or a short recording -->

## 检查清单 / Checklist

- [ ] 提交标题符合 Conventional Commits 规范 / Commit titles follow Conventional Commits
- [ ] 已通过[测试与检查](https://github.com/yzlltyyh/wisp/blob/main/docs/development.md#测试与检查)中的全部命令（Rust 的 fmt / clippy / test，`pnpm lint`、`format:check`、`typecheck`、`test`、`i18n:check`、`check:contract`、`check:size`，`node scripts/bump.mjs --check`），以及改动范围对应的附加检查 / All commands in [Tests and checks](https://github.com/yzlltyyh/wisp/blob/main/docs/development.md#测试与检查) pass, plus any area-specific checks
- [ ] 如修改了依赖，已运行 `pnpm run licenses` 并提交重新生成的第三方许可清单 / Ran `pnpm run licenses` and committed the updated license list if dependencies changed
- [ ] 如修改了界面文案，已同步更新 zh-CN 与 en-US / Updated both zh-CN and en-US locales if UI text changed
- [ ] 新功能或问题修复已补充对应测试 / Added tests for new behavior or regression tests for fixes
- [ ] 用户可见的行为变化已同步文档（README 中英两份、使用说明等）/ Updated docs for user-visible changes (both READMEs, user guide, etc.)
- [ ] 代码、日志与截图中均不含 API Key、密码或个人数据 / No API keys, passwords, or personal data in code, logs, or screenshots
