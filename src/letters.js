import { letter } from './config.js'
import './letters.css'

const $ = (s) => document.querySelector(s)
const local = location.protocol === 'file:'
const mailboxURL =
  import.meta.env.MODE === 'pages'
    ? 'https://xiang-christmas-tree-2026.cosmic-goby-6004.chatgpt.site/api/letters'
    : '/api/letters'
const words = {
  en: {
    letters: 'Letters',
    write: 'Write',
    compose: 'A Christmas Note',
    onTree: 'Letters on the Tree',
    fromTree: 'A Christmas Wish',
    next: 'Next letter',
    privateWish: 'Keep a wish private',
    publicNotice: 'Anyone with the link can read this letter. Leave out private details.',
    offlineNotice: 'Offline copy. Only this browser can see the letters you hang here.',
    offlineList: 'Offline letters · only this browser',
    sender: 'Your name (optional)',
    body: 'Leave a few warm words for someone to find…',
    send: 'Hang on the tree',
    sending: 'Hanging…',
    sent: 'Your letter is on the tree',
    remove: 'Take down',
    sure: 'Confirm removal',
    removed: 'Letter taken down',
    syncing: 'Checking the branches…',
    withdrawn: 'This letter has been taken down.',
    unavailable: 'Cannot reach the mailbox. Please try again.',
    full: 'The tree is full. Please try again later.',
    failedList: 'Can’t refresh the letters. Showing the last available ones.',
    invalid: 'Check your name and message.',
    rate_limit: 'Please wait a minute before sending more letters.',
    forbidden: 'Only the original writer can take down this letter.',
    missingKey: 'Allow browser storage to keep a key for taking down your letter.',
    anonymous: 'Anonymous',
    yours: 'Yours',
    host: 'Opening letter',
    read: 'Open a letter to read it.',
  },
  zh: {
    letters: '信箱',
    write: '写祝福',
    compose: '写一封圣诞信',
    onTree: '树上的信',
    fromTree: '圣诞祝福',
    next: '下一封',
    privateWish: '只给自己许个愿',
    publicNotice: '挂上树后，任何拿到网址的人都能读到这封信。请勿填写隐私信息。',
    offlineNotice: '当前为离线版，挂出的信仅保存在此浏览器中。',
    offlineList: '离线信件 · 仅此浏览器可见',
    sender: '你的署名（可留空）',
    body: '给打开这封信的人，写几句温暖的话吧…',
    send: '挂上圣诞树',
    sending: '正在挂信…',
    sent: '你的信已挂上圣诞树',
    remove: '取下这封信',
    sure: '确认取下',
    removed: '信件已取下',
    syncing: '正在收信…',
    withdrawn: '这封信已被写信人取下。',
    unavailable: '暂时连不上信箱，请稍后重试。',
    full: '树上的信件已满，请稍后再试。',
    failedList: '信箱刷新失败，当前显示上次收到的信。',
    invalid: '请检查署名和祝福内容。',
    rate_limit: '写得太快啦，请稍等一分钟再试。',
    forbidden: '只有原写信人能取下这封信。',
    missingKey: '请允许浏览器保存数据，才能保留撤回信件的凭证。',
    anonymous: '匿名的朋友',
    yours: '我写的',
    host: '开场信',
    read: '轻触信封，读一封圣诞祝福。',
  },
}
export function mailLabels(lang, key) {
  return words[lang][key]
}
function hex(n) {
  return Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('')
}
function newLetter() {
  const bytes = hex(16)
  return {
    id: [
      bytes.slice(0, 8),
      bytes.slice(8, 12),
      '4' + bytes.slice(13, 16),
      '8' + bytes.slice(17, 20),
      bytes.slice(20),
    ].join('-'),
    key: hex(32),
  }
}
function view(tag, cls, text) {
  const el = document.createElement(tag)
  el.className = cls
  if (text != null) el.textContent = text
  return el
}

