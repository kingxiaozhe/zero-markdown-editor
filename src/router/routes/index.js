/**
 * 自动聚合本目录下的路由片段。新增业务路由只需在此目录下加文件，无需改动本文件。
 * （对应旧栈的 require.context）
 *
 * @format
 */

const modules = import.meta.glob('./*.js', { eager: true })

let configArray = []

Object.keys(modules).forEach((key) => {
  if (key === './index.js') return
  configArray = configArray.concat(modules[key].default)
})

export default configArray
