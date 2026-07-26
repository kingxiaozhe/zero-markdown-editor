/** @format */

import {
  generateId,
  getDocuments,
  getActiveDocId,
  setActiveDocId,
  getDocContent,
  saveDocContent,
  createDocument,
  renameDocument,
  deleteDocument,
  migrateFromLegacy
} from '@helper/storage'

const KEY_DOCUMENTS = 'arya_documents'
const KEY_ACTIVE_DOC = 'arya_active_doc'
const LEGACY_KEY = 'vditorvditor'

/**
 * 每个用例一个全新的内存版 localStorage，杜绝用例间状态泄漏。
 */
function installLocalStorageMock() {
  const store = {}
  const mock = {
    getItem: vi.fn((k) => (k in store ? store[k] : null)),
    setItem: vi.fn((k, v) => {
      store[k] = String(v)
    }),
    removeItem: vi.fn((k) => {
      delete store[k]
    }),
    clear: vi.fn(() => {
      Object.keys(store).forEach((k) => delete store[k])
    }),
    _store: store
  }
  Object.defineProperty(global, 'localStorage', {
    value: mock,
    writable: true,
    configurable: true
  })
  return mock
}

/** 直接写入文档列表，绕过 API 以构造前置状态 */
function seedDocuments(list) {
  localStorage.setItem(KEY_DOCUMENTS, JSON.stringify(list))
}

function makeDoc(id, title, updatedAt) {
  return { id, title, createdAt: updatedAt, updatedAt }
}

