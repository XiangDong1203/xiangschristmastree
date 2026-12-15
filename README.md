# Xiang's Christmas Tree.com

[Visit the Christmas tree](https://xiangdong1203.github.io/xiangschristmastree/) · [Setup and deployment guide (Chinese)](GUIDE.md) · [Art and music credits (Chinese)](ASSETS.md)

Break the wax seal and watch a handwritten signature appear on the page. Then step into a snowy alpine village, turn the 3D Christmas tree, and open a letter tucked among the branches. Leave a wish of your own for the next visitor to find.

[![A Christmas tree decorated with lights and letters in a snowy village at night](preview/Wonderland.jpg)](https://xiangdong1203.github.io/xiangschristmastree/)

## Explore the tree

| What you want to do | How to do it |
| --- | --- |
| Look around | Drag to rotate the tree. Use the scroll wheel or pinch to zoom. |
| Read a letter | Select an envelope on the tree or open **Letters** to browse all public messages. |
| Leave a wish | Select **Write**, add an optional name, then choose **Hang on the tree** or **Keep a wish private**. |
| Launch fireworks | Click or tap anywhere in the sky. |
| Save a postcard | Choose **Candlelight**, **Silver Frost**, or **Rose Noël**, then select **Photo** to save a PNG. |

**Anyone with the site link can read public letters.** Private wishes stay in your browser. To take down a letter you posted, open it on the same device, in the same browser, and at the same site address you used to post it.

The site owner can sign in to a separate management page to search public letters by name or message, review them, and delete individual letters.

<details>
<summary>Preview the opening letter</summary>

![A vintage Christmas envelope closed with a red wax seal](preview/Envelope.jpg)

</details>

## Run locally

Use Node.js 24 and npm. Run the following commands, then open the local URL that Vite prints in your terminal.

```sh
git clone https://github.com/XiangDong1203/xiangschristmastree.git
cd xiangschristmastree
npm ci
npm run dev
```

The development server stores letters in `.data/letters.json`, separate from the live mailbox.

To try the management page, stop the dev server, run `npm run admin:key` once, and restart it with `npm run dev`. Open `/admin.html` on the local site and sign in with the key from `.data/admin-key.txt`. **Never commit this key.**

## Build and test

| Command | Purpose |
| --- | --- |
| `npm run build` | Build the front end in `dist/` for static hosting or Vercel. |
| `npm run preview` | Preview the production build locally. |
| `npm run build:pages` | Rebuild the `docs/` directory for GitHub Pages. |
| `npm run standalone` | Create a single HTML file that stores letters in the browser. |
| `npm run test:admin` | Test owner permissions, deletion safeguards, and guest withdrawals using isolated data. |

## Project structure

- The [Three.js scene](src/scene.js) and [tree model](src/tree.js) handle lighting, decorations, rotation, and zoom.
- The [opening animation](src/intro.js) draws the signature using [SVG strokes](src/signature.js). Edit the [configuration](src/config.js) to change the greeting, signature, or year.
- The [guest mailbox](src/letters.js) and [management page](public/admin.html) share a server API. The repository includes the [local and Vercel implementation](api/letters.js) and the [Cloudflare Worker and D1 schema](server/).
- The [music player](src/music.js) streams Mariah Carey's *All I Want for Christmas Is You* through the official YouTube player. Playback requires internet access. Some browsers require you to press play.

## Deployment

**GitHub Pages** serves the static site from `docs/`. This build connects to the original site's shared mailbox, and the mailbox server handles all management requests. If you deploy your own tree, update the [mailbox URL](src/letters.js), [management page redirect](scripts/pages.mjs), and [allowed origin](server/worker.js) to point to your own services.

**Vercel** requires Redis for the shared mailbox. Set the server-side environment variable `CHRISTMAS_ADMIN_SHA256` to the SHA-256 digest of the owner key. Keep the key itself out of the client bundle and repository. See the [deployment guide (Chinese)](GUIDE.md) for setup instructions.
