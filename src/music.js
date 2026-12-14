// The Columbia album recording, released on Merry Christmas (1994).
// Use the official visible player. No audio is copied into this project.
const trackId = 'fRyhqobl0sk'
const startSeconds = 5
let apiLoading

function loadAPI() {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (!apiLoading) {
    apiLoading = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://www.youtube.com/iframe_api'
      window.onYouTubeIframeAPIReady = () => resolve(window.YT)
      script.onerror = () => {
        apiLoading = null
        script.remove()
        reject(new Error('Player API unavailable'))
      }
      document.head.append(script)
    })
  }
  return apiLoading
}

export function createMusic(render) {
  const panel = document.querySelector('#videoPlayer')
  const slot = document.querySelector('#videoSlot')
  const link = document.querySelector('#album')
  link.href = 'https://music.youtube.com/watch?v=' + trackId
  let player, timer, session = 0, ready = false, state = 'idle', enabled = true

  function update(next) {
    clearTimeout(timer)
    state = next
    panel.dataset.playback = next
    render()
  }
  function dispose() {
    ++session
    clearTimeout(timer)
    ready = false
    player?.destroy?.()
    player = null
    slot.replaceChildren()
  }
  function fail() {
    dispose()
    slot.hidden = true
    update('error')
  }
  function loading() {
    update('loading')
    timer = setTimeout(() => {
      // Keep native play controls accessible if the browser requires a tap.
      if (ready) update('blocked')
      else fail()
    }, 14000)
  }
  function start() {
    if (!enabled || state === 'playing' || state === 'loading') return
    panel.hidden = false
    if (location.protocol === 'file:') return fail()
    slot.hidden = false
    loading()
    if (ready) {
      player.playVideo()
      return
    }
    const id = ++session
    const frame = document.createElement('iframe')
    const params = new URLSearchParams({
      autoplay: 1, enablejsapi: 1, origin: location.origin, playsinline: 1,
      rel: 0, loop: 1, playlist: trackId, start: startSeconds,
    })
    frame.title = 'Mariah Carey · All I Want for Christmas Is You (1994)'
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'
    frame.referrerPolicy = 'strict-origin-when-cross-origin'
    frame.src = 'https://www.youtube-nocookie.com/embed/' + trackId + '?' + params
    // Insert synchronously during Enter/Skip so sound can use the user gesture.
    slot.replaceChildren(frame)
    loadAPI().then((YT) => {
      if (id !== session) return
      player = new YT.Player(frame, {
        events: {
          onReady({ target }) {
            if (id !== session) return
            ready = true
            if (target.getPlayerState() === YT.PlayerState.PLAYING) update('playing')
            else if (enabled && !panel.hidden) target.playVideo()
          },
          onStateChange({ data, target }) {
            if (id !== session) return
            if (panel.hidden) {
              if (data === YT.PlayerState.PLAYING) target.pauseVideo()
              return
            }
            if (data === YT.PlayerState.PLAYING) {
              enabled = true
              update('playing')
            } else if (data === YT.PlayerState.PAUSED) {
              enabled = false
              update('paused')
            } else if (data === YT.PlayerState.ENDED && enabled) {
              target.seekTo(startSeconds, true)
              target.playVideo()
            }
          },
          onAutoplayBlocked() {
            if (id === session && !panel.hidden && state !== 'playing') update('blocked')
          },
          onError() {
            if (id === session) fail()
          },
        },
      })
    }).catch(() => { if (id === session) fail() })
  }
  function hide(manual = true) {
    if (manual) enabled = false
    panel.hidden = true
    if (ready && state !== 'loading') player.pauseVideo()
    else dispose()
    update('idle')
  }
  document.querySelector('#videoClose').onclick = () => hide()
  return {
    start,
    reset() {
      dispose()
      panel.hidden = true
      update('idle')
    },
    toggle() {
      if (this.active) hide()
      else {
        enabled = true
        start()
      }
    },
    get active() { return state === 'loading' || state === 'playing' },
    get status() { return state },
  }
}
