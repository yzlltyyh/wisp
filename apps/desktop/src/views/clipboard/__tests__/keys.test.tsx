/**
 * 剪贴板键位表逐键测试：
 * ↑↓、⌘↑/↓、PageUp/Down、↩ / ⇧↩ / ⌘↩、⌘1–9 / 纯文本 ⌥⌘1–9（Windows / Linux Ctrl+Shift+1–9）、⌘P、⌫（搜索为空时；置顶项二次确认）/ ⌘⌫、Space（搜索为空
 * 或浏览意图下）/ ⇧Space / ⌘Y（仅 macOS）、Tab / ⇧Tab、⌘F、Esc（先清空再交给外壳关闭）；Windows / Linux 上 ⌘→Ctrl、⌫→Delete；
 * 搜索框有字时 ⌫ 是退格，正在输入时 Space 是空格（↑↓ / 指针移过条目之后是预览，编辑搜索词回到输入；输入法把 Space
 * 报成 229 时由 beforeinput 兜底）；Tab 不会移走焦点；输入法组合中不触发。
 */
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { setTransport } from '../../../shared/ipc'
import { t } from '../../../shared/i18n/i18n'
import { formatHotkey } from '../../../shared/keys/formatHotkey'
import { ClipboardView } from '../ClipboardView'
import {
  armPointer,
  fakeIpc,
  idleTransport,
  key,
  meta,
  payload,
  renderIn,
  restorePlatform,
  sample,
  setPlatform,
  viewProps,
  type FakeIpc,
} from './helpers'

let ipc: FakeIpc

function mount(items = sample(), extra = {}) {
  const props = viewProps<'clipboard'>(payload(items, extra))
  renderIn(<ClipboardView {...props} />)
  return props
}

const search = () => screen.getByTestId('clip-search') as HTMLInputElement
/** 过滤 Chip 上当前显示的类型名（所有类型名叠在同一格里，只有当前的可见） */
const filterLabel = () =>
  screen.getByTestId('clip-filter').querySelector('[data-on]')?.textContent ?? ''
const selected = () => search().getAttribute('aria-activedescendant')
const rowId = (id: number) => `clip-row-${id}`
const row = (id: number) => document.getElementById(rowId(id)) as HTMLElement
const view = () => screen.getByTestId('view-clipboard')
/** 输入搜索词并等检索结果平铺（第一条命中被选中） */
async function typeQuery(q: string) {
  fireEvent.change(search(), { target: { value: q } })
  await waitFor(() => expect(document.querySelector('.clip-group')).toBeNull())
}

beforeEach(() => {
  ipc = fakeIpc()
  ipc.results.clipboard_paste = { type: 'pasted' }
  ipc.results.clipboard_pin = ({ id, pinned }: { id: number; pinned: boolean }) =>
    meta(id, { ...sample().find((m) => m.id === id), pinned })
  ipc.results.clipboard_recent = ({ filter }: { filter: string }) => ({
    items: [],
    pinned_count: 0,
    next_offset: null,
    query: null,
    filter,
  })
  ipc.results.clipboard_search = ({ query, filter }: { query: string; filter: string }) => ({
    items: sample()
      .filter((m) => m.preview.includes(query))
      .map((item) => ({ item, highlights: [] })),
    pinned_count: 0,
    next_offset: null,
    query,
    filter,
  })
  setPlatform('macos')
})

afterEach(() => {
  restorePlatform()
  setTransport(idleTransport())
})

