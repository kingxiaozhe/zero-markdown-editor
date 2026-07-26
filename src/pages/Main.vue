<!-- @format -->

<template>
  <div v-loading="isLoading" class="index-page">
    <HeaderNav @toggle-sidebar="onToggleSidebar" />
    <div class="index-page__body">
      <Sidebar v-if="!isMobile" :collapsed="sidebarCollapsed" @toggle-sidebar="onToggleSidebar" />
      <div
        class="index-page__editor"
        :style="{ marginLeft: isMobile ? 0 : sidebarCollapsed ? '48px' : '260px' }"
      >
        <div id="vditor" class="vditor" />
      </div>
    </div>
  </div>
</template>

<script>
import Vditor from 'vditor'
import HeaderNav from './partials/HeaderNav.vue'
import Sidebar from '@components/Sidebar.vue'
import store from '@store/documents'
import { trackEvent } from '@helper/analytics'

const SAVE_DEBOUNCE_MS = 1000
const MOBILE_BREAKPOINT = 960
const UPLOAD_MAX_BYTES = 5 * 1024 * 1024

export default {
  name: 'MainPage',

  components: {
    HeaderNav,
    Sidebar
  },

  data() {
    return {
      isLoading: true,
      isMobile: window.innerWidth <= MOBILE_BREAKPOINT,
      sidebarCollapsed: window.innerWidth <= MOBILE_BREAKPOINT,
      vditor: null,
      saveTimer: null,
      saveFailed: false
    }
  },

  computed: {
    activeDocId() {
      return store.state.activeDocId
    },
    documents() {
      return store.state.documents
    }
  },

  watch: {
    /**
     * 文档切换的唯一入口——无论是侧边栏点选、删除后自动切换，还是顶栏导入新文档，
     * 都会走到这里。旧实现把落盘逻辑散在各个回调里，且靠 $root 事件总线通知，
     * 现在统一收敛为「先存旧的，再载新的」。
     */
    activeDocId(newId, oldId) {
      // oldId 已被删除时不能回写，否则会给已删文档留下孤儿正文
      const oldStillExists = oldId && this.documents.some((doc) => doc.id === oldId)
      if (oldStillExists) this.persist(oldId)
      this.loadContent(newId)
    }
  },

  mounted() {
    this.initVditor()
    this.$nextTick(() => {
      this.isLoading = false
    })
    window.addEventListener('resize', this.onResize)
  },

  beforeUnmount() {
    this.persist(this.activeDocId)
    window.removeEventListener('resize', this.onResize)
    if (this.saveTimer) clearTimeout(this.saveTimer)
  },

  methods: {
    onResize() {
      this.isMobile = window.innerWidth <= MOBILE_BREAKPOINT
    },

    onToggleSidebar() {
      this.sidebarCollapsed = !this.sidebarCollapsed
      trackEvent('sidebar_toggle', 'sidebar', this.sidebarCollapsed ? 'collapse' : 'expand')
    },

    initVditor() {
      const that = this
      this.vditor = new Vditor('vditor', {
        width: '100%',
        height: '0',
        tab: '\t',
        counter: '999999',
        typewriterMode: true,
        mode: 'sv',
        // vditor 自带缓存必须保持关闭：持久化由 store/documents 独家接管，
        // 打开会与 arya_doc_* 双写冲突
        cache: { enable: false },
        preview: {
          delay: 100,
          show: !this.isMobile
        },
        outline: true,
        upload: {
          max: UPLOAD_MAX_BYTES,
          handler(file) {
            const formData = new FormData()
            for (const key in file) {
              formData.append('smfile', file[key])
            }
            const request = new XMLHttpRequest()
            request.open('POST', 'https://sm.ms/api/upload')
            request.onload = that.onUploadLoad
            request.send(formData)
          }
        },
        input: () => {
          that.debouncedSave()
        },
        after: () => {
          this.loadContent(this.activeDocId)
        }
      })
    },

    /** 取编辑器当前内容写入指定文档 */
    persist(id) {
      if (this.saveTimer) {
        clearTimeout(this.saveTimer)
        this.saveTimer = null
      }
      if (!id || !this.vditor || typeof this.vditor.getValue !== 'function') return
      const ok = store.saveContent(id, this.vditor.getValue())
      if (!ok) {
        // 只在成功→失败的边沿提示一次：防抖每秒都会重试，逐次弹错会刷屏
        if (!this.saveFailed) {
          this.saveFailed = true
          this.$message({
            type: 'error',
            message: '保存失败：浏览器本地存储空间已满，请删除部分文档或导出备份'
          })
        }
        return
      }
      this.saveFailed = false
    },

    loadContent(id) {
      if (!this.vditor) return
      this.vditor.setValue(id ? store.getContent(id) : '')
      this.vditor.focus()
    },

    debouncedSave() {
      if (this.saveTimer) clearTimeout(this.saveTimer)
      this.saveTimer = setTimeout(() => {
        this.saveTimer = null
        this.persist(this.activeDocId)
      }, SAVE_DEBOUNCE_MS)
    },

    onUploadLoad(oEvent) {
      const currentTarget = oEvent.currentTarget
      if (currentTarget.status !== 200) {
        trackEvent('editor_image_upload_error', 'editor', currentTarget.statusText)
        return this.$message({
          type: 'error',
          message: `${currentTarget.status} ${currentTarget.statusText}`
        })
      }

      const resp = JSON.parse(currentTarget.response)
      if (resp.code === 'invalid_source') {
        trackEvent('editor_image_upload_invalid', 'editor', resp.message)
        return this.$message({ type: 'error', message: resp.message })
      }

      let imgMdStr = ''
      if (resp.code === 'image_repeated') {
        imgMdStr = `![](${resp.images})`
      } else if (resp.code === 'success' || resp.success) {
        imgMdStr = `![${resp.data.filename}](${resp.data.url})`
      }
      this.vditor.insertValue(imgMdStr)
      trackEvent('editor_image_upload_success', 'editor', resp.data ? resp.data.filename : '')
    }
  }
}
</script>

<style lang="less">
@import './../assets/styles/style.less';

.index-page {
  width: 100%;
  min-height: 100vh;
  height: 100%;
  background-color: @white;
  display: flex;
  flex-direction: column;

  .index-page__body {
    flex: 1;
    display: flex;
    margin-top: @header-height;
    margin-left: auto;
    margin-right: auto;
    min-height: calc(100vh - @header-height);
    overflow: hidden;
    position: relative;
  }

  .index-page__editor {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    padding: 2rem;
    max-width: @max-body-width;
    margin: 0 auto;
    width: 100%;
    transition: all 0.3s ease;
  }

  .vditor {
    flex: 1;
    height: 100%;
    min-height: calc(100vh - @header-height - 48px);
    text-align: left;
    overflow: hidden;

    .vditor-toolbar {
      border-bottom: none;
      background-color: #fcfcfc;
    }

    .vditor-content {
      height: auto;
      min-height: auto;
      border-top: none;
    }
  }

  .vditor-reset {
    font-size: 14px;
  }

  .vditor-textarea {
    font-size: 14px;
    height: 100% !important;
  }
}

@media (max-width: 960px) {
  .index-page {
    .index-page__editor {
      padding: 10px;
    }

    .vditor {
      min-height: calc(100vh - 60px - 20px);
    }
  }
}
</style>
