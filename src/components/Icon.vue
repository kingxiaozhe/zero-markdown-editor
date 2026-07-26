<!-- @format -->

<template>
  <svg class="svg-icon" :class="iconClass" aria-hidden="true">
    <use :href="symbolId" />
  </svg>
</template>

<script>
export default {
  name: 'Icon',

  props: {
    /** src/assets/icons 下的 svg 文件名（不含扩展名） */
    name: {
      type: String,
      required: true
    }
  },

  computed: {
    // 与 vite.config.js 里 createSvgIconsPlugin 的 symbolId: 'icon-[name]' 对应
    symbolId() {
      return `#icon-${this.name}`
    },
    iconClass() {
      return `icon-${this.name}`
    }
  }
}
</script>

<style lang="less">
@import './../assets/styles/style.less';

.svg-icon {
  width: @font-medium;
  height: @font-medium;
}
</style>
