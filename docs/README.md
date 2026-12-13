# Wisp 文档

按你的目的选择对应文档：安装和日常使用看「使用」，改代码、跑测试或参与发布看「参与开发」，遇到界面或文档里的专有概念查「术语」。

## 使用

| 文档 | 解决什么问题 |
| --- | --- |
| [README](../README.md)（[English](../README.en.md)） | 快速了解核心功能（含离线模型）、三端安装与权限、首次接入模型、默认快捷键、隐私说明、已知限制与反馈渠道 |
| [使用说明](user-guide.md) | 划词翻译、截图 OCR 与剪贴板的日常操作，翻译风格与排版、收藏、智能识别、粘贴为、连续粘贴与悬浮剪贴板，离线模型（下载、选用、内存与性能参考）、PaddleOCR 云端识别、多设备同步与隐私，以及快捷键速查、全部设置项、文件位置、排错与诊断导出 |
| [模型服务](providers.md) | 接入在线或本机模型服务：四种协议、Base URL 规则、服务模板、识图与推理判定、「关闭思考」等请求参数、错误排查、各家服务注意事项，以及 PaddleOCR 文字识别服务接入 |
| [更新日志](../CHANGELOG.md) | 查看每个版本面向用户的变更记录 |

## 参与开发

| 文档 | 内容 |
| --- | --- |
| [CONTRIBUTING](../CONTRIBUTING.md)（[English](../CONTRIBUTING.en.md)） | 提 Issue 与 PR 的流程、代码风格、提交信息规范与测试要求 |
| [开发指南](development.md) | 开发环境、构建运行、macOS 开发签名、测试与检查命令（含文本规则黄金样例、离线模型与 PaddleOCR 真机测试）、调试与提示词 / OCR 评测、目录约定、CI、性能测量、README 截图、发布流程、更新器密钥与代码签名 |
| [架构](architecture.md) | 进程与模块结构、各 crate 职责、IPC、窗口体系、平台层、多设备同步、离线模型与推理进程、数据与配置、安全与隐私、性能设计、Cargo feature |
| [性能脚本](../scripts/perf/README.md) | 空闲采样、冒烟测试、性能记录格式、门禁与基线、面板回收对照 |
| [第三方补丁](../vendor/README.md) | `vendor/` 下各 crate 的补丁内容、改动原因与升级处理方式 |
| [提示词模板](../crates/wisp-prompts/templates/README.md) | 提示词模板文件的格式与命名约定 |
| [OCR 评测截图页面](../crates/wisp-prompts/eval/ocr-pages/README.md) | `pnpm eval:ocr` 渲染的评测页面、样本对应关系，以及修改页面时保持确定性的要求 |
| [PP-OCRv6 黄金样例](../crates/wisp-local/tests/fixtures/ppocr/README.md) | 离线 OCR 与官方产线比对用的参考输出、参数及重新生成方法 |
| [图标](../apps/desktop/src-tauri/icons/README.md) | 应用图标与托盘图标的源稿及生成方式 |
| [AGENTS.md](../AGENTS.md) | 面向 AI 编码助手的仓库约定 |
| [安全策略](../SECURITY.md) | 如何私下报告安全漏洞 |
| [行为准则](../CODE_OF_CONDUCT.md) | 参与社区协作的行为约定 |

`images/` 存放 README 使用的界面截图，由 `pnpm qa:shots --readme` 生成（见[开发指南 · README 截图](development.md#readme-截图)）。其中部分截图同时用作离线 OCR 真机测试的输入图，重新生成后需按 [PP-OCRv6 黄金样例](../crates/wisp-local/tests/fixtures/ppocr/README.md)更新对应的参考输出。

## 术语

| 术语 | 含义 |
| --- | --- |
| 取词 | 获取用户在任意应用中当前选中的文字 |
| 面板（Panel） | 靠近光标或选区弹出的浮动小窗口，翻译结果、OCR 结果、剪贴板列表与输入框共用 |
| 覆盖层（Overlay） | 截图框选时覆盖屏幕的透明全屏窗口，每个显示器独立一个 |
| 固定窗口（Pinned） | 把面板中的结果「固定」出来后生成的可拖动独立窗口 |
| 悬浮剪贴板 | 剪贴板切出的单例小窗口，默认置顶，点击条目直接粘贴进当前应用而不抢焦点 |
| 收藏 | 剪贴板中不会被自动清理、支持命名并按名称搜索的条目（旧版本称「置顶」） |
| 智能识别 | 从剪贴板条目与 OCR 结果中识别电话、邮箱、链接、验证码、单号、金额等片段，以可点击标签形式单独粘贴 |
| 排版（Layout） | OCR 结果的换行整理方式（`OcrLayout`）：原样、去掉空行、合并段内换行（`reflow`，仅限纯文本模式）、合并为一行；后三种与剪贴板「粘贴为…」的同名变换共用 `wisp-text` 中的规则 |
| 风格（Style） | 翻译时使用的一组提示词与参数，如「技术」「口语」 |
| 服务（Provider） | 一个模型服务接入点，由协议、Base URL、API Key 与模型列表组成；PaddleOCR 这类纯 OCR 服务也以服务形式添加 |
| 离线模型 | 下载到当前设备本地运行的识别与翻译模型（PP-OCRv6、PaddleOCR-VL、Index-Translate）；选用状态只属于本机，不随同步 |
| 推理组件 | 运行离线模型的开源程序（llama.cpp 的 llama-server 与 ONNX Runtime），随首个需要它的模型按需下载 |
| 槽位 | 一个离线推理进程及其生命周期：`ort`（ORT 工作进程）、`vl`、`translate`（各对应一个 llama-server），按需启动、闲置释放 |
| 扩展触发 | 快捷键之外的可选触发方式：选中文字后的浮标、双击修饰键、鼠标中键 / 侧键 |
| 同步数据 | 存放在用户自己的 WebDAV 存储中、经同步密码在本机加密的设置与使用记录；每台设备只写自己的文件 |
| 帧模式 | 面板窗口与卡片的绘制关系：Native（macOS，窗口即卡片）与 Css（Windows / Linux，在透明窗口内由 CSS 绘制卡片） |
