/** @format */

import js from '@eslint/js'
import pluginVue from 'eslint-plugin-vue'
import prettier from 'eslint-config-prettier'
import globals from 'globals'

export default [
  {
    ignores: ['dist/**', 'public/**', 'tests/coverage/**', 'node_modules/**']
  },

  js.configs.recommended,
  ...pluginVue.configs['flat/recommended'],
  // 放最后，关掉所有与 prettier 冲突的格式类规则
  prettier,

  {
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.node
      }
    },
    rules: {
      'no-console': 'off',
      'no-useless-escape': 'off',
      // 生产代码不允许留断点——旧代码在 helper/analytics.js 里踩过这个坑
      'no-debugger': 'error',
      'vue/multi-word-component-names': 'off'
    }
  },

  {
    files: ['tests/**/*.js'],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
        // vite.config.js 里开了 test.globals: true
        describe: 'readonly',
        it: 'readonly',
        expect: 'readonly',
        vi: 'readonly',
        beforeEach: 'readonly',
        afterEach: 'readonly',
        beforeAll: 'readonly',
        afterAll: 'readonly'
      }
    }
  }
]
