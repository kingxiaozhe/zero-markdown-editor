/**
 * store/documents 是 Vue 3 迁移引入的响应式外壳，取代了原先的 $root 事件总线。
 * 这里重点锁住两件事：
 *   1. 任何一处改动后 state 立即可见——这正是旧版「顶栏导入文档后侧边栏不刷新」的根因
 *   2. 它对 helper/storage 的编排语义（激活项切换、幂等初始化）
 *
 * @format
 */

import { installLocalStorageMock } from '../helpers/localStorage'
import { getDocuments, getActiveDocId, setActiveDocId } from '@helper/storage'

/** store 是模块级单例，必须每个用例重新 import 一份干净的 */
async function freshStore() {
  vi.resetModules()
  const mod = await import('@store/documents')
  return mod.default
}

describe('store/documents', () => {
  let store

  beforeEach(async () => {
    installLocalStorageMock()
    store = await freshStore()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  // ------------------------------ init ------------------------------
  describe('init', () => {
    it('空存储时用默认正文建首篇文档并激活', () => {
      store.init('# 默认内容')

      expect(store.state.documents).toHaveLength(1)
      expect(store.state.activeDocId).toBe(store.state.documents[0].id)
      expect(store.getContent(store.state.activeDocId)).toBe('# 默认内容')
    })

    it('迁移历史单文档数据（vditorvditor）', () => {
      localStorage.setItem('vditorvditor', '# 老文档')
      store.init('# 默认内容')

      expect(store.state.documents).toHaveLength(1)
      expect(store.getContent(store.state.activeDocId)).toBe('# 老文档')
      expect(localStorage.getItem('vditorvditor')).toBeNull()
    })

    it('幂等：重复 init 不会重复建档', () => {
      store.init('# 默认内容')
      const firstId = store.state.activeDocId

      store.init('# 默认内容')

      expect(store.state.documents).toHaveLength(1)
      expect(store.state.activeDocId).toBe(firstId)
    })

    it('已有文档但无激活项时，自动激活列表首项', () => {
      const now = Date.now()
      localStorage.setItem(
        'arya_documents',
        JSON.stringify([
          { id: 'a', title: 'A', createdAt: now, updatedAt: 100 },
          { id: 'b', title: 'B', createdAt: now, updatedAt: 300 }
        ])
      )
      store.init('')

      // 列表按 updatedAt 倒序，首项是 b
      expect(store.state.activeDocId).toBe('b')
    })
  })

  // ------------------------------ create ------------------------------
  describe('create', () => {
    it('新建后 state 立即包含它，并切为激活', () => {
      store.init('')
      const before = store.state.documents.length

      const doc = store.create('新文档')

      expect(store.state.documents).toHaveLength(before + 1)
      expect(store.state.activeDocId).toBe(doc.id)
      expect(store.state.documents.some((d) => d.id === doc.id)).toBe(true)
    })
  })

  // --------------------------- importMarkdown ---------------------------
  describe('importMarkdown', () => {
    /*
     * 回归护栏：旧实现里 Sidebar 只在 created 拉一次列表，HeaderNav 导入后
     * 靠 $root.$emit 通知 Main，Sidebar 完全不知情——新文档不会出现在列表里。
     */
    it('导入后 state.documents 立即可见（旧版侧边栏不刷新的回归护栏）', () => {
      store.init('')
      const before = store.state.documents.length

      const doc = store.importMarkdown('我的笔记', '# 导入的内容')

      expect(store.state.documents).toHaveLength(before + 1)
      expect(store.state.documents.some((d) => d.id === doc.id)).toBe(true)
      expect(store.state.documents.find((d) => d.id === doc.id).title).toBe('我的笔记')
    })

    it('导入的正文被写入并切为激活文档', () => {
      store.init('')
      const doc = store.importMarkdown('我的笔记', '# 导入的内容')

      expect(store.state.activeDocId).toBe(doc.id)
      expect(store.getContent(doc.id)).toBe('# 导入的内容')
    })
  })

  // ------------------------------ select ------------------------------
  describe('select', () => {
    it('切换激活文档并同步落盘', () => {
      store.init('')
      const a = store.state.activeDocId
      const b = store.create('B').id

      store.select(a)

      expect(store.state.activeDocId).toBe(a)
      expect(getActiveDocId()).toBe(a)
      expect(b).not.toBe(a)
    })

    it('传入当前 id 或空值时不做任何事', () => {
      store.init('')
      const current = store.state.activeDocId

      store.select(current)
      store.select(null)

      expect(store.state.activeDocId).toBe(current)
    })
  })

  // ------------------------------ rename ------------------------------
  describe('rename', () => {
    it('重命名后 state 立即反映新标题', () => {
      store.init('')
      const id = store.state.activeDocId

      expect(store.rename(id, '改过的名字')).toBe(true)
      expect(store.state.documents.find((d) => d.id === id).title).toBe('改过的名字')
    })

    it('文档不存在时返回 false', () => {
      store.init('')
      expect(store.rename('doc_missing', 'x')).toBe(false)
    })
  })

  // ------------------------------ remove ------------------------------
  describe('remove', () => {
    it('删除后 state 不再包含它', () => {
      store.init('')
      const doc = store.create('待删')

      store.remove(doc.id)

      expect(store.state.documents.some((d) => d.id === doc.id)).toBe(false)
    })

    it('删除激活文档后自动切到剩余列表首项', () => {
      store.init('')
      const first = store.state.activeDocId
      const second = store.create('第二篇').id

      store.remove(second)

      expect(store.state.activeDocId).toBe(first)
      expect(getActiveDocId()).toBe(first)
    })

    it('删光后激活项为空', () => {
      store.init('')
      store.state.documents.slice().forEach((doc) => store.remove(doc.id))

      expect(store.state.documents).toHaveLength(0)
      expect(store.state.activeDocId).toBeNull()
    })
  })

  // --------------------------- saveContent ---------------------------
  describe('saveContent', () => {
    it('写入正文并刷新列表排序', () => {
      store.init('')
      const a = store.state.activeDocId
      const b = store.create('B').id

      // 必须比创建时的真实时间戳更大，否则 a 反而会被排到最后
      vi.spyOn(Date, 'now').mockReturnValue(Number.MAX_SAFE_INTEGER)
      store.saveContent(a, '# A 的新内容')

      expect(store.getContent(a)).toBe('# A 的新内容')
      // a 的 updatedAt 被刷新，应排到列表最前
      expect(store.state.documents[0].id).toBe(a)
      expect(b).not.toBe(a)
    })

    it('id 为空时静默忽略', () => {
      store.init('')
      const snapshot = store.state.documents.length

      store.saveContent('', '内容')

      expect(store.state.documents).toHaveLength(snapshot)
    })
  })

  // --------------------------- localStorage 配额写满 ---------------------------
  describe('配额异常', () => {
    it('saveContent 遇配额异常返回 false，state 不被破坏', () => {
      store.init('# 原内容')
      const id = store.state.activeDocId
      const docsBefore = store.state.documents.length

      localStorage.setItem.mockImplementation(() => {        throw new DOMException('QuotaExceededError')
      })

      expect(store.saveContent(id, '# 写不进去的内容')).toBe(false)
      expect(store.state.documents).toHaveLength(docsBefore)
      expect(store.getContent(id)).toBe('# 原内容') // 旧内容原样
    })

    it('importMarkdown 写正文失败时回滚建档并抛出，不留空壳文档', () => {
      store.init('')
      const before = store.state.documents.length

      // 只让正文键（arya_doc_*）写入失败，元信息列表可写——模拟大文件撑爆配额
      const realSet = localStorage.setItem.getMockImplementation()
      localStorage.setItem.mockImplementation((k, v) => {
        if (k.startsWith('arya_doc_') && v.length > 10) {
          throw new DOMException('QuotaExceededError')
        }
        return realSet(k, v)
      })

      expect(() => store.importMarkdown('巨型文件', '#'.repeat(100))).toThrow()
      expect(store.state.documents).toHaveLength(before) // 已回滚
      expect(store.state.documents.some((d) => d.title === '巨型文件')).toBe(false)
    })
  })

  // ------------------------------ sync ------------------------------
  describe('sync', () => {
    it('把外部直接改动的 localStorage 拉回 state', () => {
      store.init('')

      // 模拟绕过 store 的外部写入（例如另一个标签页）
      const extra = { id: 'external', title: '外部文档', createdAt: 1, updatedAt: 9999 }
      localStorage.setItem('arya_documents', JSON.stringify([...getDocuments(), extra]))
      setActiveDocId('external')

      store.sync()

      expect(store.state.documents.some((d) => d.id === 'external')).toBe(true)
      expect(store.state.activeDocId).toBe('external')
    })
  })
})
