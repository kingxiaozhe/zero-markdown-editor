/** @format */

import { createApp } from 'vue'
import { registerSvgSprite } from '@assets/icons'

import App from './App.vue'
import router from './router'
import Icon from '@components/Icon.vue'
import store from '@store/documents'
import defaultText from '@config/default'
import { installElement } from './plugins/element'
import './registerServiceWorker'

import './assets/styles/style.less'
import 'vditor/dist/index.css'

// 必须在挂载前初始化：导出页是独立路由，直接硬刷新 /export/png 时
// Main.vue 不会挂载，若把初始化放在它的 created 里，store 会是空的
store.init(defaultText)

registerSvgSprite()

const app = createApp(App)

app.use(router)
installElement(app)
app.component('Icon', Icon)

app.mount('#app')
