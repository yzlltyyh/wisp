import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 900, height: 680 } })

for (const lang of ['zh-CN', 'en-US']) {
  test(`macOS 安全输入提示与备用快捷键可用，切换后原快捷键不变 · ${lang}`, async ({ page }) => {
    await page.goto(`/settings.html?scenario=settings.hotkeys&os=macos&lang=${lang}&hud=0`)
    const advice = page.getByTestId('hotkeys-advice')
    await expect(advice).toContainText(lang === 'zh-CN' ? '安全输入' : 'Secure Input')
    const main = page.getByTestId('hotkey-clipboard-recorder')
    const field = page.getByTestId('hotkeys-clipboard-extra')
    const toggle = page.getByTestId('hotkeys-clipboard-extra-switch')
    await expect(main).toHaveText(/⌥\s*V/)
    await expect(field).toContainText(/⌃\s*⌘\s*V/)
    await expect(toggle).not.toBeChecked()
    await toggle.click()
    await expect(toggle).toBeChecked()
    await expect(main).toHaveText(/⌥\s*V/)
    await expect(field).not.toContainText(/未生效|unavailable/)
    expect(await field.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    await toggle.click()
    await expect(toggle).not.toBeChecked()
  })
}
