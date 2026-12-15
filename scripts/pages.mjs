import { writeFile } from 'node:fs/promises'

// The admin key is entered only on the server that hosts the mailbox.
const admin = 'https://xiang-christmas-tree-2026.cosmic-goby-6004.chatgpt.site/admin.html'
const page = `<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="robots" content="noindex,nofollow">
<meta name="referrer" content="no-referrer">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="refresh" content="0; url=${admin}">
<title>信件管理 · Xiang's Christmas Tree</title>
<a href="${admin}" rel="noreferrer">进入站长信件管理</a>
</html>`
await writeFile(new URL('../docs/.nojekyll', import.meta.url), '')
await writeFile(new URL('../docs/admin.html', import.meta.url), page)

