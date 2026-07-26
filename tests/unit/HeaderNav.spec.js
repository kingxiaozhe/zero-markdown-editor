/**
 * HeaderNav 组件测试。重点是导入 .md 链路——它是「侧边栏不刷新」老 bug 的触发方，
 * 现在必须走 store.importMarkdown，让全应用经响应式 state 感知新文档。
 *
 * @format
 */

import { mount } from '@vue/test-utils'
import { installLocalStorageMock } from '../helpers/localStorage'

/** 同一注册表下取干净的 store 与组件 */
async function setup() {
  vi.resetModules()
  const store = (await import('@store/documents')).default
  const HeaderNav = (await import('@pages/partials/HeaderNav.vue')).default
  return { store, HeaderNav }
}

function mountHeader(HeaderNav, { push = vi.fn() } = {}) {
  const message = vi.fn()
  const wrapper = mount(HeaderNav, {
    global: {
      mocks: { $router: { push }, $message: message },
      stubs: {
        icon: { template: '<svg class="icon-stub" />' },
        'router-link': { template: '<a><slot /></a>' },
        'el-dropdown': { template: '<div class="dd"><slot /><slot name="dropdown" /></div>' },
        'el-dropdown-menu': { template: '<div><slot /></div>' },
        'el-dropdown-item': { template: '<div class="dd-item"><slot /></div>' }
      }
    }
  })
  return { wrapper, push, message }
}

/**
 * onImportClick 动态创建 <input type=file> 并触发系统选择框，jsdom 里没有 UI，
 * 因此拦截 document.createElement 拿到 input，手工喂 onchange。
 */
function captureFileInput() {
  const created = []
  const original = document.createElement.bind(document)
  vi.spyOn(document, 'createElement').mockImplementation((tag, ...rest) => {
    const el = original(tag, ...rest)
    if (tag === 'input') created.push(el)
    return el
  })
  return created
}

/** FileReader 的同步替身：readAsText 立即回调文件的 _content */
class FakeFileReader {
  readAsText(file) {
    this.onload({ target: { result: file._content } })
  }
}

describe('HeaderNav.vue', () => {
  beforeEach(() => {
    installLocalStorageMock()
    vi.stubGlobal('FileReader', FakeFileReader)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  describe('导入 Markdown', () => {
    async function importFile(wrapper, file) {
      const inputs = captureFileInput()
      await wrapper.vm.onImportClick()
      const input = inputs[0]
      expect(input).toBeTruthy()
      expect(input.accept).toBe('.md,.markdown,text/markdown')
      input.onchange({ target: { files: [file] } })
    }

    it('导入后新文档进入 store 并成为激活项（旧版侧边栏不刷新的根因侧）', async () => {
      const { store, HeaderNav } = await setup()
      store.init('')
      const before = store.state.documents.length
      const { wrapper } = mountHeader(HeaderNav)

      await importFile(wrapper, { name: '我的笔记.md', _content: '# 导入的内容' })

      expect(store.state.documents.length).toBe(before + 1)
      const doc = store.state.documents.find((d) => d.title === '我的笔记')
      expect(doc).toBeTruthy()
      expect(store.state.activeDocId).toBe(doc.id)
      expect(store.getContent(doc.id)).toBe('# 导入的内容')
    })

    it('标题剥掉 .markdown 扩展名（大小写不敏感）', async () => {
      const { store, HeaderNav } = await setup()
      store.init('')
      const { wrapper } = mountHeader(HeaderNav)

      await importFile(wrapper, { name: 'Note.MARKDOWN', _content: 'x' })

      expect(store.state.documents.some((d) => d.title === 'Note')).toBe(true)
    })

    it('文件名为空时回落为「导入的文档」', async () => {
      const { store, HeaderNav } = await setup()
      store.init('')
      const { wrapper } = mountHeader(HeaderNav)

      await importFile(wrapper, { name: '', _content: 'x' })

      expect(store.state.documents.some((d) => d.title === '导入的文档')).toBe(true)
    })

    it('未选择文件时不建档', async () => {
      const { store, HeaderNav } = await setup()
      store.init('')
      const before = store.state.documents.length
      const { wrapper } = mountHeader(HeaderNav)

      const inputs = captureFileInput()
      await wrapper.vm.onImportClick()
      inputs[0].onchange({ target: { files: [] } })

      expect(store.state.documents.length).toBe(before)
    })
  })

  describe('导入失败（localStorage 配额）', () => {
    it('store 抛配额异常时弹错误提示，不留新文档', async () => {
      const { store, HeaderNav } = await setup()
      store.init('')
      const before = store.state.documents.length
      vi.spyOn(store, 'importMarkdown').mockImplementation(() => {
        throw new DOMException('QuotaExceededError')
      })
      const { wrapper, message } = mountHeader(HeaderNav)

      const inputs = captureFileInput()
      await wrapper.vm.onImportClick()
      inputs[0].onchange({ target: { files: [{ name: 'huge.md', _content: 'x' }] } })

      expect(message).toHaveBeenCalledWith(expect.objectContaining({ type: 'error' }))
      expect(store.state.documents).toHaveLength(before)
    })
  })

  describe('导出下拉', () => {
    it.each(['/export/png', '/export/pdf', '/export/docx', '/export/ppt'])(
      'command %s 走 router.push',
      async (route) => {
        const { store, HeaderNav } = await setup()
        store.init('')
        const { wrapper, push } = mountHeader(HeaderNav)

        wrapper.vm.handleCommand(route)

        expect(push).toHaveBeenCalledWith(route)
      }
    )

    it('空 command（disabled 项）不跳转', async () => {
      const { store, HeaderNav } = await setup()
      store.init('')
      const { wrapper, push } = mountHeader(HeaderNav)

      wrapper.vm.handleCommand(undefined)

      expect(push).not.toHaveBeenCalled()
    })
  })
})
