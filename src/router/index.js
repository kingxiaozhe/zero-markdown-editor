/** @format */

import { createRouter, createWebHistory } from 'vue-router'
import beforeEachHooks from './beforeEachHooks'
import routesMapConfig from './routes'
import commonRoutesMap from './commonRoutes'

const router = createRouter({
  /*
    createWebHistory 的入参即旧版的 base：整个单页应用服务在 /app/ 下就传 '/app/'。
    @reference https://router.vuejs.org/zh/api/#createwebhistory
  */
  history: createWebHistory('/'),
  linkActiveClass: 'active',
  // vue-router 4 用 top/left，不再是 x/y
  scrollBehavior: () => ({ top: 0 }),
  routes: routesMapConfig.concat(commonRoutesMap)
})

Object.values(beforeEachHooks).forEach((hook) => {
  router.beforeEach(hook)
})

export default router
