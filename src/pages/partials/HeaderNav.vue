<!-- @format -->

<template>
  <header class="header-wrapper">
    <h1 class="header-area">
      <a href="/" class="header-link" target="_self">
        <img
          class="mark-markdown"
          src="@assets/images/markdown.png"
          alt="Arya 在线 Markdown 编辑器 Logo"
        />
        <strong v-if="!isMobile" class="header-text">{{ titleText }}</strong>
      </a>
      <nav class="button-group">
        <a
          v-if="!isMobile"
          href="https://wechat.jeffjade.com/"
          class="header-link"
          target="_blank"
          rel="noopener"
        >
          <span class="hint--bottom" aria-label="公众号 Markdown 排版">
            <icon class="header-icon" name="wechat" />
          </span>
        </a>
        <a href="https://www.niceshare.site/" class="header-link" target="_blank" rel="noopener">
          <span class="hint--bottom" aria-label="逍遥自在轩">
            <icon class="header-icon" name="homepage" />
          </span>
        </a>
        <a href="https://www.lovejade.cn/" class="header-link" target="_blank" rel="noopener">
          <span class="hint--bottom" aria-label="清风明月轩">
            <icon class="header-icon" name="home" />
          </span>
        </a>
        <a
          v-if="!isMobile"
          href="https://x.com/MarshalXuan"
          class="header-link"
          target="_blank"
          rel="noopener"
        >
          <span class="hint--bottom" aria-label="X - 轩帅">
            <icon class="header-icon" name="x" />
          </span>
        </a>
        <a
          v-if="!isMobile"
          href="https://github.com/nicejade"
          class="header-link"
          target="_blank"
          rel="noopener"
        >
          <span class="hint--bottom" aria-label="作者 Github">
            <icon class="header-icon" name="github" />
          </span>
        </a>
        <router-link to="/about-arya" class="header-link">
          <span class="hint--bottom" aria-label="关于 Arya">
            <icon class="header-icon" name="document" />
          </span>
        </router-link>
        <span class="hint--bottom" aria-label="导入文件" @click="onImportClick">
          <icon class="header-icon" name="upload" />
        </span>
        <el-dropdown trigger="click" @command="handleCommand">
          <span class="hint--bottom el-dropdown-link" aria-label="设置">
            <icon class="header-icon" name="setting" />
          </span>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item disabled>
                <icon class="dropdown-icon" name="set-style" />
                <span class="dropdown-text">自定义样式</span>
              </el-dropdown-item>
              <el-dropdown-item command="/export/ppt" divided>
                <icon class="dropdown-icon" name="preview" />
                <span class="dropdown-text">{{ exportTextMap['/export/ppt'] }}</span>
              </el-dropdown-item>
              <el-dropdown-item command="/export/png" divided>
                <icon class="dropdown-icon" name="download" />
                <span class="dropdown-text">{{ exportTextMap['/export/png'] }}</span>
              </el-dropdown-item>
              <el-dropdown-item command="/export/pdf">
                <icon class="dropdown-icon" name="download" />
                <span class="dropdown-text">{{ exportTextMap['/export/pdf'] }}</span>
              </el-dropdown-item>
              <el-dropdown-item command="/export/docx">
                <icon class="dropdown-icon" name="download" />
                <span class="dropdown-text">{{ exportTextMap['/export/docx'] }}</span>
              </el-dropdown-item>
              <el-dropdown-item disabled divided>
                <icon class="dropdown-icon" name="download" />
                <span class="dropdown-text">导出 HTML</span>
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
        <span
          v-if="!isMobile"
          class="hint--bottom full-screen"
          aria-label="全屏"
          @click="onFullScreenClick"
        >
          <icon class="header-icon" name="full-screen" />
        </span>
      </nav>
    </h1>
  </header>
</template>

<script>
import 'hint.css'
import { appTitle, exportTextMap } from '@config/constant'
import store from '@store/documents'
import { trackEvent } from '@helper/analytics'

const MOBILE_BREAKPOINT = 960

