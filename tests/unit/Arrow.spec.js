/** @format */

import { shallowMount } from '@vue/test-utils'
import Arrow from '@/components/icons/Arrow.vue'

/**
 * jsdom 会把内联样式里的颜色规范化成 rgb() 形式（旧版 jsdom 11 原样返回 hex），
 * 因此断言统一比较规范化后的值，而不是写死某种表示形式。
 */
function hexToRgb(hex) {
  const full = hex.length === 4 ? hex.replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3') : hex
  const [r, g, b] = full
    .slice(1)
    .match(/.{2}/g)
    .map((pair) => parseInt(pair, 16))
  return `rgb(${r}, ${g}, ${b})`
}

const DEFAULT_COLOR = '#479537'

function borderColorOf(wrapper) {
  return wrapper.find('.arrow-component').element.style.borderColor
}

describe('Arrow.vue', () => {
  describe('props.direction', () => {
    it('传入合法方向时应用该方向', () => {
      const wrapper = shallowMount(Arrow, { props: { direction: 'right' } })
      expect(wrapper.classes()).toContain('right')
    })

    it('传入非法方向时回落为 left', () => {
      const wrapper = shallowMount(Arrow, { props: { direction: '~~left' } })
      expect(wrapper.classes()).toContain('left')
    })

    it('不传方向时默认 left', () => {
      const wrapper = shallowMount(Arrow)
      expect(wrapper.classes()).toContain('left')
    })
  })

  describe('props.color', () => {
    it('传入合法 hex 时应用该颜色', () => {
      const wrapper = shallowMount(Arrow, { props: { color: '#666666' } })
      expect(borderColorOf(wrapper)).toBe(hexToRgb('#666666'))
    })

    it('支持三位简写 hex', () => {
      const wrapper = shallowMount(Arrow, { props: { color: '#f00' } })
      expect(borderColorOf(wrapper)).toBe('rgb(255, 0, 0)')
    })

    it('传入非法颜色时回落为默认色', () => {
      const wrapper = shallowMount(Arrow, { props: { color: '#666 666#' } })
      expect(borderColorOf(wrapper)).toBe(hexToRgb(DEFAULT_COLOR))
    })

    it('不传颜色时使用默认色', () => {
      const wrapper = shallowMount(Arrow)
      expect(borderColorOf(wrapper)).toBe(hexToRgb(DEFAULT_COLOR))
    })
  })
})