describe('移动（↑↓ / ⌘↑↓ / PageUp / PageDown）', () => {
  it('↓ / ↑ 移动选中项并跳过分组标题；按住连续移动', () => {
    mount()
    expect(selected()).toBe(rowId(1))
    key('ArrowDown')
    expect(selected()).toBe(rowId(2))
    // 2 → 3 中间隔着「今天」标题
    key('ArrowDown', { repeat: true })
    expect(selected()).toBe(rowId(3))
    key('ArrowUp')
    expect(selected()).toBe(rowId(2))
    key('ArrowUp')
    key('ArrowUp')
    expect(selected()).toBe(rowId(1))
  })

  it('⌘↓ 跳到最后一条，⌘↑ 回到第一条', () => {
    mount()
    key('ArrowDown', { meta: true })
    expect(selected()).toBe(rowId(8))
    key('ArrowUp', { meta: true })
    expect(selected()).toBe(rowId(1))
  })

  it('PageDown / PageUp 按一屏移动', () => {
    mount()
    key('PageDown')
    expect(selected()).toBe(rowId(8))
    key('PageUp')
    expect(selected()).toBe(rowId(1))
  })
})

describe('粘贴（↩ / ⇧↩ / ⌘↩ / ⌘1–9 / ⌥⌘1–9）', () => {
  it('↩ 粘贴、⇧↩ 纯文本、⌘↩ 仅复制（作用于选中项）', async () => {
    mount()
    key('ArrowDown')
    key('Enter')
    await waitFor(() => expect(ipc.called('clipboard_paste')).toHaveLength(1))
    key('Enter', { shift: true })
    await waitFor(() => expect(ipc.called('clipboard_paste')).toHaveLength(2))
    key('Enter', { meta: true })
    await waitFor(() => expect(ipc.called('clipboard_paste')).toHaveLength(3))
    expect(ipc.called('clipboard_paste')).toEqual([
      { id: 2, mode: 'normal' },
      { id: 2, mode: 'plain' },
      { id: 2, mode: 'copy_only' },
    ])
  })

  it('⌘n 按当前可见顺序（含置顶区）粘贴第 n 条；macOS 的纯文本是 ⌥⌘n（⌘⇧3–5 是系统截屏键）', async () => {
    mount()
    key('Digit3', { meta: true })
    await waitFor(() => expect(ipc.called('clipboard_paste')).toHaveLength(1))
    // ⌘⇧n 在 macOS 上不再绑定
    key('Digit2', { meta: true, shift: true, key: '@' })
    key('Digit2', { meta: true, alt: true, key: '™' })
    await waitFor(() => expect(ipc.called('clipboard_paste')).toHaveLength(2))
    expect(ipc.called('clipboard_paste')).toEqual([
      { id: 3, mode: 'normal' },
      { id: 2, mode: 'plain' },
    ])
    // 超出条目数的数字什么都不做
    key('Digit9', { meta: true })
    expect(ipc.called('clipboard_paste')).toHaveLength(2)
  })

  it('⌘n 的计数受过滤与搜索影响', async () => {
    mount()
    fireEvent.change(search(), { target: { value: 'ta' } })
    // beta / delta
    await waitFor(() => expect(screen.getAllByTestId('clip-row')).toHaveLength(2))
    key('Digit2', { meta: true })
    await waitFor(() => expect(ipc.called('clipboard_paste')).toEqual([{ id: 7, mode: 'normal' }]))
  })

  it('按住 ↩ 的重复事件不会重复粘贴；输入法组合中的 ↩ 不触发', async () => {
    mount()
    key('Enter', { repeat: true })
    key('Enter', { composing: true })
    await act(async () => {})
    expect(ipc.called('clipboard_paste')).toHaveLength(0)
  })
})

