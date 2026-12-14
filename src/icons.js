const paths = {
  pen: '<path d="M3 21l4-10L17.5 2a3 3 0 0 1 4 4L13 17zM7 11l6 6M3 21l6.5-6.5M15 5l4 4"/>',
  lock: '<rect x="4.5" y="10" width="15" height="11" rx="2.2"/><path d="M7.5 10V7a4.5 4.5 0 0 1 9 0v3m-4.5 5v2"/>',
  globe:
    '<circle cx="12" cy="12" r="9.4"/><ellipse cx="12" cy="12" rx="4.2" ry="9.4"/><path d="M3 12h18"/>',
  music:
    '<path d="M9 17V5l11-2v12M9 8.5l11-2"/><ellipse cx="5.8" cy="17.9" rx="3.2" ry="2.4" transform="rotate(-20 5.8 17.9)"/><ellipse cx="16.8" cy="15.8" rx="3.2" ry="2.4" transform="rotate(-20 16.8 15.8)"/>',
  pause: '<path d="M8.4 5v14m7.2-14v14" stroke-width="2.5"/>',
  expand: '<path d="M8.5 4H4v4.5M15.5 4H20v4.5M4 15.5V20h4.5M20 15.5V20h-4.5"/>',
  collapse: '<path d="M4 8.5h4.5V4m7 0v4.5H20M4 15.5h4.5V20m7 0v-4.5H20"/>',
  mail: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  palette:
    '<path d="M12 2a10 10 0 0 0 0 20c2.3 0 3.5-1.7 2.4-3.9-1.2-2.3.3-3.7 2.4-3.6 3 .3 5.2-1.2 5.2-4.6C22 5.2 16.8 2 12 2Z"/><path stroke-width="2.8" d="M6.7 13h.01m1-4.8h.01m4.6-1.7h.01m4.8 2.3h.01"/>',
  star: '<path d="M10.5 3q1 8.5 8.5 10-7.5 1-8.5 9Q9 14 2 13q7.5-1.5 8.5-10Z"/><path d="M19 2v6m-3-3h6M19.5 17v4M17.5 19h4"/>',
  camera:
    '<path d="M4.5 6.5H7l2-3h6l2 3h2.5A2.5 2.5 0 0 1 22 9v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2.5 2.5 0 0 1 2.5-2.5Z"/><circle cx="12" cy="13" r="4.2"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  arrow: '<path d="M1 12h21m-6-6 6 6-6 6"/>',
  reset: '<path d="M3 11a9 9 0 1 1 1 6M3 4v7h7"/>',
  download: '<path d="M12 2v13m-5-5 5 5 5-5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4"/>',
}

export function icon(el, name) {
  el.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    paths[name] +
    '</svg>'
}
export function icons() {
  document.querySelectorAll('[data-icon]').forEach((el) => icon(el, el.dataset.icon))
}
