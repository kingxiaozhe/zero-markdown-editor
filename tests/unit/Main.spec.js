/**
 * Main.vue 测试。编辑器内核 vditor 用替身：这里测的不是 vditor 本身，
 * 而是 Main 对它的编排——文档切换的「先存旧、再载新」、删除不回写孤儿正文、防抖落盘。
 * 这些正是 Vue 3 迁移时从散落回调收敛进 watch(activeDocId) 的逻辑。
 *
 * @format
 */

import { mount } from '@vue/test-utils'
import { installLocalStorageMock } from '../helpers/localStorage'

// vditor 替身：记录 options、模拟 getValue/setValue，不碰真实 DOM 渲染
vi.mock('vditor', () => {
  class FakeVditor {
    constructor(id, options) {
      this.options = options
      this.value = ''
      FakeVditor.instances.push(this)
    }
    getValue() {
      return this.value
    }
    setValue(v) {
      this.value = v
    }
    focus() {}
    insertValue(v) {
      this.value += v
    }
  }
  FakeVditor.instances = []
  return { default: FakeVditor }
})

async function setup() {
  vi.resetModules()
  const store = (await import('@store/documents')).default
  const Main = (await import('@pages/Main.vue')).default
  const FakeVditor = (await import('vditor')).default
  FakeVditor.instances.length = 0
  return { store, Main, FakeVditor }
}

async function mountMain(Main, FakeVditor) {
  const wrapper = mount(Main, {
    global: {
      mocks: { $message: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) },
      directives: { loading: {} },
      stubs: {
        HeaderNav: { template: '<header />' },
        Sidebar: { template: '<aside />' }
      }
    }
  })
  const vd = FakeVditor.instances[0]
  // 真实 vditor 的 after 在渲染完成后异步触发；替身里由测试显式触发
  vd.options.after()
  await wrapper.vm.$nextTick()
  return { wrapper, vd }
}

describe('Main.vue', () => {
  beforeEach(() => {
    installLocalStorageMock()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('挂载后编辑器载入激活文档内容，且 cache 保持关闭', async () => {
    const { store, Main, FakeVditor } = await setup()
    store.init('# 初始内容')
    const { vd } = await mountMain(Main, FakeVditor)

    expect(vd.value).toBe('# 初始内容')
    // 持久化由 store 独家接管，vditor 自带缓存必须是关的——这是数据层契约
    expect(vd.options.cache).toEqual({ enable: false })
    expect(vd.options.upload.max).toBe(5 * 1024 * 1024)
  })

  it('切换文档：先把旧文档的编辑内容落盘，再载入新文档', async () => {
    const { store, Main, FakeVditor } = await setup()
    store.init('')
    const a = store.state.activeDocId
    const b = store.create('乙').id
    const { wrapper, vd } = await mountMain(Main, FakeVditor)

    // 当前激活 b，用户在编辑器里打了字（尚未防抖落盘）
    vd.value = '乙的未保存内容'
    store.select(a)
    await wrapper.vm.$nextTick()

    expect(store.getContent(b)).toBe('乙的未保存内容') // 旧的落盘了
    expect(vd.value).toBe(store.getContent(a)) // 新的载入了
  })

  it('删除激活文档后：不给已删文档回写孤儿正文，编辑器载入接替文档', async () => {
    const { store, Main, FakeVditor } = await setup()
    store.init('# 甲的内容')
    const a = store.state.activeDocId
    const b = store.create('乙').id
    const { wrapper, vd } = await mountMain(Main, FakeVditor)

    vd.value = '乙里打的字'
    store.remove(b) // 激活项自动切回 a，触发 watch，oldId=b 已不存在
    await wrapper.vm.$nextTick()

    expect(store.getContent(b)).toBe('') // 关键：没有回写孤儿正文
    expect(store.state.activeDocId).toBe(a)
    expect(vd.value).toBe('# 甲的内容')
  })

  it('输入后 1 秒防抖落盘（SAVE_DEBOUNCE_MS）', async () => {
    vi.useFakeTimers()
    const { store, Main, FakeVditor } = await setup()
    store.init('')
    const id = store.state.activeDocId
    const { vd } = await mountMain(Main, FakeVditor)

    vd.value = '# 边打边存'
    vd.options.input()
    expect(store.getContent(id)).toBe('') // 未到 1s，不落盘

    vi.advanceTimersByTime(999)
    expect(store.getContent(id)).toBe('')
    vi.advanceTimersByTime(1)
    expect(store.getContent(id)).toBe('# 边打边存')
  })

  it('连续输入只保留最后一次定时器，不重复落盘旧值', async () => {
    vi.useFakeTimers()
    const { store, Main, FakeVditor } = await setup()
    store.init('')
    const id = store.state.activeDocId
    const { vd } = await mountMain(Main, FakeVditor)

    vd.value = '第一版'
    vd.options.input()
    vi.advanceTimersByTime(500)
    vd.value = '第二版'
    vd.options.input()
    vi.advanceTimersByTime(999)
    expect(store.getContent(id)).toBe('') // 第一次的定时器已被清掉
    vi.advanceTimersByTime(1)
    expect(store.getContent(id)).toBe('第二版')
  })

  it('卸载时强制落盘，绕过防抖', async () => {
    const { store, Main, FakeVditor } = await setup()
    store.init('')
    const id = store.state.activeDocId
    const { wrapper, vd } = await mountMain(Main, FakeVditor)

    vd.value = '# 离开前的内容'
    wrapper.unmount()

    expect(store.getContent(id)).toBe('# 离开前的内容')
  })

  it('保存失败只在成功→失败边沿弹一次错，恢复后再失败会再次提示', async () => {
    const { store, Main, FakeVditor } = await setup()
    store.init('')
    const { wrapper, vd } = await mountMain(Main, FakeVditor)
    const id = store.state.activeDocId
    vd.value = '内容'

    vi.spyOn(store, 'saveContent').mockReturnValue(false)
    wrapper.vm.persist(id)
    wrapper.vm.persist(id) // 防抖会反复重试——不能逐次刷屏
    expect(wrapper.vm.$message).toHaveBeenCalledTimes(1)

    store.saveContent.mockReturnValue(true)
    wrapper.vm.persist(id) // 成功一次，边沿复位
    store.saveContent.mockReturnValue(false)
    wrapper.vm.persist(id)
    expect(wrapper.vm.$message).toHaveBeenCalledTimes(2)
  })

  it('图床上传成功后把 Markdown 图片语法插入编辑器', async () => {
    const { store, Main, FakeVditor } = await setup()
    store.init('')
    const { wrapper, vd } = await mountMain(Main, FakeVditor)

    wrapper.vm.onUploadLoad({
      currentTarget: {
        status: 200,
        response: JSON.stringify({
          code: 'success',
          data: { filename: 'pic.png', url: 'https://sm.ms/pic.png' }
        })
      }
    })

    expect(vd.value).toContain('![pic.png](https://sm.ms/pic.png)')
  })

  it('图床返回非 200 时提示错误且不插入内容', async () => {
    const { store, Main, FakeVditor } = await setup()
    store.init('')
    const { wrapper, vd } = await mountMain(Main, FakeVditor)
    const before = vd.value

    wrapper.vm.onUploadLoad({
      currentTarget: { status: 413, statusText: 'Payload Too Large', response: '' }
    })

    expect(wrapper.vm.$message).toHaveBeenCalledWith(expect.objectContaining({ type: 'error' }))
    expect(vd.value).toBe(before)
  })
})
