import { sign } from './signature.js'
import { letter } from './config.js'

const $ = (s) => document.querySelector(s)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const ease = 'cubic-bezier(.35,.02,.18,1)'

export function createIntro({ onScene, startMusic, sparkle }) {
  const mail = $('#mail'),
    paper = $('#paper'),
    intro = $('#intro'),
    world = $('#world')
  const open = $('#open'),
    enter = $('#enter'),
    skip = $('#skip'),
    ink = $('.letter-ink')
  const signature = $('#signature'),
    year = $('#year')
  let run = 0,
    active = []
  const move = (el, frames, duration, delay = 0, easing = ease) => {
    const animation = el.animate(frames, {
      duration: reduced.matches ? 1 : duration,
      delay: reduced.matches ? 0 : delay,
      easing,
      fill: 'both',
    })
    active.push(animation)
    return animation
  }
  function reset() {
    ++run
    for (const animation of active) animation.cancel()
    active = []
    signature.classList.remove('signing')
    open.disabled = skip.disabled = false
    enter.disabled = true
    for (const el of [mail, $('#front'), paper]) {
      el.style.removeProperty('mask-image')
      el.style.removeProperty('mask-size')
    }
    paper.style.visibility = 'hidden'
    paper.setAttribute('aria-hidden', 'true')
    intro.hidden = false
    world.dataset.state = 'closed'
  }
  function translate(lang) {
    const content = letter[lang]
    $('#caption').textContent = content.title.replace('|', '\n')
    intro.setAttribute('aria-label', content.title.replace('|', ' '))
    $('#greeting').textContent = content.greeting
    // 复用正在书写的行，切换语言时仍可沿用原来的笔迹进度。
    const lines = $('#blessing')
    while (lines.childElementCount > content.lines.length) lines.lastElementChild.remove()
    content.lines.forEach((text, index) => {
      const line = lines.children[index] || lines.appendChild(document.createElement('span'))
      line.textContent = text
    })
    year.textContent = lang === 'en' ? 'Christmas ' + letter.year : letter.year + ' 年圣诞'
    // 调整较长文案的字号，维持信纸布局。
    const maxLen = Math.max(1, ...content.lines.map((x) => Array.from(x).length))
    const scale = Math.min(1, (lang === 'zh' ? 18 : 42) / maxLen, 3.4 / content.lines.length)
    $('#blessing').style.fontSize = scale * (lang === 'zh' ? 4.2 : 5.65) + 'cqw'
  }
  async function unwrap() {
    if (world.dataset.state !== 'closed') return
    const id = ++run
    open.disabled = true
    world.dataset.state = 'opening'
    paper.style.visibility = 'visible'
    const rect = mail.getBoundingClientRect()
    const W = paper.offsetWidth
    const fit = (rect.width * 0.85) / W
    const slide = (dy, s) =>
      'translate(-50%,calc(-50% + ' +
      (rect.y + rect.height * dy - innerHeight * 0.5) +
      'px)) scale(' +
      s +
      ')'
    const seal = $('.wax').getBoundingClientRect()
    move(open, [{ opacity: 1 }, { opacity: 0 }], 380)
    move(
      $('.wax'),
      [
        { transform: 'scale(1)' },
        { transform: 'translateY(-3%) rotate(-7deg) scale(1.13)', offset: 0.45, opacity: 1 },
        { transform: 'translateY(40%) rotate(12deg) scale(.83)', opacity: 0 },
      ],
      710,
    )
    if (!reduced.matches)
      setTimeout(() => {
        if (id === run) sparkle(seal, 0.7)
      }, 320)
    move(
      $('.flap'),
      [
        { transform: 'rotateX(0)', zIndex: 3 },
        { transform: 'rotateX(89deg)', zIndex: 3, offset: 0.48 },
        { transform: 'rotateX(91deg)', zIndex: 0, offset: 0.49 },
        { transform: 'rotateX(178deg)', zIndex: 0 },
      ],
      1140,
      460,
      'cubic-bezier(.45,.03,.22,1)',
    )
    const sleeve = [
      { transform: 'translate(-50%,-50%)' },
      { transform: 'translate(-50%,-50%)', offset: 0.16 },
      { transform: 'translate(-50%,-34%)', offset: 0.34 },
      { transform: 'translate(-50%,-16%)', offset: 0.47 },
      { transform: 'translate(-50%,34%) scale(.97)', offset: 0.69 },
      { transform: 'translate(-50%,41%) scale(.94)', offset: 0.76 },
      { transform: 'translate(-50%,14%) scale(.84)' },
    ]
    move(mail, sleeve, 3000, 0, 'linear')
    move($('#front'), sleeve, 3000, 0, 'linear')
    move($('#front'), [{ opacity: 0 }, { opacity: 1 }], 1, 940)
    move($('#mail .pocket'), [{ opacity: 1 }, { opacity: 0 }], 1, 941)
    // 抽纸前上半页折在背后。越过袋口以后才交换遮挡关系。
    const higher = slide(0.035, Math.min(0.8, fit))
    move(
      paper,
      [
        { transform: slide(0.18, fit), opacity: 0, zIndex: 1 },
        { transform: slide(0.18, fit), opacity: 0, zIndex: 1, offset: 0.31 },
        { transform: slide(0.25, fit), opacity: 1, zIndex: 1, offset: 0.35 },
        { transform: slide(0.33, fit), zIndex: 1, offset: 0.45 },
        { transform: slide(0.22, fit * 0.9), zIndex: 1, offset: 0.55 },
        { transform: higher, zIndex: 1, offset: 0.69 },
        { transform: higher, zIndex: 6, offset: 0.7 },
        { transform: 'translate(-50%,-59%) scale(.95)', zIndex: 6, offset: 0.86 },
        { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, zIndex: 6 },
      ],
      3000,
      0,
      'linear',
    )
    move(
      $('.leaf.top'),
      [
        { transform: 'rotateX(-179deg)', filter: 'brightness(.7)' },
        { transform: 'rotateX(0)', filter: 'brightness(1)' },
      ],
      940,
      2070,
      'ease-in-out',
    )
    move(ink, [{ opacity: 0 }, { opacity: 1 }], 420, 2720)
    move(year, [{ opacity: 0 }, { opacity: 1 }], 460, 6760)
    move(
      enter,
      [
        { opacity: 0, transform: 'translateY(8px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      540,
      7040,
    )
    let start = 2860
    const lines = [$('#greeting'), ...$('#blessing').children]
    const duration = 2180 / lines.length
    for (const line of lines) {
      move(
        line,
        [{ clipPath: 'inset(-25% 105% -25% -6%)' }, { clipPath: 'inset(-25% -6% -25% -6%)' }],
        duration,
        start,
        'ease-in-out',
      )
      start += duration * 0.96
    }
    await wait(reduced.matches ? 35 : 4850)
    if (id !== run) return
    signature.classList.add('signing')
    paper.setAttribute('aria-hidden', 'false')
    await wait(reduced.matches ? 10 : 2370)
    if (id !== run) return
    world.dataset.state = 'letter'
    enter.disabled = false
    if (document.activeElement === document.body)
      enter.focus({ preventScroll: true, focusVisible: false })
  }
  async function enterScene(skipIntro) {
    if (world.dataset.state === 'scene') return
    ++run
    const id = run
    const fromLetter = world.dataset.state === 'letter'
    startMusic()
    open.disabled = enter.disabled = skip.disabled = true
    if (!skipIntro && fromLetter && !reduced.matches) {
      const rect = paper.getBoundingClientRect()
      sparkle(rect, 1.45)
      sparkle(mail.getBoundingClientRect(), 1.28)
      move(
        intro,
        [
          { opacity: 1, filter: 'brightness(1)', transform: 'scale(1)' },
          { opacity: 0.98, filter: 'brightness(1.05)', transform: 'scale(1.018)', offset: 0.45 },
          { opacity: 0, filter: 'brightness(1.65) blur(5px)', transform: 'scale(1.07)' },
        ],
        1020,
        0,
        'linear',
      )
      // 金粉从底边向上散开，遮罩的进度与粒子出生时间对应。
      for (const layer of [mail, $('#front'), paper]) {
        layer.style.maskImage = 'linear-gradient(to bottom,#000 0%,#000 36%,transparent 61%)'
        layer.style.maskSize = '100% 300%'
        move(layer, [{ maskPosition: '0 0%' }, { maskPosition: '0 100%' }], 970, 0, 'linear')
      }
    } else move(intro, [{ opacity: 1 }, { opacity: 0 }], 400)
    world.dataset.state = 'scene'
    onScene()
    await wait(reduced.matches ? 5 : skipIntro ? 420 : 1070)
    if (run === id) intro.hidden = true
  }
  sign(signature, letter.signature)
  open.addEventListener('click', unwrap)
  skip.addEventListener('click', () => enterScene(true))
  enter.addEventListener('click', () => enterScene(false))
  return { reset, translate }
}
