/**
 * 模板目录（`provider_templates`，顺序由 Rust 给出）。窗口内只请求一次；失败时下次重新请求。
 */
import { useEffect, useState } from 'react'
import { api } from '../../shared/ipc'
import type { ProviderTemplate } from '../../shared/ipc/types'

let cache: Promise<ProviderTemplate[]> | null = null

function loadTemplates(): Promise<ProviderTemplate[]> {
  cache ??= api.providerTemplates().then(
    (list) => {
      // 内置模板不应为空；空结果也允许重试，不能缓存成永久空白页。
      if (!list?.length) cache = null
      return list ?? []
    },
    (error: unknown) => {
      cache = null
      throw error
    },
  )
  return cache
}

/** 引导和设置共用目录。null 表示请求中，空数组表示加载失败。 */
export function useTemplates() {
  const [templates, setTemplates] = useState<ProviderTemplate[] | null>(null)
  useEffect(() => {
    if (templates !== null) return
    let alive = true
    void loadTemplates()
      .catch(() => [])
      .then((list) => {
        if (alive) setTemplates(list)
      })
    return () => {
      alive = false
    }
  }, [templates])
  return { templates, retry: () => setTemplates(null) }
}

/** 测试用 */
export function resetTemplatesCache(): void {
  cache = null
}
