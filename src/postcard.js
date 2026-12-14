import { letter } from './config.js'

// 逐层合成当下的雪景与 WebGL 帧，照片不包含按钮、弹窗或用户的愿望。
export async function postcard(scene) {
  const bg = document.getElementById('valley')
  if (!bg.naturalWidth) await bg.decode()
  const canvas = document.createElement('canvas')
  const w = innerWidth,
    h = innerHeight
  const scale = Math.max(1, Math.min(2, 2160 / Math.max(w, h)))
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  const ctx = canvas.getContext('2d')
  ctx.scale(scale, scale)
  const cover = Math.max(w / bg.naturalWidth, h / bg.naturalHeight)
  const bw = bg.naturalWidth * cover,
    bh = bg.naturalHeight * cover
  ctx.save()
  ctx.filter = getComputedStyle(bg).filter
  ctx.drawImage(bg, (w - bw) / 2, (h - bh) * 0.73, bw, bh)
  ctx.restore()
  scene.render(0)
  ctx.drawImage(document.getElementById('tree'), 0, 0, w, h)
  const shade = ctx.createLinearGradient(0, 0.76 * h, 0, h)
  shade.addColorStop(0, '#010a1c00')
  shade.addColorStop(1, '#01091d99')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage(document.getElementById('air'), 0, 0, w, h)
  const size = Math.max(18, Math.min(w * 0.052, h * 0.038))
  ctx.font = size + 'px Vibes, serif'
  ctx.fillStyle = '#ffebbc'
  ctx.shadowColor = '#010817'
  ctx.shadowBlur = 6
  ctx.textAlign = 'center'
  ctx.fillText('Christmas ' + letter.year, w * 0.5, h - size * 0.7)
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(URL.createObjectURL(blob)) : reject(new Error('Cannot encode image'))),
      'image/png',
    )
  })
}
