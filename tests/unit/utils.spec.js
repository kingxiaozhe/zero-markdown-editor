/** @format */

import { makeUpZero, getTimestamp, getExportFileName, updateHtmlStyle } from '@helper/utils'

const RealDate = Date

/** 固定系统时间；传入的字符串按本地时区解析，结果与运行环境时区无关 */
function mockDate(localIso) {
  global.Date = class extends RealDate {
    constructor(...args) {
      super()
      if (args.length === 0) return new RealDate(localIso)
      return new RealDate(...args)
    }
    static now() {
      return new RealDate(localIso).getTime()
    }
  }
}

function mockPathname(pathname) {
  delete global.window.location
  global.window.location = { pathname }
}

describe('helper/utils', () => {
  afterEach(() => {
    global.Date = RealDate
  })

  // ------------------------------ makeUpZero ------------------------------
  describe('makeUpZero', () => {
    it('个位数补前导零', () => {
      expect(makeUpZero(0)).toBe('00')
      expect(makeUpZero(5)).toBe('05')
      expect(makeUpZero(9)).toBe('09')
    })

    it('两位数原样返回（数字类型）', () => {
      expect(makeUpZero(10)).toBe(10)
      expect(makeUpZero(59)).toBe(59)
    })

    it('无参数时按 0 处理', () => {
      expect(makeUpZero()).toBe('00')
    })
  })

  // ------------------------------ getTimestamp ------------------------------
  describe('getTimestamp', () => {
    it('输出 yy-MM-dd-HHmmss 格式', () => {
      mockDate('2026-07-20T14:05:09')
      expect(getTimestamp()).toBe('26-07-20-140509')
    })

    it('月/日/时/分/秒均补零', () => {
      mockDate('2026-01-02T03:04:05')
      expect(getTimestamp()).toBe('26-01-02-030405')
    })

    it('午夜边界正确', () => {
      mockDate('2026-12-31T00:00:00')
      expect(getTimestamp()).toBe('26-12-31-000000')
    })

    it('已知取巧点：年份靠 replace("20","") 截断，2000 年代之外会失真', () => {
      // 现实现是 `${getFullYear()}`.replace('20', '')，2107 年不含 "20" 故原样返回 4 位
      mockDate('2107-05-06T07:08:09')
      expect(getTimestamp()).toBe('2107-05-06-070809')
    })
  })

  // --------------------------- getExportFileName ---------------------------
  describe('getExportFileName', () => {
    it('扩展名取自路由末段', () => {
      mockDate('2026-07-20T14:05:09')
      mockPathname('/export/png')
      expect(getExportFileName()).toBe('arya-26-07-20-140509.png')
    })

    it('不同导出路由产出不同扩展名', () => {
      mockDate('2026-07-20T14:05:09')
      mockPathname('/export/pdf')
      expect(getExportFileName()).toBe('arya-26-07-20-140509.pdf')
      mockPathname('/export/docx')
      expect(getExportFileName()).toBe('arya-26-07-20-140509.docx')
    })

    it('文件名统一以 arya- 开头', () => {
      mockDate('2026-07-20T14:05:09')
      mockPathname('/export/png')
      expect(getExportFileName().startsWith('arya-')).toBe(true)
    })
  })

  // --------------------------- updateHtmlStyle ---------------------------
  describe('updateHtmlStyle', () => {
    it('放开 html 的 overflow 与 height，供导出页整页截图', () => {
      const html = document.querySelector('html')
      html.style.overflow = 'hidden'
      html.style.height = '100%'

      updateHtmlStyle()

      expect(html.style.overflow).toBe('auto')
      expect(html.style.height).toBe('auto')
    })
  })
})