describe('收藏与删除（⌘D / ⌫ / ⌘⌫）', () => {
  it('⌘D 收藏 / 取消收藏', async () => {
    mount()
    key('ArrowDown', { meta: true })
    key('KeyD', { meta: true })
    await waitFor(() => expect(ipc.called('clipboard_pin')).toEqual([{ id: 8, pinned: true }]))
    // 乐观更新：条目进入置顶区，选中项跟随
    expect(selected()).toBe(rowId(8))
  })

  it('搜索框为空时 ⌫ 删除普通条目', async () => {
    mount()
    key('ArrowDown', { meta: true })
    key('Backspace')
    await waitFor(() => expect(ipc.called('clipboard_delete')).toEqual([{ id: 8, force: false }]))
    expect(screen.queryByTestId(rowId(8))).toBeNull()
    expect(selected()).toBe(rowId(7))
  })

  it('置顶项：第一次 ⌫ 只弹出行内确认，再按一次才删除', async () => {
    mount()
    key('Backspace')
    expect(ipc.called('clipboard_delete')).toHaveLength(0)
    expect(screen.getByTestId('clip-confirm-delete')).toBeTruthy()
    key('Backspace')
    await waitFor(() => expect(ipc.called('clipboard_delete')).toEqual([{ id: 1, force: true }]))
  })

  it('⌘⌫ 直接删除（置顶项也不确认；搜索框有字时同样生效）', async () => {
    mount()
    fireEvent.change(search(), { target: { value: 'x' } })
    key('Backspace', { meta: true })
    await waitFor(() => expect(ipc.called('clipboard_delete')).toEqual([{ id: 1, force: true }]))
  })

  it('搜索框有字时 ⌫ 是退格（不拦截、不删除）', () => {
    mount()
    fireEvent.change(search(), { target: { value: 'abc' } })
    const ev = key('Backspace')
    expect(ev.defaultPrevented).toBe(false)
    expect(ipc.called('clipboard_delete')).toHaveLength(0)
  })
})

