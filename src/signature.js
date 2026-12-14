// 按原始手写图的坐标描摹。每个子路径对应一次落笔，笔画长度决定书写用时。
const pen = [
  [6.9, 'M236.5 128.4 Q244 135 253 151 Q272 179 285 187 Q288 185 288.8 180'],
  [6.7, 'M206 195.6 Q227 192 244.5 168 C267 140 282 124 290 98 Q290.5 94.5 287.8 98'],
  [7.6, 'M304.1 155.7 Q306.6 164 304.7 189 Q303 189 303.7 186'],
  [7.9, 'M312 134 L314 129 L317 134 Z'],
  [
    7.1,
    'M347.3 155 C340.6 143 330.2 153 326 170 C322.2 187 330.4 198 340 178 Q345.8 166 347.5 155 C343.6 172.8 343.2 185.4 350.6 181.6',
  ],
  [7.8, 'M362.5 154 Q370 153.3 363 183.7 Q367 159.5 378 153 Q385 149 384 174.4'],
  [
    6.9,
    'M416 161 C410.4 147 402.1 156.2 401.1 168 C400.4 181 413.9 170 416 155 Q418 146 418 138.7 C417.7 177 423 218 380.7 244.7 C370 251.8 371.5 233.3 384.3 221.7 Q407 198.7 445 202 Q464 203.5 467 203 L474 198.6',
  ],
  [
    6.7,
    'M541 106.4 C548.3 132 547.7 170.6 530.1 198 C518.3 218.2 505.6 230 494.1 212.4 C479.2 190.5 527.3 198 559 196.3 C580 196.3 592.8 190.3 601 169.6 C618.9 139 600.4 95.2 563 92 C545.9 88.7 514 112 513.6 132 Q509.5 167 550.8 169.9 C568 170 581 169 587 160.2',
  ],
  [
    7,
    'M630.8 163 C623.5 156.4 614.4 171.3 610.6 185.7 C608.3 199.1 631.2 189.4 632.5 171.4 C631.9 160.8 625.2 155.9 625.5 168 Q626.8 176.3 637.1 168 C644.6 162 648 164.4 644.6 188 Q651.6 169.1 665.5 166 C670.1 165.3 663.7 179.4 666 184.4 Q670.6 186.5 683.5 179.5',
  ],
  [
    6.9,
    'M689.2 171.6 L696.1 165.1 C693.4 175.5 694.3 191.6 706.3 180.8 Q715.9 170.6 706.1 152.4 C713.5 199.9 707 266 678.1 281.9 Q660.4 288.1 642.6 290.2 C689.4 250 752.6 227 856.2 209.8',
  ],
]

export function sign(container, name) {
  container.replaceChildren()
  container.setAttribute('aria-label', name)
  if (name !== 'Xiang Dong') {
    container.textContent = name
    container.classList.add('written-name')
    return
  }
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('viewBox', '191 79 681 225')
  svg.setAttribute('role', 'img')
  svg.setAttribute('aria-label', name)
  container.append(svg)
  let delay = 0
  for (const [width, d] of pen) {
    const stroke = document.createElementNS(ns, 'path')
    stroke.setAttribute('d', d)
    stroke.setAttribute('stroke-width', width)
    svg.append(stroke)
    const length = stroke.getTotalLength()
    const time = length * 0.76 + 22
    stroke.style.strokeDasharray = length
    stroke.style.strokeDashoffset = length
    stroke.style.setProperty('--at', delay + 'ms')
    stroke.style.setProperty('--time', time + 'ms')
    delay += time + 39
  }
}
