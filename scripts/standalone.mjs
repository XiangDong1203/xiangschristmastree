// 将 Vite 输出中的脚本、样式、字体与图像打包成可直接打开的离线纪念版。
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const read = (file) => readFileSync(resolve('dist', file), 'utf8')
const encode = (file, type) =>
  'data:' + type + ';base64,' + readFileSync(resolve('dist', file)).toString('base64')
let html = read('index.html')
const js = read(html.match(/src="(.+?\.js)"/)[1])
const css = read(html.match(/href="(.+?\.css)"/)[1])
const styles =
  ':root{--paper-image:url(' +
  encode('images/stationery.webp', 'image/webp') +
  ')}\n' +
  css
    .replaceAll('url(../images/stationery.webp)', 'var(--paper-image)')
    .replace(/\.\.\/(images\/[-\w]+\.webp)/g, (_, file) => encode(file, 'image/webp'))
    .replace(/\.\.\/(fonts\/[-\w]+\.woff2)/g, (_, file) => encode(file, 'font/woff2'))
const licenses = [
  'three-license.txt',
  'fonts/allura-license.txt',
  'fonts/great-vibes-license.txt',
  'fonts/cormorant-garamond-license.txt',
]
  .map(read)
  .join('\n')
html = html
  .replace(/<script type="module" crossorigin src=.+?<\/script>/, '')
  .replace(/<link rel="stylesheet" crossorigin href=".+?">/, () => '<style>' + styles + '</style>')
  .replaceAll('./snowflake.svg', encode('snowflake.svg', 'image/svg+xml'))
  .replace(/(?:\.\/)?(images\/\w+\.webp)/g, (_, file) => encode(file, 'image/webp'))
  .replace(
    '</body>',
    () =>
      '<script type="module">' +
      js
        .replaceAll('./images/fir.webp', encode('images/fir.webp', 'image/webp'))
        .replaceAll('</script', '<\\/script') +
      '</script>\n<!--\n' +
      licenses.replaceAll('--', '—') +
      '\n-->\n</body>',
  )
writeFileSync('Xiang-Christmas.html', html)
console.log('已生成 Xiang-Christmas.html')