describe('预览（Space / ⇧Space）', () => {
  it('搜索框为空时 Space 打开 / 关闭全文预览', async () => {
    ipc.results.clipboard_get = ({ id }: { id: number }) => ({
      meta: sample().find((m) => m.id === id),
      text: 'full text',
      has_html: false,
      has_rtf: false,
      image_url: null,
      files: null,
    })
    mount()
    key('Space')
    expect(await screen.findByTestId('clip-preview')).toBeTruthy()
    key('Space')
    await waitFor(() => expect(screen.queryByTestId('clip-preview')).toBeNull())
  })

  it('搜索框有字时 Space 是空格，⇧Space 打开预览', async () => {
    mount()
    fireEvent.change(search(), { target: { value: 'a' } })
    const ev = key('Space')
    expect(ev.defaultPrevented).toBe(false)
    expect(screen.queryByTestId('clip-preview')).toBeNull()
    key('Space', { shift: true })
    expect(await screen.findByTestId('clip-preview')).toBeTruthy()
  })

  it('搜索框有字：↓ 之后 Space 打开预览（浏览意图）；再输入字母回到输入，Space 又是空格', async () => {
    mount()
    await typeQuery('a')
    expect(key('Space').defaultPrevented).toBe(false)
    key('ArrowDown')
    expect(selected()).toBe(rowId(4))
    expect(key('Space').defaultPrevented).toBe(true)
    expect(await screen.findByTestId('clip-preview')).toBeTruthy()
    // 预览里 ↑↓ 换条目保持浏览意图，Space 关闭
    key('ArrowDown')
    key('Space')
    await waitFor(() => expect(screen.queryByTestId('clip-preview')).toBeNull())
    expect(key('Space').defaultPrevented).toBe(true)
    await waitFor(() => expect(screen.queryByTestId('clip-preview')).not.toBeNull())
    key('Escape')
    await waitFor(() => expect(screen.queryByTestId('clip-preview')).toBeNull())
    fireEvent.change(search(), { target: { value: 'al' } })
    expect(key('Space').defaultPrevented).toBe(false)
    expect(screen.queryByTestId('clip-preview')).toBeNull()
  })

  it('⌘↓ / ⇧↓ 同样进入浏览意图；在搜索框里按 ← / → / Home / End、在搜索框上按下指针回到输入', async () => {
    mount()
    search().focus()
    await typeQuery('a')
    for (const leave of ['ArrowLeft', 'ArrowRight', 'Home', 'End', 'pointer'] as const) {
      key('ArrowDown', { meta: true })
      expect(view().hasAttribute('data-browse'), leave).toBe(true)
      if (leave === 'pointer') fireEvent.pointerDown(search())
      else key(leave)
      expect(view().hasAttribute('data-browse'), leave).toBe(false)
      expect(key('Space').defaultPrevented, leave).toBe(false)
    }
    key('ArrowDown', { shift: true })
    expect(key('Space').defaultPrevented).toBe(true)
  })

  it('指针真的跨过行边界、并且自上次编辑以来移动了 ≥ 24 px 之后，Space 预览指针下的那一行', async () => {
    mount()
    await typeQuery('a')
    armPointer()
    // 检索结果平铺：3 在 4–48、4 在 48–92、6 在 92–136、7 在 136–180（jsdom 没有布局：clientY 就是内容坐标）
    fireEvent.pointerMove(row(4), { clientX: 40, clientY: 70, pointerType: 'mouse' })
    expect(selected()).toBe(rowId(4))
    expect(key('Space').defaultPrevented).toBe(true)
    expect(await screen.findByTestId('clip-preview')).toBeTruthy()
  })

  it('在操作菜单里移动指针不算浏览意图（菜单不是列表的行）：Esc 关掉菜单之后接着打字，Space 仍是空格', async () => {
    mount()
    await typeQuery('a')
    armPointer()
    key('KeyK', { meta: true })
    const menu = await screen.findByTestId('clip-context-menu')
    const items = within(menu).getAllByRole('menuitem')
    // 从「粘贴」往下移过几项：竖直移动 ≥ 24 px，按 y 换算会跨过列表里 4 / 6 的行边界（92）
    fireEvent.pointerMove(items[0] as HTMLElement, {
      clientX: 40,
      clientY: 70,
      pointerType: 'mouse',
    })
    fireEvent.pointerMove(items[1] as HTMLElement, {
      clientX: 40,
      clientY: 98,
      pointerType: 'mouse',
    })
    fireEvent.pointerMove(items[2] as HTMLElement, {
      clientX: 40,
      clientY: 126,
      pointerType: 'mouse',
    })
    key('Escape')
    await waitFor(() => expect(screen.queryByTestId('clip-context-menu')).toBeNull())
    expect(view().hasAttribute('data-browse')).toBe(false)
    expect(key('Space').defaultPrevented).toBe(false)
    expect(screen.queryByTestId('clip-preview')).toBeNull()
    // 之后指针在列表上真的跨行移动：照常进入浏览意图
    fireEvent.pointerMove(row(4), { clientX: 40, clientY: 60, pointerType: 'mouse' })
    expect(key('Space').defaultPrevented).toBe(true)
  })

  it('检索结果更新之后指针 1 px 的抖动（哪怕换到了别的行上、跨过了行边界）不进入浏览意图', async () => {
    mount()
    armPointer()
    // 打字之前指针停在列表上（分组列表里 7 在 372–416）
    fireEvent.pointerMove(row(7), { clientX: 40, clientY: 400, pointerType: 'mouse' })
    await typeQuery('a')
    // 结果平铺之后指针下面换成了别的行：1 px 的抖动只是悬停换了选中项
    fireEvent.pointerMove(row(4), { clientX: 40, clientY: 401, pointerType: 'mouse' })
    expect(key('Space').defaultPrevented).toBe(false)
    // 恰好压在行边界上（6 / 7 之间的 136）：跨过了边界，但累计移动不到 24 px
    fireEvent.pointerMove(row(6), { clientX: 40, clientY: 135, pointerType: 'mouse' })
    fireEvent.change(search(), { target: { value: 'al' } })
    fireEvent.change(search(), { target: { value: 'a' } })
    await waitFor(() => expect(document.getElementById(rowId(7))).not.toBeNull())
    fireEvent.pointerMove(row(7), { clientX: 40, clientY: 137, pointerType: 'mouse' })
    expect(key('Space').defaultPrevented).toBe(false)
    // 真的移动过去：进入浏览意图
    fireEvent.pointerMove(row(4), { clientX: 40, clientY: 60, pointerType: 'mouse' })
    expect(key('Space').defaultPrevented).toBe(true)
  })

  it('输入法兜底：浏览意图下搜索框收到 insertText 的空格（半角 / 全角）时取消并切换预览；组字中、输入中不拦', async () => {
    mount()
    await typeQuery('a')
    key('ArrowDown')
    const space = (data: string, isComposing = false) => {
      const ev = new InputEvent('beforeinput', {
        inputType: 'insertText',
        data,
        isComposing,
        bubbles: true,
        cancelable: true,
      })
      act(() => {
        search().dispatchEvent(ev)
      })
      return ev
    }
    expect(space(' ').defaultPrevented).toBe(true)
    expect(await screen.findByTestId('clip-preview')).toBeTruthy()
    expect(space('　').defaultPrevented).toBe(true)
    await waitFor(() => expect(screen.queryByTestId('clip-preview')).toBeNull())
    // 输入法组字中的空格（选候选词）不拦
    expect(space(' ', true).defaultPrevented).toBe(false)
    // 回到输入之后不拦：空格照常进入搜索框
    fireEvent.change(search(), { target: { value: 'al' } })
    expect(space(' ').defaultPrevented).toBe(false)
    expect(screen.queryByTestId('clip-preview')).toBeNull()
  })

  it('输入法兜底与键位层一致：预览打开时输入法的空格关闭预览（正在输入搜索词也是），清空确认里切换「保留收藏」', async () => {
    ipc.results.clipboard_clear = 0
    mount()
    await typeQuery('a')
    const space = () => {
      const ev = new InputEvent('beforeinput', {
        inputType: 'insertText',
        data: ' ',
        bubbles: true,
        cancelable: true,
      })
      act(() => {
        search().dispatchEvent(ev)
      })
      return ev
    }
    // 一边输入一边用 ⇧Space 打开预览：浏览意图没有打开，但预览层里 Space 总是关闭预览
    key('Space', { shift: true })
    expect(await screen.findByTestId('clip-preview')).toBeTruthy()
    expect(space().defaultPrevented).toBe(true)
    await waitFor(() => expect(screen.queryByTestId('clip-preview')).toBeNull())
    // 清空确认是模态的：Space 在那里是「保留收藏」，不打进确认条后面的搜索框，也不切换预览
    act(() => screen.getByTestId('clip-more').click())
    act(() => screen.getByTestId('clip-more-menu-item-clear').click())
    expect(await screen.findByTestId('clip-confirm-clear')).toBeTruthy()
    const keep = () => screen.getByTestId('clip-keep-pinned') as HTMLInputElement
    expect(keep().checked).toBe(true)
    expect(space().defaultPrevented).toBe(true)
    expect(keep().checked).toBe(false)
    expect(screen.getByTestId('view-clipboard').hasAttribute('data-preview')).toBe(false)
    expect(search().value).toBe('a')
  })

  it('浏览意图下输入法的 Space（isComposing / keyCode 229）不打开预览', async () => {
    mount()
    await typeQuery('a')
    key('ArrowDown')
    expect(key('Space', { composing: true }).defaultPrevented).toBe(false)
    const ev = new KeyboardEvent('keydown', {
      key: ' ',
      code: 'Space',
      bubbles: true,
      cancelable: true,
    })
    Object.defineProperty(ev, 'keyCode', { value: 229 })
    act(() => {
      search().dispatchEvent(ev)
    })
    expect(ev.defaultPrevented).toBe(false)
    expect(screen.queryByTestId('clip-preview')).toBeNull()
  })

  it('搜索框里只有空白时 Space 仍是预览；空 ↔ 空白之间切换不把光标拉回第一条', async () => {
    mount()
    key('ArrowDown')
    key('ArrowDown')
    expect(selected()).toBe(rowId(3))
    fireEvent.change(search(), { target: { value: ' ' } })
    expect(selected()).toBe(rowId(3))
    fireEvent.change(search(), { target: { value: '' } })
    expect(selected()).toBe(rowId(3))
    fireEvent.change(search(), { target: { value: '  ' } })
    expect(key('Space').defaultPrevented).toBe(true)
    expect(await screen.findByTestId('clip-preview')).toBeTruthy()
    expect(selected()).toBe(rowId(3))
  })

  it('macOS：⌘Y 任何时候都切换预览（搜索框有字时同样）', async () => {
    mount()
    await typeQuery('a')
    expect(key('KeyY', { meta: true }).defaultPrevented).toBe(true)
    expect(await screen.findByTestId('clip-preview')).toBeTruthy()
    key('KeyY', { meta: true })
    await waitFor(() => expect(screen.queryByTestId('clip-preview')).toBeNull())
  })

  it('Windows：Ctrl+Y 不拦截（那是重做）', () => {
    setPlatform('windows')
    mount()
    expect(key('KeyY', { ctrl: true }).defaultPrevented).toBe(false)
    expect(screen.queryByTestId('clip-preview')).toBeNull()
  })

  it('提示条与根节点随 Space 的含义切换：输入中显示 ⇧Space，↓ 之后显示 Space 并隐藏插入点', async () => {
    mount()
    const shown = () =>
      document.querySelector('[data-hint="preview"] [data-on]')?.textContent ?? null
    expect(shown()).toBe(formatHotkey('Space', 'macos'))
    await typeQuery('a')
    expect(shown()).toBe(formatHotkey('Shift+Space', 'macos'))
    expect(view().hasAttribute('data-browse')).toBe(false)
    key('ArrowDown')
    expect(shown()).toBe(formatHotkey('Space', 'macos'))
    expect(view().hasAttribute('data-browse')).toBe(true)
  })
})