describe('helper/storage', () => {
  beforeEach(() => {
    installLocalStorageMock()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  // ------------------------------ generateId ------------------------------
  describe('generateId', () => {
    it('生成 doc_ 前缀的 id', () => {
      expect(generateId()).toMatch(/^doc_\d+_[a-z0-9]+$/)
    })

    it('连续调用不重复', () => {
      const ids = new Set()
      for (let i = 0; i < 200; i++) ids.add(generateId())
      expect(ids.size).toBe(200)
    })
  })

  // ------------------------------ getDocuments ------------------------------
  describe('getDocuments', () => {
    it('无数据时返回空数组', () => {
      expect(getDocuments()).toEqual([])
    })

    it('按 updatedAt 倒序返回', () => {
      seedDocuments([makeDoc('a', '旧', 100), makeDoc('c', '最新', 300), makeDoc('b', '中', 200)])
      expect(getDocuments().map((d) => d.id)).toEqual(['c', 'b', 'a'])
    })

    it('缺失 updatedAt 的条目当作 0 排在最后', () => {
      seedDocuments([{ id: 'x', title: '无时间' }, makeDoc('y', '有时间', 50)])
      expect(getDocuments().map((d) => d.id)).toEqual(['y', 'x'])
    })

    it('数据损坏时静默返回空数组，不抛异常', () => {
      localStorage.setItem(KEY_DOCUMENTS, '{不是合法 JSON')
      expect(() => getDocuments()).not.toThrow()
      expect(getDocuments()).toEqual([])
    })
  })

  // --------------------------- active doc id ---------------------------
  describe('getActiveDocId / setActiveDocId', () => {
    it('未设置时返回 null', () => {
      expect(getActiveDocId()).toBeNull()
    })

    it('设置后可读回', () => {
      setActiveDocId('doc_1')
      expect(getActiveDocId()).toBe('doc_1')
    })

    it('传空值时清除该键，而非写入字符串 "null"', () => {
      setActiveDocId('doc_1')
      setActiveDocId(null)
      expect(getActiveDocId()).toBeNull()
      expect(localStorage.removeItem).toHaveBeenCalledWith(KEY_ACTIVE_DOC)
    })
  })

  // --------------------------- 正文读写 ---------------------------
  describe('getDocContent / saveDocContent', () => {
    it('id 为空时返回空串且不读存储', () => {
      expect(getDocContent('')).toBe('')
      expect(getDocContent(null)).toBe('')
    })

    it('文档不存在时返回空串', () => {
      expect(getDocContent('doc_missing')).toBe('')
    })

    it('写入后可原样读回', () => {
      saveDocContent('doc_1', '# 标题\n正文')
      expect(getDocContent('doc_1')).toBe('# 标题\n正文')
    })

    it('内容为 null/undefined 时落盘为空串', () => {
      saveDocContent('doc_1', null)
      expect(getDocContent('doc_1')).toBe('')
      saveDocContent('doc_2', undefined)
      expect(getDocContent('doc_2')).toBe('')
    })

    it('id 为空时不做任何写入', () => {
      saveDocContent('', 'ignored')
      expect(localStorage.setItem).not.toHaveBeenCalled()
    })

    it('保存正文会刷新该文档的 updatedAt', () => {
      seedDocuments([makeDoc('doc_1', '文档', 1000)])
      vi.spyOn(Date, 'now').mockReturnValue(9999)
      saveDocContent('doc_1', 'new content')
      expect(getDocuments()[0].updatedAt).toBe(9999)
    })

    it('文档元信息不存在时仍写正文，且不抛异常', () => {
      expect(() => saveDocContent('doc_orphan', 'x')).not.toThrow()
      expect(getDocContent('doc_orphan')).toBe('x')
    })
  })

  // --------------------------- createDocument ---------------------------
  describe('createDocument', () => {
    it('返回结构完整的文档对象', () => {
      const doc = createDocument('我的文档')
      expect(doc).toEqual({
        id: expect.stringMatching(/^doc_/),
        title: '我的文档',
        createdAt: expect.any(Number),
        updatedAt: expect.any(Number)
      })
    })

    it('默认标题为「未命名文档」', () => {
      expect(createDocument().title).toBe('未命名文档')
    })

    it('标题两端空白被裁剪', () => {
      expect(createDocument('  有空白  ').title).toBe('有空白')
    })

    it('纯空白或空串标题回落为「未命名文档」', () => {
      expect(createDocument('   ').title).toBe('未命名文档')
      expect(createDocument('').title).toBe('未命名文档')
    })

    it('新文档插到列表最前，正文初始化为空串', () => {
      seedDocuments([makeDoc('old', '旧文档', 1)])
      const doc = createDocument('新文档')
      const raw = JSON.parse(localStorage.getItem(KEY_DOCUMENTS))
      expect(raw[0].id).toBe(doc.id)
      expect(getDocContent(doc.id)).toBe('')
    })
  })

  // --------------------------- renameDocument ---------------------------
  describe('renameDocument', () => {
    it('重命名成功返回 true 并落盘', () => {
      const doc = createDocument('原名')
      expect(renameDocument(doc.id, '新名')).toBe(true)
      expect(getDocuments().find((d) => d.id === doc.id).title).toBe('新名')
    })

    it('文档不存在时返回 false', () => {
      expect(renameDocument('doc_missing', '新名')).toBe(false)
    })

    it('空标题回落为「未命名文档」', () => {
      const doc = createDocument('原名')
      renameDocument(doc.id, '   ')
      expect(getDocuments().find((d) => d.id === doc.id).title).toBe('未命名文档')
    })

    it('重命名会刷新 updatedAt', () => {
      seedDocuments([makeDoc('doc_1', '原名', 1000)])
      vi.spyOn(Date, 'now').mockReturnValue(8888)
      renameDocument('doc_1', '新名')
      expect(getDocuments()[0].updatedAt).toBe(8888)
    })

    it('重命名不影响正文', () => {
      const doc = createDocument('原名')
      saveDocContent(doc.id, '正文内容')
      renameDocument(doc.id, '新名')
      expect(getDocContent(doc.id)).toBe('正文内容')
    })
  })

  // --------------------------- deleteDocument ---------------------------
  describe('deleteDocument', () => {
    it('同时删除元信息与正文', () => {
      const doc = createDocument('待删')
      saveDocContent(doc.id, '内容')
      deleteDocument(doc.id)
      expect(getDocuments()).toEqual([])
      expect(getDocContent(doc.id)).toBe('')
    })

    it('id 为空时不做任何事', () => {
      seedDocuments([makeDoc('doc_1', '文档', 1)])
      deleteDocument('')
      expect(getDocuments()).toHaveLength(1)
    })

    it('删除非激活文档时，激活项保持不变', () => {
      seedDocuments([makeDoc('a', 'A', 100), makeDoc('b', 'B', 200)])
      setActiveDocId('a')
      deleteDocument('b')
      expect(getActiveDocId()).toBe('a')
    })

    it('删除激活文档后自动切到剩余列表首项（updatedAt 最新的那个）', () => {
      seedDocuments([makeDoc('a', 'A', 100), makeDoc('b', 'B', 300), makeDoc('c', 'C', 200)])
      setActiveDocId('b')
      deleteDocument('b')
      expect(getActiveDocId()).toBe('c')
    })

    it('删掉最后一篇文档后激活项被清空', () => {
      const doc = createDocument('唯一')
      setActiveDocId(doc.id)
      deleteDocument(doc.id)
      expect(getActiveDocId()).toBeNull()
    })
  })

  // --------------------------- migrateFromLegacy ---------------------------
  describe('migrateFromLegacy', () => {
    it('无旧数据时用传入的默认正文建首篇文档', () => {
      migrateFromLegacy('# 默认内容')
      const list = getDocuments()
      expect(list).toHaveLength(1)
      expect(list[0].title).toBe('未命名文档')
      expect(getDocContent(list[0].id)).toBe('# 默认内容')
      expect(getActiveDocId()).toBe(list[0].id)
    })

    it('存在旧键时迁移旧内容，并删除旧键', () => {
      localStorage.setItem(LEGACY_KEY, '# 我的老文档')
      migrateFromLegacy('# 默认内容')
      const list = getDocuments()
      expect(getDocContent(list[0].id)).toBe('# 我的老文档')
      expect(localStorage.getItem(LEGACY_KEY)).toBeNull()
    })

    it('旧键为空串时迁移空串，而非回落默认正文', () => {
      localStorage.setItem(LEGACY_KEY, '')
      migrateFromLegacy('# 默认内容')
      expect(getDocContent(getDocuments()[0].id)).toBe('')
    })

    it('幂等：已有文档时直接返回，不重复建档', () => {
      seedDocuments([makeDoc('existing', '已有文档', 100)])
      migrateFromLegacy('# 默认内容')
      expect(getDocuments()).toHaveLength(1)
      expect(getDocuments()[0].id).toBe('existing')
    })

    it('幂等：连续调用两次只建一篇', () => {
      migrateFromLegacy('# 默认内容')
      migrateFromLegacy('# 默认内容')
      expect(getDocuments()).toHaveLength(1)
    })
  })

  // --------------------------- 集成路径 ---------------------------
  describe('多文档完整流程', () => {
    it('建两篇 → 切换 → 各自内容互不串写', () => {
      const a = createDocument('文档 A')
      const b = createDocument('文档 B')

      setActiveDocId(a.id)
      saveDocContent(a.id, 'A 的内容')
      setActiveDocId(b.id)
      saveDocContent(b.id, 'B 的内容')

      expect(getDocContent(a.id)).toBe('A 的内容')
      expect(getDocContent(b.id)).toBe('B 的内容')
      expect(getDocuments()).toHaveLength(2)
    })

    it('删除其中一篇后，另一篇的正文完好', () => {
      const a = createDocument('文档 A')
      const b = createDocument('文档 B')
      saveDocContent(a.id, 'A 的内容')
      saveDocContent(b.id, 'B 的内容')

      deleteDocument(a.id)

      expect(getDocContent(b.id)).toBe('B 的内容')
      expect(getDocuments().map((d) => d.id)).toEqual([b.id])
    })
  })
})
