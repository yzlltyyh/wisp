# 图标

本目录存放 Wisp 的应用与托盘图标源稿及打包产物。

图标造型为「拾字小妖精」——一只衔着小纸片的小精灵：单眼、头顶一缕卷翘、身后两道尾迹，寓意随手拾取文字。主色为品牌蓝 `#3266E3`，深色为 `#17233C`。应用图标采用品牌蓝圆角方块配白色剪影；托盘与菜单栏使用针对小尺寸简化的字形 `wisp-mark-micro`（尾迹更短、眼睛更大、纸片改为实心），在 16 px 下依然清晰可辨。

## 源稿（`src/`，SVG，改图只改这里）

所有修改均从 `src/` 下的 SVG 出发。画布尺寸统一为 `0 0 100 100`（横排字标为 `0 0 285 100`）：

| 文件 | 内容 |
| --- | --- |
| `src/app-icon.svg` | 应用图标：80 × 80 品牌蓝圆角方块（圆角 18），四周留 10 % 透明边距，内嵌白色主标识。设置「关于」页与首次引导欢迎页直接引用此文件 |
| `src/app-icon-small.svg` | 小尺寸应用图标：相同圆角方块，字形换为 `wisp-mark-micro`，用于 48 px 及以下尺寸 |
| `src/app-icon-dark.svg` | 深色备选方案（`#17233C` 底色），当前未参与打包 |
| `src/wisp-mark.svg` | 主标识，单色 `currentColor`；`wisp-mark-blue.svg` / `wisp-mark-white.svg` 为定色版 |
| `src/wisp-mark-micro.svg` | 小尺寸字形：用于托盘、菜单栏及 Windows / Linux 浮标圆盘（`wisp-platform` 的 `common/bobber_glyph.rs` 按此路径绘制） |
| `src/wisp-logo-horizontal.svg` | 横排字标：主标识 + 「wisp」，文字已转曲，无需安装字体 |
| `src/tray-template{,-paused,-attention}.svg` | macOS 菜单栏模板图（纯黑 + alpha，由系统随菜单栏明暗自动着色） |
| `src/tray-light{,-paused,-attention}.svg` | Windows / Linux **浅色**任务栏图标：深色字形（`#17233C`） |
| `src/tray-dark{,-paused,-attention}.svg` | Windows / Linux **深色**任务栏图标：白色字形 |

托盘图标分三种状态：正常、`-paused`（剪贴板记录已暂停：字形缩至 86 %，右下角叠加暂停角标）与 `-attention`（权限缺失或快捷键注册失败：右下角叠加感叹号角标）。角标与字形同色并保留间距，小尺寸下不粘连。每种托盘图标只维护一份矢量源稿，各尺寸均由矢量直接按目标分辨率渲染。

## 生成

修改 SVG 后，按以下四步重新产出各平台图标：

1. **SVG → PNG**：以透明背景按目标像素尺寸精确栅格化（例如用 Chrome 无头模式打开 SVG、将视口设为目标尺寸后截图，或其他支持精确栅格化 SVG 的工具）：
   - **应用图标**：`src/app-icon-small.svg` 输出 16 / 24 / 32 / 48 px，`src/app-icon.svg` 输出 64 / 128 / 256 / 512 / 1024 px。对应文件映射：32 → `32x32.png`、64 → `64x64.png`、128 → `128x128.png`、256 → `128x128@2x.png`、512 → `icon.png`、1024 → `source-1024.png`；
   - **托盘图标**：`src/tray-template*.svg` → `tray/tray-template*.png`（36 px = 18 pt @2x）；`src/tray-{light,dark}*.svg` → `tray/tray-{light,dark}*.png`（32 px），并分别生成带 `-16` / `-20` / `-24` / `-40` / `-48` 后缀的版本（各尺寸均由矢量直接渲染，不做位图缩放）。
2. **生成 `icon.icns`**：将第 1 步得到的 PNG 按以下命名放入 `icon.iconset/`——`icon_16x16.png`（16）、`icon_16x16@2x.png`（32）、`icon_32x32.png`（32）、`icon_32x32@2x.png`（64）、`icon_128x128.png`（128）、`icon_128x128@2x.png`（256）、`icon_256x256.png`（256）、`icon_256x256@2x.png`（512）、`icon_512x512.png`（512）、`icon_512x512@2x.png`（1024），然后执行 `iconutil -c icns icon.iconset -o icon.icns`。
3. **生成 `icon.ico`**：将 16 / 24 / 32 / 48 / 64 / 256 px 六张 PNG 打包为 ICO 文件。
4. **同步 README 图标**：`docs/images/icon.png`（README 顶部图标）与 `128x128@2x.png` 为同一文件（见 `scripts/qa/readme-shots.ts`）。

> 快捷方式：也可在 `apps/desktop` 目录执行 `pnpm tauri icon src-tauri/icons/source-1024.png -o src-tauri/icons` 一次生成第 1 步应用图标与第 2、3 步文件（生成后删除 `android/`、`ios/`、`Square*Logo.png`、`StoreLogo.png`）。需注意该命令直接缩小 1024 px 大图，48 px 及以下不会使用小尺寸源稿 `app-icon-small.svg`。

## 使用（`src/tray/icon.rs`）

| 文件 | 用途 |
| --- | --- |
| `tray/tray-template.png` | macOS，`icon_as_template(true)` |
| `tray/tray-template-paused.png` / `-attention.png` | macOS，监听暂停 / 权限缺失（同为模板图） |
| `tray/tray-light.png` / `-paused` / `-attention` | Windows 浅色任务栏（32 px，200 % 缩放） |
| `tray/tray-dark.png` / `-paused` / `-attention` | Windows 深色任务栏（32 px，200 % 缩放）；Linux 统一使用该组（运行时追加描边，见下） |
| `tray/tray-{light,dark}{,-paused,-attention}-{16,20,24,40,48}.png` | 同上各缩放尺寸版本，供 Windows 按 DPI 选用 |

托盘状态变更时通过 `TrayIcon::set_icon` 切换对应图标。以下两种装饰没有静态图片，均在运行时合成：

- 「有新版本」的蓝点与检测到疑似密钥时闪烁一次的琥珀色点：动态绘制在右下角；
- Linux 托盘对比度增强：在 `tray-dark*` 外围加一圈半透明深色描边，使其在浅色面板上同样清晰。

圆点与描边均随图标边长等比缩放，并设最小下限，保证在 16 px 下仍可看清且轮廓不断裂。

**三端尺寸选择策略**

- **Windows**：通知区域图标尺寸为 `SM_CXSMICON`——100 % 缩放对应 16 px、125 % 对应 20 px、150 % 对应 24 px、200 % 对应 32 px（无后缀文件）、250 % 对应 40 px、300 % 对应 48 px。`wisp-platform` 按主显示器（通知区域所在任务栏）当前 DPI 查询目标尺寸，`icon.rs` 优先选取等大版本避免系统二次重采样；落在两档之间时（如 175 % = 28 px）取**较大**一档交由系统缩小，高于 300 % 时用 48 px。整个过程不设轮询定时器，仅在托盘刷新（状态变化）、打开托盘菜单、任一窗口触发 `ScaleFactorChanged`，或外观监听收到 `WM_DPICHANGED` / `WM_DISPLAYCHANGE` 时重新匹配，目标尺寸未变则不重复设图。
- **macOS**：菜单栏固定使用 36 px 模板图。
- **Linux**：StatusNotifierItem 由桌面宿主按面板高度自行缩放，应用无法获知实际像素尺寸，固定提供 32 px。
