# 模板资产

本目录存放所有提示词模板的权威源文件。`src/templates.rs` 在编译期通过 `include_str!` 将它们嵌入二进制（运行时零文件 IO）；`tests/template_sync.rs` 校验文件格式与嵌入内容一致，`tests/snapshots/` 的快照测试覆盖渲染与装配结果。

> **离线翻译例外**：离线翻译模型 Index-Translate 不使用这里的模板。该模型对提示词格式敏感，由 `src/index.rs`（`PromptProfile::IndexTranslate`）按官方单条指令格式拼装（中文语言名，将风格与术语写成约束要求）。修改本目录的翻译模板不会影响离线翻译。

## 约定

- **换行与编码**：保留模板内的换行与缩进；每个文件须以**恰好一个** LF 换行结尾（编译期自动剥离末尾单个换行），不允许 CRLF（已由 `../.gitattributes` 强制 LF 检出）。
- **命名映射**：模板名即去掉 `.txt` 后缀的相对路径，例如 `styles/natural.system`、`ocr/lines.user`（见 `wisp_prompts::template`）。
- **占位符隔离**：风格模板（`styles/*` 与自定义风格的 system / tail）仅替换 `{{source_lang}}` 与 `{{target_lang}}`，其余 `{{x}}` 占位符原样保留，防止原文内容被提升到 system 消息。
- **低置信度源语言措辞**：当源语言检测置信度较低时，`{{source_lang}}` 渲染为 `the source language`；紧跟限定词（`a` / `an` / `the` / `single` / `bilingual` 等）作定语时自动渲染为 `source-language`（如「a single source-language word」「Edit the source-language text」），模板措辞无需为此特殊处理。

## 清单

| 文件 | 用途 |
| --- | --- |
| `hard_rules.txt` | 共用硬规则（末行含 `{{glossary}}`），仅拼接到 6 个内置风格、自定义风格和 refine 改进步骤 |
| `glossary_block.txt` | 术语区块标题与说明，其后逐行追加 `- src => tgt` |
| `user_skeleton.txt` | 翻译与词典式的 user 消息骨架 |
| `styles/<id>.system.txt` | 6 个内置风格的 system 模板 |
| `styles/<id>.tail.txt` | 6 个内置风格的 tail 模板 |
| `dictionary.system.txt` | 词典式 system 模板 |
| `dictionary.technical.extra.txt` / `dictionary.casual.extra.txt` | 追加在词典式 Rules 末尾的补充行 |
| `dictionary.tail.txt` | 词典式 tail 模板 |
| `dictionary.example.txt` | 词典式少样本示例（当前为零样本，不注入请求，仅作渲染夹具） |
| `polish.system.txt` / `proofread.system.txt` / `edit.user.txt` | 润色与校对模板 |
| `ocr/base.txt` | OCR 基础提示块 |
| `ocr/{lines,paragraphs,markdown}.txt` 与 `.user.txt` | OCR 三种转录模式模板 |
| `ocr/translate.txt` / `ocr/translate.user.txt` | 截图直接翻译模板 |
| `refine/reflect.system.txt` / `reflect.user.txt` / `improve.user.txt` | 提升译文模板（先反思、再改进） |

## 修改模板

1. 直接编辑对应 `.txt` 文件；
2. 运行 `cargo test -p wisp-prompts`，通过 `tests/snapshots/` 的 diff 逐项审阅受影响的提示词；确认无误后执行 `INSTA_UPDATE=always cargo test -p wisp-prompts --test snapshots` 更新快照；
3. 若改动涉及提示词措辞，建议再运行评测器对比效果：翻译模板使用 `wisp-eval`（见 `src/eval/mod.rs`），OCR 模板可在仓库根目录执行 `pnpm eval:ocr` 生成截图并对真实视觉模型跑评测（详见 `docs/development.md`）。
