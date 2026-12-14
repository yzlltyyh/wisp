<div align="center">

[简体中文](README.md) · English

<img src="docs/images/icon.png" width="96" height="96" alt="Wisp icon">

# Wisp

**See it. Understand it. Remember it.** A lightweight menu bar and tray companion for selection translation, screenshot OCR, and clipboard history.

macOS (Apple Silicon) · Windows (x64) · Linux (x64)　|　v0.3.1　|　MIT

[Download & install](#install) · [Connect a model](#connect-a-model-provider) · [Offline models](#offline-models) · [Shortcuts](#default-shortcuts) · [User guide](docs/user-guide.md) (Chinese) · [Changelog](CHANGELOG.md) (English summaries) · [Feedback](#feedback)

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/translate-dark.png"><img src="docs/images/translate-light.png" width="760" alt="English text selected in a notes app; after the shortcut, the translation streams in below the selection"></picture>

<sub>Screenshots show the Chinese UI. The app also ships an English UI, used automatically unless your system language is Simplified Chinese; you can switch it in Settings → General → Interface language.</sub>

</div>

Wisp runs in the menu bar or system tray. Use a shortcut to translate a selection, capture text on screen, or find something you copied earlier.

| Feature | Default shortcut | Result |
| --- | --- | --- |
| **Selection translation** | Select text anywhere, then press <kbd>⌥ D</kbd> (Windows / Linux: <kbd>Ctrl + Alt + D</kbd>) | Read the translation next to the selection without leaving your app |
| **Screenshot OCR** | Press <kbd>⌥ S</kbd> (Windows / Linux: <kbd>Ctrl + Alt + S</kbd>) and drag a region | Edit the recognized text in place. Wisp copies it automatically by default |
| **Clipboard history** | Press <kbd>⌥ V</kbd> (Windows / Linux: <kbd>Ctrl + Alt + V</kbd>) | Start typing to search what you copied, then press Return to paste back |

**Getting started**: [Install Wisp](#install). Clipboard history works without a model. For translation and OCR, [connect a provider](#connect-a-model-provider) or download [offline models](#offline-models). Offline models don’t require an API key.

**Privacy & sync**: No Wisp account or telemetry. Requests go directly to the provider you choose. API keys stay out of configuration files. Optional [end-to-end encrypted sync](#multi-device-sync) uses your own WebDAV storage and is off by default.

## Features

### Selection translation

Select text in any app and press <kbd>⌥ D</kbd> (Windows / Linux: <kbd>Ctrl + Alt + D</kbd>). The translation streams in right below the selection without taking focus, so you can keep scrolling or adjusting your selection. When nothing is selected, you can type or paste text directly.

- **Automatic language direction**: When the selected text is already in your target language, Wisp translates it into your second language instead (Chinese ⇄ English by default). Flip directions anytime from the language bar.
- **Six built-in styles + custom styles**: Switch between Natural, Technical, Academic, Casual, Learn (with vocabulary and grammar notes), and Literal using <kbd>⌘ 1–9</kbd>. Create custom styles with their own dedicated model and global shortcut.
- **Dictionary-style results**: Select a single word or short phrase to see pronunciation, definitions, and example sentences.
- **Reading view**: Press <kbd>⌘ ⇧ E</kbd> on a long translation to expand the panel in place into side-by-side source and translation columns with synchronized scrolling.
- **Editing & reuse**: Run **Polish**, **Proofread** (with every change marked), or **Improve translation**; view source text alongside the translation; apply a glossary; or pin a result into its own window.

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/dictionary-dark.png"><img src="docs/images/dictionary-light.png" width="640" alt="Dictionary-style result: pronunciation, two definitions, and example sentences for 'serendipity'"></picture></p>

### Screenshot OCR

Press <kbd>⌥ S</kbd> (Windows / Linux: <kbd>Ctrl + Alt + S</kbd>). When the screen freezes, drag to select an area. Recognition starts when you release the mouse button.

- **Precise capture**: Line up edges with a pixel magnifier and size readout. Hover to highlight a window and click to capture it whole; hold Space while dragging to reposition the selection; press <kbd>⌘ A</kbd> to capture the entire screen.
- **Three recognition modes**: **Plain text** transcribes line by line with line breaks and indentation intact; **Paragraphs** rejoins wrapped lines for articles; **Structured** outputs headings, lists, and tables as Markdown — and renders tables directly in the panel.
- **Clean layout options**: In Plain text and Paragraphs modes, trailing spaces and extra blank lines are trimmed by default. Use the footer layout button (<kbd>⌘ L</kbd>) to toggle between As recognized, Remove blank lines, and Join lines — plus Join lines within paragraphs in Plain text mode to unwrap hard line breaks from PDFs. With auto-copy on, changing the layout updates the clipboard unless you’ve copied something else since. Set your default in **Settings → OCR**.
- **Edit, paste back, or translate**: Edit recognized text right in the panel (copied automatically by default), then press <kbd>⌘ ↩</kbd> to paste straight back into the app you came from. Click **Translate** in the same panel, or press <kbd>⌥ ⇧ S</kbd> to capture and translate in one step.
- **Side-by-side verification**: Panel width adapts to your capture, and long results open above or beside the region instead of covering it. Press <kbd>⌘ ⇧ E</kbd> for reading view, placing the full screenshot beside or above the text for line-by-line checking.
- **Flexible engines**: Use any vision-capable LLM, the PaddleOCR cloud service (PP-OCRv6, PP-StructureV3, PaddleOCR-VL), or [offline models](#offline-models) running on your machine.

<p align="center"><img src="docs/images/overlay.png" width="720" alt="Selecting a screen region: corner handles, a size label, and a pixel magnifier"></p>
<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/ocr-dark.png"><img src="docs/images/ocr-light.png" width="640" alt="OCR panel: a screenshot thumbnail and the recognized Chinese text, with the English translation below"></picture></p>

### Clipboard history

Press <kbd>⌥ V</kbd> (Windows / Linux: <kbd>Ctrl + Alt + V</kbd>) to pull up your history, start typing to filter, and hit Return to paste back into your active app.

- **Broad capture & fast recall**: Stores text, rich text, images, and files while automatically identifying links, colors, and code. Search works even with one or two Chinese characters. Handy keys: <kbd>⇧ ↩</kbd> pastes as plain text, <kbd>⌘ ↩</kbd> copies without pasting, <kbd>⌘ 1–9</kbd> pastes directly, and Space previews full text or larger images.
- Press <kbd>⌘ D</kbd> to add items to **Favorites** and give them searchable names. Favorites stay at the top. Click anywhere on the heading to expand or collapse them. Automatic cleanup leaves favorites intact. Clearing history in the panel keeps them by default. Uncheck **Keep favorites** and the confirmation button changes to **Clear all**.
- **Smart detection & Paste as**: Phone numbers, email addresses, links, verification codes, tracking numbers, amounts, and similar fragments appear as clickable tags to the right of the selected item — move across and click to paste just that piece. Verification codes are deleted automatically after 10 minutes. **Paste as** lets you join lines (or only lines within paragraphs), remove blank lines, change letter case or character width, format JSON, or strip tracking parameters from URLs.
- <kbd>⌘</kbd>-click several items and press Return to paste them together, or press <kbd>⌘ ↩</kbd> to **paste in sequence**. Each <kbd>⌘ V</kbd> pastes the next item. If you miss one, press <kbd>⌃ ⌘ Z</kbd> in the destination app (<kbd>Win + Ctrl + Z</kbd> on Windows, <kbd>Super + Ctrl + Z</kbd> on Linux X11), then paste again. **Back one item** is also available in the menu bar, tray and clipboard panel, even with the floating window closed. When Wisp can tell a paste missed, it keeps the item for the next paste.
- **Floating clipboard**: Press <kbd>⌘ P</kbd> to keep the clipboard open as a small always-on-top window. Click an item to paste into your active app without stealing focus, or drag text and links directly into other apps.
- **Image OCR & privacy guards**: Run **Recognize text** directly on copied images. Strings that look like passwords, tokens, or private keys are skipped; password managers such as 1Password, Bitwarden, and KeePassXC are excluded by default; and Wisp honors apps that mark clipboard entries as "do not record".

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/clipboard-dark.png"><img src="docs/images/clipboard-light.png" width="640" alt="Clipboard panel: favorites and recent sections with text, links, code, colors, images, and files"></picture></p>

### Multi-device sync

Connect your own WebDAV storage (Nutstore, 123pan, Nextcloud, a Synology NAS, and others) in **Settings → Sync** to sync settings, model services and API keys, translation styles, your glossary, clipboard history (including images), and recognition history across macOS, Windows, and Linux. Sync is off by default.

- **End-to-end encrypted**: Data is encrypted locally with your sync password before upload, so the server sees metadata such as file sizes but can’t read the contents. There is no Wisp account and no relay server.
- **Automatic sync**: Changes usually upload within seconds. Wisp checks for updates from other devices as you use it and merges conflicts automatically. By default, it doesn’t poll the server on a timer.
- **Real-time sync (experimental, off by default)**: While you use your computer, Wisp checks the server every few seconds to about every 20 seconds, depending on activity. Items copied on other devices usually appear in your history within seconds. You can also have them replace the contents of this computer’s clipboard. Real-time checks pause when you’re away, the screen is locked, or power saving is on. Services with per-account request limits, such as Nutstore, are checked less frequently.
- **Safe merging on join**: Joining from a new device merges with server data without wiping local-only model services, glossary entries, or history. A previously synced device that reconnects picks up deletions and clears made elsewhere while it was offline.
- **Recognition history and screenshots**: Syncing recognition history uploads encrypted results and thumbnails. To sync full screenshots, also enable **Clipboard images**. Each screenshot must be 10 MB or smaller.
- **Device-specific settings**: Shortcuts sync only between devices running the same OS; options like launch at login and clipboard recording stay local to each machine.

See [Multi-device sync](docs/user-guide.md#多设备同步) and [Sync and privacy](docs/user-guide.md#同步与隐私) in the user guide (Chinese).

### Offline models

Download and select a model in **Settings → Offline models** to run OCR or translation locally without an API key. Wisp doesn’t bundle models or download them by default. Offline inference sends nothing to a model provider. [Sync settings](#multi-device-sync) control whether history is shared across devices.

| Model | For | Download | Suits |
| --- | --- | --- | --- |
| PP-OCRv6 Tiny | Text recognition: fastest, 49 languages, no Japanese | 6.0 MB | Any device; CPU is enough |
| PP-OCRv6 Small | Text recognition: balanced speed and accuracy, 50 languages | 30 MB | Any device; CPU is enough |
| PaddleOCR-VL-1.6 | Text recognition: tables, formulas, and complex layouts | 1.8 GB | Apple silicon with 8 GB+ memory, or a GPU with 3 GB+ VRAM |
| Index-Translate 2B | Translation: light and quick, 150 languages | 1.2 GB | 8 GB+ memory; smooth on CPU too |
| Index-Translate 9B | Translation: higher quality, 150 languages | 5.4 GB | Apple silicon with 16 GB+ memory, or a GPU with 7 GB+ VRAM |

- **Hardware ratings & verified downloads**: Settings rates each model for your device based on memory, chip, and GPU. Required runtimes (llama.cpp, ONNX Runtime) are fetched from their official releases alongside the model. Downloads support pause and resume, and every file is verified against SHA-256 checksums built into Wisp.
- **On-demand loading & GPU control**: Models load on first use and release memory automatically after sitting idle (5 minutes by default) or when system memory runs low, while keeping the files on disk. GPU acceleration (Metal on macOS, Vulkan on Windows and Linux) can be switched off to run on CPU instead.
- **Local scope**: Offline model selections stay per-device and never sync, and Wisp never silently falls back to a cloud provider if an offline model fails. Offline translation models only translate — **Polish** and **Proofread** still require a model service.
- **Licenses**: The models are licensed under Apache-2.0; llama.cpp and ONNX Runtime under the MIT License.

See [Offline models](docs/user-guide.md#离线模型) in the user guide (Chinese).

### Details that matter

- **Immediate feedback**: Every trigger responds right away with a skeleton placeholder until the first tokens arrive, avoiding blank panels. Motion can be reduced with one switch.
- **Keyboard-first, trackpad-friendly**: All five actions have global shortcuts and common panel actions have keyboard shortcuts, with no reliance on middle or side mouse buttons.
- **Customizable look**: Light and dark modes, eight accent colors plus custom colors, frosted glass or solid panels, adjustable text size and panel width, and both Chinese and English UIs.
- **Optional extra triggers**: Floating button next to selected text, double-tapping a modifier key, and middle / side mouse buttons — all off by default, with zero system hooks installed while disabled.
- **Light footprint**: On an Apple Silicon Mac, Wisp idles at roughly 0.01% CPU, using about 13–15 MiB for the main process and around 50 MiB for the system WebView processes (slightly higher for a few dozen seconds right after using the panel; see [Known limitations](#known-limitations)). From shortcut to visible panel, 95% of repeated triggers complete within about 30 ms, and both the first trigger after launch and the clipboard list with thumbnails stay under 100 ms. The macOS installer is about 7.9 MB.

## Install

Download the installer for your platform from the [latest release](https://github.com/yzlltyyh/wisp/releases/latest) (older builds are on the [Releases](https://github.com/yzlltyyh/wisp/releases) page). Only the three architectures below are built — there are no Intel Mac, Windows ARM64, or universal packages.

| Platform | Package | Requirements |
| --- | --- | --- |
| macOS · Apple Silicon | `Wisp_0.3.1_aarch64.dmg` | macOS 14 Sonoma or later |
| Windows · x64 | `Wisp_0.3.1_x64-setup.exe` | Windows 10 / 11 |
| Linux x64 · Debian / Ubuntu | `Wisp_0.3.1_amd64.deb` | Ubuntu 22.04 / 24.04 (choose "Ubuntu on Xorg"), Debian 12+, or another distribution with an X11 session¹ |
| Linux x64 · Fedora | `Wisp-0.3.1-1.x86_64.rpm` | Fedora; full functionality needs an X11 desktop (Xfce, MATE, Cinnamon, etc.)¹; RHEL-based distributions need EPEL first² |
| Linux x64 · other distributions | `Wisp_0.3.1_amd64.AppImage` | glibc 2.35+ and FUSE 2; full functionality also needs an X11 session¹ |

¹ On Linux, **only X11 sessions provide full functionality**. Starting with Ubuntu 25.10 (including 26.04 LTS) and Fedora 43, the default GNOME desktop no longer ships an Xorg session. The packages still install, but Wisp runs under the Wayland limitations detailed in [Linux](#linux).

² The rpm specifies Fedora package names (`webkit2gtk4.1`, `libayatana-appindicator-gtk3`). On RHEL, AlmaLinux, and Rocky Linux, the latter requires EPEL, and RHEL-based systems have not been tested. On openSUSE and other distributions with different package names, use the AppImage.

SHA-256 checksums for all packages appear at the bottom of each release's notes. Verify your download with `shasum -a 256 <file>` on macOS or Linux, or `Get-FileHash <file>` in PowerShell on Windows.

### macOS

1. Open the dmg and drag **Wisp** into **Applications** (do not launch it from the dmg or Downloads folder, or launch at login will not work).
2. **First launch**: Because Wisp is not notarized by Apple, macOS blocks it on first launch ("Wisp" Not Opened, or Apple could not verify "Wisp"). Click **Done**, go to **System Settings → Privacy & Security**, scroll to **Security**, click **Open Anyway**, and confirm.

   Or clear the quarantine attribute in Terminal so it opens normally on double-click:

   ```bash
   xattr -dr com.apple.quarantine /Applications/Wisp.app
   ```

3. **Permissions**: Wisp lives in the menu bar with no Dock icon (it appears in the Dock and ⌘Tab only while Settings is open). First-launch onboarding walks you through two permissions:
   - **Accessibility** — reads selected text and pastes clipboard items back into other apps;
   - **Screen Recording** — powers screenshot OCR. Click **Relaunch Wisp** after granting it to take effect. From macOS 15 onward, the system periodically asks you to reconfirm Screen Recording; allow it as normal.

   **Input Monitoring** is required only if you enable extra triggers such as double-tapping a modifier key.
4. **Keychain access**: If macOS asks whether Wisp may access a saved API key in Keychain (typically only after updating from an older release), enter your login password and choose **Always Allow**.

> [!IMPORTANT]
> Wisp is signed with a stable self-signed certificate (not Apple-notarized), so granted permissions survive future updates. **Updating from 0.1.1 or earlier (which used ad-hoc signing) requires one final re-grant**: the menu bar item shows "Re-grant permissions after update" — open **System Settings → Privacy & Security → Accessibility** and **Screen Recording**, remove the old Wisp entry with **−**, then add it again or re-enable its toggle. When Keychain prompts, enter your login password and choose **Always Allow**. Subsequent updates will not repeat this step.

### Windows

1. Run `Wisp_0.3.1_x64-setup.exe`. Because the installer is unsigned, click **More info → Run anyway** when SmartScreen shows "Windows protected your PC". If your browser warns that the file is not commonly downloaded, choose to keep it.
2. Wisp installs per-user and requires no administrator privileges. If the WebView2 Runtime is missing (as on some Windows 10 systems), the installer downloads it automatically while online.
3. Wisp sits in the notification area. If Windows hides it under the **^** overflow menu, drag the icon onto the taskbar to keep it visible.
4. To uninstall, look for Wisp under **Settings → Apps → Installed apps** (Windows 11) or **Settings → Apps → Apps & features** (Windows 10).

### Linux

```bash
# Debian / Ubuntu
sudo apt install ./Wisp_0.3.1_amd64.deb

# Fedora (enable EPEL first on RHEL / AlmaLinux / Rocky Linux; use the AppImage on openSUSE and similar)
sudo dnf install ./Wisp-0.3.1-1.x86_64.rpm

# AppImage (needs libfuse2 on Ubuntu 22.04, libfuse2t64 on 24.04 and later)
chmod +x Wisp_0.3.1_amd64.AppImage && ./Wisp_0.3.1_amd64.AppImage
```

> [!IMPORTANT]
> **Full functionality requires an X11 session.** Supported environments include:
>
> - Ubuntu 22.04 / 24.04: pick "Ubuntu on Xorg" from the gear menu at the bottom-right of the login screen; on Debian 12 / 13, pick "GNOME on Xorg";
> - X11-default desktops such as Xfce, MATE, and Cinnamon (Xubuntu, Ubuntu MATE, Linux Mint, and matching Fedora spins), as well as KDE editions that still include a "Plasma (X11)" session (such as Kubuntu 24.04).
>
> **Default GNOME on Ubuntu 25.10+ (including 26.04 LTS) and Fedora 43+ no longer includes an Xorg session**, and Kubuntu 26.04 and Fedora KDE ship Wayland-only by default. In those sessions, Wisp is limited to the Wayland column below: global shortcuts, selection reading, screenshots, and clipboard history do not work, leaving mainly typed translation via the tray or `--trigger`. Wayland global shortcuts and the screenshot portal are on the [roadmap](#roadmap).

- **System tray**: GNOME requires the "AppIndicator and KStatusNotifierItem Support" extension (on by default in Ubuntu). Without a tray, Wisp opens the Settings window and displays a notification; all features remain reachable via shortcuts.
- **Storing API keys**: Requires Secret Service (GNOME Keyring or KWallet). Without it, keys stay in memory for the current session only, and Settings notifies you.

| Feature | X11 | Wayland |
| --- | --- | --- |
| Global shortcuts | ✓ | ✗ Bind a system shortcut to `wisp-desktop --trigger <action>` instead |
| Reading selected text | ✓ (PRIMARY selection, with simulated copy when needed) | ✗ Opens in input mode; copy and paste text in manually |
| Screenshot OCR | ✓ | ✗ Shows "Screenshot failed" with the explanation "Screenshots aren't available in a Wayland session in this version. To take screenshots, switch to an X11 session" (Wayland screenshot portal is not yet supported) |
| Clipboard history | ✓ | ✗ New copies are not recorded |
| Pasting back into the app | ✓ | Copies only and asks you to press <kbd>Ctrl + V</kbd> |
| Paste in sequence | ✓ | ✗ |
| Extra triggers | ✓ | ✗ |
| Translucent, rounded panels | ✓ | Opaque |

Supported `--trigger` actions: `translate_selection`, `translate_input`, `ocr`, `ocr_translate`, and `clipboard`. Use `wisp-desktop` for deb / rpm installs, or the path to the AppImage file. If Wisp is already running, the trigger forwards to the active instance.

## Connect a model provider

Wisp does not ship with built-in models or API keys. Translation and OCR run through providers you configure yourself — or through [offline models](#offline-models) you download locally. You can set up a provider during onboarding and manage providers anytime in **Settings → Models & services**.

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/settings-providers-dark.png"><img src="docs/images/settings-providers-light.png" width="640" alt="The Models & services page in Settings: OpenAI, DeepSeek, and Ollama services, and default models for translation and OCR"></picture></p>

1. **Choose a service**. Select a card or browse **Other services**. If you already have a provider, click **Add service**. If the templates don’t load, click **Retry**.
2. **Test the connection**. Check the Base URL and enter an API key if needed. Local Ollama and LM Studio setups typically don’t need one. For language models, Wisp tries to fetch the model list and send a short streaming request. PaddleOCR has its own connection test.
3. **Save and select models**. Click **Add service**, then return to the list to review the defaults for translation and OCR. If the service was added but the defaults weren’t saved, select them here instead of adding the service again. You can also assign a model to each translation style.

Templates include OpenAI (Chat Completions or Responses API), Anthropic, Google Gemini, DeepSeek, OpenRouter, Qwen (Alibaba Cloud Model Studio), Zhipu GLM, Volcengine Ark (Doubao), Moonshot Kimi, SiliconFlow, MiniMax, Groq, Ollama, LM Studio, and **Relay / custom compatible endpoint**. PaddleOCR is for OCR only. If the list is empty, click **Use offline models** to set one up instead.

Provider-specific notes, vision-capability detection, advanced options such as disabling "thinking", PaddleOCR URLs and access tokens, and error explanations are covered in [Model providers](docs/providers.md) (Chinese).

### Four protocols

| Protocol | Best for | Request URL (`{base}` is the normalized Base URL) |
| --- | --- | --- |
| OpenAI Chat Completions | Widest compatibility — supported by nearly every provider, relay, and local server | `POST {base}/chat/completions` |
| OpenAI Responses | OpenAI's newer official API (Wisp sends `store: false` to request that the response not be stored. The provider’s retention policy still applies) | `POST {base}/responses` |
| Anthropic Messages | Claude models | `POST {base}/messages` |
| Google Gemini | Gemini models; all chat models accept images | `POST {base}/models/{model}:streamGenerateContent?alt=sse` |

PaddleOCR is not a chat model — it is added separately as a text recognition service strictly for OCR. Enter its full service URL (the Base URL rules below do not apply) along with an AI Studio access token; see [Model providers · PaddleOCR](docs/providers.md#paddleocr文字识别服务) (Chinese).

### Base URL rules

Enter the URL up to the version segment, omitting endpoint paths like `/chat/completions`. The resolved request URL previews live beneath the input.

- **No version segment**: Wisp appends `/v1` for OpenAI and Anthropic protocols, or `/v1beta` for Gemini;
- **Existing version segment** (`/v1`, `/v3`, `/v1beta`, etc.): Used as entered;
- **Skip the version prefix**: End the Base URL with `#`. Wisp still appends the endpoint path, but not the version segment.

| You enter | Final request |
| --- | --- |
| `https://api.openai.com` | `https://api.openai.com/v1/chat/completions` |
| `https://dashscope.aliyuncs.com/compatible-mode/v1` | `…/compatible-mode/v1/chat/completions` |
| `https://ark.cn-beijing.volces.com/api/v3` | `…/api/v3/chat/completions` |
| `https://api.anthropic.com` | `https://api.anthropic.com/v1/messages` |
| `https://generativelanguage.googleapis.com` | `…/v1beta/models/{model}:streamGenerateContent?alt=sse` |
| `http://localhost:11434` (Ollama) | `http://localhost:11434/v1/chat/completions` |
| `https://relay.example.com/openai#` | `https://relay.example.com/openai/chat/completions` |

### Where API keys are stored

On this computer, Wisp saves keys in the system credential store, not in configuration files, logs, or diagnostic exports:

- **macOS Keychain & Linux Secret Service**: Service name `wisp`, account set to the service ID;
- **Windows Credential Manager**: Under **Windows Credentials → Generic Credentials** as `<service ID>.wisp`.

After saving, the UI displays only a saved status (such as "Saved in Keychain") and never echoes the key back. The UI process cannot read keys; all requests are made directly by the background process. Deleting a provider deletes its key as well. PaddleOCR access tokens follow the exact same storage model.

If [multi-device sync](#multi-device-sync) is enabled with **API keys** selected, keys are encrypted locally and synced alongside your model providers, then written straight into each receiving device's OS credential store. Deleting a provider on one device removes that provider and its key on your other devices too.

## Default shortcuts

| Action | macOS | Windows | Linux |
| --- | --- | --- | --- |
| Translate selection | <kbd>⌥ D</kbd> | <kbd>Ctrl + Alt + D</kbd> | <kbd>Ctrl + Alt + D</kbd> |
| Type to translate | <kbd>⌥ ⇧ D</kbd> | <kbd>Ctrl + Alt + Shift + D</kbd> | <kbd>Ctrl + Alt + Shift + D</kbd> |
| Screenshot OCR | <kbd>⌥ S</kbd> | <kbd>Ctrl + Alt + S</kbd> | <kbd>Ctrl + Alt + S</kbd> |
| Screenshot translate | <kbd>⌥ ⇧ S</kbd> | <kbd>Ctrl + Alt + Shift + S</kbd> | <kbd>Ctrl + Alt + Shift + S</kbd> |
| Clipboard | <kbd>⌥ V</kbd> | <kbd>Ctrl + Alt + V</kbd> | <kbd>Ctrl + Alt + V</kbd> |

If a preferred shortcut is already taken by the OS or another app, Wisp automatically falls back to the alternative below and alerts you in its menu bar or tray menu. If both are taken, the shortcut stays unset until you record one in **Settings → Shortcuts**.

| Action | macOS alternative | Windows alternative | Linux alternative |
| --- | --- | --- | --- |
| Translate selection | <kbd>⌃ ⌥ D</kbd> | <kbd>Alt + Shift + D</kbd> | <kbd>Super + Alt + D</kbd> |
| Type to translate | <kbd>⌥ A</kbd> | <kbd>Ctrl + Alt + A</kbd> | <kbd>Ctrl + Alt + A</kbd> |
| Screenshot OCR | <kbd>⌃ ⌥ S</kbd> | <kbd>Alt + Shift + S</kbd> | <kbd>Super + Alt + S</kbd> |
| Screenshot translate | <kbd>⌃ ⌥ ⇧ S</kbd> | <kbd>Alt + Shift + T</kbd> | <kbd>Super + Alt + T</kbd> |
| Clipboard | <kbd>⇧ ⌘ V</kbd> | <kbd>Alt + Shift + V</kbd> | <kbd>Super + Alt + V</kbd> |

On macOS, enable **Settings → Shortcuts → Extra clipboard shortcut** to add <kbd>⌃ ⌘ V</kbd> alongside your usual shortcut. This option is off by default. Try it or open clipboard history from the menu bar when a password field is active or <kbd>⌥ V</kbd> types √.

**Common in-panel keys** (use <kbd>Ctrl</kbd> instead of <kbd>⌘</kbd> on Windows and Linux): <kbd>Esc</kbd> closes the panel, <kbd>⌘ C</kbd> copies, <kbd>⌘ R</kbd> regenerates, <kbd>⌘ P</kbd> pins a result into its own window (or opens the floating clipboard in Clipboard), <kbd>⌘ ⇧ E</kbd> toggles reading view (translation & OCR), <kbd>⌘ D</kbd> favorites a clipboard item, and <kbd>⌘ ,</kbd> opens Settings. See the full list in the [user guide](docs/user-guide.md#快捷键速查) (Chinese).

## Privacy

- **No telemetry**. Wisp has no accounts, built-in API keys, or relay servers.
- **When Wisp connects to the network**. Clipboard previews are generated locally. These features can make network requests:
  - **Model providers**: Wisp contacts the endpoint you configure when you test a connection, fetch models, or run a task. Depending on the task, a request may include selected or typed text, a screenshot, an image you chose from clipboard history, prompts, or relevant glossary entries. PaddleOCR receives the images you submit for recognition.
  - **Optional multi-device sync (off by default)**: Communicates only with your own WebDAV server;
  - **Update checks**: Queries GitHub; can be turned off in **Settings → General → Check for updates**;
  - **Manual offline model downloads**: Only when you click download — fetches models from ModelScope or Hugging Face and runtimes from GitHub. Offline models process content on this device. Your history sync settings still apply.

  With update checks and sync off, Wisp doesn’t poll in the background. Using a provider or downloading a model can still make network requests.

- **Local storage by default**: Clipboard history lives in a local SQLite database (`clipboard.db` and `blobs/` in the data directory; unencrypted, protected by your OS account and disk encryption). Wisp saves OCR screenshots on this device only if you enable **Recognition history**. Offline models are stored in `models/` in the data directory. When sync is enabled, selected categories are encrypted on your device before upload to your WebDAV storage — the server can’t read the contents, but can see file counts, sizes, modification times, and access metadata (see [Sync and privacy](docs/user-guide.md#同步与隐私), in Chinese).
- **Content-free logs and diagnostics**: Logs capture only metadata such as timings and status codes — never source text, translations, clipboard contents, screenshots, API keys, PaddleOCR access tokens, sync server addresses / accounts / passwords, or offline inference output. Bundles exported from **Settings → About → Diagnostics → Export diagnostics** apply the same redaction.

## Known limitations

**Platforms & signing**

- **Not Apple-notarized; unsigned on Windows**: macOS builds use a self-signed certificate, requiring manual approval on first launch and one permission re-grant if updating from 0.1.1 or earlier (see [Install · macOS](#macos)). Windows displays a SmartScreen warning on first run.
- **Windows test coverage**: Coverage is not yet as extensive as on macOS, so undiscovered compatibility issues may remain; please report them via [Feedback](#feedback).
- **Linux sessions & testing**: Full functionality requires an X11 session. Default GNOME on Ubuntu 25.10+ (including 26.04 LTS) and Fedora 43+ is Wayland-only, leaving most features unavailable (see [Install · Linux](#linux)). Linux builds are validated mainly through CI and automated tests, with limited testing on physical hardware.

**Shortcuts, text selection & clipboard**

- **macOS Secure Input** can temporarily make <kbd>⌥</kbd> plus a letter type its usual special character (such as ∂, ß, or √). After unlock, wake or an input source change, Wisp tries to register affected shortcuts again if Secure Input is off. Opening **Settings → Shortcuts** also retries registration. macOS and websites can still restrict shortcuts or pasting. If you use Option as Meta in Terminal or iTerm2, choose other shortcuts to keep combinations like `M-d` available.
- **Reading selections**: A few apps do not expose selected text over accessibility APIs; Wisp falls back to simulating a copy and restoring your clipboard afterward. On Windows, Wisp cannot read from or auto-paste into elevated (administrator) windows.
- **Clipboard boundaries**: Paste in sequence and the floating clipboard rely on global keys and window focus, so they do not work in Linux Wayland sessions (where the floating clipboard can only copy, not paste). Dragging out currently supports text, links, and rich text, not images or files yet. Paste in sequence can detect missed pastes only in a few cases (focus on a button, menu, or file list); it cannot tell when you click a web page's body text — use **Back one item** when that happens — and Linux X11 does not perform this check. Verification-code detection is intentionally conservative: messages without an explicit phrase like "verification code" and without an expiry or "don't share" hint are not flagged as codes.

**Models & sync**

- **Gemini API retirement risk**: The Gemini protocol targets `generateContent` / `streamGenerateContent`. Google is promoting its newer Interactions API; if the legacy endpoints are retired, the Gemini protocol will break. As a fallback, use Gemini's OpenAI-compatible endpoint: select OpenAI Chat Completions with Base URL `https://generativelanguage.googleapis.com/v1beta/openai`.
- **Offline model compatibility & cold loads**: Most thoroughly tested on macOS (Apple silicon); Windows and Linux testing remains limited. Systems with only integrated graphics are rated by CPU speed, a heuristic still needing real-hardware verification on Windows and Linux. If you encounter errors or empty output, disable **Settings → Offline models → Use GPU acceleration**. The first load of a model can take ten seconds or longer (with GPU acceleration enabled, Wisp prepares each model once in the background right after download).
- **Sync constraints**: Supports WebDAV only (HTTP Basic authentication; https required outside local network addresses). No background timed polling by default, so changes from other devices arrive only when you interact with Wisp. Experimental real-time sync polls periodically (WebDAV has no push), taking two to three seconds even at its fastest; some proxy-style or cloud-drive WebDAV services do not support it, and Windows / Linux testing is still limited. Clipboard file items and images over 10 MB are not synced. Sync passwords cannot be changed in place or recovered if lost — you must clear server data and reconnect (local data on each device stays intact).

**Resource usage**

- **Memory recycling**: For a few dozen seconds after closing the panel, the system WebView retains extra memory (on macOS, around 84 MiB with peaks near 90 MiB until the panel recycles roughly 45 seconds after hiding). Once recycled, it settles back to about 53–54 MiB (around 49 MiB if the panel was never opened). The main process uses roughly 13 MiB before the panel is ever opened and about 15 MiB afterward. Windows WebView2 typically uses more memory than macOS WebKit.

## Non-goals

Wisp focuses on doing three things well — screenshot OCR, selection translation, and clipboard history — while staying fast and lightweight. The following are deliberately out of scope, with no UI entry points:

- An app launcher or file search (Spotlight and Raycast already do this well);
- A plugin system or scripting engine;
- A general-purpose multi-turn AI chat window;
- Wisp accounts or relay servers — sync runs strictly over your own WebDAV storage with local encryption before upload;
- Built-in keys or proxy services — AI always runs on providers you configure or offline models you download;
- Models bundled in the installer or downloaded automatically — offline models are stored locally only when you click download;
- Voice input and text-to-speech (TTS);
- Mobile apps.

## Roadmap

Planned directions (not yet implemented, with no UI entry points):

- Broader Windows compatibility;
- More provider templates; improved GPU detection and compatibility for offline models on real Windows and Linux hardware;
- Deeper Linux testing, plus Wayland global shortcuts and screenshots via the GlobalShortcuts and Screenshot portals;
- macOS Developer ID signing and notarization, Windows code signing, and distribution via Homebrew Cask, winget, and the AUR;
- Clipboard database encryption, searching clipboard images by the text inside them, and dragging clipboard images and files straight into other apps.

Reading translations aloud (text-to-speech) remains under Non-goals above; whether it is ever added as a small feature will be evaluated separately.

## Development

Tech stack: Tauri 2 (Rust) + React 19 + Motion + Tailwind CSS 4. Requirements: Rust 1.96.1 (pinned in `rust-toolchain.toml`), Node ≥ 24.15 (or 22.x from 22.22.2), and pnpm ≥ 12.3.4 (activated automatically via `corepack enable`). Linux also requires WebKitGTK 4.1 and related system libraries (`bash scripts/ci/linux-deps.sh`).

```bash
pnpm install --frozen-lockfile
pnpm dev                          # run in development (WISP_FAKE_LLM=1 uses a built-in fake model, no key needed)
pnpm -C apps/desktop dev:mock     # front end with a browser mock only, for UI work
pnpm build:debug                  # build a debug installer (no updater private key needed)
cargo test --workspace && pnpm test
```

On macOS, privacy permissions and Keychain access are bound to the code signature. Because the default ad-hoc signature changes on every rebuild, earlier grants are invalidated each time. Run `scripts/dev-sign-macos.sh --init` once to create a development certificate, then launch with `scripts/dev-sign-macos.sh --dev` instead of `pnpm dev` so grants survive rebuilds (see [macOS development signing](docs/development.md#macos-开发签名) in the development guide).

- [Development guide](docs/development.md): environment setup, build and test commands, debugging, CI, and release workflow;
- [Architecture](docs/architecture.md): process and module layout, IPC, windows, platform layer, multi-device sync, data and config;
- [Contributing](CONTRIBUTING.md): issues, pull requests, code style, and commit conventions.

These documents and code comments are written in Simplified Chinese (identifiers are in English); issues, pull requests, and commit messages are welcome in either English or Chinese. [CONTRIBUTING.en.md](CONTRIBUTING.en.md) summarizes the contribution guidelines in English. For the full document index, see [docs/](docs/README.md).

## Project status

The current version is **v0.3.1** (2026-12-14, [release page](https://github.com/yzlltyyh/wisp/releases/tag/v0.3.1)).

- On macOS, Wisp retries Option shortcuts after wake, unlock or an input source change. If ⌥V types √, enable ⌃⌘V as an extra shortcut in Settings → Shortcuts.
- Missed a paste in a sequence? Step back from the target app, the regular clipboard panel, the menu bar or the system tray without opening the floating clipboard.
- Click anywhere on the Favorites header to expand or collapse it immediately. The clear history dialog shows whether favorites will be removed.
- Long translations no longer open partway down the page. You can select offline models directly when adding a service.

The previous release, **v0.3.0** (2026-11-07), introduced Reading view, the option to step back or skip an item while pasting in sequence, and experimental real-time sync (off by default).

All three core workflows — along with settings, onboarding, automatic updates, and diagnostics export — are ready for daily use (first release: 0.1.0 on 2026-10-13). macOS has the most thorough test coverage; Windows and Linux coverage is still expanding. See [CHANGELOG.md](CHANGELOG.md) for the full list of changes (Chinese, with an English summary for each version).

## Feedback

Report bugs or share suggestions in [GitHub Issues](https://github.com/yzlltyyh/wisp/issues/new/choose) using the bug report or feature request template, and include:

- **Versions**: Your Wisp version (**Settings → About**) and OS version (for example, macOS 15.5, Windows 11 24H2, or Ubuntu 24.04 on Xorg);
- **Reproduction details**: Steps you took, what you expected, and what actually happened — screenshots or a screen recording help a lot;
- **Diagnostics bundle**: Export a zip via **Settings → About → Diagnostics → Export diagnostics** and attach it. It includes redacted logs and settings, translation styles, version and system info, and selection-method statistics (see the [user guide](docs/user-guide.md#诊断导出与反馈) for the complete file list, in Chinese) — with no API keys, no sync server address, account, or passwords, and none of your source text, translations, or clipboard contents (you can unzip and inspect it before uploading). For deeper detail, temporarily set **Settings → General → Advanced → Log level** to **Debug** and reproduce the issue once more.

**Never post API keys in an issue, screenshot, or log** — the same applies to your sync app password and sync password. Blur keys, personal information, and clipboard contents in screenshots before uploading.

**Do not report security vulnerabilities in public issues.** Follow [SECURITY.md](SECURITY.md#english) to report them privately. To contribute, see [CONTRIBUTING.en.md](CONTRIBUTING.en.md).

## License

[MIT](LICENSE) © 2026 yzlltyyh

A wisp (/wɪsp/) is a thin curl of smoke or a faint glimmer of light — weightless, quick, and barely noticeable, which is exactly what this app aims to be.
