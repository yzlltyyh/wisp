# OCR 评测截图页面

提示词评测器（`wisp-eval`，见 `crates/wisp-prompts/src/eval/`）运行 OCR 样本时需要读取 PNG 截图。仓库不直接提交二进制截图，而是维护这组 HTML 页面：执行 `pnpm eval:ocr` 时，脚本会用 Playwright（Chromium，2 倍像素密度）将每个页面的 `#shot` 元素截成同名 PNG，写入评测器默认的 `--ocr-dir`（`target/eval-runs/ocr-samples/`）。

仅生成截图而不调用模型可执行 `pnpm eval:ocr --render-only`；完整评测用法见 [docs/development.md](../../../../docs/development.md)「开发者工具」一节中的「提示词评测」与「一条命令跑 OCR 评测」。

| 页面 | 截图 | 样本（`samples.rs` 的 `OCR_SAMPLES`） | 内容 |
| --- | --- | --- | --- |
| `terminal.html` | `terminal.png` | O1-terminal-lines | 终端里的 Python 报错：缩进、指向出错位置的 `^`，以及代码里本来的拼写错误（不该被纠正） |
| `table.html` | `table.png` | O2-table-markdown | 一级标题、说明、二级标题、带表头的表格与表注 |
| `formula.html` | `formula.png` | O3-formula-markdown、O3-formula-translate | 英文教材段落：行内公式与三个行间公式（求根公式、巴塞尔级数、高斯积分） |
| `icon.html` | `icon.png` | O4-icon-lines、O4-icon-translate | 一排工具栏图标，没有任何文字 |
| `chat.html` | `chat.png` | O5-chat-paragraphs | 群聊：居中的时间、昵称、在气泡里折成多行的长消息、几条短消息、一个表情贴图 |
| `pdf.html` | `pdf.png` | O6-pdf-paragraphs | 英文论文正文三段，衬线字体两端对齐；行尾有断词连字符（work-/station、inter-/face、expo-/nential、con-/flict），Wi-/Fi 在本来的连字符处折行，行中有 COVID-19、back-off |
| `list.html` | `list.png` | O7-list-paragraphs | 设置页：标题与说明、分组标题下三行设置项（名称、说明、开关）、项目符号列表（第二项折行）、两个按钮 |
| `mixed.html` | `mixed.png` | O8-mixed-paragraphs | 窄栏里两段中英混排：第一段汉字与英文、数字之间有空格，第二段没有；一处在网址的 `/` 之后折行 |

## 改页面时

- **保证渲染确定性**：仅使用系统字体（`base.css` 定义的 `--ui`、`--serif`、`--mono`），不得引用外部字体、图片、脚本或 CDN——渲染期间脚本会拦截一切网络请求并报错。同时禁止引入随机数、当前时间等动态值。
- **维护手工断行**：`pdf.html` 与 `mixed.html` 将每一行写成独立的 `.l` 块，外层容器带 `.fit`；`fit.js` 会按最宽一行定栏宽再做两端对齐，确保换机器渲染时断词连字符与网址折行位置完全不变。修改这两页时请注意：
  - 让各行（段尾行除外）的自然宽度接近；若最窄行不足最宽行的 90%，渲染脚本会发出提示，否则两端对齐会明显拉开字距；
  - 中英混排页的断行只落在两个汉字或标点之间，不要落在汉字与英文的交界处（图片上无法分辨交界处原文原本是否有空格）。
- **同步核对期望与样本**：修改页面内容后，同步检查 `samples.rs` 中对应样本的 `expect` 与 `checks.rs` 中的自动断言是否仍然成立；新增截图样本时需在此目录补充同名页面，渲染脚本也会自动提示缺失页面的样本。
