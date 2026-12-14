import { letter, labels } from './config.js'
import { icon, icons } from './icons.js'
import { atmosphere } from './atmosphere.js'
import { winterScene } from './scene.js'
import { createIntro } from './intro.js'
import { createMusic } from './music.js'
import { postcard } from './postcard.js'
import { createMailbox, mailLabels } from './letters.js'
import './controls.css'

const $ = (selector) => document.querySelector(selector)
const all = (selector) => document.querySelectorAll(selector)
const storage = {
  read(key) {
    try {
      return localStorage.getItem('xiang.' + key)
    } catch {
      return null
    }
  },
  write(key, value) {
    try {
      if (value == null) localStorage.removeItem('xiang.' + key)
      else localStorage.setItem('xiang.' + key, value)
      return true
    } catch {
      return false
    }
  },
}
let lang = storage.read('language') === 'zh' ? 'zh' : 'en'
let preset = [0, 1, 2].includes(+storage.read('theme')) ? +storage.read('theme') : 0
let messageTimer,
  guideTimer,
  deleted = false
const music = createMusic(musicUI)
const air = atmosphere($('#air'), $('#spark'))
const dismiss = () => {
  $('#guide').classList.add('gone')
  clearTimeout(guideTimer)
}
const scene = winterScene(
  $('#tree'),
  (x, y, theme) => {
    if (!$('#themes').hidden) return
    dismiss()
    air.fireworks.launch(x, y, theme)
  },
  dismiss,
  (id) => mailbox.read(id),
)
const t = (key) => (Object.hasOwn(labels[lang], key) ? labels[lang][key] : mailLabels(lang, key))
const intro = createIntro({ onScene, startMusic: music.start, sparkle: air.sparkle })
const mailbox = createMailbox({
  scene,
  storage,
  t,
  toast,
  dismiss,
  language: () => lang,
  sparkle: air.sparkle,
})
function label(el, key) {
  el.title = t(key)
  el.setAttribute('aria-label', el.title)
}
function toast(key) {
  const el = $('#toast')
  el.textContent = t(key)
  el.hidden = false
  clearTimeout(messageTimer)
  messageTimer = setTimeout(() => (el.hidden = true), 2900)
}
function musicUI() {
  const btn = $('#music')
  const active = music.active
  label(btn, active ? 'pause' : 'play')
  icon(btn.firstElementChild, active ? 'pause' : 'music')
  btn.setAttribute('aria-pressed', String(active))
  const hint = $('#trackStatus')
  const key = { loading: 'loadingTrack', blocked: 'tapTrack', error: 'audio', paused: 'pauseTrack' }[music.status]
  hint.textContent = key ? t(key) : 'Mariah Carey · 1994'
  scene.setPlayerVisible(!$('#videoPlayer').hidden && !$('#videoSlot').hidden)
}
$('#music').onclick = () => music.toggle()
function screenUI() {
  const full = document.fullscreenElement || document.webkitFullscreenElement
  label($('#full'), full ? 'exit' : 'full')
  icon($('#full i'), full ? 'collapse' : 'expand')
}
$('#full').addEventListener('click', async () => {
  const root = document.documentElement
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement)
      await (document.exitFullscreen || document.webkitExitFullscreen).call(document)
    else await (root.requestFullscreen || root.webkitRequestFullscreen).call(root)
  } catch {
    toast('screenError')
  }
})
document.addEventListener('fullscreenchange', screenUI)
document.addEventListener('webkitfullscreenchange', screenUI)

