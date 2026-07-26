/**
 * 全局路由前置钩子。router/index.js 会遍历本对象逐个注册。
 *
 * vue-router 4 起，钩子不再需要调用 next()——返回 undefined 即放行。
 *
 * @format
 */

/**
 * 维护 <link rel="canonical">，供搜索引擎去重。
 * canonical 规范要求绝对 URL——旧实现写的是 to.path 这种相对路径，不合规。
 */
function updateCanonical(path) {
  let link = document.querySelector("link[rel='canonical']")
  if (!link) {
    link = document.createElement('link')
    link.setAttribute('rel', 'canonical')
    document.head.appendChild(link)
  }
  link.setAttribute('href', new URL(path, window.location.origin).href)
}

export default {
  updatePageMeta(to) {
    if (to.meta.title) {
      document.title = to.meta.title
    }
  },

  updateCanonicalUrl(to) {
    updateCanonical(to.path)
  }
}
