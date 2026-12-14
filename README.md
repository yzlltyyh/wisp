<div align="center">

简体中文 · [English](README.en.md)

<img src="docs/images/icon.png" width="96" height="96" alt="Wisp 图标">

# Wisp

**看见、理解、记住。** 常驻菜单栏与托盘的轻量桌面工具：划词翻译 · 截图 OCR · 剪贴板。

macOS（Apple Silicon）· Windows（x64）· Linux（x64）　|　v0.3.1　|　MIT

[下载与安装](#安装) · [接入模型](#接入模型服务) · [离线模型](#离线模型) · [快捷键](#默认快捷键) · [使用说明](docs/user-guide.md) · [更新日志](CHANGELOG.md) · [反馈](#反馈)

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/translate-dark.png"><img src="docs/images/translate-light.png" width="760" alt="在笔记应用里选中一段英文，按快捷键后译文在选区下方逐字流出"></picture>

</div>

Wisp 常驻菜单栏或系统托盘。选中文字、框选屏幕，或想找回刚才复制的内容时，按快捷键就能打开对应的面板。

| 功能 | 默认快捷键 | 结果 |
| --- | --- | --- |
| **划词翻译** | 选中文字，按 <kbd>⌥ D</kbd>（Windows / Linux：<kbd>Ctrl + Alt + D</kbd>） | 译文显示在选区旁，不打断你在原应用里的操作 |
| **截图 OCR** | 按 <kbd>⌥ S</kbd>（Windows / Linux：<kbd>Ctrl + Alt + S</kbd>）框选区域 | 识别结果默认自动复制，也可直接编辑 |
| **剪贴板** | 按 <kbd>⌥ V</kbd>（Windows / Linux：<kbd>Ctrl + Alt + V</kbd>） | 直接打字搜索历史，回车粘贴回刚才的应用 |

**快速开始**：[安装 Wisp](#安装) 后，不用配置模型就能使用剪贴板。要翻译或识别文字，可[接入模型服务](#接入模型服务)，也可下载无需 API Key 的[离线模型](#离线模型)。

**隐私与同步**：无需 Wisp 账号，没有遥测。请求直接发给你选择的模型服务，API Key 不写入配置文件。多台电脑可通过自己的 WebDAV 存储[加密同步](#多设备同步)，默认关闭。

## 功能

### 划词翻译

在任意应用里选中文字，按 <kbd>⌥ D</kbd>（Windows / Linux：<kbd>Ctrl + Alt + D</kbd>），译文随即在选区下方逐字流出。面板不抢焦点，你可以留在原应用里继续滚动或改选；没有选中文字时，也可以直接输入或粘贴内容翻译。

- **自动判断方向**：原文已是目标语言时，自动改译为第二语言（默认中文 ⇄ 英文）；需要反向翻译时，在语言条上随时切换。
- **翻译风格**：自然、技术、学术、口语、学习（附词汇与语法讲解）、直译，用 <kbd>⌘ 1–9</kbd> 一键切换。也可以新建自己的风格，单独绑定模型和全局快捷键。
- **词典式结果**：选中单个单词或短语时，自动给出音标、释义和例句。
- **展开阅读**：遇到长译文，按 <kbd>⌘ ⇧ E</kbd> 在原处展开成原文、译文左右两栏，同步滚动，方便逐句核对。
- **润色与校对**：可逐处查看校对改动、对照原文或提升译文。常用译法可以加入术语表，结果也能固定为独立窗口。

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/dictionary-dark.png"><img src="docs/images/dictionary-light.png" width="640" alt="词典式结果：serendipity 的音标、两条释义和例句"></picture></p>

### 截图 OCR

按 <kbd>⌥ S</kbd>（Windows / Linux：<kbd>Ctrl + Alt + S</kbd>），屏幕定格，拖出区域，松手即开始识别。

- **框选**：自带像素放大镜与尺寸标签；悬停窗口自动高亮，单击即可选整窗；拖动时按住空格平移选区；<kbd>⌘ A</kbd> 选中整个屏幕。
- **三种识别模式**：**纯文本**逐行转录、保留换行与缩进；**段落**合并段内断行，适合文章；**结构化**将标题、列表与表格转为 Markdown，可在面板中直接查看表格。
- **排版**：纯文本与段落模式默认去掉行尾空白与多余空行。用底栏排版按钮（<kbd>⌘ L</kbd>）可随时切换「原样」「去掉空行」「合并为一行」，纯文本模式还支持「合并段内换行」（把 PDF 截来的硬换行连成段落）。开启自动复制后，切换排版会更新剪贴板，但不会覆盖你后来复制的内容；默认排版可在「设置 → OCR」选择。
- **编辑、粘贴与翻译**：识别结果可直接修改且默认自动复制，改完按 <kbd>⌘ ↩</kbd> 直接粘贴回原来的应用。点「翻译」可在同一面板里译出结果，或直接用 <kbd>⌥ ⇧ S</kbd> 截图并翻译。
- **对照原图**：面板宽度随框选区域自适应，长结果优先放到选区上方或旁边，避免挡住原图。按 <kbd>⌘ ⇧ E</kbd> 进入展开阅读，将完整截图放在文字旁边或上方逐行核对。
- **识别模型**：可用支持图片的大模型、PaddleOCR 云端服务（PP-OCRv6、PP-StructureV3、PaddleOCR-VL），或下载到本机的[离线模型](#离线模型)。

<p align="center"><img src="docs/images/overlay.png" width="720" alt="框选屏幕区域：选区四角的控制点、尺寸标签与像素放大镜"></p>
<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/ocr-dark.png"><img src="docs/images/ocr-light.png" width="640" alt="OCR 面板：截图缩略图、识别出的中文文字，下半部分是英文译文"></picture></p>

### 剪贴板

按 <kbd>⌥ V</kbd>（Windows / Linux：<kbd>Ctrl + Alt + V</kbd>）唤出剪贴板历史，直接打字搜索，回车即可粘贴回原应用。

- **搜索与预览**：记录文本、富文本、图片和文件，自动识别链接、颜色与代码，中文一两个字也能搜到。常用键位：<kbd>⇧ ↩</kbd> 纯文本粘贴、<kbd>⌘ ↩</kbd> 只复制不粘贴、<kbd>⌘ 1–9</kbd> 快速粘贴、空格预览全文或大图。
- 按 <kbd>⌘ D</kbd> 即可**收藏**常用条目，可自定义名称并按名称搜索。收藏固定排在列表顶部，点击标题整行即可展开或折叠。自动清理会保留收藏，在面板里手动清空历史时也默认保留。取消勾选「保留收藏」后，确认按钮会变成「全部清空」。
- **智能识别与「粘贴为…」**：条目里的电话、邮箱、链接、验证码、快递单号、金额等，会以可点击的小标签显示在选中条目右侧——横移过去单击，只粘贴这一段；验证码 10 分钟后自动删除。「粘贴为…」支持合并为一行、只合并段内换行、去掉空行、转换大小写与全半角、格式化 JSON，以及去掉链接里的跟踪参数。
- 按住 <kbd>⌘</kbd> 单击多条，回车合并粘贴，或按 <kbd>⌘ ↩</kbd> 开始**连续粘贴**。之后每按一次 <kbd>⌘ V</kbd> 粘贴下一条。漏贴时在目标应用按 <kbd>⌃ ⌘ Z</kbd>（Windows 用 <kbd>Win + Ctrl + Z</kbd>，Linux X11 用 <kbd>Super + Ctrl + Z</kbd>）退回，再按粘贴键。也可从菜单栏、托盘或剪贴板面板退回，无需打开悬浮窗。明显没粘上时，该条会自动留到下一次。
- **悬浮剪贴板**：按 <kbd>⌘ P</kbd> 切为常驻置顶的小窗口，单击条目即粘贴到正在使用的应用，不抢焦点；文字和链接也可以直接拖进其他应用。
- **图片识字与隐私过滤**：图片条目可直接「识别文字」。疑似密码、令牌和私钥的内容默认不记录；1Password、Bitwarden、KeePassXC 等密码管理器默认排除，同时遵守应用标记的「不要记录」。

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/clipboard-dark.png"><img src="docs/images/clipboard-light.png" width="640" alt="剪贴板面板：收藏区与最近区，混合了文本、链接、代码、颜色、图片和文件"></picture></p>

### 多设备同步

在「设置 → 同步」连接你自己的 WebDAV 存储（如坚果云、123 云盘、Nextcloud、群晖 NAS），即可在多台 Mac、Windows 与 Linux 电脑之间同步设置、模型服务与 API Key、翻译风格、术语表、剪贴板历史（含图片）和识别历史。同步默认关闭。

- **端到端加密**：数据先在本机用你设置的同步密码加密再上传，服务器无法读取同步内容，但可以看到文件大小等元数据；没有 Wisp 账号，也不经过中转服务器。
- **自动同步**：改动后几秒内上传，使用 Wisp 时取回其他设备的更新；默认不在后台定时轮询，冲突自动合并，不弹对话框。
- **实时同步（实验性，默认关闭）**：开启后，仅在你使用电脑期间按活跃程度每隔几秒到二十几秒检查一次服务器，其他设备复制的内容通常几秒后就能在历史里找到，也可选择直接放进本机剪贴板。离开电脑、锁屏或开启省电模式时暂停检查；坚果云等按账号限流的服务检查频率会自动放慢。
- **合并策略**：新设备加入时与服务器数据合并，保留本机独有的模型服务、术语和历史；曾同步过的设备重新连回时，会应用离开期间其他设备上的删除与清空操作。
- **识别历史与截图**：同步识别历史会上传加密的识别结果与缩略图。原始截图还需勾选「剪贴板图片」，每张不超过 10 MB。
- **哪些设置不同步**：快捷键只在同一系统的设备间同步；开机启动、剪贴板记录开关等仅作用于本机。

更多细节见使用说明的[多设备同步](docs/user-guide.md#多设备同步)与[同步与隐私](docs/user-guide.md#同步与隐私)。

### 离线模型

在「设置 → 离线模型」中下载并选用模型，就能在本机识别或翻译，无需 API Key。安装包不含模型，默认也不会下载。离线推理不向模型服务发送内容；是否同步历史记录由[同步设置](#多设备同步)决定。

| 模型 | 用途 | 下载大小 | 适合的设备 |
| --- | --- | --- | --- |
| PP-OCRv6 Tiny | 文字识别：最快，49 种语言，不识别日文 | 6.0 MB | 任何设备，CPU 即可 |
| PP-OCRv6 Small | 文字识别：速度与准确度均衡，50 种语言 | 30 MB | 任何设备，CPU 即可 |
| PaddleOCR-VL-1.6 | 文字识别：表格、公式与复杂版面 | 1.8 GB | 8 GB 以上内存的 Apple 芯片，或 3 GB 以上显存的显卡 |
| Index-Translate 2B | 翻译：轻快，150 种语言 | 1.2 GB | 8 GB 以上内存，CPU 也流畅 |
| Index-Translate 9B | 翻译：译文质量更高，150 种语言 | 5.4 GB | 16 GB 以上内存的 Apple 芯片，或 7 GB 以上显存的显卡 |

- **匹配与校验**：设置页会根据本机的内存、芯片和显卡标出各模型是否适用。所需推理组件（llama.cpp、ONNX Runtime）在下载模型时一并从官方发布页获取；支持暂停与断点续传，每个文件均按 Wisp 内置的 SHA-256 校验。
- **按需加载与释放**：首次使用时加载，闲置一段时间（默认 5 分钟）或系统内存紧张时自动释放内存，保留本地模型文件。支持 GPU 加速（macOS 用 Metal，Windows / Linux 用 Vulkan），也可关闭改用 CPU。
- **离线模型的限制**：离线模型的选择只属于本机、不随同步，出错时也不会自动回退到云端。离线翻译模型只负责翻译，润色与校对仍需接入模型服务。
- **许可**：离线模型采用 Apache-2.0 许可；llama.cpp 与 ONNX Runtime 采用 MIT 许可。

详见使用说明的[离线模型](docs/user-guide.md#离线模型)。

### 也很在意的细节

- **操作反馈**：触发即反馈，首个字到达前显示骨架动画，不出现空白面板；动效可一键减少。
- **键盘优先，不依赖特殊鼠标键**：五个核心动作都有全局快捷键，面板内常用操作都有快捷键，用触控板也能顺手完成。
- **外观可调**：支持浅色 / 深色模式、8 种强调色或自定义颜色、毛玻璃或纯色背景、字号与面板宽度调整，提供中文与英文界面。
- **可选扩展触发**：支持划词浮标、双击修饰键、鼠标中键 / 侧键；全部默认关闭，关闭时不安装任何系统钩子。
- **轻量常驻**：在 Apple Silicon Mac 上，空闲时 CPU 约 0.01 %，主进程约 13–15 MiB，系统 WebView 进程约 50 MiB（面板刚用过的几十秒内会略高，见[已知限制](#已知限制)）。按下快捷键到面板出现，连续唤出时 95 % 在约 30 ms 内，冷启动后首次唤出与带缩略图的剪贴板列表均在 100 ms 以内。macOS 安装包约 7.9 MB。

## 安装

从 [最新的 Release](https://github.com/yzlltyyh/wisp/releases/latest) 下载对应平台的安装包（历史版本见 [Releases](https://github.com/yzlltyyh/wisp/releases)）。仅提供以下三种平台架构，不提供 Intel Mac、Windows ARM64 与 universal 包。

| 平台 | 安装包 | 系统要求 |
| --- | --- | --- |
| macOS · Apple Silicon | `Wisp_0.3.1_aarch64.dmg` | macOS 14 Sonoma 或更新 |
| Windows · x64 | `Wisp_0.3.1_x64-setup.exe` | Windows 10 / 11 |
| Linux x64 · Debian / Ubuntu | `Wisp_0.3.1_amd64.deb` | Ubuntu 22.04 / 24.04（选 Ubuntu on Xorg）、Debian 12+，或其他提供 X11 会话的发行版¹ |
| Linux x64 · Fedora | `Wisp-0.3.1-1.x86_64.rpm` | Fedora；完整功能需要 X11 桌面（Xfce、MATE、Cinnamon 等）¹；RHEL 系需先启用 EPEL² |
| Linux x64 · 其他发行版 | `Wisp_0.3.1_amd64.AppImage` | glibc 2.35+、FUSE 2；完整功能同样需要 X11 会话¹ |

¹ Linux 上**只有 X11 会话功能完整**。Ubuntu 25.10 起（包括 26.04 LTS）和 Fedora 43 起的默认 GNOME 已不再提供 Xorg 会话——安装包仍可安装，但仅能按 Wayland 限制使用（见 [Linux](#linux)）。

² rpm 的依赖使用 Fedora 包名（`webkit2gtk4.1`、`libayatana-appindicator-gtk3`）：RHEL / AlmaLinux / Rocky Linux 上后者仅在 EPEL 中提供，且未在 RHEL 系上验证过；openSUSE 等包名不同的发行版请使用 AppImage。

每个版本的 Release 说明末尾均附有全部安装包的 SHA-256，下载后可核对：macOS / Linux 运行 `shasum -a 256 <文件>`，Windows 在 PowerShell 运行 `Get-FileHash <文件>`。

### macOS

1. 打开 dmg，将 **Wisp** 拖入「应用程序」文件夹（不要直接在 dmg 或「下载」目录运行，否则无法设置开机启动）。
2. **首次打开**：Wisp 未经 Apple 公证，首次打开会被系统拦截（提示「未打开 Wisp」或「Apple 无法验证」）。点「完成」，进入「系统设置 → 隐私与安全性」，滚到底部「安全性」点击 **「仍要打开」** 并确认。

   也可以在终端移除下载隔离标记，之后直接双击打开：

   ```bash
   xattr -dr com.apple.quarantine /Applications/Wisp.app
   ```

3. **授予权限**：Wisp 常驻菜单栏，平时没有 Dock 图标（仅打开设置窗口期间出现在 Dock 和 ⌘Tab 中）。首次启动会打开引导，按提示授予两项权限：
   - **辅助功能**：用于读取选中文字、把剪贴板条目粘贴回原应用；
   - **屏幕录制**：用于截图 OCR。授权后需点「重新启动 Wisp」生效；macOS 15 起系统会定期再次确认此权限，照常允许即可。

   「输入监控」仅在开启双击修饰键等扩展触发时才需要。
4. **钥匙串访问**：若系统询问 Wisp 能否使用钥匙串里保存的 API Key（通常只在从旧版本更新后出现），输入登录密码并选择「始终允许」。

> [!IMPORTANT]
> Wisp 使用固定的自签名证书签名（未经 Apple 公证），后续更新时已授予的权限保持有效。**从 0.1.1 及更早的版本（当时为 ad-hoc 签名）更新上来时，需要最后一次重新授权**：菜单栏会提示「更新后需要重新授权」——前往「系统设置 → 隐私与安全性」的「辅助功能」和「屏幕录制」，先用「−」移除旧的 Wisp，再重新添加或打开开关；钥匙串询问时输入登录密码并选「始终允许」。之后的更新无需重复此步。

### Windows

1. 运行 `Wisp_0.3.1_x64-setup.exe`。安装包未做代码签名，SmartScreen 提示「Windows 已保护你的电脑」时，点 **「更多信息 → 仍要运行」**；浏览器提示「不常下载」时选择保留。
2. 安装到当前用户，无需管理员权限。若系统缺少 WebView2 运行时（部分 Windows 10 电脑），安装程序会自动联网下载。
3. Wisp 常驻通知区域；图标若被收进「^」溢出菜单，可拖到任务栏常显。
4. 卸载路径：Windows 11 在「设置 → 应用 → 已安装的应用」，Windows 10 在「设置 → 应用 → 应用和功能」中找到 Wisp。

### Linux

```bash
# Debian / Ubuntu
sudo apt install ./Wisp_0.3.1_amd64.deb

# Fedora（RHEL / AlmaLinux / Rocky Linux 先启用 EPEL；openSUSE 等请用 AppImage）
sudo dnf install ./Wisp-0.3.1-1.x86_64.rpm

# AppImage（Ubuntu 22.04 需要 libfuse2，24.04 起是 libfuse2t64）
chmod +x Wisp_0.3.1_amd64.AppImage && ./Wisp_0.3.1_amd64.AppImage
```

> [!IMPORTANT]
> **完整功能需要 X11 会话。** 可选环境包括：
>
> - Ubuntu 22.04 / 24.04：登录界面右下角齿轮选择「Ubuntu on Xorg」；Debian 12 / 13 选择「GNOME on Xorg」；
> - 默认使用 X11 的桌面：Xfce、MATE、Cinnamon（如 Xubuntu、Ubuntu MATE、Linux Mint 及 Fedora 对应版本），以及仍提供「Plasma (X11)」会话的 KDE（如 Kubuntu 24.04）。
>
> **Ubuntu 25.10 起（包括 26.04 LTS）和 Fedora 43 起的默认 GNOME 已移除 Xorg 会话**，Kubuntu 26.04 与 Fedora KDE 默认也仅安装 Wayland 会话。在这些环境下 Wisp 只能按下表 Wayland 一栏运行：没有全局快捷键、取词、截图和剪贴板记录，主要剩下输入翻译（经托盘或 `--trigger` 打开）。Wayland 的全局快捷键与截图门户见[路线图](#路线图)。

- **托盘**：GNOME 需要「AppIndicator and KStatusNotifierItem Support」扩展（Ubuntu 默认已启用）。无托盘时 Wisp 会打开设置窗口并发送通知，各项功能仍可通过快捷键触发。
- **保存 API Key**：依赖 Secret Service（GNOME Keyring 或 KWallet）。缺少时 Key 仅在本次运行有效，设置页会给出提示。

| 功能 | X11 | Wayland |
| --- | --- | --- |
| 全局快捷键 | ✓ | ✗ 用系统快捷键调用 `wisp-desktop --trigger <动作>` 代替 |
| 读取选中的文字 | ✓（PRIMARY 选区，必要时模拟复制） | ✗ 以输入模式打开，先复制再粘贴进去 |
| 截图 OCR | ✓ | ✗ 显示「截图失败」，说明为「这一版在 Wayland 会话下无法截图。需要截图时，请切换到 X11 会话」（这一版还没有接入 Wayland 的截图门户） |
| 剪贴板记录 | ✓ | ✗ 不记录新的复制 |
| 粘贴回原应用 | ✓ | 只复制，提示你按 <kbd>Ctrl + V</kbd> |
| 剪贴板的连续粘贴 | ✓ | ✗ |
| 扩展触发 | ✓ | ✗ |
| 面板透明与圆角 | ✓ | 不透明 |

`--trigger` 支持的动作：`translate_selection`、`translate_input`、`ocr`、`ocr_translate`、`clipboard`。deb / rpm 安装对应的命令为 `wisp-desktop`，AppImage 直接执行其文件路径；若 Wisp 已在运行，命令会转交给当前实例。

## 接入模型服务

Wisp 不内置模型或 API Key：翻译与 OCR 通过你自己接入的服务完成，也可以改用下载到本机的[离线模型](#离线模型)。首次启动引导中即可配置，之后随时在「设置 → 模型与服务」管理。

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/settings-providers-dark.png"><img src="docs/images/settings-providers-light.png" width="640" alt="设置窗口的「模型与服务」页：OpenAI、DeepSeek、Ollama 三个服务与翻译、OCR 的默认模型"></picture></p>

1. **选择服务**：点击服务卡片，或在「其他服务」中查找模板。已有服务时，点「添加服务」。如果模板加载失败，可直接点「重试」。
2. **测试连接**：核对 Base URL，按需填写 API Key。本机的 Ollama 和 LM Studio 通常无需 Key。测试大模型服务时，Wisp 会尝试获取模型列表并发起简短的流式请求；PaddleOCR 使用单独的连接测试。
3. **保存并选择模型**：点「添加服务」，返回列表查看翻译和 OCR 的默认模型。若服务已添加但默认模型未保存，在这里手动选择即可，不必重复添加。翻译风格也可以单独指定模型。

内置模板包括 OpenAI（Chat Completions 或 Responses API）、Anthropic、Google Gemini、DeepSeek、OpenRouter、通义千问（阿里云百炼）、智谱 GLM、火山方舟（豆包）、月之暗面 Kimi、硅基流动、MiniMax、Groq、Ollama、LM Studio 和「中转站 / 自定义兼容端点」。PaddleOCR 只用于 OCR。没有 API Key 时，也可在首次添加时点「使用离线模型」。

各服务注意事项、识图能力判定、「关闭思考」等高级选项、PaddleOCR 地址与访问令牌，以及常见错误说明见[模型服务](docs/providers.md)。

### 四种协议

| 协议 | 适用 | 请求地址（`{base}` 为规范化后的 Base URL） |
| --- | --- | --- |
| OpenAI Chat Completions | 兼容性最好，绝大多数服务、中转站与本机模型均支持 | `POST {base}/chat/completions` |
| OpenAI Responses | OpenAI 的新接口（`store: false` 请求不存储响应；实际保留规则以服务商政策为准） | `POST {base}/responses` |
| Anthropic Messages | Claude 系列 | `POST {base}/messages` |
| Google Gemini | Gemini 系列，对话模型均可识图 | `POST {base}/models/{模型}:streamGenerateContent?alt=sse` |

PaddleOCR 不是对话模型，作为文字识别服务单独接入且仅用于 OCR：需填写完整服务地址（不套用下方的 Base URL 补全规则）和 AI Studio 访问令牌，详见[模型服务 · PaddleOCR](docs/providers.md#paddleocr文字识别服务)。

### Base URL 怎么填

只填到版本段即可，不要附带 `/chat/completions` 等接口路径——输入时下方会实时预览最终请求地址。

- **不含版本段**：自动补全，OpenAI / Anthropic 协议补 `/v1`，Gemini 补 `/v1beta`；
- **已有版本段**（`/v1`、`/v3`、`/v1beta` 等）：原样使用；
- **服务本身无版本段且不希望补全**：在末尾加 `#`，跳过版本号。Wisp 仍会追加接口路径。

| 填写 | 最终请求 |
| --- | --- |
| `https://api.openai.com` | `https://api.openai.com/v1/chat/completions` |
| `https://dashscope.aliyuncs.com/compatible-mode/v1` | `…/compatible-mode/v1/chat/completions` |
| `https://ark.cn-beijing.volces.com/api/v3` | `…/api/v3/chat/completions` |
| `https://api.anthropic.com` | `https://api.anthropic.com/v1/messages` |
| `https://generativelanguage.googleapis.com` | `…/v1beta/models/{模型}:streamGenerateContent?alt=sse` |
| `http://localhost:11434`（Ollama） | `http://localhost:11434/v1/chat/completions` |
| `https://relay.example.com/openai#` | `https://relay.example.com/openai/chat/completions` |

### API Key 存在哪里

本机保存的 Key 由系统凭据存储管理，不写入配置文件、日志或诊断包：

- **macOS 钥匙串 / Linux Secret Service**：服务名为 `wisp`，账户为服务 ID；
- **Windows 凭据管理器**：「Windows 凭据 → 普通凭据」下的 `<服务 ID>.wisp`。

保存后界面只显示「已保存在钥匙串」之类的状态，不再回显；界面进程无法读取 Key，所有请求由后台进程直接发出。删除服务时会一并删除对应的 Key。PaddleOCR 的访问令牌采用完全相同的存储方式。

开启[多设备同步](#多设备同步)并勾选「API Key」时，Key 会先在本机加密再随模型服务同步，到达其他设备后同样只写入该设备的系统凭据存储；在任意设备删除服务，其他设备上的该服务及 Key 也会同步删除。

## 默认快捷键

| 动作 | macOS | Windows | Linux |
| --- | --- | --- | --- |
| 划词翻译 | <kbd>⌥ D</kbd> | <kbd>Ctrl + Alt + D</kbd> | <kbd>Ctrl + Alt + D</kbd> |
| 输入翻译 | <kbd>⌥ ⇧ D</kbd> | <kbd>Ctrl + Alt + Shift + D</kbd> | <kbd>Ctrl + Alt + Shift + D</kbd> |
| 截图 OCR | <kbd>⌥ S</kbd> | <kbd>Ctrl + Alt + S</kbd> | <kbd>Ctrl + Alt + S</kbd> |
| 截图直接翻译 | <kbd>⌥ ⇧ S</kbd> | <kbd>Ctrl + Alt + Shift + S</kbd> | <kbd>Ctrl + Alt + Shift + S</kbd> |
| 剪贴板 | <kbd>⌥ V</kbd> | <kbd>Ctrl + Alt + V</kbd> | <kbd>Ctrl + Alt + V</kbd> |

首选键被系统或其他应用占用时，Wisp 会自动改用下方备选键，并在菜单栏 / 托盘菜单提示；两个都被占用时留空，可在「设置 → 快捷键」重新录制。

| 动作 | macOS 备选 | Windows 备选 | Linux 备选 |
| --- | --- | --- | --- |
| 划词翻译 | <kbd>⌃ ⌥ D</kbd> | <kbd>Alt + Shift + D</kbd> | <kbd>Super + Alt + D</kbd> |
| 输入翻译 | <kbd>⌥ A</kbd> | <kbd>Ctrl + Alt + A</kbd> | <kbd>Ctrl + Alt + A</kbd> |
| 截图 OCR | <kbd>⌃ ⌥ S</kbd> | <kbd>Alt + Shift + S</kbd> | <kbd>Super + Alt + S</kbd> |
| 截图直接翻译 | <kbd>⌃ ⌥ ⇧ S</kbd> | <kbd>Alt + Shift + T</kbd> | <kbd>Super + Alt + T</kbd> |
| 剪贴板 | <kbd>⇧ ⌘ V</kbd> | <kbd>Alt + Shift + V</kbd> | <kbd>Super + Alt + V</kbd> |

macOS 的「设置 → 快捷键 → 剪贴板备用快捷键」默认关闭。开启后保留原快捷键，同时可用 <kbd>⌃ ⌘ V</kbd> 打开剪贴板。遇到网页密码框或 <kbd>⌥ V</kbd> 打出 √ 时，可以试试这个组合或从菜单栏打开剪贴板。

**面板内常用键**（Windows / Linux 把 <kbd>⌘</kbd> 换成 <kbd>Ctrl</kbd>）：<kbd>Esc</kbd> 关闭、<kbd>⌘ C</kbd> 复制、<kbd>⌘ R</kbd> 重新生成、<kbd>⌘ P</kbd> 固定成独立窗口（剪贴板中为打开悬浮剪贴板）、<kbd>⌘ ⇧ E</kbd> 展开阅读（翻译与 OCR）、<kbd>⌘ D</kbd> 收藏剪贴板条目、<kbd>⌘ ,</kbd> 打开设置。完整键位见[使用说明](docs/user-guide.md#快捷键速查)。

## 隐私

- **没有遥测**：无需 Wisp 账号，不内置 API Key。Wisp 不设中转服务器。
- **什么时候联网**：剪贴板预览在本机生成。以下操作会用到网络：
  - **模型服务**：测试连接、获取模型列表和使用服务时，Wisp 会向你配置的地址发送请求。根据任务，请求可能包含选中或输入的文字、截图、剪贴板中选作识别对象的图片、提示词和相关术语。PaddleOCR 也会收到提交识别的图片。
  - **可选的多设备同步（默认关闭）**：仅与你自己配置的 WebDAV 服务器通信；
  - **检查更新**：访问 GitHub，可在「设置 → 通用 → 检查更新」关闭；
  - **手动下载离线模型**：仅在你点击下载时，从 ModelScope 或 Hugging Face 获取模型、从 GitHub 获取推理组件；离线推理在本机完成，不影响你选择的历史同步范围。

  关闭更新检查和同步后，Wisp 不会定时联网。你主动使用模型服务或下载模型时仍可能联网。

- **数据默认保存在本机**：剪贴板历史存于本机 SQLite 数据库（数据目录下的 `clipboard.db` 与 `blobs/`，未加密，依赖系统账户与磁盘加密保护）；Wisp 默认不在本机保存 OCR 截图，开启「识别历史」后才会保存；离线模型存于数据目录下的 `models/`。开启同步后，选定同步的内容先在本机加密再上传至你的 WebDAV 存储，服务器无法查看正文，但能看到文件数量、大小、修改时间及访问记录等元数据（详见[同步与隐私](docs/user-guide.md#同步与隐私)）。
- **日志与诊断包不含正文**：日志仅记录耗时、状态码等元数据，绝不写入原文、译文、剪贴板内容、截图、API Key、PaddleOCR 访问令牌、同步服务器地址 / 账号 / 密码，以及离线推理进程的输出；通过「设置 → 关于 → 诊断信息 → 导出诊断包」导出的日志与设置同样经过脱敏。

## 已知限制

**平台与签名**

- **未经 Apple 公证、Windows 未签名**：macOS 使用自签名证书，首次打开需手动放行，从 0.1.1 及更早版本更新上来时需重新授权一次（见[安装 · macOS](#macos)）；Windows 首次运行会出现 SmartScreen 提示。
- **Windows 测试覆盖**：目前测试覆盖不如 macOS 充分，可能存在尚未发现的兼容性问题，欢迎按[反馈](#反馈)提交。
- **Linux 会话与测试**：完整功能需要 X11 会话；Ubuntu 25.10 起（包括 26.04 LTS）与 Fedora 43 起的默认 GNOME 只有 Wayland 会话，多数功能不可用（见[安装 · Linux](#linux)）。Linux 版本目前主要通过 CI 与自动化测试验证，真机测试有限。

**快捷键、取词与剪贴板**

- **macOS 安全输入**可能让 <kbd>⌥</kbd> 加字母的快捷键暂时恢复输入特殊字符（如 ∂、ß、√）。解锁、唤醒和切换输入源后，Wisp 会在安全输入关闭时尝试重新注册受影响的组合。打开「设置 → 快捷键」也能重试。系统和网站仍可限制快捷键或粘贴。终端或 iTerm2 开启「Option 作为 Meta」时，建议为 `M-d` 等组合改用其他快捷键。
- **取词边界**：少数应用不通过无障碍接口提供选中文字，Wisp 会改用模拟复制并还原剪贴板；Windows 上无法读取以管理员身份运行的窗口，也无法自动粘贴进去。
- **剪贴板限制**：连续粘贴与悬浮剪贴板依赖全局按键与窗口焦点，在 Linux Wayland 会话下不可用（悬浮剪贴板只能复制，无法直接粘贴）；拖出功能目前仅支持文字、链接与富文本，暂不支持图片和文件。连续粘贴仅在少数场景（焦点位于按钮、菜单或文件列表）能判定「没粘上」，点到网页正文等情况无法判断，粘偏时请用「退回一条」；Linux X11 不做此项判定。验证码识别偏保守，不含「验证码」等明确字样且无有效期或「请勿泄露」类提示的短信不会被识别为验证码。

**模型与同步**

- **Gemini 接口的退役风险**：Gemini 协议使用 `generateContent` / `streamGenerateContent`。Google 正推广新的 Interactions API，若旧接口将来下线导致 Gemini 协议失效，可改用 Gemini 的 OpenAI 兼容端点（协议选 OpenAI Chat Completions，Base URL 填 `https://generativelanguage.googleapis.com/v1beta/openai`）。
- **离线模型兼容性与加载**：macOS（Apple Silicon）测试最充分，Windows 与 Linux 测试仍有限。仅含集成显卡的电脑目前按 CPU 速度评估适用性，该规则尚缺 Windows / Linux 真机验证；若出现异常或识别为空，请关闭「设置 → 离线模型 → 使用 GPU 加速」。首次加载模型可能耗时十秒以上（开启显卡加速时，下载完成后会先在后台准备一次）。
- **同步限制**：仅支持 WebDAV（HTTP Basic 认证；除局域网地址外必须使用 https）。默认不在后台定时同步，其他设备的改动要等你使用 Wisp 时才取回；实验性实时同步依靠定时检查服务器（WebDAV 不支持推送），最快仍需两三秒，部分代理型或网盘型 WebDAV 服务不支持，且在 Windows 与 Linux 上测试仍有限。剪贴板里的文件条目与超过 10 MB 的图片不同步。同步密码不能直接修改、忘记后也无法找回，只能清除服务器数据后重新连接（各设备本机数据不受影响）。

**资源占用**

- **内存回收**：面板刚使用过的几十秒内，系统 WebView 会多占一部分内存（macOS 约 84 MiB，峰值约 90 MiB，面板隐藏约 45 秒后回收），回收后回落至约 53–54 MiB（从未打开过面板时约 49 MiB）；主进程在未打开过面板时约 13 MiB，使用后约 15 MiB。Windows 的 WebView2 内存占用通常高于 macOS。

## 不做什么

Wisp 专注把截图 OCR、划词翻译和剪贴板三件事做轻、做快。以下方向刻意不做，界面里也不会出现入口：

- 应用启动器与文件搜索（Spotlight、Raycast 已经做得很好）；
- 插件系统与脚本扩展；
- 通用的多轮 AI 聊天窗口；
- Wisp 账号与中转服务器——同步只走你自己的 WebDAV 存储，数据在本机加密后上传；
- 内置 Key 或中转服务——始终使用你自己接入的模型服务，或主动下载的离线模型；
- 安装包内捆绑模型或自动下载模型——离线模型仅在你点击下载后才保存到本机；
- 语音输入与朗读（TTS）；
- 移动端。

## 路线图

以下为计划中的方向（尚未实现，界面中无入口）：

- 完善 Windows 版的兼容性；
- 新增更多服务模板；在 Windows 与 Linux 真机上完善离线模型的显卡检测与兼容性；
- 补充更完整的 Linux 测试，接入 Wayland 的全局快捷键与截图门户（GlobalShortcuts / Screenshot portal）；
- macOS Developer ID 签名与公证、Windows 代码签名；接入 Homebrew Cask、winget、AUR 等分发渠道；
- 剪贴板数据库加密、按图片内文字检索剪贴板图片、将剪贴板中的图片与文件直接拖进其他应用。

朗读译文（TTS）归属上面的「不做什么」；日后是否作为小功能加入，会单独评估。

## 开发

技术栈：Tauri 2（Rust）+ React 19 + Motion + Tailwind CSS 4。环境要求：Rust 1.96.1（由 `rust-toolchain.toml` 锁定）、Node ≥ 24.15（或 22.22.2 以上的 22.x）、pnpm ≥ 12.3.4（执行 `corepack enable` 后自动使用）；Linux 另需 WebKitGTK 4.1 等系统库（运行 `bash scripts/ci/linux-deps.sh`）。

```bash
pnpm install --frozen-lockfile
pnpm dev                          # 开发运行（WISP_FAKE_LLM=1 时使用内置的假模型，不需要 Key）
pnpm -C apps/desktop dev:mock     # 只启动前端与浏览器 mock，用于界面开发
pnpm build:debug                  # 打一个 debug 安装包（不需要更新器私钥）
cargo test --workspace && pnpm test
```

macOS 的隐私授权与钥匙串访问绑定在代码签名上，默认的 ad-hoc 签名每次重新编译都会变化，导致已有授权失效。先运行一次 `scripts/dev-sign-macos.sh --init` 创建开发证书，之后用 `scripts/dev-sign-macos.sh --dev` 替代 `pnpm dev`，重新编译后授权仍会保持有效，详见[开发指南 · macOS 开发签名](docs/development.md#macos-开发签名)。

- [开发指南](docs/development.md)：环境、构建与测试命令、调试、CI 与发布流程；
- [架构](docs/architecture.md)：进程与模块结构、IPC、窗口体系、平台层、多设备同步、数据与配置；
- [参与贡献](CONTRIBUTING.md)：如何提 issue 与 PR、代码风格与提交约定。

全部文档索引见 [docs/](docs/README.md)。

## 项目状态

当前版本为 **v0.3.1**（2026-12-14，[Release 页面](https://github.com/yzlltyyh/wisp/releases/tag/v0.3.1)）。

- macOS 唤醒、解锁或切换输入法后会尝试恢复 Option 快捷键。遇到 ⌥V 打出 √ 时，可在「设置 → 快捷键」开启备用键 ⌃⌘V。
- 连续粘贴漏了一条时，可以直接在目标应用退回，也可以从普通剪贴板、菜单栏或托盘退回，无需打开悬浮窗。
- 点击「收藏」标题整行即可立即展开或折叠，清空历史时会提示是否包含收藏。
- 修复长译文有时从中间开始显示的问题，添加服务时可以直接选离线模型。

上一版 **v0.3.0**（2026-11-07）加入了展开阅读、连续粘贴的退回与跳过操作，以及默认关闭的实验性实时同步。

三大核心场景与设置、引导、自动更新、诊断导出均已可用（首个版本 0.1.0 于 2026-10-13 发布）。目前 macOS 测试最充分，Windows 与 Linux 的测试覆盖仍在完善。完整变更记录见 [CHANGELOG.md](CHANGELOG.md)。

## 反馈

遇到问题或有建议，请在 [GitHub Issues](https://github.com/yzlltyyh/wisp/issues/new/choose) 选择「问题报告」或「功能建议」模板提交，并附上：

- **版本信息**：Wisp 版本（「设置 → 关于」）与系统版本（如 macOS 15.5、Windows 11 24H2、Ubuntu 24.04 on Xorg）；
- **复现过程**：操作步骤、期望结果与实际结果，附上截图或录屏更有帮助；
- **诊断包**：在「设置 → 关于 → 诊断信息 → 导出诊断包」导出 zip 作为附件上传。包内包含脱敏后的日志与设置、翻译风格、版本与系统信息及取词方式统计（完整清单见[使用说明](docs/user-guide.md#诊断导出与反馈)），不含 API Key、同步服务器地址 / 账号 / 密码，也不含原文、译文或剪贴板内容（上传前可自行解压检查）。复现前可将「设置 → 通用 → 高级 → 日志级别」临时调为「调试」以收集更多信息。

**请勿在 Issue、截图或日志中暴露 API Key**（同步用的应用密码与同步密码同样如此）；截图里若有 Key、个人信息或剪贴板内容，请先打码遮挡。

**安全漏洞请勿公开提交**，请按 [SECURITY.md](SECURITY.md) 私下报告。参与开发见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 许可

[MIT](LICENSE) © 2026 yzlltyyh

Wisp（/wɪsp/）意为一缕轻烟、一束微光——轻、快、几乎感觉不到存在，正是这个工具想做到的样子。