function translate() {
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
  $('.controls').setAttribute('aria-label', lang === 'zh' ? '场景控制' : 'Controls')
  $('#language span').textContent = lang === 'en' ? 'EN' : '中'
  $('#language').title = lang === 'en' ? '切换到中文' : 'Switch to English'
  $('#language').setAttribute('aria-label', $('#language').title)
  all('[data-copy]').forEach((el) => {
    el.textContent = t(el.dataset.copy)
  })
  all('[data-label]').forEach((el) => label(el, el.dataset.label))
  $('#thought').placeholder = t('hint')
  $('#tree').setAttribute('aria-label', lang === 'zh' ? '可旋转的圣诞树' : 'Interactive Christmas tree')
  $('#guide').textContent = t(
    scene.still ? 'fallbackGuide' : matchMedia('(pointer:coarse)').matches ? 'mobile' : 'desktop',
  )
  intro.translate(lang)
  mailbox.translate()
  musicUI()
  screenUI()
}
$('#language').onclick = () => {
  lang = lang === 'en' ? 'zh' : 'en'
  storage.write('language', lang)
  translate()
}
function onScene() {
  scene.enter()
  mailbox.start()
  $('#wonderland').hidden = false
  $('#guide').classList.remove('gone')
  if (scene.still) toast('fallback')
  translate()
  guideTimer = setTimeout(dismiss, 7600)
}
$('#again').onclick = () => {
  $('#mailbox').close()
  music.reset()
  mailbox.stop()
  dismiss()
  scene.exit()
  air.fireworks.clear()
  $('#wonderland').hidden = true
  intro.reset()
}
$('#reset').onclick = () => {
  scene.reset()
  dismiss()
}
function themeMenu(visible) {
  $('#themes').hidden = !visible
  $('#theme').setAttribute('aria-expanded', String(visible))
}
function applyTheme(id) {
  preset = id
  $('#world').dataset.theme = id
  all('[data-preset]').forEach((btn) =>
    btn.setAttribute('aria-pressed', String(+btn.dataset.preset === id)),
  )
  scene.setTheme(id)
  themeMenu(false)
}
$('#theme').onclick = () => {
  dismiss()
  themeMenu($('#themes').hidden)
}
all('[data-preset]').forEach(
  (btn) =>
    (btn.onclick = () => {
      applyTheme(+btn.dataset.preset)
      storage.write('theme', preset)
    }),
)
document.addEventListener('click', (e) => {
  if (!e.target.closest('#theme,#themes')) themeMenu(false)
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') themeMenu(false)
})

const wish = $('#wishes'),
  thought = $('#thought'),
  erase = $('#erase')
function count() {
  $('#counter').textContent = thought.value.length + ' / 300'
  $('#wishes [type=submit]').disabled = !thought.value.trim()
  deleted = false
  erase.textContent = t('erase')
}
$('#wish').onclick = () => {
  dismiss()
  $('#composer').close()
  $('#wishes label').textContent = t('local')
  thought.value = storage.read('wish') || ''
  erase.hidden = !thought.value
  count()
  wish.showModal()
}
thought.addEventListener('input', count)
$('#wishes form').onsubmit = (e) => {
  e.preventDefault()
  const message = thought.value.trim()
  if (!message) return
  if (!storage.write('wish', message)) {
    $('#wishes label').textContent = t('storage')
    return
  }
  wish.close()
  toast('saved')
  air.fireworks.launch(innerWidth * 0.5, innerHeight * 0.24, preset)
}
erase.onclick = () => {
  if (!deleted) {
    deleted = true
    erase.textContent = t('confirm')
    return
  }
  if (!storage.write('wish', null)) {
    $('#wishes label').textContent = t('storage')
    return
  }
  wish.close()
  toast('erased')
}
all('dialog').forEach((dialog) => {
  dialog.querySelector('.close').onclick = () => dialog.close()
  dialog.addEventListener('click', (e) => {
    if (e.target !== dialog || dialog.querySelector('.close').disabled) return
    const rect = dialog.getBoundingClientRect()
    if (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    )
      dialog.close()
  })
})
$('#snapshot').onclick = async () => {
  dismiss()
  $('#snapshot').disabled = true
  try {
    const url = await postcard(scene)
    $('#preview').src = url
    $('#preview').alt = t('postcard')
    $('#download').href = url
    $('#download').download = 'Xiang-Christmas-' + letter.year + '.png'
    $('#photo').showModal()
  } catch (error) {
    console.warn(error)
    toast('snapshotError')
  } finally {
    $('#snapshot').disabled = false
  }
}
$('#photo').addEventListener('close', () => {
  URL.revokeObjectURL($('#preview').src)
})

icons()
applyTheme(preset)
translate()
let last = performance.now()
function frame(now) {
  const dt = Math.min(0.09, (now - last) * 0.001)
  last = now
  if (scene.active) scene.render(dt)
  air.draw(dt, scene.active)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
window.addEventListener('resize', () => {
  air.resize()
  scene.resize()
})
// 在阅读信件前预编译着色器，开信手势期间不抢占动画帧。
window.addEventListener('load', () => {
  const warm = () => {
    if ($('#world').dataset.state === 'closed') scene.init()
  }
  if (window.requestIdleCallback) requestIdleCallback(warm, { timeout: 1200 })
  else setTimeout(warm, 700)
})
