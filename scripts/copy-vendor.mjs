/**
 * 把 html-to-docx 的浏览器版拷进 public/vendor/。
 *
 * ExportDocx 页面在点击导出时才动态 <script> 注入 /vendor/html-to-docx.browser.js，
 * 以避免这个几百 KB 的库进入首屏包体。该文件由本脚本在 dev/build 前生成，
 * 并已加入 .gitignore——不要提交它。
 *
 * @format
 */

import { cpSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const src = resolve(root, 'node_modules/@turbodocx/html-to-docx/dist/html-to-docx.browser.js')
const destDir = resolve(root, 'public/vendor')

mkdirSync(destDir, { recursive: true })
cpSync(src, resolve(destDir, 'html-to-docx.browser.js'))

console.log('[vendor] html-to-docx.browser.js → public/vendor/')
