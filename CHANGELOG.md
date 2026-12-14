# 更新日志

每个版本的说明先由 [git-cliff](https://git-cliff.org) 根据 Conventional Commits 生成，再经人工按功能审定整理；版本号遵循 SemVer。

Each version ends with an English summary.

## 0.3.1（2026-12-14）

### 剪贴板与快捷键

- 连续粘贴时漏了一条？直接在目标应用按 ⌃⌘Z（Windows 用 Win+Ctrl+Z，Linux X11 用 Super+Ctrl+Z），再按粘贴键即可补贴。退回只改变下一次要粘贴的条目，不会删除已输入的内容。
- 无需打开悬浮剪贴板。连续粘贴期间，普通剪贴板顶部和菜单栏或托盘里都有「退回一条」。如果退回快捷键被占用，首次进度提示会告诉你从哪里退回。
- 修复点击「收藏」后有时要等几秒才能展开或折叠的问题。现在整行标题都能点，滚到「最近」后从菜单切换折叠状态也能保持阅读位置。清空历史时会明确提示是否包含收藏。
- macOS 唤醒、解锁或切换输入法后，Wisp 会在安全输入关闭时尝试恢复 Option 快捷键。如果 ⌥V 打出 √，或在密码框里打不开剪贴板，可在「设置 → 快捷键」开启「剪贴板备用快捷键」，保留原组合并试用 ⌃⌘V。此功能默认关闭，网站的粘贴限制仍然有效。

### 翻译与模型设置

- 修复部分长译文在 WebKit 中打开时停在中间的问题。如果你已手动滚动，Wisp 会保留阅读位置。
- 添加服务时可以直接选离线模型，服务模板加载失败后可以重试。服务已保存但默认模型未切换成功时，界面会分别说明结果。

### English summary

- Missed an item while pasting in sequence? Press ⌃⌘Z on macOS, Win+Ctrl+Z on Windows or Super+Ctrl+Z on Linux X11, then paste again. This leaves existing text intact. Back one item is also available in the regular clipboard panel and the menu bar or system tray while the sequence is active.
- Click anywhere on the Favorites header to expand or collapse it immediately. The clear history dialog now makes it clear whether favorites will be removed.
- On macOS, Wisp retries Option shortcuts after wake, unlock or an input source change when Secure Input is off. If ⌥V types √ or stops working in a password field, enable Extra clipboard shortcut in Settings → Shortcuts to try ⌃⌘V alongside your existing shortcut. This optional shortcut leaves site restrictions in place.
- Long translations in WebKit return to the top unless you have already scrolled. Model setup now lets you select offline models directly, retry loading service templates and see when a service was saved but the default model could not be changed.

## 0.3.0（2026-11-07）

### 同步

- 实时同步（实验性，默认关闭）：在「设置 → 同步」的「自动同步」下方开启后，其他设备新复制的内容通常几秒内就会出现在剪贴板历史里，不必先打开 Wisp；本机复制的内容约半秒后上传。
- 按活跃度调节频率：使用电脑期间每隔几秒到二十几秒检查一次服务器；剪贴板面板开着、刚用过悬浮剪贴板或刚收到其他设备的改动时最快（约 2 秒一次），使用电池时放慢。没有变化的检查只是一个很小的请求，不写本机数据库。
- 自动暂停检查：离开电脑、锁屏、睡眠或开启省电模式时，实时同步暂停检查服务器，回来时立刻检查一次。关掉实时同步后，同步方式与此前完全一致，不在后台定时联网。
- 状态提示与限流适配：开关下方会显示正在实时同步、已暂停、已放慢（服务器限流或暂时繁忙）或该服务器不支持（部分代理型、网盘型 WebDAV 服务，此时仍按「自动同步」同步）。坚果云按账号限制请求次数且与同账号下其他应用共享额度，Wisp 只用其中约三成，并随设备数增加而放慢，设置页内有说明。
- 跨设备直接写入本机剪贴板（默认关闭）：打开实时同步子选项「把其他设备最新的复制直接放进本机剪贴板」且实时同步运行时，其他设备 1 分钟内复制、且比本机最近复制更新的内容会直接替换本机剪贴板，拿来就能粘贴。
- 自动替换保护规则：验证码与过长被截断的文本不会放入；本机 10 秒内复制或粘贴过、正在粘贴或连续粘贴，或暂停了剪贴板记录时不替换，你在那一刻恰好复制的内容始终保留；替换不会在历史里多出一条，也不会传回其他设备。

### 展开阅读与面板布局

- 展开阅读：翻译与 OCR 面板头部新增展开按钮，也可按 ⌘⇧E（Windows / Linux：Ctrl+Shift+E），从输入框提交的翻译同样可展开。面板在原处变宽，方便对照查看长内容。
- 翻译双栏与 OCR 截图对照：展开后，翻译左右两栏显示原文与译文并同步滚动，便于逐句核对；OCR 将完整截图放在识别文字旁边（较高的截图）或上方（一两行的横条，按框选时的大小显示），便于逐行对照。
- 键盘滚动与收起：展开后可直接用方向键、空格与翻页键滚动；按 Esc 先收起展开阅读，再按一次才关闭面板。
- 固定窗口与大窗入口：在展开阅读里按 ⌘P 固定，会得到同样大小、保持两栏的固定窗口；固定窗口拉宽到约 680 px 以上时，翻译（开启原文对照时）与 OCR 也会自动改用这种版式。原翻译底栏的「展开」大窗移入「⋯」菜单，更名为「在大窗中打开」。
- 长结果自动避让原文：预计较长的译文与识别结果在选区下方放不下、而上方明显更宽敞时，面板改放在选区上方；上下都放不下时放在选区或框选旁边，不遮住原文。短结果的位置与以前相同。
- OCR 面板宽度随截图调整：宽度在 440–600 px 之间随框选区域变化（正文字号越大越宽），宽截图识别出的每行文字不再折行。

### 连续粘贴

- 新增「退回一条」与「跳过一条」：粘错位置时可退回，下次按粘贴键重新粘贴上一条；不需要的那一条可直接跳过，跳过最后一条即结束。悬浮剪贴板头部新增不抢焦点的「退回一条」按钮，⌘K 与「⋯」菜单里两项都有。
- 没检测到输入框时留住条目：Windows 上焦点在对话框按钮、激活的菜单栏、资源管理器文件列表或桌面，macOS 上焦点在访达文件列表或桌面时，不消耗当前条目，并提示「没检测到输入框」。网页里点到正文等情形无法自动判断，粘偏时用「退回一条」。
- Wisp 窗口内恢复普通粘贴：在 Wisp 自己的窗口（如悬浮剪贴板搜索框）里按粘贴键改为普通粘贴，不再算用掉队列里的一条。
- 自动改用终端粘贴键：在 Linux 的 GNOME Terminal、kitty 等终端里按 Ctrl+V，会自动改按 Ctrl+Shift+V；无法代换的应用（如使用 Shift+Insert 的 xterm 与 Windows 上的 mintty）会留住当前条目，并在提示中写出该应用的粘贴键。
- 进度提示不挡操作：移至屏幕右上角（Windows 为右下角），不挡住刚粘贴的地方，也不拦截点击，鼠标可直接点到下方内容；第一条之后只显示一行，约 1.6 秒后消失。

### 剪贴板与菜单

- 识别结果改在选中条目右侧显示：识别出的电话、邮箱、链接、验证码等移到选中项右侧，鼠标横移即可点击，不用穿过其他行。最多显示两个，更多时点「+N」打开「提取」；按 ⌘E 展开全部，有两个以上时按数字 1–9 直接粘贴对应项。
- 识别标签防误触：右侧标签刚好出现在静止的鼠标下方时，直接单击仍是粘贴整条，稍微移动一下鼠标后再点才会粘贴该标签内容。
- 空格预览更顺手：输入搜索词后，用 ↑↓ 或鼠标选到条目上按空格就能预览全文或大图，继续打字又回到输入；⇧空格随时都能预览，macOS 上也可以按 ⌘Y。
- 带「›」的菜单项悬停展开：剪贴板的「粘贴为」「提取」与 OCR 的「识别模型」把鼠标停在上面片刻即进入下一页；刚经悬停展开时原地单击不生效，避免误选刚换上来的项。

### 修复

- 放不下的菜单（如模型较多时的 OCR 模型下拉与「识别模型」页）现在可正常滚动，不再弹回顶部；重新打开时已勾选项保持在可视范围内；换页时不再闪出滚动条。
- 菜单开着时点菜单外面，只关闭菜单，不再同时粘贴下方那一行或点到其他控件（打开另一个菜单需再点一次）。
- 剪贴板操作菜单里的「粘贴为」与「提取」始终针对打开菜单时的那一条：期间鼠标移到列表上或改了识别设置，子页不再变空或跳回。
- 单击「›」进入子页后，方向键照常可以在菜单里移动。
- 连续粘贴期间又复制了别的内容时，下一次按粘贴键仍粘贴队列里的那一条，不会粘出刚复制的内容。
- 在剪贴板搜索框里只输入或删掉空格时，选中的条目不再跳回第一条。
- 长译文获得键盘焦点时，焦点框的上下两边不再被边缘渐隐淡掉。

### English summary

- Real-time sync (experimental, off by default): enable it under Sync automatically in Settings → Sync so new copies from your other devices show up in clipboard history within seconds without opening Wisp first; local copies upload in about half a second.
- Automatic check frequency: while you're using the computer, Wisp checks the server every few seconds to every 20 or so seconds — fastest (about every 2 seconds) when the clipboard panel is open, right after you use the floating clipboard, or right after remote changes arrive, and slower on battery. Checks that find no changes use one small request and never write to the local database.
- Quiet when idle or turned off: real-time sync pauses its checks when you're away, locked, asleep, or in power-saving mode, and checks immediately when you return. With real-time sync off, sync works exactly as before and never polls on a timer.
- Sync status and server rate limits: a status line below the switch shows running, paused, slowed down (rate-limited or busy), or unsupported by the server (some proxy-style or cloud-drive WebDAV services, which continue using Sync automatically). Nutstore limits requests per account across all apps; Wisp uses only about a third of that quota and slows down as you add devices, as noted in Settings.
- Auto-place latest remote copy on this clipboard (off by default): while real-time sync is running, a copy made on another device within the last minute that is newer than your latest local copy can replace this device's clipboard for immediate pasting.
- Safeguards for clipboard handoff: verification codes and truncated long texts are skipped. Nothing is replaced within 10 seconds of a local copy or paste, during a paste or paste-in-sequence session, or while recording is paused, and anything you copy at that exact moment is always kept. Replacements do not add duplicate history entries or sync back out.
- Reading view: click the expand button in the translation or OCR header, or press ⌘⇧E (Ctrl+Shift+E on Windows and Linux), to widen the panel in place — typed translations expand too. Translations show synced side-by-side source and translation columns; OCR places the full screenshot beside tall captures or above one- or two-line strips at captured size.
- Reading view navigation and pinned layout: arrow keys, Space, and Page Up / Page Down scroll immediately; Esc collapses Reading view first and closes the panel on a second press. Pressing ⌘P pins a same-size side-by-side window, and widening any pinned window past about 680 px switches translations (with source shown) and OCR to this layout automatically. The old translation footer button moved into the ⋯ menu as Open in a larger window.
- Smarter placement and OCR width: long translations and OCR results open above the selection when there is clearly more room there than below, or beside the selection or capture when neither fits, without covering the source (short results open as before). The OCR panel widens with your capture (440–600 px, wider at larger text sizes) so wide lines stop wrapping.
- Paste in sequence controls: added Back one item (re-paste a misdirected item on your next paste key) and Skip one item (skipping the last item ends the sequence). Back one item is in the floating clipboard header without stealing focus, and both actions are in the ⌘K and ⋯ menus.
- Missed-paste protection: if focus is clearly outside a text field (dialog buttons, active menu bars, File Explorer file lists, or desktop on Windows; Finder file lists or desktop on macOS), the item waits for your next paste and Wisp notes that no text field was found. Pasting inside Wisp's own windows (like the floating clipboard search box) now pastes normally without using an item. Web page body text cannot be detected automatically — use Back one item there.
- Terminal paste keys: Paste in sequence maps Ctrl+V to Ctrl+Shift+V in Linux terminals like GNOME Terminal and kitty. Where remapping isn't possible (xterm, and mintty on Windows, which use Shift+Insert), the item waits and the notice names the app's paste key.
- Unobtrusive progress toast: Paste-in-sequence progress now appears in the top-right corner (bottom-right on Windows), lets clicks pass through, and shrinks to a single line that fades after about 1.6 seconds past the first item.
- Detected tags next to the selected item: phone numbers, email addresses, links, verification codes, and more now sit to the right of the selected clipboard item so you can move straight across to click them. Up to two show inline with +N opening Extract, ⌘E expands all, and keys 1–9 paste directly when two or more appear; if a tag pops up under a resting pointer, clicking still pastes the full item until you move slightly.
- Space preview: after typing a search, move to an item with ↑↓ or the pointer and press Space to preview the full text or image, then keep typing to return to search. ⇧Space always previews, and ⌘Y also works on macOS.
- Hover submenus: resting the pointer briefly on › menu items (Paste as, Extract, Recognition model) opens their subpage, and clicks in place right after are ignored so you don't pick a newly shown item by mistake.
- Menu fixes: tall menus (like long OCR model lists) scroll without snapping back to the top, reopen with the checked item in view, and no longer flash scrollbars on page switch; clicking outside an open menu only closes it without triggering items underneath; Paste as and Extract stay locked to the item you opened the menu for even if you move the pointer or change detection settings; arrow keys keep working after clicking a › item.
- Clipboard and focus fixes: copying something else during Paste in sequence no longer replaces the next queued item; typing or deleting only spaces in clipboard search no longer jumps selection back to the top; long translations keep crisp top and bottom focus-ring edges when focused.

## 0.2.0（2026-10-18）

### 多设备同步

- 连接自己的 WebDAV 同步：在「设置 → 同步」配置 WebDAV 存储（坚果云、123 云盘、Nextcloud、群晖 NAS 等），即可在多台 Mac、Windows 与 Linux 设备间同步设置、模型服务、翻译风格、术语表、API Key、剪贴板历史（含单张不超过 10 MB 的图片）与识别历史；每一类都可单独关闭。引导页的「接入模型」步骤也可直接去连接同步。
- 端到端加密：数据在本机用同步密码派生的密钥加密后再上传，服务器无法读取内容，但能看到文件大小等元数据；没有 Wisp 账号，也不经过中转服务器。同步密码可一键生成，但不保存、也无法找回；忘记后只能清除服务器上的数据重新开始，各设备本机数据不受影响。
- 按需自动同步：改动后约 2 秒上传，打开面板、托盘菜单或设置窗口时取回其他设备的改动；不在后台定时轮询，暂时连不上时稍后自动重试。也可以关闭自动同步，只在点「立即同步」时同步。
- 自动合并冲突，不弹对话框：同一项以最后改动为准，不同项的改动都会保留。加入已有同步数据时，服务器上已有的设置优先，本机独有的模型服务、术语与历史均保留，不会删掉本机数据；以前同步过的设备再连回时，会应用离开期间其他设备上的删除与清空。
- 剪贴板同步范围与过滤：复制、收藏（含收藏名称）、删除与清空都会同步，粘贴只影响本机；同步过来的条目同样经过本机的排除名单、疑似密钥检测与保留设置，服务器上的历史也受保留设置限制，不会无限增长。
- 跨系统边界：全局快捷键、风格快捷键与面板材质只在同系统设备之间同步；开机启动、剪贴板记录开关、疑似密钥检测、识别历史开关、日志与性能选项只保留在本机。
- 同步管理与状态提示：同步页显示状态、进度与同步过的设备，提供「立即同步」「更新密码…」「断开同步」与「清除服务器上的数据」；需要处理时托盘状态行会提示，成功时不打扰。

### 离线模型与云端 OCR

- 离线识别与翻译：在「设置 → 离线模型」下载并选用模型，无需 API Key 即可在本机识别和翻译，不向模型服务发送内容。模型不随安装包提供，也不会自动下载。
- 可选离线模型：文字识别提供 PP-OCRv6 Tiny（6 MB，最快，不识别日文）、PP-OCRv6 Small（30 MB，50 种语言）与 PaddleOCR-VL-1.6（1.8 GB，擅长表格、公式与复杂版面）；翻译提供 Index-Translate 2B（1.2 GB）与 9B（5.4 GB），支持 150 种语言。
- 硬件适配与下载管理：设置页按本机内存、芯片与显卡标出每个模型是否适合本机。所需推理组件（llama.cpp 与 ONNX Runtime）在下载时一并从官方发布页获取；支持暂停与断点续传，下载源可选自动、ModelScope 或 Hugging Face，每个文件校验通过后才使用；设置窗口不在前台时，下载完成会发通知。
- 内存释放与 GPU 加速：模型首次使用时加载（首次可能要十秒左右），闲置一段时间（默认 5 分钟，可调）或系统内存紧张时自动释放内存，模型文件保留；支持 GPU 加速（macOS 用 Metal，Windows 与 Linux 用 Vulkan），出现异常时可关掉改用 CPU；也可随时立即释放内存或删除模型。
- 离线边界说明：离线模型选择只属于本机、不随同步，出错时不会改用云端。离线翻译只负责翻译：润色与校对仍需模型服务，「提升译文」与词典式结果按普通翻译处理。截图直接翻译配合离线识别时会先识别再翻译，若翻译也选离线模型则全程在本机完成。
- 引导页与设置下拉入口：引导页「接入模型」一步可直接改用离线模型，提供「轻量」（PP-OCRv6 Small + Index-Translate 2B，约 1.3 GB）与「高质量」（PaddleOCR-VL + Index-Translate 9B，约 7.2 GB），按本机情况标出推荐并在后台下载。设置里的翻译与 OCR 模型下拉同样列出离线模型，选中未下载的会提示下载并使用。
- PaddleOCR 云端识别：在「模型与服务」里添加 PaddleOCR 并填入 AI Studio 访问令牌，即可用 PP-OCRv6、PP-StructureV3 与 PaddleOCR-VL-1.6 识别截图，也支持填入 AI Studio 部署的服务或自托管的 PaddleX 服务。访问令牌与 API Key 一样只保存在系统凭据存储里；PP-StructureV3 较慢（每张几秒到几十秒，随服务负载变化），界面上会提示。

### 剪贴板

- 「置顶」改为「收藏」：快捷键改为 ⌘D（Windows / Linux：Ctrl+D）。收藏排在列表顶部且分组可折叠；「全部」视图最多列出 5 条，更多时点「查看全部 N 个收藏」切到收藏视图，筛选里同步新增「收藏」。收藏可命名（右键或 ⌘K 里的「命名…」），名称能被搜到。
- 悬浮剪贴板：在剪贴板里按 ⌘P 或点头部的「悬浮」按钮（与翻译、OCR 面板「固定」按键一致），可打开默认置顶、可一直开着的小窗口，支持拖动、调整大小并记住位置；点一条即粘贴进当前应用，不抢焦点。
- 智能识别：自动识别条目里的电话、邮箱、链接、IP 地址、验证码、快递单号、订单号、金额与日期时间，排成一行可点击标签。单击只粘贴该段，⌥ 单击只复制，⌘E 用键盘选择；悬停预览、全文预览与 OCR 结果里同样可用。
- 智能识别的本机隐私与开关：识别只在本机进行，可在「设置 → 剪贴板 → 智能识别」按种类关闭；身份证号与银行卡号默认关闭，打开后显示时遮住中间几位。
- 验证码自动删除：验证码 10 分钟后自动从历史中删除（收藏的除外，可在设置里关闭）。开启同步时各设备按同一到期时间各自删除，到期前在任意设备收藏则各设备全部保留；「同步内容」新增「验证码」开关，关闭后验证码只留在本机。
- 「粘贴为…」（⌥⇧↩ 或右键菜单）：支持合并为一行、合并段内换行（把从 PDF 复制的硬换行连成段落，保留列表、表格及看得出是代码或日志的行）、去掉空行、去掉首尾空白、大小写转换、半角/全角互转、格式化或压缩 JSON、去掉链接里的跟踪参数。菜单只列出适用于当前条目的几项，结果直接粘贴，不另记一条历史。
- 多选与批量操作：用 ⌘ 单击、⇧ 单击或 ⇧↑ / ⇧↓ 选择多条并按选择顺序编号；按回车按顺序合并粘贴，也可一起收藏、删除或拖出。
- 连续粘贴：选好多条后按 ⌘↩，第一条立即粘贴，之后在任意应用里每按一次 ⌘V（Windows / Linux：Ctrl+V）就粘贴下一条。Wisp 只在连续粘贴期间临时接管粘贴键，粘贴完、按 Esc、锁屏或 10 分钟无操作即立即恢复；Linux 的 Wayland 会话下不可用。
- 拖出内容与图片识别：文字、链接与富文本可直接拖进其他应用（多选时拖出合并后的文字）；剪贴板里的图片可点「识别文字」，结果在 OCR 面板显示，与截图 OCR 一样支持编辑、翻译与固定。

### 截图 OCR 与排版

- 表格与公式预览：结构化识别结果里有表格或公式时，OCR 面板直接显示表格，公式可单独复制；随时可切回 Markdown 源码编辑。
- 默认结果更整洁：纯文本与段落模式默认去掉每行末尾空格与制表符，连续空行只留一行，去掉首尾空行；行首缩进与行内空格保持不变，也不会合并行；结构化与直接翻译结果不受影响。
- 排版一键切换：纯文本与段落模式新增排版按钮，可在「原样」「去掉空行」「合并为一行」间切换，纯文本模式另有「合并段内换行」，不改识别原文、随时可换回原样；按 ⌘L（Windows / Linux：Ctrl+L）在原样与最近用过的一种间切换。默认排版在「设置 → OCR → 识别之后 → 排版」里选（原样或去掉空行）。
- 排版同步更新剪贴板与恢复原文：开着自动复制时，切换排版会同步更新剪贴板，在原应用直接粘贴就是看到的版本，历史里只留一条（收藏过的不删）；手动改过文字后可在排版菜单放弃修改、恢复识别结果。
- 一键粘贴回原应用：在 OCR 结果面板按 ⌘↩（Windows / Linux：Ctrl+Enter），把当前文字粘贴回截图前的应用并收起面板，省去复制、关闭、粘贴三步；内容与 ⌘C 复制的是同一段，在固定窗口里改为复制。

### 界面与系统

- 全新应用与托盘图标：换上衔着纸片的「拾字小妖精」图标，托盘与菜单栏使用专为小尺寸绘制的简化版，提供浅色、深色与 macOS 菜单栏三套样式；Windows 与 Linux 的浮标也换成同一形象。
- 模型服务真实标志：OpenAI、Anthropic、Google Gemini、DeepSeek、通义千问、智谱、火山方舟、Kimi、硅基流动、MiniMax、OpenRouter、Groq、Ollama、LM Studio 改为显示各家真实标志，深色模式下自动调整；自定义服务仍显示首字母。
- macOS 固定证书签名：改用固定的自签名证书签名，以后更新版本时已授予的辅助功能、屏幕录制与输入监控权限保持有效，不再每次重新授权。从 0.1.1 更新到这一版时仍需最后一次重新授权（菜单栏会提示）。

### 修复

- 用 Windows 记事本等编辑器保存、带 UTF-8 BOM 的 settings.json、styles.json、glossary.json 与 state.json 不再被当成损坏文件而恢复默认。
- 设置窗口里的模型服务与术语表改为逐条保存：手动修改配置文件或从其他设备同步来的改动，不再被设置窗口里打开着的旧内容整组覆盖。
- Windows 在 100%、125%、150%、250%、300% 等缩放下托盘图标不再发虚：通知区域改用按实际尺寸绘制的图标，更改缩放或换主显示器后自动切换对应尺寸。
- OCR 段落模式中，连续的列表项、表格行、按钮与标签等短界面元素，以及聊天记录里的昵称、时间与消息之间不再空一行，改为每项一行，折行的列表项与消息合成一行；段落之间与标题前后仍空一行。用模型服务识别时，表格行的单元格以制表符隔开，粘贴进表格软件时各占一格。
- 重新识别同一张截图（⌘R、换识别模式或模型）不再每次在剪贴板历史里多出一条：新结果替换上一次自动复制新建的那一条，文字没变时沿用原条；期间复制过别的内容或收藏了那一条时不删。
- 点 OCR 结果面板里的复制按钮、识别标签或排版按钮左半边后，键盘仍留在原应用里，回去直接 ⌘V 即可粘贴，不用先点回原应用；要在面板里用 ⌘C、⌘L、⌘↩ 时先点一下文字或空白处。
- OCR 结果面板已达最大高度后再展开翻译，长译文第一屏以下的部分不再被截掉、无法滚动。

### English summary

- Multi-device WebDAV sync: connect your own WebDAV storage (Nutstore, 123pan, Nextcloud, Synology NAS, and more) in Settings → Sync to sync settings, model services, translation styles, glossary, API keys, clipboard history (including images up to 10 MB each), and recognition history across macOS, Windows, and Linux. Each data type can be toggled off separately, and onboarding links straight to sync.
- End-to-end encryption: data is encrypted on your device with a key derived from your sync password before upload, so the server sees metadata such as file sizes but can’t read the contents — no Wisp account and no relay server. You can generate a password in one click, but it is never saved and cannot be recovered; if forgotten, clear server data and start over while keeping all local data intact.
- Automatic sync without polling: changes upload in about 2 seconds, and remote changes are fetched when you open a panel, the tray menu, or Settings. Wisp never polls in the background and retries quietly after connection errors; you can also turn automatic sync off and sync manually with Sync now.
- Automatic conflict merging: conflicts merge silently without dialogs (latest change wins per item; changes to different items are all kept). Joining existing sync data prioritizes server settings while preserving device-only services, glossary entries, and history; previously synced devices pick up remote deletions and clears when reconnecting.
- Sync scope and OS boundaries: clipboard copies, favorites (with names), deletions, and clears sync while pasting stays local, and incoming items still pass local exclusions, secret detection, and retention limits. Shortcuts and panel material sync only across the same OS; launch at login, clipboard recording, secret detection, recognition history toggle, logs, and performance options stay local.
- Sync management: the Sync page shows status, progress, and synced devices, with Sync now, Update passwords…, Disconnect sync, and Clear data on the server. The tray status line flags issues and stays quiet when sync succeeds.
- Offline models on your device: download models in Settings → Offline models to run screenshot OCR and translation locally without an API key or a request to a model provider. Models aren’t bundled or downloaded by default.
- Available offline models: OCR offers PP-OCRv6 Tiny (6 MB, fastest, no Japanese), PP-OCRv6 Small (30 MB, 50 languages), and PaddleOCR-VL-1.6 (1.8 GB, strong on tables, formulas, and complex layouts); translation offers Index-Translate 2B (1.2 GB) and 9B (5.4 GB) across 150 languages.
- Offline downloads and runtimes: Settings rates each model for your device's memory, chip, and GPU. Needed runtimes (llama.cpp and ONNX Runtime) download from their official releases alongside models with pause/resume, Automatic / ModelScope / Hugging Face sources, file verification before use, and a completion notification if Settings isn't in front.
- Offline memory and GPU acceleration: models load on first use (around 10 seconds initially) and unload after an idle timeout (5 minutes default, adjustable) or memory pressure while keeping files on disk. GPU acceleration uses Metal on macOS and Vulkan on Windows/Linux with a CPU fallback, and you can unload or delete models anytime.
- Offline boundaries: offline model choices stay on this device and never fall back to cloud services on error. Offline translation handles translation only (Polish and Proofread still need a model service; Improve translation and dictionary results fall back to regular translation). Screenshot translate with offline OCR recognizes then translates, staying fully local if translation is offline too.
- Offline onboarding and model menus: onboarding offers Light (PP-OCRv6 Small + Index-Translate 2B, ~1.3 GB) and Quality (PaddleOCR-VL + Index-Translate 9B, ~7.2 GB) background downloads with a device recommendation, and Settings model menus let you download offline models when picked.
- PaddleOCR in the cloud: add PaddleOCR in Models & services with an AI Studio access token for PP-OCRv6, PP-StructureV3, and PaddleOCR-VL-1.6, or connect an AI Studio deployment or self-hosted PaddleX service. Tokens stay in the system credential store like API keys; the UI notes when slower PP-StructureV3 requests take seconds to tens of seconds under load.
- Favorites and floating clipboard: pinned items become Favorites toggled with ⌘D (Ctrl+D on Windows/Linux) in a collapsible top section (All lists up to 5 with "Show all N favorites" and a new Favorites filter); favorites can be named (Name… in right-click or ⌘K) and searched by name. Pressing ⌘P (or Float) opens a stay-on-top floating clipboard that remembers its position and size and pastes on click without taking focus.
- Smart detection: phone numbers, email addresses, links, IP addresses, verification codes, tracking and order numbers, amounts, and dates appear as clickable inline tags in clipboard items, previews, and OCR results (click to paste, ⌥-click to copy, ⌘E to pick by keyboard). Detection runs locally with per-type toggles in Settings → Clipboard → Smart detection; ID and bank card numbers are off by default and mask middle digits.
- Expiring verification codes: verification codes auto-delete after 10 minutes (favorites excluded; configurable) and expire in sync across devices, with favoriting anywhere keeping them everywhere. A new Verification codes toggle under What to sync keeps codes on this device only.
- Paste as: press ⌥⇧↩ or right-click to transform and paste directly without adding history — join lines, join lines within paragraphs (reflowing PDF wraps while keeping lists, tables, code, and logs intact), remove blank lines, trim whitespace, change case, convert half/full-width characters, format or minify JSON, and strip tracking parameters from links (only applicable options are shown).
- Multi-select, drag-out, and image OCR: select multiple items with ⌘-click, ⇧-click, or ⇧↑ / ⇧↓ (numbered in order) to merge-paste, batch favorite/delete, or drag out. Text, links, and rich text drag straight into other apps, and clipboard images support Recognize text in the OCR panel.
- Paste in sequence: select multiple items and press ⌘↩ to paste the first right away, then each ⌘V (Ctrl+V on Windows/Linux) in any app pastes the next. Wisp takes over the paste key only during the sequence and releases it on finish, Esc, screen lock, or 10 minutes idle (unavailable on Linux Wayland).
- OCR previews and cleaner defaults: structured OCR renders tables directly and lets you copy individual formulas while switching to Markdown source anytime. Plain text and Paragraphs modes now trim trailing spaces and tabs and collapse blank lines by default (keeping indentation and in-line spaces; Structured and direct translation are unchanged).
- OCR layout toggle: switch non-destructively between As recognized, Remove blank lines, and Join lines (plus Join lines within paragraphs in Plain text), with ⌘L (Ctrl+L) toggling your last choice and default layout set in Settings → OCR → After recognition → Layout. With auto-copy on, the clipboard updates in place with a single history entry (preserving favorites), and edited text can be discarded back to the recognized result.
- OCR quick paste-back: press ⌘↩ (Ctrl+Enter on Windows/Linux) in the OCR panel to paste the current text into your previous app and close, skipping copy-close-paste (copies instead in pinned windows).
- New icon and service logos: introduced the paper-carrying sprite icon (with simplified light, dark, macOS menu bar, and Windows/Linux floating button variants) and dark-mode-aware real logos for OpenAI, Anthropic, Google Gemini, DeepSeek, Qwen, Zhipu, Volcengine Ark, Kimi, SiliconFlow, MiniMax, OpenRouter, Groq, Ollama, and LM Studio (custom services keep initials).
- Stable macOS signing: macOS builds now use a stable self-signed certificate so Accessibility, Screen Recording, and Input Monitoring permissions survive future updates (updating from 0.1.1 needs one final re-grant, noted in the menu bar).
- Config and Windows tray fixes: UTF-8 BOM config files saved by Windows Notepad (settings.json, styles.json, glossary.json, state.json) no longer reset to defaults; Settings saves model services and glossary entries individually so open windows don't overwrite manual or synced changes; Windows tray icons render sharply at 100%, 125%, 150%, 250%, 300%, and other DPI scales and update when scaling or primary displays change.
- OCR formatting: Paragraphs mode removes extra blank lines between list items, table rows, short UI labels, and chat messages. It joins wrapped lines and separates recognized table cells with tabs for pasting into spreadsheets.
- Repeating OCR on the same screenshot (⌘R, or switching modes or models) replaces the previous auto-copied entry instead of adding a duplicate. Unchanged text keeps its existing entry. Wisp leaves the old entry alone if you’ve saved it as a favorite or copied something else since.
- OCR focus and scroll fixes: clicking copy, detected tags, or the left half of the layout button leaves keyboard focus in your previous app (click text or empty space first for ⌘C, ⌘L, or ⌘↩); long translations inside a max-height OCR panel now scroll instead of clipping below the first screen.

## 0.1.1（2026-10-14）

修复版本：解决 0.1.0 发布后发现的悬浮面板拖动、Windows 分数缩放截图框选与 macOS Dock 图标问题。

### 修复

- 所有悬浮面板（翻译、输入、OCR 结果、剪贴板）均可按住头部或空白处拖动；在正文、输入框与按钮上按下不会触发拖动，正文仍可正常选中复制。拖动后的位置在译文流式长高或切换视图时保持不变，长高伸出屏幕时整体推回可见区域；拖动只影响本次打开，剪贴板的「记住位置」照常工作。
- 拖动面板过程中失去焦点时，不再意外关闭面板。
- Windows 在 125%、150%、175% 等分数缩放下，修复了截图框选四条边线画长或画短、遮罩亮区与选框错位、暗化带够不到屏幕边缘及窗口悬停高亮边框走样的问题；放大镜在缩放比例不同的显示器之间移动后尺寸也恢复准确。
- macOS 打开设置窗口时，Dock 图标不再显示为空白占位图，改为正常显示 Wisp 图标。

### English summary

- Dragging floating panels: all floating panels (translation, input, OCR result, and clipboard) can be dragged by their header or empty space while keeping text selectable. Dragged positions hold as translations stream in or views change, nudge back on screen if growing content crosses an edge, and apply only to the current open (the clipboard's remembered position still works as before).
- Losing focus while dragging a panel no longer closes it.
- Windows fractional scaling: at 125%, 150%, 175%, and similar scaling levels, screenshot selection borders, mask cutouts, screen-edge dimming, and window hover highlights now line up accurately, and the magnifier keeps the right size when moving across monitors with different scaling.
- macOS Dock icon: opening Settings now shows the Wisp icon in the Dock instead of a blank placeholder.

## 0.1.0（2026-10-13）

第一个版本：集截图 OCR、划词翻译与剪贴板于一身，常驻后台、随叫随到。支持 macOS 14+（Apple Silicon）、Windows 10 / 11（x64）与 Linux x64（完整功能需要 X11 会话，Wayland 下多数功能不可用）。

### 划词翻译

- 随选随译、不抢焦点：在任意应用中选中文字按 ⌥D（Windows / Linux：Ctrl+Alt+D），译文在选区旁逐步显示，同时仍可在原应用里滚动或继续选择。没有选中文字时会打开输入框，直接输入或粘贴即可翻译。
- 尽量不干扰剪贴板：取词优先使用系统无障碍接口（macOS 辅助功能、Windows UI Automation、X11 PRIMARY 选区），读不到时才模拟一次复制，并把剪贴板原样还原。
- 智能语言与词典模式：自动判断翻译方向，原文已是目标语言时自动译为第二语言，语言条可随时交换方向或临时改目标语言；选中单词与短语时给出词典式结果（音标、词性、释义与例句）。
- 风格与术语表：内置 6 种风格（自然、技术、学术、口语、学习、直译）并支持自定义风格，按 ⌘1–9 一键切换；风格可单独绑定模型和全局快捷键，提示词可编辑并支持一键还原。术语表支持指定词条译法或保持不译，可导入、导出。
- 进阶辅助：支持润色、校对（逐处标出改动）、「提升译文」、原文对照与固定为可拖动的独立窗口；超长文本会先确认再翻译；相同内容 10 分钟内直接命中缓存。

### 截图 OCR

- 冻结屏幕框选：按 ⌥S（Windows / Linux：Ctrl+Alt+S）冻结屏幕，提供放大镜与尺寸标签、悬停高亮整个窗口、拖动中按住空格平移选区、⌘A 全屏，并支持多显示器。
- 三种视觉模型识别模式：逐行（保留换行与缩进）、段落（合并段内断行）、结构化（将标题、列表与表格转为 Markdown）。
- 编辑、翻译与历史：识别结果可直接编辑并默认自动复制，支持一键翻译到同一面板下半部分且随时切换风格与目标语言；另提供截图直接翻译（⌥⇧S / Ctrl+Alt+Shift+S），需要时再查看原文；可选的识别历史默认关闭，文字与截图仅保存在本机，可回看、复制与重新翻译。

### 剪贴板

- 记录与即时搜索：自动记录复制过的文本、富文本、图片与文件，识别链接、颜色与代码；按 ⌥V（Windows / Linux：Ctrl+Alt+V）唤出后即可直接打字搜索。支持一两个中文字也能命中的全文检索、按类型筛选、置顶、全文与大图预览。
- 快捷粘贴：回车粘贴回原应用，另支持纯文本粘贴、仅复制与 ⌘1–9 快速粘贴；常见终端自动改用各自的粘贴键。
- 隐私与清理策略：自动跳过疑似密码、令牌与私钥内容，默认排除 1Password、Bitwarden、KeePassXC 等密码管理器，并遵守应用标记的「不要记录」；可按最多条数、保留天数与单条大小上限在空闲时清理。

### 接入模型

- 四种流式协议与 16 个服务模板：支持 OpenAI Chat Completions、OpenAI Responses、Anthropic Messages 与 Google Gemini；内置 OpenAI、Anthropic、Gemini、DeepSeek、OpenRouter、通义千问、智谱、火山方舟、Kimi、硅基流动、MiniMax、Groq、Ollama、LM Studio、中转站等 16 个模板，支持自定义 Base URL（实时显示最终请求地址）与附加请求头。
- 连接与模型管理：支持连接测试与拉取模型列表，自动标出视觉与推理模型；翻译与 OCR 可分别设定默认模型；按各服务方式关闭「思考」以降低延迟，参数不被接受时自动调整重试。
- 凭据保护：API Key 只保存在系统凭据存储中（macOS 钥匙串、Windows 凭据管理器、Linux Secret Service），界面不回显。

### 体验

- 快捷键与扩展触发：提供 5 个全局快捷键，三端各有一套避开常见冲突的默认方案，录制时检测冲突，注册失败时自动切到备选键并在托盘提示；另提供可选的划词浮标、双击修饰键、鼠标中键与侧键触发（默认关闭，关闭时不安装任何系统钩子）。
- 首次引导与外观定制：首次启动引导依次完成授权、接入模型与试一试；支持浅色与深色、8 种强调色或自定义颜色、毛玻璃或纯色材质、字号与面板尺寸、减少动效，以及中英文界面。
- 系统集成、更新与诊断：支持托盘菜单、开机启动、单实例运行与 `--trigger` 命令行参数（可绑定到系统快捷键）；支持检查更新（默认仅提示）与经签名校验的应用内安装；可一键导出含日志与脱敏设置的诊断包，不含 API Key 与任何正文。

### 轻量

- 低占用常驻：在 Apple Silicon Mac 上，空闲时 CPU 约 0.01%、主进程约 13 MiB（用过面板后约 15 MiB），系统 WebView 进程约 49 MiB（刚用过面板的几十秒里约 84 MiB，面板隐藏约 45 秒后回收，回收后约 53–54 MiB）。
- 快速唤出：按下快捷键到面板出现，连续唤出时 95% 在约 30 ms 内；启动后首次唤出、回收后重新加载面板与带缩略图的剪贴板列表也均在 100 ms 以内。
- 安装包体积：macOS 安装包约 7.6 MB。

### English summary

- First release: selection translation, screenshot OCR, and clipboard history in one background app for macOS 14+ (Apple Silicon), Windows 10 / 11 (x64), and Linux x64 (full functionality requires an X11 session; most features are unavailable under Wayland).
- Selection translation: press ⌥D (Ctrl+Alt+D on Windows/Linux) to stream translations beside your selection without stealing focus, or open an input box when nothing is selected. Reading prefers system accessibility APIs (macOS Accessibility, Windows UI Automation, X11 PRIMARY) and falls back to copy-and-restore only when needed.
- Styles, dictionary, and glossary: includes automatic language direction, six built-in styles plus custom styles (⌘1–9, with per-style models, shortcuts, and editable prompts), dictionary results for words and phrases, polishing, proofreading, translation improvement, source comparison, pinned windows, a 10-minute cache, long-text confirmation, and an importable/exportable glossary.
- Screenshot OCR: press ⌥S (Ctrl+Alt+S) to freeze the screen with a magnifier, size readout, window hover highlight, Space-drag panning, ⌘A full-screen capture, and multi-monitor support. Vision models recognize text in lines, paragraphs, or structured Markdown modes with editable, auto-copied output, inline translation, direct screenshot translation (⌥⇧S / Ctrl+Alt+Shift+S), and an optional local-only recognition history (off by default).
- Clipboard history: records text, rich text, images, and files while identifying links, colors, and code; press ⌥V (Ctrl+Alt+V) and type immediately for full-text search (even one or two Chinese characters), type filters, pinned items, and full text/image previews. Paste back with Return, paste as plain text, copy only, or use ⌘1–9 (with automatic terminal paste keys).
- Clipboard privacy and retention: skips likely passwords, tokens, and private keys, excludes common password managers (1Password, Bitwarden, KeePassXC, etc.) by default, respects app do-not-record flags, and cleans up on idle by item count, age, and size limits.
- Models and credentials: streams over OpenAI Chat Completions, OpenAI Responses, Anthropic Messages, and Google Gemini with 16 provider templates, custom Base URLs with live URL preview, custom headers, connection tests, model lists flagging vision and reasoning models, separate translation/OCR defaults, and automatic thinking-disable fallback. API keys stay only in the system credential store (macOS Keychain, Windows Credential Manager, Linux Secret Service) and are never shown in the UI.
- Shortcuts and extra triggers: five global shortcuts with platform-tailored defaults, conflict detection, and fallback notices, plus optional floating button, modifier double-tap, and middle/side mouse buttons (all off by default with no system hooks installed).
- Themes, updates, and diagnostics: first-run onboarding; light/dark themes, 8 accents or custom color, frosted/solid materials, reduced motion, and Chinese/English UI; tray menu, launch at login, single instance, the `--trigger` command-line option, signed in-app updates (notify-only by default), and a diagnostics export with no keys or user text.
- Lightweight footprint: on an Apple Silicon Mac, idles at ~0.01% CPU with ~13 MiB main process (~15 MiB after panel use) and ~49 MiB system WebView (~84 MiB briefly after use, reclaimed after ~45 s down to ~53–54 MiB). Repeated panel opens complete within ~30 ms (95th percentile), and first open, post-reclaim reload, and thumbnail clipboard lists stay under 100 ms. The macOS installer is about 7.6 MB.
