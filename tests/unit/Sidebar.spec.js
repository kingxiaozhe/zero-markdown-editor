/**
 * Sidebar 组件测试：渲染来自 store 的列表 + 新建/选中/重命名/删除交互。
 * 核心回归点：列表是 store 的 computed——store 里任何写入，侧边栏必须立即反映。
 *
 * @format
 */

import { mount, flushPromises } from '@vue/test-utils'
import { installLocalStorageMock } from '../helpers/localStorage'

// Sidebar 只用到 ElMessageBox 与 ElIcon，给最小 mock，避免拉起整个 element-plus
vi.mock('element-plus', () => ({
  ElMessageBox: { confirm: vi.fn() },
  ElIcon: { name: 'ElIcon', template: '<i class="el-icon-stub"><slot /></i>' }
}))

/** store 是模块级单例，每个用例拿一份干净的，再拿同一注册表下的组件与 mock */
async function setup() {
  vi.resetModules()
  const store = (await import('@store/documents')).default
  const Sidebar = (await import('@components/Sidebar.vue')).default
  const { ElMessageBox } = await import('element-plus')
  return { store, Sidebar, ElMessageBox }
}

function mountSidebar(Sidebar, props = {}) {
  return mount(Sidebar, {
    props: { collapsed: false, ...props },
    global: {
      stubs: {
        // 全局 <icon> 在 main.js 注册，测试环境不跑 main.js
        icon: { template: '<svg class="icon-stub" />' }
      }
    }
  })
}

describe('Sidebar.vue', () => {
  beforeEach(() => {
    installLocalStorageMock()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('渲染', () => {
    it('渲染 store 中的文档列表', async () => {
      const { store, Sidebar } = await setup()
      store.init('')
      store.create('文档甲')
      store.create('文档乙')

      const wrapper = mountSidebar(Sidebar)
      const titles = wrapper.findAll('.sidebar__item-title').map((n) => n.text())

      expect(titles).toContain('文档甲')
      expect(titles).toContain('文档乙')
    })

    it('激活文档带 active 类', async () => {
      const { store, Sidebar } = await setup()
      store.init('')
      const doc = store.create('激活的')

      const wrapper = mountSidebar(Sidebar)
      const active = wrapper.find('.sidebar__item.active')

      expect(active.exists()).toBe(true)
      expect(active.text()).toContain('激活的')
      expect(store.state.activeDocId).toBe(doc.id)
    })

    it('折叠时只显示展开把手', async () => {
      const { store, Sidebar } = await setup()
      store.init('')

      const wrapper = mountSidebar(Sidebar, { collapsed: true })

      expect(wrapper.find('.sidebar__toggle').isVisible()).toBe(true)
      expect(wrapper.find('.sidebar__panel').isVisible()).toBe(false)
    })

    it('回归护栏：挂载后 store 里新增的文档立即出现在列表（旧版此处不刷新）', async () => {
      const { store, Sidebar } = await setup()
      store.init('')
      const wrapper = mountSidebar(Sidebar)
      const before = wrapper.findAll('.sidebar__item').length

      // 模拟 HeaderNav 导入——Sidebar 自身没有任何动作
      store.importMarkdown('外部导入', '# 内容')
      await wrapper.vm.$nextTick()

      const titles = wrapper.findAll('.sidebar__item-title').map((n) => n.text())
      expect(wrapper.findAll('.sidebar__item').length).toBe(before + 1)
      expect(titles).toContain('外部导入')
    })
  })

  describe('交互', () => {
    it('点「新建文档」创建并切为激活', async () => {
      const { store, Sidebar } = await setup()
      store.init('')
      const wrapper = mountSidebar(Sidebar)
      const before = store.state.documents.length

      await wrapper.find('.sidebar__new-btn').trigger('click')

      expect(store.state.documents.length).toBe(before + 1)
      expect(store.state.activeDocId).toBe(store.state.documents[0].id)
    })

    it('点击列表项切换激活文档', async () => {
      const { store, Sidebar } = await setup()
      store.init('')
      const a = store.state.activeDocId
      store.create('乙')
      const wrapper = mountSidebar(Sidebar)

      // 列表按 updatedAt 倒序，找到甲（非激活项）点它
      const items = wrapper.findAll('.sidebar__item')
      const target = items.find((n) => !n.classes('active'))
      await target.trigger('click')

      expect(store.state.activeDocId).toBe(a)
    })

    it('点折叠/展开把手各 emit 一次 toggle-sidebar', async () => {
      const { store, Sidebar } = await setup()
      store.init('')
      const wrapper = mountSidebar(Sidebar)

      await wrapper.find('.sidebar__header-collapse').trigger('click')
      expect(wrapper.emitted('toggle-sidebar')).toHaveLength(1)
    })
  })

  describe('重命名', () => {
    async function startRename(wrapper) {
      await wrapper.find('.sidebar__item.active .sidebar__item-action').trigger('click')
      return wrapper.find('.sidebar__item-input')
    }

    it('回车提交新标题', async () => {
      const { store, Sidebar } = await setup()
      store.init('')
      const id = store.state.activeDocId
      const wrapper = mountSidebar(Sidebar)

      const input = await startRename(wrapper)
      await input.setValue('改过的名字')
      await input.trigger('keyup.enter')

      expect(store.state.documents.find((d) => d.id === id).title).toBe('改过的名字')
    })

    it('esc 取消，标题不变', async () => {
      const { store, Sidebar } = await setup()
      store.init('')
      const id = store.state.activeDocId
      const original = store.state.documents.find((d) => d.id === id).title
      const wrapper = mountSidebar(Sidebar)

      const input = await startRename(wrapper)
      await input.setValue('不该生效')
      await input.trigger('keyup.esc')

      expect(store.state.documents.find((d) => d.id === id).title).toBe(original)
      expect(wrapper.find('.sidebar__item-input').exists()).toBe(false)
    })

    it('提交空白标题回落为「未命名文档」', async () => {
      const { store, Sidebar } = await setup()
      store.init('')
      const id = store.state.activeDocId
      const wrapper = mountSidebar(Sidebar)

      const input = await startRename(wrapper)
      await input.setValue('   ')
      await input.trigger('keyup.enter')

      expect(store.state.documents.find((d) => d.id === id).title).toBe('未命名文档')
    })
  })

  describe('删除', () => {
    it('确认后删除文档', async () => {
      const { store, Sidebar, ElMessageBox } = await setup()
      ElMessageBox.confirm.mockResolvedValue('confirm')
      store.init('')
      const doomed = store.state.activeDocId
      const wrapper = mountSidebar(Sidebar)

      await wrapper.find('.sidebar__item-action--danger').trigger('click')
      await flushPromises()

      expect(ElMessageBox.confirm).toHaveBeenCalledTimes(1)
      expect(store.state.documents.some((d) => d.id === doomed)).toBe(false)
    })

    it('取消则文档保留', async () => {
      const { store, Sidebar, ElMessageBox } = await setup()
      ElMessageBox.confirm.mockRejectedValue('cancel')
      store.init('')
      const id = store.state.activeDocId
      const wrapper = mountSidebar(Sidebar)

      await wrapper.find('.sidebar__item-action--danger').trigger('click')
      await flushPromises()

      expect(store.state.documents.some((d) => d.id === id)).toBe(true)
    })
  })
})
