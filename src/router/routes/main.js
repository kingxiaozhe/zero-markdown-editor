/** @format */

import { appTitle } from '@config/constant'
import Frame from '@pages/partials/Frame.vue'

export default [
  {
    path: '/export',
    component: Frame,
    meta: {
      title: appTitle
    },
    children: [
      {
        path: 'png',
        meta: {
          title: `导出 PNG | ${appTitle}`
        },
        component: () => import('@pages/ExportImage.vue')
      },
      {
        path: 'pdf',
        meta: {
          title: `导出 PDF | ${appTitle}`
        },
        component: () => import('@pages/ExportPdf.vue')
      },
      {
        path: 'docx',
        meta: {
          title: `导出 Word | ${appTitle}`
        },
        component: () => import('@pages/ExportDocx.vue')
      },
      {
        path: 'ppt',
        meta: {
          title: `PPT 预览 | ${appTitle}`
        },
        component: () => import('@pages/ExportPPT.vue')
      }
    ]
  }
]
