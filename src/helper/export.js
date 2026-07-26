/** @format */
import html2canvas from 'html2canvas'
import { Canvg } from 'canvg'

let TARGET_WIDTH = 960
let TARGET_HEIGHT = 800

const MARGIN_WIDTH = 50
const MARGIN_HEIGHT = 80
const RADIUS = 6

const SHADOW_X = 0
const SHADOW_Y = 40
const SHADOW_BLUR = 50
const SHADOW_COLOR = 'rgba(0, 0, 0, 0.21)'

function drawRoundedRec(origCanvas, scale) {
  const roundCanvas = document.createElement('canvas')
  roundCanvas.width = TARGET_WIDTH * scale
  roundCanvas.height = TARGET_HEIGHT * scale

  const roundCtx = roundCanvas.getContext('2d')
  const roundRadius = RADIUS * scale
  const x1 = roundRadius
  const y1 = 0
  const x2 = x1 + roundCanvas.width - 2 * roundRadius
  const y2 = y1
  const x3 = x2 + roundRadius
  const y3 = roundRadius
  const x4 = x3
  const y4 = y3 + roundCanvas.height - 2 * roundRadius
  const x5 = x2
  const y5 = y4 + roundRadius
  const x6 = x1
  const y6 = y5
  const x7 = x6 - roundRadius
  const y7 = y4
  const x8 = x7
  const y8 = y3
  roundCtx.beginPath()
  roundCtx.moveTo(x1, y1)
  roundCtx.lineTo(x2, y2)
  roundCtx.quadraticCurveTo(x3, y2, x3, y3)
  roundCtx.lineTo(x4, y4)
  roundCtx.quadraticCurveTo(x4, y5, x5, y5)
  roundCtx.lineTo(x6, y6)
  roundCtx.quadraticCurveTo(x7, y6, x7, y7)
  roundCtx.lineTo(x8, y8)
  roundCtx.quadraticCurveTo(x8, y1, x1, y1)
  roundCtx.clip()
  roundCtx.drawImage(origCanvas, 0, 0)
  return roundCanvas
}

function drawShadow(origCanvas) {
  const bgdCanvas = document.createElement('canvas')
  bgdCanvas.width = origCanvas.width + MARGIN_WIDTH
  bgdCanvas.height = origCanvas.height + MARGIN_HEIGHT
  const ctx = bgdCanvas.getContext('2d')

  ctx.shadowOffsetX = SHADOW_X
  ctx.shadowOffsetY = SHADOW_Y
  ctx.shadowBlur = SHADOW_BLUR
  ctx.shadowColor = SHADOW_COLOR
  ctx.drawImage(origCanvas, MARGIN_WIDTH / 2, 0)
  return bgdCanvas
}

/**
 * html2canvas 抓不全 SVG（mermaid 流程图/甘特图等），先用 canvg 把每个 SVG
 * 就地渲染成等尺寸 canvas 顶替上去，截完再还原。
 *
 * @param {Element} targetElem - 所要导出目标 DOM
 * @returns {Promise<Array<{parent: Element, svg: Element, canvas: HTMLCanvasElement}>>} 供还原用的替换记录
 */
const handleCaptureSvg = async (targetElem) => {
  const replacements = []
  const svgElems = targetElem.querySelectorAll('svg')

  for (const node of svgElems) {
    const parent = node.parentNode
    if (!parent) continue

    try {
      const svgXml = new XMLSerializer().serializeToString(node)
      const svgRect = node.getBoundingClientRect()

      const canvas = document.createElement('canvas')
      canvas.width = svgRect.width
      canvas.height = svgRect.height

      const renderer = Canvg.fromString(canvas.getContext('2d'), svgXml, {
        ignoreMouse: true,
        ignoreAnimation: true,
        ignoreDimensions: false,
        ignoreClear: true
      })
      // canvg 4 的 render 是异步的——必须等它画完，否则 html2canvas 抓到的是空白 canvas
      await renderer.render()

      // 用 replaceChild 而非 removeChild + appendChild：后者会把 canvas 挪到父节点末尾，打乱版面
      parent.replaceChild(canvas, node)
      replacements.push({ parent, svg: node, canvas })
    } catch (error) {
      console.error('处理 SVG 时出错:', error)
    }
  }

  return replacements
}

/** 把临时顶替的 canvas 换回原始 SVG，避免导出后页面里的图表变成死图 */
const restoreSvg = (replacements) => {
  replacements.forEach(({ parent, svg, canvas }) => {
    try {
      parent.replaceChild(svg, canvas)
    } catch (error) {
      console.error('还原 SVG 时出错:', error)
    }
  })
}

export const generateScreenshot = async (targetDom) => {
  const replacements = await handleCaptureSvg(targetDom)

  try {
    const domStyleObj = getComputedStyle(targetDom)
    TARGET_WIDTH = +domStyleObj.width.replace(`px`, '')
    TARGET_HEIGHT = +domStyleObj.height.replace(`px`, '')

    const scale = window.devicePixelRatio
    const origCanvas = await html2canvas(targetDom, {
      scale,
      allowTaint: true,
      useCORS: true,
      backgroundColor: '#fefefe',
      imageTimeout: 0,
      logging: false
    })
    const roundCanvas = drawRoundedRec(origCanvas, scale)
    return drawShadow(roundCanvas)
  } finally {
    restoreSvg(replacements)
  }
}
