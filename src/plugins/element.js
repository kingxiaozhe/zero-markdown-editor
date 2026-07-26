/**
 * element-plus 按需注册。
 *
 * 旧栈把整包 element-ui 的 CSS（31597 行）vendored 进了 src/assets/styles/element/，
 * 而全项目只用到 4 个组件——这里改为逐组件引入 JS 与样式，其余交给 Vite 摇树。
 * 真正的样式覆盖保留在 src/assets/styles/element.less。
 *
 * 新增 element 组件时：在此处 app.use 并补对应的 style/css 引入，否则组件无样式。
 *
 * @format
 */

import {
  ElButton,
  ElDropdown,
  ElDropdownMenu,
  ElDropdownItem,
  ElLoading,
  ElMessage
} from 'element-plus'

import 'element-plus/es/components/base/style/css'
import 'element-plus/es/components/button/style/css'
import 'element-plus/es/components/dropdown/style/css'
import 'element-plus/es/components/loading/style/css'
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/message-box/style/css'

export function installElement(app) {
  app.use(ElButton)
  app.use(ElDropdown)
  app.use(ElDropdownMenu)
  app.use(ElDropdownItem)
  // 提供 v-loading 指令与 ElLoading.service()
  app.use(ElLoading)

  // 兼容既有写法：this.$message(opts) / this.$message.success() / .error() / .closeAll()
  app.config.globalProperties.$message = ElMessage
}

export default installElement
