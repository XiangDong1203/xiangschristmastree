# Xiang's Christmas Tree.com

[打开圣诞树](https://xiang-christmas-tree-2026.cosmic-goby-6004.chatgpt.site/) · [使用和部署指南](GUIDE.md) · [美术与音乐来源](ASSETS.md)

拆开火漆封住的圣诞信，看手写签名落在纸上。进入雪夜后，转动圣诞树，读一封枝头的来信，或把自己的祝福挂上去。

[![雪夜里的圣诞树、暖光木屋和挂在树上的信封](preview/Wonderland.jpg)](https://xiang-christmas-tree-2026.cosmic-goby-6004.chatgpt.site/)

## 在树下可以做什么

| 操作 | 效果 |
| --- | --- |
| 拖动树身，滚动鼠标或双指缩放 | 从不同角度寻找信封，查看彩球和礼物 |
| 点树上的信封或打开「信箱」 | 阅读公开祝福，查看所有访客来信 |
| 选择「写祝福」 | 署名或匿名挂信，也可以只给自己许个愿 |
| 轻触夜空 | 在点击的位置放烟花 |
| 切换主题、拍照 | 选择暖金、银霜或玫瑰色调，保存一张 PNG 圣诞明信片 |

**公开信会被其他访客看到。** 私人愿望只保存在当前浏览器中。要取下自己挂的信，请用发信时的设备、浏览器和网址打开它。站长可单独登录管理页，按署名或正文搜索、核对并删除指定公开信件。

<details>
<summary>查看开场信封</summary>

![开场的复古纸质信封与火漆印章](preview/Envelope.jpg)

</details>

## 本地运行

使用 Node.js 24 和 npm。在终端执行以下命令，打开 Vite 打印的本机地址。

```sh
git clone https://github.com/XiangDong1203/xiangschristmastree.git
cd xiangschristmastree
npm ci
npm run dev
```

本地开发使用独立的 `.data/letters.json`。若要体验管理功能，首次启动前运行 `npm run admin:key`，然后打开本机站点的 `/admin.html`。密钥位于 `.data/admin-key.txt`，请勿将它提交到仓库。

## 构建与测试

| 命令 | 用途 |
| --- | --- |
| `npm run build` | 生成 `dist/`，用于普通静态资源部署或 Vercel |
| `npm run preview` | 在本机预览构建结果 |
| `npm run build:pages` | 更新 GitHub Pages 使用的 `docs/` 目录 |
| `npm run standalone` | 打包可直接打开的单文件 HTML，信件保存在本机 |
| `npm run test:admin` | 使用隔离数据验证站长权限、删除保护和访客撤回 |

## 项目结构

- [Three.js 场景](src/scene.js) 与 [圣诞树模型](src/tree.js) 负责灯光、挂件、旋转和缩放。
- [开场动画](src/intro.js) 搭配 [SVG 笔迹](src/signature.js)。祝福、签名和年份在 [配置文件](src/config.js) 中修改。
- [访客信箱](src/letters.js) 与 [管理页](public/admin.html) 通过服务器接口读写公开信件。源码包含 [本机和 Vercel 接口](api/letters.js) 及 [Cloudflare Worker 和 D1 表结构](server/)。
- [音乐模块](src/music.js) 通过 YouTube 官方播放器播放 Mariah Carey 的《All I Want for Christmas Is You》。需要联网，部分浏览器需手动点击播放。

## 部署说明

GitHub Pages 仅托管静态页面。本项目的 Pages 构建连接原站信箱，管理操作在信箱服务器上进行。复制项目时，请先替换 [信箱地址](src/letters.js)、[管理页跳转地址](scripts/pages.mjs) 和 [服务端允许的来源](server/worker.js)，再部署自己的服务。

部署 Vercel 版需配置 Redis。站长密钥的 SHA-256 摘要仅通过服务端环境变量 `CHRISTMAS_ADMIN_SHA256` 配置。具体步骤见 [部署指南](GUIDE.md)。