describe('过滤（Tab / ⇧Tab / ⌘F）', () => {
  it('Tab / ⇧Tab 循环切换类型，焦点不会移走', () => {
    mount()
    search().focus()
    const ev = key('Tab')
    expect(ev.defaultPrevented).toBe(true)
    // 全部 → 收藏 → 文本 …（收藏紧跟在「全部」后面）
    expect(filterLabel()).toBe(t('clipboard.filter.favorite'))
    expect(document.activeElement).toBe(search())
    key('Tab')
    expect(filterLabel()).toBe(t('clipboard.filter.text'))
    key('Tab', { shift: true })
    key('Tab', { shift: true })
    key('Tab', { shift: true })
    expect(filterLabel()).toBe(t('clipboard.filter.color'))
  })

  it('⌘F 打开类型过滤菜单（勾选当前项）', async () => {
    mount()
    key('KeyF', { meta: true })
    const menu = await screen.findByTestId('clip-filter-menu')
    expect(menu.getAttribute('role')).toBe('menu')
    expect(menu.querySelector('[aria-checked="true"]')?.textContent).toContain(
      t('clipboard.filter.all'),
    )
  })
})

describe('Esc', () => {
  it('先清空搜索，再交给外壳关闭面板', () => {
    mount()
    fireEvent.change(search(), { target: { value: 'abc' } })
    const first = key('Escape')
    expect(first.defaultPrevented).toBe(true)
    expect(search().value).toBe('')
    const second = key('Escape')
    // 视图层没有处理：路由继续交给外壳的全局层（这里没有外壳，事件保持未处理）
    expect(second.defaultPrevented).toBe(false)
  })

  it('删除确认打开时先取消确认', () => {
    mount()
    key('Backspace')
    expect(screen.getByTestId('clip-confirm-delete')).toBeTruthy()
    const ev = key('Escape')
    expect(ev.defaultPrevented).toBe(true)
  })
})

