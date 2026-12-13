# 安全策略 / Security Policy

简体中文 · [English](#english)

## 支持的版本

只有最新发布的版本会收到安全修复。报告前，请先升级到[最新版本](https://github.com/yzlltyyh/wisp/releases/latest)，确认问题依然存在。

## 报告漏洞

**请勿在公开的 issue、讨论或 PR 中报告安全问题。**

请按以下步骤通过 GitHub Security Advisories 私下提交：

1. 打开仓库的 [Security](https://github.com/yzlltyyh/wisp/security) 页面，点击「Report a vulnerability」（或直接进入[新建安全报告](https://github.com/yzlltyyh/wisp/security/advisories/new)）。
2. 在报告中提供以下信息：
   - 受影响的版本与平台；
   - 问题描述与可能造成的影响；
   - 复现步骤或概念验证（如有）；
   - 建议的修复方案（可选）。

如果页面上没有「Report a vulnerability」按钮，请新建一个仅写明「有安全问题需要私下报告」、**不包含任何细节**的 issue，维护者会与你约定私下联系方式。

**隐私提醒**：提交时请勿附上真实的 API Key、WebDAV 密码、同步密码、个人数据或剪贴板内容。如需提供日志，请通过「设置 → 关于 → 诊断信息 → 导出诊断包」导出，其中内容已自动脱敏。

## 处理流程

- 维护者会尽快确认收到报告，评估后告知是否认定为漏洞以及预计的处理方式；
- 修复以新版本发布，Release 说明中会注明安全修复；
- 修复发布之前请不要公开细节。修复发布后，如你愿意，会在安全公告中致谢。

## 范围

属于本策略范围的：

- Wisp 应用本身（`apps/desktop`、`crates/*`）：例如 API Key 泄露到界面进程、日志或诊断包，界面进程获得超出设计的权限，剪贴板隐私规则被绕过，更新包的签名校验被绕过；
- 离线模型：例如下载的模型或推理组件没有通过钉死的 SHA-256 校验也被加载，或者本机的其他程序能访问 Wisp 启动的推理进程（只监听回环地址、每次启动随机生成 API Key 的 llama-server，经管道通信的 ONNX Runtime 工作进程）；
- 多设备同步：例如服务器或网络上的人不知道同步密码也能读取同步内容，或者改动、调换服务器上的文件而不被发现；WebDAV 密码或同步密钥泄露到界面进程、日志、错误信息或诊断包，或者被发往用户填写的服务器以外的地址；服务器地址、账号、设备名或同步内容出现在日志与诊断包里；
- 发布流程（`.github/workflows/`、`scripts/release/`）中可能导致发布产物被篡改的问题。

不属于范围的：你自己配置的模型服务的行为、第三方中转服务的安全性、你选择的 WebDAV 服务器自身的行为（可用性、回收站与历史版本、它能看到的文件数量、大小与时间等元数据）、对弱同步密码的离线猜测、需要攻击者已经完全控制本机账户才能实现的攻击，以及 README 与使用说明中已经说明的限制（例如 macOS 版没有经过 Apple 公证、剪贴板数据库没有加密）。

---

## English

### Supported versions

Only the latest release receives security fixes. Before reporting an issue, please update to the [latest version](https://github.com/yzlltyyh/wisp/releases/latest) and verify that it still occurs.

### Reporting a vulnerability

**Do not report security issues in public issues, discussions, or pull requests.**

Report vulnerabilities privately through GitHub Security Advisories:

1. Open the repository's [Security](https://github.com/yzlltyyh/wisp/security) tab and click **Report a vulnerability** (or go directly to [new advisory](https://github.com/yzlltyyh/wisp/security/advisories/new)).
2. Include as much of the following as you can:
   - the affected version and platform;
   - a description of the issue and its potential impact;
   - steps to reproduce or a proof of concept, if available;
   - a suggested fix (optional).

If the **Report a vulnerability** button is unavailable, open a public issue stating only that you need to report a security issue privately—**with no details**—and the maintainer will arrange a private channel.

**Privacy note**: never attach real API keys, WebDAV passwords, sync passwords, personal data, or clipboard contents. If logs are needed, use **Settings → About → Diagnostics → Export diagnostics**—the exported bundle is already redacted.

### What to expect

- The maintainer will acknowledge your report as soon as possible and, after assessing it, let you know whether it is accepted as a vulnerability and how it will be handled.
- Fixes ship in a new release, and the release notes call out security fixes.
- Please keep the details private until a fix is released. With your permission, you will be credited in the advisory.

### Scope

In scope:

- the Wisp application itself (`apps/desktop`, `crates/*`) — for example, API keys leaking into the UI process, logs, or diagnostics; the UI process gaining more privileges than intended; bypassing the clipboard privacy rules; or bypassing update signature verification;
- offline models — for example, a downloaded model or inference component being loaded without passing its pinned SHA-256 check, or other programs on the same computer being able to use the inference processes Wisp starts (llama-server, which listens only on the loopback address with an API key generated at each start, and the ONNX Runtime worker, which communicates over pipes);
- multi-device sync — for example, someone on the server or the network reading synced content without the sync password, or modifying or swapping files on the server without being detected; WebDAV passwords or sync keys leaking into the UI process, logs, error messages, or diagnostics, or being sent anywhere other than the server you entered; or the server address, account, device names, or synced content appearing in logs or diagnostics;
- issues in the release pipeline (`.github/workflows/`, `scripts/release/`) that could allow release artifacts to be tampered with.

Out of scope: the behavior of model services you configure yourself, the security of third-party relay services, the behavior of the WebDAV server you choose (its availability, its trash and version history, and the metadata it can see, such as the number, sizes, and times of files), offline guessing of a weak sync password, attacks that require full control of the local user account, and limitations already documented in the README and the user guide (for example, the macOS build is not notarized and the clipboard database is not encrypted).
