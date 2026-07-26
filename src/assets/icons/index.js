/**
 * SVG 雪碧图。
 *
 * 取代旧栈的 svg-sprite-loader + require.context。原本打算用 vite-plugin-svg-icons，
 * 但该插件停更于 2022 且存在未声明依赖（引用 fast-glob 却不写进 dependencies），
 * 与本次「逃离死工具链」的目标相悖——17 个静态图标不值得为此背一个坏依赖，故自建。
 *
 * 用法：main.js 调一次 registerSvgSprite()，组件里 <icon name="add" />。
 * 新增图标：往本目录丢 svg 文件即可，无需改动任何代码。
 *
 * @format
 */

const modules = import.meta.glob('./*.svg', {
  eager: true,
  query: '?raw',
  import: 'default'
})

const SPRITE_CONTAINER_ID = 'arya-svg-sprite'

const toIconName = (path) => path.replace(/^\.\//, '').replace(/\.svg$/, '')

/** 本目录下所有可用的图标名，供 Icon.vue 校验 props */
export const iconNames = Object.keys(modules).map(toIconName)

/**
 * 把每个 svg 文件转成 <symbol>，塞进一个隐藏容器，
 * 之后组件用 <use href="#icon-{name}"> 引用。
 */
function buildSymbol(path, raw) {
  const name = toIconName(path)
  const viewBox = (raw.match(/viewBox="([^"]*)"/i) || [])[1] || '0 0 24 24'
  const inner = raw
    .replace(/<\?xml[\s\S]*?\?>/i, '')
    .replace(/<!DOCTYPE[\s\S]*?>/i, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<svg[^>]*>/i, '')
    .replace(/<\/svg>\s*$/i, '')

  return `<symbol id="icon-${name}" viewBox="${viewBox}">${inner}</symbol>`
}

export function registerSvgSprite() {
  if (typeof document === 'undefined') return
  if (document.getElementById(SPRITE_CONTAINER_ID)) return

  const symbols = Object.keys(modules)
    .map((path) => buildSymbol(path, modules[path]))
    .join('')

  const container = document.createElement('div')
  container.id = SPRITE_CONTAINER_ID
  container.setAttribute('aria-hidden', 'true')
  container.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'
  container.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg">${symbols}</svg>`

  document.body.prepend(container)
}

export default registerSvgSprite
