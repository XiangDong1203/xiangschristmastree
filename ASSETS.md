# 美术与声音

项目使用内置 imagegen 生成下表中的 7 份原创素材，并在本地转换成 WebP。平板、竖版和超宽图以桌面版为构图参考。最终文件均位于 [public/images](public/images)。

| 文件 | 用途 |
| --- | --- |
| alpine.webp | 桌面雪夜 |
| winter.webp | 手机竖屏雪夜 |
| midsnow.webp | 平板与接近方形的窗口 |
| pano.webp | 超宽屏山谷 |
| stationery.webp | 米白纸张、封口和信封前袋 |
| seal.webp | 独立红色火漆 |
| sprig.webp | 松枝和冬青果 |

另有 `fir.webp` 供无法启用 WebGL 2 时使用，由项目自己的 Three.js 模型渲染得到。`public/snowflake.svg` 和操作按钮采用矢量绘制。手写 SVG 依据用户提供的个人签名图片描摹。原唱音乐通过 YouTube 官方播放器联网播放 [Mariah Carey《All I Want for Christmas Is You》](https://www.youtube.com/watch?v=fRyhqobl0sk)，收录于《Merry Christmas》（℗ 1994 Columbia Records）。项目内不含录音文件。

字体 Great Vibes、Allura 和 Cormorant Garamond 来自 Fontsource，随附各自的 OFL 文本，见 [public/fonts](public/fonts)。Three.js 的许可见 [public/three-license.txt](public/three-license.txt)。

## 图像生成提示词

### alpine.webp

Use case: photorealistic-natural. Create a sumptuous cinematic wide 16:9 (2560x1440 or wider) holiday film still, a real Alpine mountain valley beneath a glittering deeply saturated midnight blue starry sky, Christmas eve, epic live action magical realism. A panorama at night from an open clearing of gently rolling fresh blue snow looking out over a quaint tiny timber chalet village on the left and right below spectacular hazy jagged snow capped Alps, faint warm chimney smoke, luminous light from cozy amber gold windows and strings of golden fairy lights. Sky is 65% of image with a small luminous pearl full moon (diameter about 5% of image width) soft atmospheric glow positioned upper left at x=20%, y=24%, thin drifting wisps of backlit clouds, subtle misty drift of milky way, thousands of delicate natural pinpoint stars, soft blue turquoise glow on horizon. Deep dark inky midnight navy at top, cool cobalt in middle. Majestic snow-laden fir boughs edged with moonlight framing both extreme far side edges, especially the bottom corners. In left and right thirds at height 75% you can see beautiful photorealistic charming wooden mountain cottages with golden light, glowing beneath thick snowy roofs, behind foreground banks of pillowy snow. A few soft glowing amber points like distant lamps. Reserve the entire middle for open negative space, the center foreground bottom 20 percent must be a pristine empty gently moonlit field of snow, behind this everything recedes far into the distance. Romantic, peaceful, dark, detailed depth, luxurious rich dark navy shadows. Premium photographic film color grading, exceptionally detailed real textures, subtle film grain, breathtaking realistic masterpiece. No people, no center subject, NO center tree, no Christmas tree, no lettering/text, no UI, no illustration, not cartoon. Full bleed landscape photograph.

### stationery.webp

Use case: product-mockup. An extremely realistic overhead studio photograph of a single luxurious closed vintage Christmas envelope, shown from its back where the flap closes. isolated cutout on transparent background. The envelope is exactly a horizontal 1.65:1 landscape rectangle completely straight level and symmetrical with all four edges and corners visible, no rotation, no tilt, no perspective distortion. An exquisite thick creamy warm ivory handmade lightly mottled cotton paper deckled texture, subtle irregular natural paper fibers, beautiful warm highlights from upper left, realistic occlusion shadows under folded flap. The closed triangular envelope flap covers the upper half extending to a soft rounded central point about 60% down the height. Delicate double fine lines of metallic shining gold foil follow the two sloping edges of the flap. Very tasteful delicate gold foil miniature engraved botanical illustrations of pine branches with cones in both BOTTOM corners, small scattered gold foil stars and dots around the edges. Tiny elegant gold snowflake crest centered very near the top edge. Entire upper and middle areas otherwise BLANK paper with generous empty space, especially above the middle where calligraphy will be placed later. Feel expensive, artisanal and vintage, understated. NO wax seal, absolutely NO WORDS OR LETTERS, no type, no handwriting, no stamp, no ribbon, no surrounding objects. Photorealistic physical envelope. Large filling the frame, entire envelope isolated on transparency.

### seal.webp

Use case: product-mockup. Studio macro shot from straight overhead of ONE beautiful irregular round crimson vermilion red wax seal with a beautiful embossed intricate metallic gold Christmas fir tree icon in the center, tiny gold stars around the fir tree, raised gold star at tree top, single fine circular gold ring surrounding the design on the wax. It has a real melted red sealing wax glossy sculptural tactile uneven outer rim, lustrous dark ruby red lowlights, fine handmade texture and subtle specular highlights. A stunning refined opulent antique holiday stationery ornament. Soft lighting from top left. Centered, isolated with transparent background. Circular seal only. NO letters, no inscription, NO type, no other objects, no surrounding paper. Photorealistic.

### winter.webp

Use case: photorealistic-natural. Create a new vertical portrait 9:16 Christmas eve film still of the same scenery for a phone screen, adapting this reference scene, with the same softly glowing moon in the top left quarter, same deep midnight navy blue starry sky, gorgeous photographic alpine mountains, cosy warmly lit golden chalets surrounded by pine forest on the left and right edges of the valley in bottom third, pristine moonlit snowy clearing foreground in bottom 20%. Empty center. Absolutely no text or letters. Keep the film-like blue palette, atmospheric and romantic vintage Christmas mood. Full bleed portrait photo.

### sprig.webp

Use case: product-mockup. Isolated cutout of a single delicate tiny natural Christmas botanical sprig for decorating stationery. Flat lay straight-on overhead macro still life photograph, a slender little cluster of two short real dark pine green fir twigs and a tight cluster of five beautiful shiny ruby red winter holly berries with tiny realistic specks of snow. Asymmetric airy organic composition with thin stems coming together at bottom RIGHT, delicately fanning up and to the LEFT, occupying a horizontal rectangle, like a tiny botanical boutonniere. No ribbon or bow, no wax or seal, no other objects, no typography. Photographic realism, intricate pine needles, soft studio light from upper left, isolated on a transparent background.

### midsnow.webp

Use case: photorealistic-natural. Make a new SQUARE 1:1 1440x1440 image of this same alpine valley, same moonlight and blue starry sky and warm wooden Christmas chalets. Recompose for an almost square composition, maintaining the same rich colours, detail, depth, midnight navy sky, unobstructed meadow of blue snow covering the bottom 22% (ground MUST begin at 78% height), beautiful snowy alps, warmly lit wood chalets on far left and right, snow-laden fir trees on very edges. Place the full moon in upper left with center precisely at x=19% and y=25%, diameter 7% of frame width. Large empty night sky with thousands of stars. No Christmas tree, NO people or lettering, no design or UI. Landscape photographic film still. Full bleed.

### pano.webp

Use case: photorealistic-natural. Create an ultra wide 2.5:1 ratio full bleed panorama 2560x1024 of THIS SAME epic cinematic scene, wide widescreen composition, with a full moon sized 8 percent of image HEIGHT in upper left well away from the top at x=22%, y=27%. Maintain the midnight photographic sky sweeping across the night, the charming amber Christmas chalets on the left and right, same richly blue alpine valley, snow-laden fir trees at both ends, same luminous picturesque mountains, and importantly a large empty field of snow across the bottom quarter, front and center for the foreground. The center of the scene must be empty. No Christmas tree, NO people, no UI or lettering, no borders, no black bars. Same lighting and mood. Full bleed, panorama 2.5 to 1 aspect.
