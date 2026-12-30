import logo from './logo.svg'
import { writeLook, type Look } from './look'
import { picture } from './scene'

/** 1080x1920, the size of an Instagram story. */
export async function makeCard(look: Look) {
  await Promise.all([document.fonts.load('700 40px Grotesk'), document.fonts.load('40px Mono')])
  const mark = new Image(); mark.src = logo; await mark.decode()
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920
  const g = c.getContext('2d')!, shot = picture(1080, 1920)
  g.drawImage(shot.canvas, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle'
  const fit = (text: string, font: string, size: number, width: number) => { g.font = font.replace('$', `${size}px`); const w = g.measureText(text).width; if (w > width) g.font = font.replace('$', `${(size * width) / w}px`) }

  g.fillStyle = '#16181a'
  g.font = '700 46px Grotesk'; g.fillText('Moving to', 540, 232)
  g.font = '700 124px Grotesk'; g.fillText('Followland', 540, 322)

  g.font = '700 46px Grotesk'
  const w = g.measureText(look.name).width + 68, y = Math.max(shot.head - 52, 440)
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(540 - w / 2, y - 38, w, 76, 38); g.fill()
  g.beginPath(); g.moveTo(526, y + 37); g.lineTo(554, y + 37); g.lineTo(540, y + 53); g.fill()
  g.fillStyle = '#16181a'; g.fillText(look.name, 540, y + 1)

  g.fillStyle = '#0b0c10e6'; g.beginPath(); g.roundRect(70, 1452, 940, 284, 36); g.fill()
  g.fillStyle = '#f5f6f8'; fit(`${look.job[0].toUpperCase() + look.job.slice(1)}, new in town`, '700 $ Grotesk', 50, 860)
  g.fillText(`${look.job[0].toUpperCase() + look.job.slice(1)}, new in town`, 540, 1512)
  const parts = writeLook(look).split(';'), lines = look.extras.length ? ['One of a kind', `own design, ${look.extras.length} ${look.extras.length > 1 ? 'shapes' : 'shape'}`] : [parts.slice(0, 5).join(';') + ';', parts.slice(5).join(';')]
  g.fillStyle = '#c9ced8'; lines.forEach((l, i) => { fit(l, '$ Mono', 36, 860); g.fillText(l, 540, 1575 + i * 44) })
  g.drawImage(mark, 540 - 170, 1641, 340, 90)
  return c
}
