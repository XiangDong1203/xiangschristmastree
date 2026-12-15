;(() => {
  'use strict'
  const $ = (id) => document.getElementById(id)
  const copy = {
    zh: {
      preview: '本地预览 · 仅含示例信件',
      title: '信件管理',
      subtitle: '查看和管理挂在圣诞树上的公开祝福',
      label: '站长密钥',
      key: '粘贴你的管理密钥',
      unlock: '进入管理页',
      timeout: '15 分钟内无操作会自动退出',
      home: '返回圣诞树',
      exit: '退出管理',
      refresh: '刷新',
      inbox: '公开来信',
      back: '‹ 全部来信',
      newest: '最新优先 ↓',
      oldest: '最早优先 ↑',
      search: '搜索署名或信件内容',
      guest: '匿名访客',
      noneSelected: '选择一封信，查看完整祝福',
      remove: '删除这封信',
      privacy: '只显示公开信件，私人愿望仅保存在访客自己的设备上。',
      notice: '这封信将从所有人的树和信箱中移除，删除后无法恢复。',
      sure: '确定永久删除这封信？',
      cancel: '取消',
      destroy: '确认删除',
      deleting: '正在删除…',
      gone: '这封信已不在树上，列表已更新。',
      done: '已从圣诞树和信箱中删除',
      sync: '上次刷新',
      empty: '还没有访客来信',
      noMatch: '没有找到相符的信件',
      expired: '长时间没有操作，请重新登录。',
      unauthorized: '密钥不正确，请重新粘贴。',
      admin_disabled: '此站点尚未配置站长密钥。',
      forbidden: '请在本站安全连接下打开管理页。',
      unavailable: '暂时无法访问信箱，请稍后重试。',
      uncertain: '未能确认删除结果。请先刷新信箱，再检查这封信。',
      wait: '正在验证…',
    },
    en: {
      preview: 'Local preview · Sample letters only',
      title: 'Letter manager',
      subtitle: 'Manage public wishes on your Christmas tree.',
      label: 'Owner key',
      key: 'Paste your private key',
      unlock: 'Open mailbox',
      timeout: 'Signed out after 15 minutes of inactivity',
      home: 'Back to tree',
      exit: 'Sign out',
      refresh: 'Refresh',
      inbox: 'Guest letters',
      back: '‹ All letters',
      newest: 'Newest first ↓',
      oldest: 'Oldest first ↑',
      search: 'Search by name or message',
      guest: 'Anonymous',
      noneSelected: 'Select a letter to read it',
      remove: 'Delete letter',
      privacy: 'Private wishes stay on visitors’ devices.',
      notice:
        'This letter will disappear from the tree and mailbox for everyone. This cannot be undone.',
      sure: 'Permanently delete this letter?',
      cancel: 'Cancel',
      destroy: 'Delete permanently',
      deleting: 'Deleting…',
      gone: 'This letter was already removed. The list is up to date.',
      done: 'Letter removed from the tree and mailbox.',
      sync: 'Last updated',
      empty: 'No guest letters yet',
      noMatch: 'No matching letters',
      expired: 'Your session expired. Sign in again.',
      unauthorized: 'Invalid owner key. Please try again.',
      admin_disabled: 'No owner key has been configured for this site.',
      forbidden: 'Open this page on the secure mailbox site.',
      unavailable: 'Mailbox unavailable. Please try again.',
      uncertain: 'Deletion could not be confirmed. Refresh before trying again.',
      wait: 'Checking…',
    },
  }
  let lang = 'zh',
    key = '',
    rows = [],
    selected,
    target,
    descending = true
  let pending = false,
    generation = 0,
    endAt = 0,
    timer,
    noteTimer,
    syncTime
  const modal = $('confirm')
  const t = (word) => copy[lang][word] || copy[lang].unavailable
  const nameOf = (row) => row.author || t('guest')
  const date = (v, style) =>
    new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : 'en-US', style).format(new Date(v))
  const format = (v) => date(v, { dateStyle: 'medium', timeStyle: 'medium' })
  const same = (a, b) => a && b && a.id === b.id && a.createdAt === b.createdAt
  const error = (place, word) => {
    $(place).hidden = !word
    $(place).textContent = word ? t(word) : ''
  }
  function showStatus(word) {
    clearTimeout(noteTimer)
    error('status', word)
    noteTimer = setTimeout(() => error('status'), 4000)
  }
  function resetIdle() {
    if (!key) return
    endAt = Date.now() + 900000
    clearTimeout(timer)
    timer = setTimeout(() => logout('expired'), 900000)
  }
  function checkIdle() {
    if (key && Date.now() >= endAt) {
      logout('expired')
      return false
    }
    return true
  }
  for (const event of ['keydown', 'pointerdown', 'wheel', 'touchstart']) {
    document.addEventListener(
      event,
      () => {
        if (checkIdle()) resetIdle()
      },
      { passive: true },
    )
  }
  function setPending(value) {
    pending = value
    $('remove').disabled = value
    for (const el of [$('refresh'), $('destroy'), $('cancel'), $('signIn').querySelector('button')])
      el.disabled = value
    $('signIn').querySelector('button').textContent = t(value && !key ? 'wait' : 'unlock')
    $('destroy').textContent = t(value && target ? 'deleting' : 'destroy')
  }
  function logout(reason) {
    generation++
    key = ''
    endAt = 0
    selected = target = syncTime = null
    rows = []
    clearTimeout(timer)
    if (modal.open) modal.close()
    $('query').value = $('secret').value = ''
    $('list').replaceChildren()
    for (const id of ['author', 'text', 'excerpt', 'who', 'lastSync', 'date'])
      $(id).textContent = ''
    $('board').classList.remove('reading')
    $('panel').hidden = $('logout').hidden = true
    $('gate').hidden = false
    setPending(false)
    error('signError', reason)
    error('status')
  }
  async function request(token, remove) {
    const method = remove ? 'DELETE' : 'GET'
    const headers = { Authorization: 'Bearer ' + token }
    if (remove) headers['Content-Type'] = 'application/json'
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 10000)
    try {
      const response = await fetch('./api/letters', {
        method,
        headers,
        cache: 'no-store',
        credentials: 'omit',
        redirect: 'error',
        mode: 'same-origin',
        body: remove ? JSON.stringify({ id: remove.id, createdAt: remove.createdAt }) : undefined,
        signal: controller.signal,
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'unavailable')
      if (remove ? data.ok !== true : data.admin !== true || !Array.isArray(data.letters))
        throw new Error('unavailable')
      return data
    } finally {
      clearTimeout(timeout)
    }
  }
  const authError = (word) => ['unauthorized', 'admin_disabled', 'forbidden'].includes(word)
  async function refresh(enteredKey) {
    if (!checkIdle() || pending || target || !(enteredKey || key)) return
    const session = generation
    setPending(true)
    error('signError')
    try {
      const data = await request(enteredKey || key)
      if (session !== generation) return
      if (enteredKey) {
        key = enteredKey
        resetIdle()
        $('gate').hidden = true
        $('logout').hidden = $('panel').hidden = false
        $('query').focus({ preventScroll: true })
      }
      syncTime = new Date()
      rows = data.letters
      drawList()
    } catch (err) {
      if (session !== generation) return
      if (authError(err.message)) logout(err.message)
      else if (key) showStatus('unavailable')
      else error('signError', 'unavailable')
    } finally {
      if (session === generation) setPending(false)
    }
  }
  function showLetter(row) {
    $('paper').hidden = $('remove').hidden = !row
    $('blank').hidden = !!row
    if (!row) return
    $('text').textContent = row.message
    $('author').textContent = nameOf(row)
    $('date').textContent = format(row.createdAt)
    $('date').dateTime = row.createdAt
    document.querySelector('.ink').scrollTop = 0
  }
  function item(tag, text, cls) {
    const el = document.createElement(tag)
    if (cls) el.className = cls
    if (text) el.textContent = text
    return el
  }
  function drawList() {
    const search = $('query').value.trim().toLocaleLowerCase()
    const matches = rows.filter((row) =>
      [nameOf(row), row.message].some((s) => s.toLocaleLowerCase().includes(search)),
    )
    if (!descending) matches.reverse()
    const previous = selected
    selected = matches.find((row) => same(row, previous)) || matches[0]
    if (!same(previous, selected)) $('board').classList.remove('reading')
    $('total').textContent = (search ? matches.length + ' / ' : '') + rows.length
    $('noResults').hidden = matches.length > 0
    $('noResults').textContent = t(search ? 'noMatch' : 'empty')
    $('sort').textContent = t(descending ? 'newest' : 'oldest')
    $('lastSync').textContent = syncTime
      ? t('sync') + '  ' + date(syncTime, { timeStyle: 'medium' })
      : ''
    const scroll = $('list').scrollTop
    const fragment = document.createDocumentFragment()
    for (const row of matches) {
      const btn = item('button', null, 'row')
      const title = item('span', null, 'flex')
      const author = item('strong', nameOf(row))
      const snippet = item('small', row.message)
      snippet.dir = author.dir = 'auto'
      const time = item(
        'time',
        date(row.createdAt, {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hourCycle: 'h23',
        }),
      )
      time.dateTime = row.createdAt
      title.append(author, time)
      btn.append(item('span', null, 'envelope'), title, snippet)
      btn.setAttribute('aria-current', String(!!same(row, selected)))
      btn.onclick = () => {
        selected = row
        $('list').querySelector('[aria-current=true]')?.setAttribute('aria-current', 'false')
        btn.setAttribute('aria-current', 'true')
        $('board').classList.add('reading')
        showLetter(row)
        if ($('back').offsetWidth) $('back').focus({ preventScroll: true })
      }
      fragment.append(btn)
    }
    $('list').replaceChildren(fragment)
    $('list').scrollTop = scroll
    showLetter(selected)
  }
  function translate() {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
    document.title = t('title') + " · Xiang's Christmas Tree"
    document.querySelectorAll('[data-t]').forEach((el) => (el.textContent = t(el.dataset.t)))
    $('language').textContent = lang === 'zh' ? 'EN' : '中'
    $('query').placeholder = t('search')
    $('query').setAttribute('aria-label', t('search'))
    $('secret').placeholder = t('key')
    drawList()
  }
  $('signIn').onsubmit = (event) => {
    event.preventDefault()
    const enteredKey = $('secret').value.trim()
    $('secret').value = ''
    if (!/^[a-f0-9]{64}$/.test(enteredKey)) return error('signError', 'unauthorized')
    refresh(enteredKey)
  }
  $('refresh').onclick = () => refresh()
  $('language').onclick = () => {
    lang = lang === 'zh' ? 'en' : 'zh'
    translate()
  }
  $('logout').onclick = () => logout()
  $('query').oninput = () => {
    $('list').scrollTop = 0
    drawList()
  }
  $('sort').onclick = () => {
    descending = !descending
    $('list').scrollTop = 0
    drawList()
  }
  $('back').onclick = () => {
    $('board').classList.remove('reading')
    $('list').querySelector('[aria-current=true]')?.focus({ preventScroll: true })
  }
  $('remove').onclick = () => {
    if (!selected || !key || pending) return
    target = selected
    $('who').textContent = nameOf(target) + ' · ' + format(target.createdAt)
    $('excerpt').textContent = target.message
    error('deleteError')
    modal.showModal()
    $('cancel').focus()
  }
  modal.oncancel = (event) => {
    if (pending) event.preventDefault()
  }
  modal.onclose = () => {
    if (!modal.open) target = null
  }
  $('cancel').onclick = () => modal.close()
  $('destroy').onclick = async () => {
    if (pending || !key || !target || !checkIdle()) return
    const session = generation,
      row = target
    setPending(true)
    error('deleteError')
    let result
    try {
      await request(key, row)
      result = 'done'
    } catch (err) {
      if (session !== generation) return
      if (authError(err.message)) return logout(err.message)
      if (err.message === 'not_found') result = 'gone'
      else return error('deleteError', 'uncertain')
    } finally {
      if (session === generation) setPending(false)
    }
    if (session !== generation) return
    rows = rows.filter((item) => !same(item, row))
    target = null
    modal.close()
    $('board').classList.remove('reading')
    drawList()
    showStatus(result)
    refresh()
    if ('BroadcastChannel' in window) {
      const channel = new BroadcastChannel('xiang.mailbox')
      channel.postMessage('refresh')
      channel.close()
    }
  }
  window.addEventListener('pagehide', () => logout())
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && checkIdle() && key) refresh()
  })
  if (window.top !== window.self || !window.isSecureContext) {
    $('signIn').hidden = true
    document.querySelector('.muted').textContent = t('forbidden')
  }
  translate()
})()
