/**
 * 文档状态的唯一真相源。
 *
 * 存在的理由：localStorage 是跨组件共享的可变状态，但它没有响应式——旧实现里
 * Sidebar 只在 created 时拉一次列表，HeaderNav 导入文档后侧边栏不会刷新（已知 bug）。
 * 本模块把 helper/storage 的读写包一层 reactive，所有组件读同一份 state，
 * 任何一处改动全局立即可见，同时彻底取代 Vue 2 时代的 `$root.$emit` 事件总线
 * （Vue 3 已移除实例事件 API）。
 *
 * 约束：helper/storage.js 保持纯粹、无框架依赖，本模块是它之上的唯一响应式外壳。
 * 组件一律读写本模块，不要绕过它直接调 helper/storage。
 *
 * @format
 */

import { reactive, computed } from 'vue'
import {
  migrateFromLegacy,
  getDocuments,
  getActiveDocId,
  setActiveDocId,
  getDocContent,
  saveDocContent,
  createDocument,
  renameDocument,
  deleteDocument
} from '@helper/storage'

const state = reactive({
  documents: [],
  activeDocId: null
})

/** 从 localStorage 重新同步一次响应式状态 */
function sync() {
  state.documents = getDocuments()
  state.activeDocId = getActiveDocId()
}

/**
 * 应用启动时调用一次：迁移历史数据，并保证至少存在一篇文档。
 * @param {string} defaultContent - 首次使用时的默认正文
 */
function init(defaultContent = '') {
  migrateFromLegacy(defaultContent)
  if (getDocuments().length === 0) {
    const doc = createDocument()
    saveDocContent(doc.id, defaultContent)
    setActiveDocId(doc.id)
  }
  if (!getActiveDocId()) {
    const first = getDocuments()[0]
    if (first) setActiveDocId(first.id)
  }
  sync()
}

/** 切换当前文档；调用方负责在切换前落盘旧文档 */
function select(id) {
  if (!id || id === state.activeDocId) return
  setActiveDocId(id)
  sync()
}

/** 新建并立即切换过去 */
function create(title) {
  const doc = createDocument(title)
  setActiveDocId(doc.id)
  sync()
  return doc
}

/**
 * 导入外部 Markdown：建档、写入正文、切换过去。
 * localStorage 写满时回滚刚建的空档并抛出——不能给用户留下「导入成功但内容为空」的假象。
 */
function importMarkdown(title, content) {
  const doc = createDocument(title)
  try {
    saveDocContent(doc.id, content)
  } catch (error) {
    deleteDocument(doc.id)
    sync()
    throw error
  }
  setActiveDocId(doc.id)
  sync()
  return doc
}

function rename(id, title) {
  const ok = renameDocument(id, title)
  if (ok) sync()
  return ok
}

/** 删除文档；helper/storage 会自动把激活项切到剩余列表首项 */
function remove(id) {
  deleteDocument(id)
  sync()
}

/**
 * 保存正文，并同步 updatedAt 带来的列表重排。
 * @returns {boolean} localStorage 写满（配额异常）时返回 false——数据没落盘，
 *   调用方必须提示用户，否则就是旧版「改动静默丢失」的老问题
 */
function saveContent(id, content) {
  if (!id) return false
  try {
    saveDocContent(id, content)
  } catch (error) {
    console.error('保存失败，localStorage 可能已写满:', error)
    return false
  }
  state.documents = getDocuments()
  return true
}

function getContent(id) {
  return getDocContent(id)
}

export const documentsStore = {
  state,
  documents: computed(() => state.documents),
  activeDocId: computed(() => state.activeDocId),
  init,
  sync,
  select,
  create,
  importMarkdown,
  rename,
  remove,
  saveContent,
  getContent
}

export default documentsStore
