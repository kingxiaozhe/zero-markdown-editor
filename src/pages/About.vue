<!-- @format -->

<template>
  <PreviewVditor :pdata="pdata" @callback="handleCallBack" />
</template>

<script>
import PreviewVditor from '@components/PreviewVditor.vue'
import AboutAryaMd from '@config/about'

export default {
  name: 'AboutArya',

  components: {
    PreviewVditor
  },

  data() {
    return {
      isLoading: true,
      pdata: AboutAryaMd
    }
  },

  created() {},

  mounted() {},

  methods: {
    handleCallBack() {
      this.isLoading = false
    }
  }
}
</script>
