/** @format */

import { appTitle } from '@config/constant'
import Frame from '@pages/partials/Frame.vue'
import NotFound from '@pages/partials/NotFound.vue'

export default [
  {
    path: '/',
    meta: {
      title: appTitle
    },
    component: () => import('@pages/Main.vue')
  },
  {
    path: '/about-arya',
    meta: {
      title: `关于 | ${appTitle}`
    },
    component: Frame,
    children: [
      {
        // vue-router 4 的子路由不再用 '/' 表示默认子路由，改为空字符串
        path: '',
        meta: {
          title: `关于 | ${appTitle}`
        },
        component: () => import('@pages/About.vue')
      }
    ]
  },
  {
    path: '/index',
    redirect: '/'
  },
  {
    // vue-router 4 移除了 '*' 通配，改用带参数的正则匹配
    path: '/:pathMatch(.*)*',
    meta: {
      title: 'Page Not Found'
    },
    component: NotFound
  }
]