describe('Windows / Linux：⌘ → Ctrl、⌫ → Delete', () => {
  it('Delete 删除、Ctrl+Delete 强制删除；Backspace 不删除；Ctrl+1 粘贴', async () => {
    setPlatform('windows')
    mount()
    key('ArrowDown', { ctrl: true })
    key('Backspace')
    expect(ipc.called('clipboard_delete')).toHaveLength(0)
    key('Delete')
    await waitFor(() => expect(ipc.called('clipboard_delete')).toEqual([{ id: 8, force: false }]))
    key('Delete', { ctrl: true })
    await waitFor(() => expect(ipc.called('clipboard_delete')).toHaveLength(2))
    // force 只对置顶项有意义（Rust 要求置顶项带 force）；普通条目直接删除
    expect(ipc.called('clipboard_delete')[1]).toEqual({ id: 7, force: false })
    key('Digit1', { ctrl: true })
    await waitFor(() => expect(ipc.called('clipboard_paste')).toEqual([{ id: 1, mode: 'normal' }]))
    // macOS 的 ⌘ 在 Windows 上不是修饰键
    key('Digit2', { meta: true })
    expect(ipc.called('clipboard_paste')).toHaveLength(1)
    // 纯文本快速粘贴在 Windows / Linux 仍是 Ctrl+Shift+n（没有截屏键冲突）
    key('Digit2', { ctrl: true, shift: true, key: '@' })
    await waitFor(() => expect(ipc.called('clipboard_paste')).toHaveLength(2))
    expect(ipc.called('clipboard_paste')[1]).toEqual({ id: 2, mode: 'plain' })
  })
})

