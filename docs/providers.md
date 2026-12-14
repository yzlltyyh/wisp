# 模型服务

Wisp 不内置模型或 API Key：翻译与 OCR 通过你自己接入的在线或本机模型服务完成，也可以下载离线模型在本机运行（无需 Key，推理请求不发给模型服务，见[使用说明 · 离线模型](user-guide.md#离线模型)）。

**首次添加服务**：

1. 打开「设置 → 模型与服务」。首次添加时，点服务卡片或「其他服务」；已有服务时，点「添加服务」。没有对应模板的兼容服务可选「中转站 / 自定义兼容端点」。
2. 核对预填的 Base URL，填入 API Key（Ollama、LM Studio 等本机服务可留空）。
3. 点「测试连接」。对大模型服务，Wisp 会尝试获取模型列表并验证流式对话；PaddleOCR 有单独的[连接测试](#连接测试)。
4. 勾选要启用的模型，点「添加服务」。返回列表，在「默认模型」中确认翻译和 OCR 分别使用哪个模型。

在 macOS 上，API Key 等密码输入框可能触发系统安全输入，导致 <kbd>⌥ V</kbd> 打出 √。需要打开剪贴板时，可从菜单栏进入，或在「设置 → 快捷键」启用「剪贴板备用快捷键」后按 <kbd>⌃ ⌘ V</kbd>。该开关只增加打开面板的方式，系统和网页仍可限制粘贴。请勿将密钥加入收藏。

模板未能加载时，点「重试」。从快捷卡进入新建页后取消，会直接回到服务列表。若服务已添加但默认模型未保存，返回列表手动选择即可，不必重复添加。还没有服务时，也可以点「使用离线模型」。

本文说明协议选择、Base URL 填写规则、模型与识图能力判定、请求参数、连接测试与错误排查、各服务商注意事项，以及 PaddleOCR 文字识别服务的接入细节。日常界面操作见 [README · 接入模型服务](../README.md#接入模型服务)与[使用说明](user-guide.md#模型与服务)；客户端实现位于 `crates/wisp-llm`，PaddleOCR 客户端位于 `crates/wisp-local`（见[架构](architecture.md#rust-crate)）。

## 目录

- [四种协议](#四种协议)
- [Base URL](#base-url)
- [服务模板](#服务模板)
- [模型与识图能力](#模型与识图能力)
- [「思考」与请求参数](#思考与请求参数)
- [连接测试、超时与重试](#连接测试超时与重试)
- [错误提示](#错误提示)
- [各服务的注意事项](#各服务的注意事项)
- [服务编辑器的高级选项](#服务编辑器的高级选项)
- [PaddleOCR（文字识别服务）](#paddleocr文字识别服务)
- [多设备同步](#多设备同步)
- [贡献者：代码在哪里](#贡献者代码在哪里)

## 四种协议

不知道怎么选时，优先选 **OpenAI Chat Completions**——绝大多数云端服务、中转站和本机服务都兼容它。使用 OpenAI 新接口、Claude 原生接口或 Gemini 原生接口时，再选对应的专用协议：

| 协议 | 请求 | 鉴权 | 适用场景 |
| --- | --- | --- | --- |
| OpenAI Chat Completions | `POST {base}/chat/completions` | `Authorization: Bearer` | 兼容面最广：绝大多数在线服务、中转站与本机模型 |
| OpenAI Responses | `POST {base}/responses` | `Authorization: Bearer` | OpenAI 的新接口；Wisp 发送 `store: false`，请求服务不要存储响应；实际数据保留规则以服务商政策为准 |
| Anthropic Messages | `POST {base}/messages` | `x-api-key` + `anthropic-version` | Claude 系列及 Anthropic 兼容端点 |
| Google Gemini | `POST {base}/models/{模型}:streamGenerateContent?alt=sse` | `x-goog-api-key` | Gemini 系列（对话模型均支持识图） |

- 四种协议全部使用流式输出（SSE），Wisp 会统一解析为开始、增量文本、结束（含用量）或错误。
- 推理模型返回的「思考」过程（`reasoning_content`、thinking block、`thought: true` 的 part 等）一律不显示在译文或识别结果中。
- 服务编辑器的协议列表里还有一项「PaddleOCR」：它不是对话模型协议，而是只用于 OCR 的文字识别服务，地址、鉴权与结果格式均不同，见[下文](#paddleocr文字识别服务)（本节和下一节规则不适用于它）。

## Base URL

**原则只有一条：填到版本段为止，不要带 `/chat/completions` 之类的接口路径。** 编辑时，输入框下方会实时预览最终请求地址，照着预览核对即可。

Wisp 会按以下顺序规范化你填写的地址：

1. 去掉首尾空白与末尾的 `/`；缺少 `http(s)://` 时自动补全（`localhost`、`127.0.0.1` 等回环地址补 `http://`，其余补 `https://`）。
2. 地址以 `#` 结尾时，去掉 `#`，跳过版本段；协议规定的接口路径仍会追加。
3. 路径中已包含版本段（匹配 `/v数字`，可带 `alpha` / `beta`，如 `/v1`、`/v3`、`/v1beta`）时，保持原样。
4. 否则自动追加默认版本段：OpenAI 两种协议与 Anthropic 追加 `/v1`，Gemini 追加 `/v1beta`。
5. 最后由协议拼接固定的资源路径（见上表）。

如果直接粘贴了文档里的完整接口地址，Wisp 会自动清理并在预览下方提示：

- 末尾带接口路径（`…/v1/chat/completions`、`…/messages`、`…/models/<模型>:streamGenerateContent`）时自动去掉；
- 带查询串（如 Azure 风格的 `?api-version=…`）时，查询串会自动附在每个请求末尾；
- 地址中间的 `#…` 片段会被丢弃。

常见写法与最终请求对照：

| 填写 | 协议 | 最终请求 |
| --- | --- | --- |
| `https://api.openai.com` | OpenAI Chat | `https://api.openai.com/v1/chat/completions` |
| `https://api.openai.com/v1` | OpenAI Responses | `https://api.openai.com/v1/responses` |
| `https://api.deepseek.com` | OpenAI Chat | `https://api.deepseek.com/v1/chat/completions` |
| `https://dashscope.aliyuncs.com/compatible-mode/v1` | OpenAI Chat | `…/compatible-mode/v1/chat/completions` |
| `https://open.bigmodel.cn/api/paas/v4` | OpenAI Chat | `…/api/paas/v4/chat/completions` |
| `https://ark.cn-beijing.volces.com/api/v3` | OpenAI Chat | `…/api/v3/chat/completions` |
| `https://api.anthropic.com` | Anthropic | `https://api.anthropic.com/v1/messages` |
| `https://api.deepseek.com/anthropic` | Anthropic | `https://api.deepseek.com/anthropic/v1/messages` |
| `https://generativelanguage.googleapis.com` | Gemini | `…/v1beta/models/{模型}:streamGenerateContent?alt=sse` |
| `http://localhost:11434` | OpenAI Chat | `http://localhost:11434/v1/chat/completions` |
| `https://relay.example.com/openai#` | OpenAI Chat | `https://relay.example.com/openai/chat/completions` |

- **遇到 404 先查版本段**：对照输入框下方的最终地址预览，确认 `/v1` 是否多了或少了；如果服务端路径本身不含版本段，在末尾加上 `#`。
- **接入中转站**（new-api、one-api 等聚合服务）：通常只需填站点根地址，再按模型选协议——OpenAI 两种协议走 `{站点}/v1/…`，Anthropic 走 `{站点}/v1/messages`，Gemini 走 `{站点}/v1beta/models/…`。

## 服务模板

在「添加服务」中选模板后，Wisp 会预填协议、Base URL 与推荐参数，之后都可以按需修改：

| 模板 | 协议 | 默认 Base URL | 地区 / 变体 |
| --- | --- | --- | --- |
| OpenAI | OpenAI Chat | `https://api.openai.com/v1` | — |
| OpenAI（Responses API） | OpenAI Responses | `https://api.openai.com/v1` | — |
| Anthropic | Anthropic | `https://api.anthropic.com` | — |
| Google Gemini | Gemini | `https://generativelanguage.googleapis.com` | — |
| DeepSeek | OpenAI Chat | `https://api.deepseek.com` | — |
| OpenRouter | OpenAI Chat | `https://openrouter.ai/api/v1` | — |
| 通义千问（阿里云百炼） | OpenAI Chat | `https://dashscope.aliyuncs.com/compatible-mode/v1` | 中国大陆、国际、业务空间 |
| 智谱 GLM | OpenAI Chat | `https://open.bigmodel.cn/api/paas/v4` | — |
| 火山方舟（豆包） | OpenAI Chat | `https://ark.cn-beijing.volces.com/api/v3` | — |
| 月之暗面 Kimi | OpenAI Chat | `https://api.moonshot.cn/v1` | 中国大陆、国际（`api.moonshot.ai`） |
| 硅基流动 | OpenAI Chat | `https://api.siliconflow.cn/v1` | — |
| MiniMax | OpenAI Chat | `https://api.minimaxi.com/v1` | 中国大陆、国际（`api.minimax.io`） |
| Groq | OpenAI Chat | `https://api.groq.com/openai/v1` | — |
| Ollama（本机） | OpenAI Chat | `http://localhost:11434` | — |
| LM Studio（本机） | OpenAI Chat | `http://localhost:1234` | — |
| 中转站 / 自定义兼容端点 | 任选 | 自行填写 | — |
| PaddleOCR（文字识别，单独一组） | PaddleOCR | `https://paddleocr.aistudio-app.com/api/v2/ocr/jobs` | 也可填部署的服务或自托管 PaddleX，见[下文](#paddleocr文字识别服务) |

- **本机模板说明**：Ollama、LM Studio 不要求 API Key，首字超时与流中空闲超时放宽到 120 秒，以容纳模型加载耗时。它们连接的是你自己运行的服务；Wisp 自己下载并托管运行的「离线模型」无需添加服务，直接在「设置 → 离线模型」管理。
- **商标声明**：服务列表与模板中显示的服务商标志均为各自所有者的商标，仅用于标识对应服务。

## 模型与识图能力

### 拉取模型列表

连接测试和「拉取模型」会调用服务端的模型列表端点，并与已保存的模型合并：

- OpenAI 兼容端点：`GET /models`
- Anthropic：`GET /models?limit=1000`（自动过滤已退役模型）
- Gemini：`GET /models?pageSize=1000`（只保留支持 `generateContent` 的对话模型）

上述请求最多翻 5 页。若服务不提供模型列表或拉取失败，可在模型表中手动添加模型 ID。

### 识图能力判定

每个模型的识图能力分为三种状态：**支持**、**不支持**、**未确认**。Wisp 按以下优先级判定（高优先级覆盖低优先级）：

1. **手动设置**：你在模型表的「图片」列明确设为支持或不支持。
2. **运行时反馈**：使用某模型识图时，若服务端明确返回「不支持图片输入」，Wisp 会将它标为不支持（仅覆盖「未确认」，不覆盖手动设置；单张图片损坏或解码失败不算）。
3. **接口能力字段**：Anthropic 模型列表的 `capabilities.image_input`、OpenRouter 的 `architecture.input_modalities`，以及 Gemini 的对话模型（全部支持）。
4. **模型名关键词**：常见视觉模型系列（如 `gpt-4o`、`gpt-4.1`、`gpt-5`、`claude-*`、`gemini-*`、`qwen*-vl`、`glm-4v`、`llava`、`pixtral` 等）判为支持；语音、嵌入、图像生成、代码专用等模型判为不支持；其余为未确认。

- OCR 模型选择器只列出「支持」和「未确认」的模型，并另外列出离线模型与 PaddleOCR 服务的模型。
- PaddleOCR 的模型直接按协议判定为仅用于 OCR、不可用于翻译，不看「图片」列。
- 中转站返回的模型 ID 经常是别名，关键词判定只作初值，请按实际情况手动调整；点「重置能力缓存」可让 Wisp 下次请求时重新探测。

### 推理模型

模型表的「推理」列用于标出推理模型（依据能力字段、手动设置，或 ID 匹配 `o1`–`o9`、`gpt-5`、`gpt-6` 开头）。被标为推理模型后，Wisp 不发送 `temperature`，将最大输出下限设为 1024，并支持在模型高级设置中选择推理档位。

## 「思考」与请求参数

翻译与普通 OCR 并不需要模型先「思考」——开启思考会明显拉长首字延迟，还可能耗尽输出额度。服务编辑器高级设置中的「关闭思考」决定了控制方式，模板已按服务预填：

| 方式 | 发送的参数 | 预填于 |
| --- | --- | --- |
| OpenAI effort | 推理模型发 `reasoning_effort: "low"`（Responses 协议为 `reasoning.effort`），可在模型设置中改为 `minimal` / `none` | OpenAI、OpenAI Responses |
| Anthropic effort | `output_config.effort`：翻译用 `low`、OCR 用 `medium`；仅当模型列表声明支持关闭思考时才发送 `thinking: {type: "disabled"}` | Anthropic |
| Gemini level | Gemini 3 及之后：`thinkingConfig.thinkingLevel: "LOW"`；Gemini 2.5 Flash（含 Lite）：`thinkingBudget: 0`；其余不发 | Google Gemini |
| `thinking: {type: "disabled"}` | 同左 | DeepSeek、智谱 GLM、火山方舟、MiniMax |
| `enable_thinking: false` | 同左 | 通义千问、硅基流动 |
| Kimi | `reasoning_effort: "low"` | 月之暗面 Kimi |
| 不处理 | — | OpenRouter、Groq、Ollama、LM Studio、中转站 |

其他请求参数的处理方式：

- **temperature**：取自当前翻译风格；Anthropic 协议一律不发（新模型只接受默认值），推理模型也不发。
- **最大输出**：OpenAI Chat 有 `max_completion_tokens` 与 `max_tokens` 两种字段名（模板已按服务预填）；Responses 用 `max_output_tokens`；Anthropic 用必填的 `max_tokens`；Gemini 用 `generationConfig.maxOutputTokens`。
- **自动参数降级**：当服务端以 400 拒绝某参数（例如不接受 `temperature`、要求换用另一种最大输出字段、不认识思考参数）时，Wisp 会移除或替换该参数自动重试一次，并将结论写入该模型的能力缓存，后续请求直接按新规则发送。
- **图片传输**：截图按长边等比缩放（默认 2048 px，可在「设置 → OCR」调整）后以内联 base64 发送。OpenAI 两种协议的 `detail` 遵循「图片细节」设置，其中「原图」仅对 OpenAI 官方端点生效，其他端点自动回退为「高」。
- **流式用量**：OpenAI Chat 协议会发送 `stream_options.include_usage`；请求 OpenAI 官方端点时额外发送 `include_obfuscation: false` 以减少流量。

## 连接测试、超时与重试

**连接测试**

点「测试连接」会同时执行两项检查：拉取模型列表，以及用第一个已启用的对话模型发一条最大输出为 1 的流式请求。

- **连接正常**：两项都通过，可直接去选默认模型。
- **部分可用**：拉取模型列表失败，但流式对话通过——手动添加模型 ID 后即可正常使用。
- **失败**：展开错误卡片查看服务返回的原始信息，再对照下文[错误提示](#错误提示)排查。

**超时**

以下三项超时均可在各服务的高级设置中单独调整：

| 项 | 默认 | 本机模板（Ollama / LM Studio） |
| --- | --- | --- |
| 连接 | 10 s | 10 s |
| 首字（从收到响应头起算） | 30 s | 120 s |
| 流中空闲 | 60 s | 120 s |

**重试与代理**

- **重试**：仅在收到成功响应头之前重试，最多一次传输重试（连接失败、5xx 等；退避约 500 ms，若服务端返回不超过 5 s 的 `Retry-After` 则按其等待）加一次参数调整重试。429 限流不会自动重试；流开始后也不重试，中途断开时会保留已收到的文字。
- **代理**：Wisp 跟随系统代理，本机地址直连。在 macOS 与 Windows 上切换系统代理后无需重启 Wisp。

## 错误提示

Wisp 会把不同服务商的错误归一化为以下几类，并在面板或测试卡片里显示对应说明与快捷操作：

| 类别 | 常见原因 | 排查与处理 |
| --- | --- | --- |
| Key 无效或无权限 | 401 / 403；Gemini 的 Key 无效时返回 400 `API_KEY_INVALID`，同样归为此类 | 重新复制 API Key，核对是否过期或无当前模型权限；中转站用 Anthropic 协议时检查高级选项「同时发送两种鉴权头」 |
| 模型或地址不存在 | 404：模型 ID 写错，或 Base URL 路径不对 | 对照 Base URL 下方的最终请求地址预览，检查 `/v1` 等版本段（路径本无版本段时末尾加 `#`）；同时确认模型 ID 拼写无误 |
| 模型不支持图片 / 图片过大 | 用纯文本模型做 OCR，或截图超出服务商大小限制 | 在「设置 → OCR」换用支持识图的模型、PaddleOCR 或离线模型；图片过大时调低「图片长边上限」 |
| 文本过长 | 超出模型的上下文长度 | 缩短选中文本，或换用上下文更长的模型（Ollama 请检查模型的 `num_ctx`） |
| 额度用尽 | 429 且为额度或计费原因、Anthropic 402 等（不自动重试） | 到服务商后台检查余额或账单，或切换其他可用模型 |
| 触发限流 | 其他 429 频控响应（不自动重试） | 稍后重试，或换用另一家服务 |
| 服务端错误 | 5xx、过载 | 稍后重试，或查看服务商状态页 |
| 内容被拦截 | 触发服务商安全策略（如 Gemini 的 `SAFETY` / `RECITATION`） | 更换其他模型重试，或改用离线模型 |
| 网络错误 / 超时 | 连不上服务或响应超时 | 检查网络与系统代理；本机模型加载较慢时，在服务高级设置中调大首字超时 |
| 无法解析的响应 | 返回内容不是预期 API 格式，常见于 Base URL 指向了网页而非 API | 检查 Base URL 是否填成了控制台网址或缺少 API 路径前缀 |
| 输出被截断 | 达到最大输出上限；推理模型的思考过程可能耗尽输出额度 | 在错误卡片点「调高上限」或「切换模型」；检查服务高级设置中的「关闭思考」或在模型表调低推理档位 |

错误信息中若回显了 API Key，Wisp 会自动替换为 `***`；日志仅记录 host 与路径，不记录 Key、请求头的值与查询参数。

## 各服务的注意事项

- **OpenAI**：推理模型（`o` 系列、`gpt-5` 及之后）只接受默认 `temperature`，新模型要求 `max_completion_tokens`，Wisp 都会自动处理。需要「原图」细节识图时请使用官方端点。
- **Anthropic**：Claude 新模型默认开启思考且不接受自定义 `temperature`，Wisp 通过 `output_config.effort` 控制速度。走中转站（非 `api.anthropic.com`）时，默认同时发送 `x-api-key` 与 `Authorization: Bearer` 两种鉴权头。
- **Google Gemini**：Key 无效会返回 400 而非 401。Wisp 默认调用 `streamGenerateContent`；如果 Google 将来下线这组接口，可切到 OpenAI 兼容端点——协议选 OpenAI Chat Completions，Base URL 填 `https://generativelanguage.googleapis.com/v1beta/openai`。若代理只认 URL 参数里的 Key，打开高级选项「Key 放在 URL 参数中」。
- **DeepSeek**：默认开启思考，模板已预填关闭方式。官方地址不带 `/v1`，Wisp 自动补全后服务端同样接受。另支持 Anthropic 兼容端点 `https://api.deepseek.com/anthropic`。
- **OpenRouter**：模型列表自带输入模态信息，识图能力判定最准确。流中出错时服务端可能返回 HTTP 200 加错误块，Wisp 会正确识别为失败。
- **通义千问（阿里云百炼）**：Qwen 3.5 起默认开启思考，模板预填 `enable_thinking: false`。视觉模型官方建议不设系统提示，模板默认开启「合并系统提示」（仅对带图请求生效）。国际站与业务空间地址在「区域」中切换。
- **智谱 GLM**：路径版本段为 `/api/paas/v4`，原样保留即可。
- **火山方舟（豆包）**：路径版本段为 `/api/v3`；模型 ID 常带日期后缀，也可直接填推理接入点 ID（`ep-…`）。
- **月之暗面 Kimi**：新模型默认推理强度较高，模板预填 `reasoning_effort: "low"`。国际站在「区域」中切换。
- **硅基流动**：思考开关同通义（`enable_thinking`）；错误响应并非标准 OpenAI 结构，Wisp 会按状态码与错误码归类。
- **MiniMax**：部分模型会把思考内容以 `<think>` 标签放在正文开头，Wisp 会自动剥离；HTTP 200 下返回错误体（`base_resp`）也会被正确识别。国际站在「区域」中切换。
- **Groq**：标准 OpenAI 兼容端点，仅视觉模型支持识图。
- **Ollama**：Base URL 填 `http://localhost:11434`（Wisp 自动补 `/v1`），无需 Key。上下文长度受模型配置 `num_ctx` 限制，长文本翻译时请注意。
- **LM Studio**：Base URL 填 `http://localhost:1234`；只有带视觉投影（mmproj）的模型能识图。推理模型可能把 `<think>` 内联在正文开头，「剥离 `<think>` 标签」默认开启。
- **中转站**：模型 ID 常为自定义别名，识图能力建议手动核对；部分中转站会改写参数或只实现部分接口，可通过连接测试直接验证流式路径。

## 服务编辑器的高级选项

| 选项 | 作用 |
| --- | --- |
| 自定义请求头 | 附加到每个请求。**不要在这里填 Key**：请求头会明文保存在 `settings.json` 中；Key 请填在「API Key」栏，只写入系统凭据存储 |
| 关闭思考 | 控制关闭或调低模型思考的方式，见[上文](#思考与请求参数) |
| 输出长度参数 | OpenAI Chat 协议使用的最大输出字段名；被服务端拒绝时 Wisp 会自动换用另一个 |
| 合并系统提示 | 带图请求不单独发 system prompt，改合并进用户消息（部分视觉模型需要） |
| 剥离 `<think>` 标签 | 仅对 OpenAI Chat 协议生效；只剥离输出开头的思考块，正文中间出现的同名标签原样保留 |
| 同时发送两种鉴权头 | Anthropic 协议同时发送 `x-api-key` 与 `Authorization: Bearer`（默认：官方端点只发前者，其他地址两种都发） |
| Key 放在 URL 参数中 | Gemini 协议改用 `?key=` 传递 Key，而非请求头 |
| 超时 | 分别调整连接、首字与流中空闲三项超时 |

## PaddleOCR（文字识别服务）

PaddleOCR 以独立模板接入「设置 → 模型与服务」，**只用于 OCR**：它的模型只出现在 OCR 模型下拉和「重新识别 ▾」中，不出现在翻译模型列表里。截图直接翻译时，先由它识别文字，再交给你选定的翻译模型翻译。界面操作步骤见[使用说明 · PaddleOCR 云端识别](user-guide.md#paddleocr-云端识别)。

### 服务地址

请填写**完整接口地址**——Wisp 原样使用（不自动补版本段，丢弃查询串与 `#` 片段），并根据路径结尾自动判断接口类型，编辑器会在输入框下方显示识别结果：

| 地址 | 接口类型 | 鉴权头 | 请求方式 |
| --- | --- | --- | --- |
| `https://paddleocr.aistudio-app.com/api/v2/ocr/jobs`（默认） | AI Studio 的任务接口 | `Authorization: bearer <令牌>` | 提交 `multipart/form-data`（`file`、`model`、`optionalPayload`），轮询任务状态，完成后下载结果 |
| AI Studio 上部署的服务，以 `/ocr` 或 `/layout-parsing` 结尾 | 部署的服务 | `Authorization: token <令牌>` | `POST` JSON（`file` 为 base64，`fileType: 1`），直接返回结果 |
| 自托管 PaddleX 服务的 `/ocr`（文字识别）或 `/layout-parsing`（文档解析） | 部署的服务 | 同上；令牌留空时不发 | 同上 |

- **地址校验**：不以这三种路径结尾的地址会提示「无法识别的服务地址」，不会发出请求。
- **HTTP 限制**：`http://` 仅允许本机与局域网地址（回环、私有网段、运营商级 NAT `100.64.0.0/10`——如 Tailscale 组网分配的地址、链路本地、`localhost`、`.local`），且直连不走系统代理；公网地址必须使用 `https://`，避免令牌与截图明文传输。
- **上传图片与默认参数**：截图以 PNG 上传（过大时转 JPEG），上限 50 MB。Wisp 会在可选参数中关闭文档方向分类、文档矫正与可视化结果；文字识别模型额外关闭文本行方向分类，文档解析模型额外关闭图表与印章识别。

### 访问令牌

- AI Studio 访问令牌可在 `https://aistudio.baidu.com/account/accessToken` 获取，填入编辑器的「访问令牌」栏。
- 它与 API Key 共用同一套存储与保护机制：在本机使用系统凭据存储，保存后界面不回显，也不出现在日志、错误信息与诊断包中。
- **权限风险**：AI Studio 访问令牌默认拥有账号的全部权限，不只限于 OCR，泄露风险较高；请只在个人设备上使用，切勿分享。
- 开启同步并勾选「API Key」时，令牌会加密同步到你的其他设备，同样绑定设置它时的协议、主机与端口（见[多设备同步](#多设备同步)）。

### 模型与识别模式

模板预置 `PP-OCRv6`、`PP-StructureV3`、`PaddleOCR-VL-1.6`，不支持「获取模型列表」，但可以在模型表手动添加服务端支持的其他模型名（如 `PP-OCRv5`、`PaddleOCR-VL-1.5`）。名称以 `PP-Structure` 或 `PaddleOCR-VL` 开头的按文档解析模型处理，其余按文字识别模型处理：

| 模型类别 | 支持的识别模式 | 输出处理 |
| --- | --- | --- |
| 文字识别模型（`PP-OCRv6` 等） | 纯文本、段落；不支持结构化（菜单置灰，默认模式为结构化时自动按段落识别） | 对返回的文本行与四点框，沿用与离线 PP-OCRv6 相同的规则拼行、分段 |
| 文档解析模型（`PP-StructureV3`、`PaddleOCR-VL` 系列） | 纯文本、段落、结构化全部支持 | **结构化**：取返回的 Markdown，去掉区块图片引用，将 HTML 表格转为 Markdown 表格；**纯文本 / 段落**：按阅读顺序拼接文字块，忽略页眉页脚、图片、图表、印章 |

> `PP-StructureV3` 耗时明显更长，服务端处理单张截图需几秒到几十秒（随负载波动），编辑器与面板都会提示。

### 任务接口的流程

1. 提交成功后，面板显示「云端处理中…」。
2. 提交约 300 ms 后首次查询任务状态，随后间隔逐次拉长（最长 2 秒一次），单次任务最多等待 2 分钟。
3. 完成后从服务端返回的结果链接下载 JSONL：**此步骤不携带访问令牌**，最多跟随 3 次重定向且不降级到 `http://`，结果上限 32 MB。
4. 在面板取消识别会立即停止轮询（服务端不提供撤销任务的接口）。

### 连接测试

- **任务接口**：发送 `GET <地址>/wisp-connection-test`，不提交任何图片。返回 401 / 403 表示令牌无效；返回 400 / 404 等表示令牌已通过鉴权，测试通过。
- **部署的服务**：提交一张 32 × 32 白图，返回 `errorCode` 为 0 或「没有文字」即通过。

### 错误

Wisp 优先检查响应体中的错误码（`code` / `errorCode`，可能为字符串），再按 HTTP 状态码归类：

| 类别 | 常见原因 | 排查与处理 |
| --- | --- | --- |
| 令牌无效或无权限 | 401 / 403 | 到 AI Studio 访问令牌页确认或重新复制令牌 |
| 额度用尽 | 日额度耗尽（错误码 `12001`，或含额度说明的 429） | 等待额度重置或换用其他模型 / 离线模型 |
| 触发限流 | 其他 429 或限流类错误码 | 稍后重试 |
| 图片过大 | 413 或对应错误码 | 缩小框选区域，或调低「设置 → OCR → 图片长边上限」 |
| 地址或模型不存在 | 404，或模型名不被服务端接受 | 核对接口结尾路径（`/api/v2/ocr/jobs`、`/ocr`、`/layout-parsing`）与模型表中的模型名 |
| 超时 | 408 / 504，或任务超过 2 分钟未完成 | 重试；使用 `PP-StructureV3` 时可改用更快的 `PP-OCRv6` 或 `PaddleOCR-VL-1.6` |
| 服务端错误 | 任务执行失败、5xx | 稍后重试，自托管服务请检查后端日志 |
| 网络错误 | 无法连上服务 | 检查网络、系统代理，或确认局域网自托管服务已启动 |

错误信息仅显示固定文案，不回显服务端原文；日志仅记录主机、接口类型（任务接口或部署的服务）、状态码与耗时，不记录任务 ID、结果链接与令牌。免费额度、计费与使用条款以 PaddleOCR 与 AI Studio 官方说明为准。

## 多设备同步

开启[多设备同步](user-guide.md#多设备同步)后，服务列表、各服务配置（含自定义请求头与高级选项）、启用模型与默认模型会同步到你的其他设备；勾选「API Key」时，Key（含 PaddleOCR 访问令牌）会在本机加密后同步，到达其他设备后写入对应系统的凭据存储。

- **能力缓存不同步**：Wisp 自动探测的结果（被拒绝的参数、「未确认」模型是否支持识图）由各设备各自维护；你在模型表手动指定的识图能力会同步。
- **Key 绑定原主机**：每个 Key 会记住设置它时服务的协议、主机与端口。如果该服务在另一台设备上改到了其他主机而 Key 未更新，Wisp 会删掉当前设备的旧 Key 并提示重填，绝不把旧 Key 发往新地址。
- **自定义请求头随服务同步**：自定义请求头属于服务配置，会随「设置与模型服务」端到端加密同步，**不受「API Key」开关控制，也不绑定原主机**——服务改到新主机后，请求头会继续随请求发送。若网关要求把凭据写在请求头里（例如 `cf-aig-authorization`）且你不想让它同步，请关闭「设置与模型服务」的同步。
- **删除联动**：删除某个服务后，所有设备都会一并删除该服务及其 Key。

## 贡献者：代码在哪里

| 内容 | 位置 |
| --- | --- |
| 服务模板 | `crates/wisp-llm/src/templates.rs`（模板名文案在 `apps/desktop/src/locales/*/settings.json` 的 `settings.providers.template.*`） |
| Base URL 规范化 | `crates/wisp-llm/src/url.rs`，测试向量在 `crates/wisp-llm/tests/` |
| 请求体与参数规则 | `crates/wisp-llm/src/request/`（`params.rs` 决定 temperature、最大输出、思考参数） |
| 流式解析与协议适配 | `crates/wisp-llm/src/sse.rs`、`src/adapter/` |
| 错误归一化 | `crates/wisp-llm/src/errors.rs` |
| 识图能力判定 | `crates/wisp-llm/src/vision.rs` |
| 参数降级 | `crates/wisp-llm/src/degrade.rs` |
| 提示词 | `crates/wisp-prompts/templates/`；离线翻译（Index-Translate）提示词格式在 `crates/wisp-prompts/src/index.rs` |
| PaddleOCR 客户端（地址判别、两种接口、结果解析、错误分类、连接测试） | `crates/wisp-local/src/ocr/cloud.rs` 与 `src/ocr/cloud/` |

- 协议适配与错误归一化均配有基于 SSE 样本的回放测试（`cargo test -p wisp-llm`），无需真实 Key。
- PaddleOCR 客户端测试使用 wiremock 模拟两种接口（`cargo test -p wisp-local --test cloud_wiremock`），面向真实服务的测试默认忽略（见[开发指南](development.md#离线模型与-paddleocr-的真机测试)）。
- 新增服务模板时：在 `templates.rs` 中新增定义，为 `zh-CN` 与 `en-US` 两份 locales 补齐模板名，然后运行 `pnpm i18n:check` 与 `cargo test -p wisp-llm`。
