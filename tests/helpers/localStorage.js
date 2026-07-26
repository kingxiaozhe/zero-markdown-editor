/**
 * 内存版 localStorage，供各测试文件复用。
 * 每次调用返回全新实例并挂到 global，杜绝用例间状态泄漏。
 *
 * @format
 */

export function installLocalStorageMock() {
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

export default installLocalStorageMock