describe('按住不放（按键重复）', () => {
  it('按住 Space：只打开一次预览（不会开了又关），重复事件被拦下、不会把空格打进搜索框', async () => {
    ipc.results.clipboard_get = () => null
    const { preloadPreview } = await import('../previewModule')
    await preloadPreview()
    mount()
    search().focus()
    key('Space')
    expect(view().hasAttribute('data-preview')).toBe(true)
    for (let i = 0; i < 5; i++) {
      const ev = key('Space', { repeat: true })
      expect(ev.defaultPrevented).toBe(true)
    }
    expect(view().hasAttribute('data-preview')).toBe(true)
    expect(search().value).toBe('')
    // 松开再按一次：关闭；之后搜索框为空时 ⌫ / Space 仍是视图快捷键
    key('Space')
    expect(view().hasAttribute('data-preview')).toBe(false)
    expect(search().value).toBe('')
  })

  it('按住 ⌫ / ⌘D / ↩：只执行一次，重复事件同样被拦下', async () => {
    mount()
    key('ArrowDown', { meta: true })
    const first = key('Backspace')
    expect(first.defaultPrevented).toBe(true)
    expect(key('Backspace', { repeat: true }).defaultPrevented).toBe(true)
    expect(key('Backspace', { repeat: true }).defaultPrevented).toBe(true)
    await waitFor(() => expect(ipc.called('clipboard_delete')).toHaveLength(1))
    key('KeyD', { meta: true })
    expect(key('KeyD', { meta: true, repeat: true }).defaultPrevented).toBe(true)
    await waitFor(() => expect(ipc.called('clipboard_pin')).toHaveLength(1))
  })
})