export function createMailbox({ scene, storage, t, toast, dismiss, language, sparkle }) {
  const box = $('#mailbox'),
    composer = $('#composer'),
    reader = $('#reader')
  const form = $('#composer form'),
    body = $('#greetText'),
    author = $('#sender'),
    submit = form.querySelector('button')
  const withdraw = $('#withdraw'),
    shelf = $('#allLetters')
  let rows = [],
    current = '',
    sync = 'syncing',
    pending = null,
    busy = false,
    confirm = false,
    sequence = 0,
    refreshing = false
  let watch
  const all = () => [
    ...rows,
    { id: 'host', author: letter.signature, message: letter[language()].lines.join('\n') },
  ]
  const byline = (item) => item.author || t('anonymous')
  const date = (item) =>
    item.id === 'host'
      ? t('host') + ' · ' + letter.year
      : new Intl.DateTimeFormat(language() === 'zh' ? 'zh-CN' : 'en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        }).format(new Date(item.createdAt))
  const mine = (id) => id !== 'host' && !!storage.read('takeDown.' + id)
  const status = () => {
    $('#syncState').textContent = t(sync || (local ? 'offlineList' : 'read'))
  }
  const problem = (dialog, code) => {
    const note = dialog.querySelector('.error')
    note.hidden = !code
    note.textContent = code ? t(code) || t('unavailable') : ''
  }
  function paintShelf() {
    status()
    const fragment = document.createDocumentFragment()
    for (const item of all()) {
      const card = view('button', 'tinyLetter')
      const art = view('span', 'miniMail')
      const sign = view('b', '', byline(item))
      sign.dir = 'auto'
      card.append(
        art,
        sign,
        view('small', '', (mine(item.id) ? t('yours') + ' · ' : '') + date(item)),
      )
      card.onclick = () => {
        box.close()
        scene.focusLetter(item.id)
        read(item.id)
      }
      fragment.append(card)
    }
    shelf.replaceChildren(fragment)
  }
  function display() {
    const item = all().find((x) => x.id === current)
    if (!item) {
      if (reader.open) {
        reader.close()
        toast('withdrawn')
      }
      return
    }
    $('#readText').textContent = item.message
    $('#readAuthor').textContent = byline(item)
    $('#readDate').textContent = date(item)
    $('#readNext').hidden = all().length < 2
    $('#letterScroll').scrollTop = 0
    withdraw.hidden = !mine(current)
    withdraw.textContent = t('remove')
    confirm = false
    problem(reader, null)
  }
  function apply(list, force = false) {
    if (!force && JSON.stringify(list) === JSON.stringify(rows)) {
      status()
      return
    }
    rows = list
    scene.setLetters(all().map((x) => x.id))
    const count = $('#mailCount')
    count.textContent = rows.length >= 99 ? '99+' : rows.length + 1
    count.hidden = false
    if (box.open) paintShelf()
    if (reader.open && !all().some((x) => x.id === current)) display()
    if (reader.open) $('#readNext').hidden = !rows.length
  }
  async function request(method = 'GET', data) {
    if (local) {
      const letters = JSON.parse(storage.read('offlineLetters') || '[]')
      if (method === 'GET') return { letters }
      if (method === 'POST') {
        const { id, author, message } = data
        if (letters.length >= 500) throw Error('full')
        const entry = { id, author, message, createdAt: new Date().toISOString() }
        if (
          !storage.write(
            'offlineLetters',
            JSON.stringify([entry, ...letters.filter((x) => x.id !== id)]),
          )
        )
          throw Error('missingKey')
        return { letter: entry }
      }
      if (!storage.write('offlineLetters', JSON.stringify(letters.filter((x) => x.id !== data.id))))
        throw Error('missingKey')
      return { ok: true }
    }
    const abort = new AbortController(),
      timer = setTimeout(() => abort.abort(), 10000)
    try {
      const resp = await fetch(mailboxURL, {
        method,
        cache: 'no-store',
        credentials: 'omit',
        signal: abort.signal,
        headers: data ? { 'Content-Type': 'application/json' } : {},
        body: data ? JSON.stringify(data) : undefined,
      })
      const json = await resp.json()
      if (!resp.ok) throw Error(json.error || 'unavailable')
      return json
    } finally {
      clearTimeout(timer)
    }
  }
  async function refresh() {
    if (refreshing || busy || !scene.active || document.hidden) return
    refreshing = true
    const seq = sequence
    try {
      const { letters } = await request()
      if (!Array.isArray(letters)) throw Error('invalid')
      if (seq !== sequence) return
      sync = ''
      apply(letters)
    } catch {
      if (seq === sequence) {
        sync = 'failedList'
        status()
      }
    } finally {
      refreshing = false
    }
  }
  function read(id) {
    if (!all().some((x) => x.id === id)) return
    dismiss()
    current = id
    display()
    if (!reader.open) reader.showModal()
  }
  function openShelf() {
    dismiss()
    if (reader.open) reader.close()
    paintShelf()
    box.showModal()
    refresh()
  }
  function compose() {
    dismiss()
    if (box.open) box.close()
    problem(composer, null)
    count()
    composer.showModal()
  }
  function count() {
    $('#wordCount').textContent = body.value.length + ' / 300'
    submit.disabled = busy || !body.value.trim()
    $('#sendText').textContent = t(busy ? 'sending' : 'send')
  }
  function change() {
    if (pending && !busy) pending = null
    count()
    problem(composer, null)
  }
  function lock(flag) {
    busy = flag
    body.readOnly = author.readOnly = flag
    for (const btn of document.querySelectorAll('#reader button,#composer button'))
      btn.disabled = flag
    count()
  }
  for (const el of [composer, reader]) {
    el.addEventListener('cancel', (e) => {
      if (busy) e.preventDefault()
    })
  }
  body.oninput = author.oninput = change
  form.onsubmit = async (e) => {
    e.preventDefault()
    if (busy || !body.value.trim()) return
    sequence++
    lock(true)
    try {
      pending ||= newLetter()
      const { id, key } = pending
      if (!storage.write('takeDown.' + id, key)) throw Error('missingKey')
      const result = await request('POST', {
        id,
        key,
        message: body.value.trim(),
        author: author.value.trim(),
      })
      if (!result.letter || result.letter.id !== id) throw Error('unavailable')
      pending = null
      sync = ''
      body.value = ''
      author.value = ''
      composer.close()
      apply([result.letter, ...rows.filter((x) => x.id !== id)])
      scene.focusLetter(id)
      sparkle({ x: innerWidth * 0.5 - 44, y: innerHeight * 0.47 - 26, width: 88, height: 52 }, 0.7)
      toast('sent')
    } catch (err) {
      problem(composer, err.message)
    } finally {
      lock(false)
      refresh()
    }
  }
  withdraw.onclick = async () => {
    const key = storage.read('takeDown.' + current)
    if (!key || busy) return
    if (!confirm) {
      confirm = true
      withdraw.textContent = t('sure')
      return
    }
    const id = current
    sequence++
    lock(true)
    try {
      const result = await request('DELETE', { id, key })
      if (!result.ok) throw Error('unavailable')
      storage.write('takeDown.' + id, null)
      reader.close()
      apply(rows.filter((x) => x.id !== id))
      toast('removed')
    } catch (err) {
      problem(reader, err.message)
    } finally {
      lock(false)
      refresh()
    }
  }
  $('#inbox').onclick = $('#toBox').onclick = openShelf
  $('#readNext').onclick = () => {
    const items = all()
    read(items[(items.findIndex((x) => x.id === current) + 1) % items.length].id)
  }
  $('#write').onclick = $('#mailWrite').onclick = compose
  document.addEventListener('visibilitychange', refresh)
  window.addEventListener('focus', refresh)
  window.addEventListener('storage', refresh)
  if ('BroadcastChannel' in window && !local) {
    const channel = new BroadcastChannel('xiang.mailbox')
    channel.onmessage = (event) => {
      if (event.data === 'refresh') refresh()
    }
  }
  function translate() {
    $('#audience').textContent = t(local ? 'offlineNotice' : 'publicNotice')
    author.placeholder = t('sender')
    author.setAttribute('aria-label', t('sender'))
    body.placeholder = t('body')
    count()
    if (box.open) paintShelf()
    if (reader.open) display()
  }
  return {
    read,
    translate,
    start() {
      apply(rows, true)
      refresh()
      clearInterval(watch)
      watch = setInterval(refresh, 10000)
    },
    stop() {
      clearInterval(watch)
      sequence++
    },
  }
}
