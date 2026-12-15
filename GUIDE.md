# Xiang's Christmas Tree 使用与部署指南

[打开圣诞树](https://xiangdong1203.github.io/xiangschristmastree/) · [原站](https://xiang-christmas-tree-2026.cosmic-goby-6004.chatgpt.site/) · [回到项目首页](README.md)

私人愿望和撤回凭证保存在发信时的浏览器和域名下。请在原来发信的网址取下旧信。

## 直接体验

如果拿到的是 `Xiang-Christmas.html`，在电脑上用 Chrome 或 Edge 直接打开即可。手机上建议打开部署后的 HTTPS 网址。某些聊天软件只提供静态文件预览，在系统浏览器中打开才能体验交互。

每次进入都会看到信封。点击信封或 **Click to Open**，等待火漆松开、封口翻起、信纸舒展、祝福和签名写完。按 **Enter Christmas Wonderland** 进入树景。**Skip Intro** 随时可用。背景音乐在进入树景时开始，如果你已手动暂停，则保持安静。

| 操作 | 电脑 | 手机 |
| --- | --- | --- |
| 旋转 | 按住并左右拖动，或按左右方向键 | 单指左右滑动 |
| 缩放 | 滚轮、加减键 | 双指捏合或张开 |
| 烟花 | 点击场景任意位置 | 轻触场景 |
| 挂信 | 点击 Write，写下祝福，可选署名，确认挂上树 | 轻触底部写祝福 |
| 读信 | 点击树上的信封或打开 Letters | 轻触信封或信箱 |
| 许愿 | Write → Keep a wish private，保存在浏览器中 | 写祝福 → 只给自己许个愿 |
| 拍照 | Photo → Save photo | 拍照后保存，浏览器若打开图片可长按收藏 |
| 主题 | Theme 中选择暖金烛光、银霜月夜或玫瑰圣诞 | 轻触主题图标 |
| 重新开始 | Letters → Open the letter again 重看开场，Reset view 复原视角 | 信箱 → 重温圣诞信 |

顶部的音符控制音乐，地球按钮切换中英文，四角图标切换全屏。手机竖屏在进入树景后显示全屏按钮。部分移动浏览器限制网页全屏。系统若启用了减少动态效果，开信过程会缩短。

## 共享祝福和音乐

- 公开的信最多 300 个字符，署名可留空，最多 24 个字符。任何拿到链接的人都能阅读，署名没有身份验证。请勿填写联系方式、地址等隐私信息。树上自带的第一封信是原有开场祝福。
- 发布后，撤回凭证保存在发布者的当前浏览器中。打开自己写的信，点两次取下按钮即可撤回。清除浏览器数据后将失去该凭证。私人愿望不会自动转为公开信。
- 信件大约每 10 秒刷新一次。最多存放 500 封访客来信，按来源每分钟限制 10 次发送。为保证可读性，立体树上同时显示最多 24 个挂件。其余信件可从信箱查看。
- 已发布的 Sites 版使用独立的 Cloudflare D1 数据库。Vite 本地开发及预览默认写入项目的 `.data/letters.json`，离线 HTML 双击打开时仅在浏览器保存。请勿提交本机数据目录。发给朋友时直接使用上面的公网地址。
- 背景音乐使用 [Mariah Carey《All I Want for Christmas Is You》1994 年专辑原唱](https://www.youtube.com/watch?v=fRyhqobl0sk)。进入或跳过开场后从约第 5 秒起播。顶部音符可暂停或继续。关闭播放器也会暂停。若浏览器限制自动播放，可直接点播放器里的 ▶。播放需要能访问 YouTube。直接双击离线 HTML 时请使用卡片上的 YouTube Music 链接。

## 站长信件管理

站长可打开[正式管理后台](https://xiang-christmas-tree-2026.cosmic-goby-6004.chatgpt.site/admin.html)并输入专属密钥。后台只管理访客公开挂出的信件，开场祝福和私人愿望不在列表里。单文件离线版不含管理后台。

正式站点的密钥由站长单独保管。请将其妥善保管。登录时核对网址，切勿将密钥与项目一起分享。本地新生成的密钥只对本机生效，除非另行更换生产环境中的摘要。

- 首次本机运行，安装依赖后执行 `npm run admin:key`，再执行 `npm run dev`。打开终端显示的本地地址，路径加上 `/admin.html`。将 `.data/admin-key.txt` 中的密钥粘贴到登录框。
- 线上部署时，在信箱服务器的环境变量 `CHRISTMAS_ADMIN_SHA256` 中填写 `.data/admin.sha256` 的内容。没有配置摘要时，管理接口保持关闭。不要把密钥、摘要文件、信箱数据或 `.data` 目录提交到 GitHub。管理密钥要单独妥善保管，不要填入网页源码、网址、公开环境变量或聊天消息。
- 按署名或正文搜索，选择信封查看全文及发送时间。点击「删除这封信」后核对内容，选择「确认删除」会永久删除这一封公开信，无法撤销。已打开的圣诞树通常会在 10 秒内同步。访客仍可使用本人的撤回凭证取下自己的信。
- 管理密钥只在当前页面使用。退出、刷新页面或闲置 15 分钟后需要重新登录。更换密钥时，先将两个旧文件移到安全位置，再生成新密钥并更新服务器摘要，重启或重新部署服务使变更生效。
- GitHub Pages 只提供静态页面。用 `npm run build:pages` 生成的 `docs/` 使用原站公开信箱，管理入口指向同一信箱服务器。独立部署另一棵树时，请同时修改 `src/letters.js` 的 `mailboxURL`、`scripts/pages.mjs` 中的入口及服务端允许的站点来源。默认的本机开发和普通 Vercel 构建使用自己的同源接口。

管理端的页面、样式和脚本位于 `public/admin.*`。本机及 Vercel 的服务端实现位于 `api/letters.js`，原站的 Worker 请求处理和 D1 表结构副本位于 `server/`。原站构建工具会在 Worker 前注入静态资源清单 `staticFiles`，此副本供检查和测试接口使用。它不包含部署账户或数据库内容。

使用 Node.js 24 执行 `npm run test:admin`，即可通过临时文件、内存数据库和模拟 Redis 接口验证管理权限及删除行为。测试不会连接公网信箱。

## 本地开发

建议使用 Node.js 22.12 以上或 Node.js 24。在包含 `package.json` 的仓库根目录打开终端。首次安装依赖需要网络。

```sh
npm ci
npm run dev
```

在浏览器中打开终端打印的 Local 地址，通常为 [http://localhost:5173/](http://localhost:5173/)。按 Ctrl+C 停止服务。在 Windows PowerShell 中若运行策略阻止 npm.ps1，请使用 `npm.cmd ci` 和 `npm.cmd run dev`。

要在同一可信局域网的手机上调试，可运行 `npm run dev -- --host`，用手机访问终端显示的 Network 地址。源码中的 `index.html` 使用 ES 模块，需要经 Vite 提供。

### 构建和预览

```sh
npm run build
npm run preview
```

生产文件位于 `dist/`，预览地址通常为 [http://localhost:4173/](http://localhost:4173/)。

### 重新生成离线版

```sh
npm run standalone
```

这条命令会构建项目并在项目根目录写出 `Xiang-Christmas.html`，覆盖该目录中上一次生成的同名文件。修改配置后请重新执行。分享时只需要这个 HTML 文件。离线脚本按当前锁定的 Vite 构建结构打包，新增资源或更改构建拆包方式时请同步调整 `scripts/standalone.mjs`。

## 更换祝福、署名和年份

编辑 [src/config.js](src/config.js) 开头的 `letter` 对象。

| 配置 | 用途 |
| --- | --- |
| `year` | 默认为 2026，会更新信纸和照片的年份 |
| `signature` | 默认为 Xiang Dong，与提供的手写图一致 |
| `en` 和 `zh` 的 `title` | 信封标题，竖线表示换行 |
| `greeting` | 信纸大标题 |
| `lines` | 祝福正文，每个字符串是一行。建议三行短句 |
| `labels` | 操作按钮与提示文案 |

专属签名按图片拆为 10 条 SVG 路径，位于 [src/signature.js](src/signature.js)。每笔按长度计算书写时长。改成其他名字时自动使用手写字体。若希望新名字也保留个人笔迹，需要同时替换 `pen` 路径、对应姓名判断和 SVG 的 `viewBox`。

公开部署前请确认你愿意展示个人签名。项目没有包含原始签名照片，网页访问者仍可以看到并提取描摹后的 SVG 路径。

## 部署到 GitHub Pages

在仓库根目录运行 `npm run build:pages`，把更新后的 `docs/` 和源码一起提交到 `main`。在仓库的 Settings → Pages 中选择 Deploy from a branch，发布来源为 `main` 分支的 `/docs` 目录。

默认的 Pages 构建读取原站的公开信箱。若使用自己的域名，请先在自己的后端允许该来源，修改 `src/letters.js` 和 `scripts/pages.mjs` 中的地址。不要将密钥放进 `docs/`。

## 部署到 Vercel

下面的源码包支持自行部署另一棵树。若使用 Vercel 的共享信箱，请在项目的环境变量中配置 [Upstash Redis REST](https://upstash.com/docs/redis/features/restapi) 提供的 `UPSTASH_REDIS_REST_URL` 和 `UPSTASH_REDIS_REST_TOKEN`，或者 `KV_REST_API_URL` 和 `KV_REST_API_TOKEN`。不要使用 VITE_ 前缀或将凭据写入前端。没有配置存储时，Vercel 的信箱接口会返回 503，不会假装已发布成功。公网 Sites 链接已自带数据库，无需另行配置。

### 方式一 · 导入 Git 仓库

1. 将解压后的项目作为仓库提交到自己的 GitHub、GitLab 或 Bitbucket，包含 `package-lock.json`、`public`、`scripts` 和 `src`。依赖目录和构建产物已经在 `.gitignore` 中排除。
2. 登录 [Vercel](https://vercel.com/new)，从 Git 仓库导入项目。如果仓库外面还有一层目录，将 Root Directory 设为包含 `package.json` 的目录。
3. 选择 Vite。构建命令使用 `npm run build`，输出目录使用 `dist`，安装命令可用 `npm ci`。确认已配置共享信箱需要的变量。
4. 点击 Deploy。完成后打开生成的 HTTPS 地址，分别在手机和电脑上测试一次开信、音乐、旋转、许愿和拍照。后续提交到生产分支即可触发重新构建。

详细配置可参阅 [Vercel 的 Vite 部署文档](https://vercel.com/docs/frameworks/frontend/vite) 和 [Vite 静态部署指南](https://vite.dev/guide/static-deploy.html#vercel)。

### 方式二 · Vercel CLI

在源码根目录执行以下命令，按提示登录、选择自己的账号和项目，先检查预览地址。

```sh
npx vercel login
npx vercel
```

确认预览符合预期后再发布生产版。

```sh
npx vercel --prod
```

生产选项详见 [Vercel CLI 部署说明](https://vercel.com/docs/cli/deploy)。这里提供的是部署步骤，源码包中没有绑定任何 Vercel 账号或域名。

## 数据与兼容性

- 网站使用 LocalStorage 的 `xiang.wish`、`xiang.language` 和 `xiang.theme`。每个浏览器、每个站点保留一条可修改或删除的愿望，最多 300 个字符。愿望不会上传，也不出现在照片中。清理站点数据会清除记录。更换设备、域名、端口或移动离线文件后可能无法读取原记录。
- 若禁用本地存储，保存愿望时会显示提示。若浏览器禁止自动播放，点击音乐按钮即可再次尝试。部分设备还受静音设置影响。
- 实时立体树依赖 WebGL 2。不可用时显示从同一模型渲染的静态树，仍可阅读信件、许愿、播放音乐、拍照和放烟花。要旋转并查看动态树灯，请启用浏览器图形加速并使用支持 WebGL 2 的浏览器。
- 使用图片与字体现有的本地路径可确保 Canvas 正常导出。若替换为外部地址，请配置跨域资源权限。

## 代码索引

| 文件 | 职责 |
| --- | --- |
| `index.html`、`src/style.css`、`src/controls.css` | 开场、信纸、响应式界面和弹窗 |
| `src/main.js`、`src/icons.js` | 界面事件、存储、全屏、语言、主循环 |
| `src/intro.js`、`src/signature.js` | 开信时间轴、折页、钢笔路径和过渡 |
| `src/scene.js`、`src/tree.js`、`src/tree/` | Three.js 相机、交互、松针、灯饰、挂球、树顶星和礼物 |
| `src/atmosphere.js`、`src/fireworks.js` | 多层飘雪、金粉、火花轨迹 |
| `src/letters.js`、`src/letters.css`、`src/hangingLetters.js` | 写信、读信、撤回、信箱和 3D 信封挂件 |
| `api/letters.js` | Vite 与 Vercel 信件接口 |
| `src/music.js` | YouTube 官方播放器与原唱音轨的播放、暂停和循环控制 |
| `src/postcard.js` | 当帧树景、雪花、烟花与年份合成 PNG |
| `public/` | 本地美术资源、字体和许可文本 |

图像生成说明、最终提示词和字体来源见 [ASSETS.md](ASSETS.md)。