describe('纯键盘到达全部操作', () => {
  it('⌘K 在选中行打开操作菜单（第一项高亮）：含右键菜单的全部操作与清空历史', async () => {
    mount()
    key('ArrowDown')
    key('KeyK', { meta: true })
    const menu = await screen.findByTestId('clip-context-menu')
    expect(menu.querySelector('[data-active]')?.textContent).toContain(t('clipboard.action.paste'))
    for (const id of ['paste', 'favorite', 'delete', 'pause', 'settings', 'clear']) {
      expect(screen.getByTestId(`clip-context-menu-item-${id}`)).toBeTruthy()
    }
  })

  it('⇧F10 / ContextMenu 键同样打开；没有条目时打开 ⋯ 菜单', async () => {
    mount()
    key('F10', { shift: true })
    expect(await screen.findByTestId('clip-context-menu')).toBeTruthy()
  })

  it('空列表时 ⌘K 打开 ⋯ 菜单（暂停监听 / 设置 / 清空历史），破坏性的「清空历史」在最后', async () => {
    mount([])
    key('KeyK', { meta: true })
    const menu = await screen.findByTestId('clip-more-menu')
    const items = [...menu.querySelectorAll('[role="menuitem"]')].map((el) =>
      el.getAttribute('data-testid'),
    )
    expect(items).toEqual([
      'clip-more-menu-item-float_open',
      'clip-more-menu-item-pause',
      'clip-more-menu-item-settings',
      'clip-more-menu-item-clear',
    ])
  })

  it('预览打开时 Tab / ⇧Tab 在预览的按钮之间移动焦点，不切换过滤；Esc 关闭后焦点回到搜索框', async () => {
    ipc.results.clipboard_get = () => null
    const { preloadPreview } = await import('../previewModule')
    await preloadPreview()
    mount()
    search().focus()
    key('Space')
    const preview = screen.getByTestId('clip-preview')
    key('Tab')
    expect(filterLabel()).toBe(t('clipboard.filter.all'))
    expect(preview.contains(document.activeElement)).toBe(true)
    expect(document.activeElement?.tagName).toBe('BUTTON')
    // 焦点在按钮上：Space 交给按钮本身（不关闭预览）
    const onButton = key('Space')
    expect(onButton.defaultPrevented).toBe(false)
    key('Tab', { shift: true })
    expect(document.activeElement).toBe(search())
    key('Tab')
    key('Escape')
    expect(document.activeElement).toBe(search())
  })
})

describe('确认条', () => {
  it('清空确认是模态的：↓ / ⌫ / 字母都不生效，Space 切换「保留收藏」并更新清空按钮，↩ 确认', async () => {
    ipc.results.clipboard_clear = 0
    mount()
    act(() => screen.getByTestId('clip-more').click())
    act(() => screen.getByTestId('clip-more-menu-item-clear').click())
    expect(await screen.findByTestId('clip-confirm-clear')).toBeTruthy()
    const before = selected()
    key('ArrowDown')
    expect(selected()).toBe(before)
    expect(key('Backspace').defaultPrevented).toBe(true)
    expect(ipc.called('clipboard_delete')).toHaveLength(0)
    expect(key('KeyA', { key: 'a' }).defaultPrevented).toBe(true)
    expect(screen.getByTestId('view-clipboard').hasAttribute('data-preview')).toBe(false)
    const keep = () => screen.getByTestId('clip-keep-pinned') as HTMLInputElement
    const confirm = within(screen.getByTestId('clip-confirm-clear'))
    expect(keep().checked).toBe(true)
    expect(confirm.getByRole('button', { name: t('clipboard.confirm.clear_action') })).toBeTruthy()
    key('Space')
    expect(keep().checked).toBe(false)
    expect(confirm.getByRole('button', { name: t('clipboard.confirm.clear_all') })).toBeTruthy()
    key('Enter')
    await waitFor(() => expect(ipc.called('clipboard_clear')).toEqual([{ keep_pinned: false }]))
  })

  it('删除置顶项的确认期间，再按 ⌫ 只作用于发起确认的那一条（悬停到别的行也不改）', async () => {
    mount()
    key('Backspace')
    expect(screen.getByTestId('clip-confirm-delete')).toBeTruthy()
    const other = document.getElementById(rowId(4)) as HTMLElement
    armPointer()
    fireEvent.pointerMove(other, { clientX: 10, clientY: 200, pointerType: 'mouse' })
    expect(selected()).toBe(rowId(1))
    key('Backspace')
    await waitFor(() => expect(ipc.called('clipboard_delete')).toEqual([{ id: 1, force: true }]))
  })
})
