/** @format */

import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

const resolveSrc = (dir) => fileURLToPath(new URL(`./src/${dir}`, import.meta.url))

export default defineConfig({
  base: '/',

  plugins: [
    vue(),
  ],

  resolve: {
    // 必须与 vitest 的 test.alias 及编辑器 jsconfig 保持一致
    alias: {
      '@': resolveSrc(''),
      '@helper': resolveSrc('helper'),
      '@config': resolveSrc('config'),
      '@pages': resolveSrc('pages'),
      '@assets': resolveSrc('assets'),
      '@router': resolveSrc('router'),
      '@store': resolveSrc('store'),
      '@components': resolveSrc('components')
    }
  },

  css: {
    preprocessorOptions: {
      less: { javascriptEnabled: true }
    }
  },

  server: {
    host: '0.0.0.0',
    port: 8080,
    open: process.platform === 'darwin'
  },

  build: {
    outDir: 'dist',
    sourcemap: false,
    // 与旧栈 browserslist("> 1%, last 2 versions, not ie <= 8") 大致对齐
    target: 'es2018',
    rollupOptions: {
      output: {
        // Vite 8 底层是 rolldown，manualChunks 只接受函数形式（对象形式会被忽略并告警）
        manualChunks(id) {
          if (id.includes('node_modules/vditor')) return 'vditor'
          if (id.includes('node_modules/element-plus')) return 'element'
          if (id.includes('node_modules/reveal.js')) return 'reveal'
          return undefined
        }
      }
    }
  },

  test: {
    environment: 'jsdom',
    // 暴露 describe/it/expect/vi 等全局，免去每个测试文件重复 import
    globals: true,
    include: ['tests/**/*.spec.js'],
    coverage: {
      provider: 'v8',
      reportsDirectory: './tests/coverage',
      reporter: ['text-summary', 'html'],
      include: ['src/**/*.{js,vue}'],
      exclude: ['src/assets/**', 'src/config/about.js', 'src/config/default.js']
    }
  }
})
