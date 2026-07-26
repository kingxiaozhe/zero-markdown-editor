<!-- @format -->

<template>
  <div id="app" style="text-autospace: normal">
    <router-view />
  </div>
</template>

<script>
export default {
  name: 'App'
}
</script>

<style lang="less">
// 全局样式与 vditor 样式已在 main.js 统一引入，此处只留 #app 自身
#app {
  font-family: 'Avenir', Helvetica, Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-align: center;
  color: #2c3e50;
}
</style>