export default {
  name: 'HeaderNav',

  emits: ['toggle-sidebar'],

  data() {
    return {
      isMobile: window.innerWidth <= MOBILE_BREAKPOINT,
      titleText: appTitle,
      exportTextMap
    }
  },

  methods: {
    launchFullScreen() {
      const element = document.getElementById('vditor')
      if (!element) return
      if (element.requestFullscreen) {
        element.requestFullscreen()
      } else if (element.webkitRequestFullscreen) {
        element.webkitRequestFullscreen()
      }
    },

    cancelFullScreen() {
      if (document.exitFullscreen) {
        document.exitFullscreen()
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen()
      }
    },

    onFullScreenClick() {
      const isFullScreen = document.fullscreenElement || document.webkitFullscreenElement
      isFullScreen ? this.cancelFullScreen() : this.launchFullScreen()
      trackEvent('header_full_screen', 'header', isFullScreen ? 'exit' : 'enter')
    },

    handleCommand(command) {
      if (!command) return
      this.$router.push(command)
      trackEvent('header_export', 'header', command)
    },

    onImportClick() {
      trackEvent('header_import_click', 'header')
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = '.md,.markdown,text/markdown'
      input.onchange = (event) => {
        const file = event.target.files[0]
        if (!file) return
        const reader = new FileReader()
        reader.onload = (loadEvent) => {
          const content = loadEvent.target.result
          const title = (file.name || '').replace(/\.(md|markdown)$/i, '') || '导入的文档'
          // 走 store 后侧边栏会自动出现新文档；旧实现靠 $root.$emit 通知，Vue 3 已无此 API
          try {
            store.importMarkdown(title, content)
            trackEvent('header_import_success', 'header', title)
          } catch (error) {
            // 大文件撑爆 localStorage 配额时 store 会回滚建档并抛出
            console.error('导入失败:', error)
            this.$message({ type: 'error', message: '导入失败：浏览器本地存储空间不足' })
            trackEvent('header_import_error', 'header', title)
          }
        }
        reader.readAsText(file)
      }
      input.click()
    }
  }
}
</script>

<style lang="less">
@import './../../assets/styles/style.less';

[class*='hint--']:after {
  border-radius: 3px;
}

.el-popper[x-placement^='bottom'] {
  margin-top: 10px;
}

.el-dropdown .el-dropdown-link {
  height: @header-height;
  .flex-box-center(column);
}

.hint--bottom {
  cursor: pointer;
  pointer-events: all;
}

.el-dropdown-menu {
  margin: 0;

  .dropdown-icon {
    fill: @deep-black;
    vertical-align: middle;
    margin-right: 10px;
  }

  .dropdown-text {
    vertical-align: middle;
  }
}

.header-wrapper {
  position: fixed;
  top: 0;
  width: 100%;
  height: @header-height;
  line-height: @header-height;
  z-index: @hint-css-zindex;
  background-color: #fff;
  box-shadow: 0 0 12px 2px rgba(0, 0, 0, 0.1);
  transition:
    border 0.5s cubic-bezier(0.455, 0.03, 0.515, 0.955),
    background 0.5s cubic-bezier(0.455, 0.03, 0.515, 0.955);

  .header-area {
    width: 100%;
    height: 100%;
    padding: 0 2rem;
    max-width: @max-body-width;
    margin: auto;
    text-align: left;

    .header-link {
      display: inline-flex;
      height: @header-height;
      line-height: @header-height;

      .mark-markdown {
        width: @header-height;
        vertical-align: middle;
      }

      .header-text {
        margin-left: 10px;
        font-size: @font-medium;
        color: transparent;
        background-clip: text;
        background-image: linear-gradient(to right, #000000, #434343);
        vertical-align: middle;
      }
    }

    .button-group {
      float: right;

      .header-icon {
        margin: 0 10px;
        fill: @deep-black;
      }

      .full-screen {
        margin-right: -10px;
      }
    }
  }
}

@media (max-width: 960px) {
  .header-wrapper {
    .header-area {
      display: flex;
      width: 100%;
      padding: 0 10px;
      .flex-box-center(row, space-between);

      .header-link {
        display: inline;
      }
    }
  }
}
</style>
