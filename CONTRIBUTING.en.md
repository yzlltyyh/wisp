# Contributing (English summary)

[简体中文](CONTRIBUTING.md) · English

Thanks for helping improve Wisp. This page summarizes the contribution guidelines in English. For the full guide, see [CONTRIBUTING.md](CONTRIBUTING.md); the [development guide](docs/development.md) and [architecture overview](docs/architecture.md) are in Simplified Chinese.

## Languages

- **Issues, PRs, and commits**: English or Chinese.
- **Code and doc comments**: Simplified Chinese, with English identifiers.
- **User-facing text**: always goes through i18n with both `zh-CN` and `en-US` strings.
- **README parity**: `README.md` and `README.en.md` stay in sync section by section; update both in the same pull request.

## Reporting problems

Open an issue using the templates at [GitHub Issues](https://github.com/yzlltyyh/wisp/issues/new/choose):

- **Bug report**:
  - Include the Wisp version (**Settings → About**), your OS and version (on Linux, add your desktop environment and whether you run X11 or Wayland), steps to reproduce, and expected vs. actual behavior.
  - Attach a **diagnostics bundle** whenever possible: go to **Settings → About → Diagnostics → Export diagnostics**. The exported zip contains only redacted logs and settings—no API keys, source text, translations, or clipboard contents.
- **Feature request**:
  - Focus on the problem and workflow you want to solve, not just a proposed UI.
  - Read [Non-goals](README.en.md#non-goals) first. Wisp stays focused on screenshot OCR, selection translation, and clipboard history.

**Privacy and security**:

- **Never post API keys** in issues, screenshots, or logs.
- **Do not report security issues in public**—follow [SECURITY.md](SECURITY.md) to report them privately.
- Everyone participating in this project is expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Submitting changes

1. **Discuss larger changes first**: for new features, behavior changes, or new dependencies, open an issue to align on the approach before writing code.
2. **Keep PRs focused**: fork the repo, branch off `main`, and limit each pull request to one change.
3. **Run all checks locally**: before pushing, run every command listed in [Tests and checks](docs/development.md#测试与检查):
   - Rust: `cargo fmt --all --check`, `cargo clippy --workspace --all-targets --locked -- -D warnings`, `cargo test --workspace --locked`
   - Front end and repo checks: `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, `pnpm i18n:check`, `pnpm check:contract`, `pnpm check:size`, `node scripts/bump.mjs --check`
   - Area-specific checks as needed (for example, `pnpm run licenses` after dependency changes, or `pnpm check:cross` on macOS when touching Windows or Linux code)
4. **Describe your PR clearly**: fill out the template with what changed, why, and how you tested it. For UI changes, attach before/after screenshots and list the platforms you verified.
5. **CI and review**: the `lint` and `test` CI workflows must pass before a maintainer reviews and merges your PR.

If your change affects user-visible behavior, update the docs in the same pull request: [README](README.md), [README.en.md](README.en.md), the [user guide](docs/user-guide.md), and the [providers guide](docs/providers.md).

## Code conventions (short version)

- **Comments explain *why***: document trade-offs, platform quirks, and non-obvious constraints instead of restating what the code does.
- **Keep OS-specific code in the platform layer**: `#[cfg(target_os)]` is allowed only in `crates/wisp-platform`, `crates/wisp-capture`, `apps/desktop/src-tauri/src/windows/native/`, and plugin registration in `lib.rs`. Everything else calls platform capabilities through traits.
- **Privacy in logs**: log metadata only (timings, status codes, model names). Never log source text, translations, clipboard contents (including detected items and transform results), screenshots, API keys, header values, URL query parameters, or the sync server's address, account, or password.
- **Dependencies**: justify any new dependency and pin an exact version. After updating a lockfile, run `pnpm run licenses` and commit the regenerated third-party license list.
- **Rust**:
  - `crates/*` must not depend on Tauri, and may only depend laterally on `wisp-types` and `wisp-text` (the `eval` feature of `wisp-prompts` is the sole exception).
  - `wisp-text` has no non-dev crate dependencies and contains only deterministic plain-text rules. `pnpm check:contract` enforces both boundaries.
  - Shared IPC types live in `crates/wisp-types`, mirrored in `apps/desktop/src/shared/ipc/types.ts`; regenerate golden fixtures with `node scripts/gen-fixtures.mjs` whenever they change.
  - Every `unsafe` block requires a `// SAFETY:` comment.
- **Front end**:
  - Use TypeScript strict mode.
  - Import `@tauri-apps/*` only inside `apps/desktop/src/shared/ipc/`.
  - Use motion tokens for animation durations and easings, and design tokens for colors.
  - Ensure all interactive components are keyboard-accessible.

## Commit messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```text
<type>(<scope>): <description>
```

Allowed types: `feat`, `fix`, `perf`, `refactor`, `revert`, `docs`, `test`, `ci`, `build`, `chore`, `style`. Commits using `feat`, `fix`, `perf`, `refactor`, and `revert` feed into the changelog draft, so write their descriptions from a user's perspective.

## Tests

- Add tests for new features, and include a regression test for every bug fix.
- **Rust**: put unit tests in `#[cfg(test)]` modules and integration tests in each crate's `tests/`. Mark tests that require OS permissions or a real GUI with `#[ignore = "reason"]`.
- **Front end**: place Vitest unit tests in `__tests__/` beside the source files. For interactions jsdom cannot simulate, add Playwright tests in `__e2e__/` beside the source files (`pnpm -C apps/desktop exec playwright test` runs the full suite).

## License

Contributions are licensed under the [MIT License](LICENSE).
