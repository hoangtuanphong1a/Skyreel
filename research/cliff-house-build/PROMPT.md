# Cliff House Build: exact recreation prompt

Build a single self-contained `index.html` landing page for a fictional coastal homebuilder, **"Saltline Builders"**. The page tells one story: a pencil-and-wash sketch of a half-built concrete villa on a sea cliff. As you scroll, it is constructed and finished into a warm, lit modern villa that glides to the left of the frame. Below it are four dark sections: a proof heading with stats, a pinned 3D project gallery, a four-stage process with a photo wipe, and a full-width photo band.

The page tag uses `lang="en"`, the viewport meta is `width=device-width, initial-scale=1`, and the `<title>` is `Saltline Builders — Cliff House`.
- **Libraries (no others):**
  - Lenis 1.1.13 smooth scroll: `https://unpkg.com/lenis@1.1.13/dist/lenis.min.js`, injected as a script tag at runtime.
  - mp4box 0.5.2: `https://unpkg.com/mp4box@0.5.2/dist/mp4box.all.min.js`, loaded inside a worker with `importScripts`.
- **Scroll restoration:** `history.scrollRestoration = 'manual'`, `scrollTo(0,0)` on load and on `beforeunload`.

---

## 1. Fonts

- **Inter Tight** is the only typeface, used as a variable font with weight range 100–900 (`font-display: swap`).
  - Google Fonts URL: `https://fonts.googleapis.com/css2?family=Inter+Tight:wght@100..900&display=swap`.
  - In the standalone file the variable latin woff2 is embedded as base64: `@font-face { font-family:'Inter Tight'; src:url(data:font/woff2;base64,…) format('woff2'); font-weight:100 900; }`.
- Body: `font-family:'Inter Tight', system-ui, sans-serif; -webkit-font-smoothing:antialiased; overflow-x:hidden`.

## 2. Colours and tokens

| Token | Value | Use |
|---|---|---|
| `--sand` | `#EDE3D8` | hero background, strip above the band, band wash, CTA button text |
| `--mist` | `#D6E0E5` | (reserved mist tint) |
| `--acc` | `#C07A58` | terracotta accent: "today." / "stage at a time." words, project values, progress line, stage badges, stage bullet dashes |
| `--ink` | `#2A211B` | hero text, CTA button background |
| `--dark` | `#15120F` | html/body background, all dark sections |
| `--lt` | `#F2EEE8` | light text on dark, nav "Get a quote" pill |
| `--grey` | `#8E8277` | hero paragraph, secondary hero link |
| hero line 1 | `#8B7F74` | first (light-weight) line of each hero headline |
| bar-reveal cover | `#F4EDE4` | load-reveal bars (a touch lighter than sand) |
| gallery card base | `#222` | card colour behind the image |
| band base | `#1d1a1a` | band background before the photo paints |
| `--u` | `min(calc(100vw/1440), calc(100vh/900))` | the design unit; every size below written "N u" is `calc(N * var(--u))` |
| `--ease` | `cubic-bezier(.2,.8,.2,1)` | reveals |

Reset: `*{box-sizing:border-box;margin:0;padding:0}`, `a{color:inherit;text-decoration:none}`, `button{font:inherit;cursor:pointer}`. `html, body` background `--dark`.

## 3. Assets (direct Higgsfield result links)

- **Images:** load every image through the Higgsfield proxy, `H(u) = 'https://images.higgs.ai/?default=1&output=webp&url=' + encodeURIComponent(u)`, plus `&w=<width>&q=85`.
- **Video:** the build video is fetched raw from its CloudFront link, with `mode:'cors'`.
- **Base:** `CDN = 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/'`

| Key | File | Placement |
|---|---|---|
| `plate` (hero still, 2688×1520) | `CDN + 'hf_20261211_091429_cd32b187-b886-487e-a3bd-445c4f4c09cf.png'` | `<img id="heroPlate">`, `w=2560` |
| `gallery` (2×2 sheet, 2048²) | `CDN + 'hf_20261211_091400_d96c2f2d-88e6-4e09-8dca-34af356060e3.png'` | 4 gallery cards, `w=1600` |
| `process` (2×2 sheet, 2048²) | `CDN + 'hf_20261211_091403_907c1310-d2e2-4d83-9f67-623cd096170e.png'` | process photo card layers, `w=1600` |
| `band` (2688×1152) | `CDN + 'hf_20261211_091407_3a5e19ff-1859-45a5-9215-a92b39bdf22b.png'` | band background, `w=2560` |
| `build` clip | `CDN + 'hf_20261211_103652_486a9bb0-be56-46eb-802b-06dc5a156977.mp4'` | hero scroll-scrub (MAGI-2, 1920×1080, 25 fps, 250 frames, 10 s) |

**What the hero clip shows:**
- **Plate (first frame):** a sepia pencil-and-wash sketch on warm paper. The concrete frame of a three-storey modern villa stands in scaffolding on a rocky sea cliff, with light mist around the base and calm sea at right. The villa sits right of centre.
- **Clip, 0–6 s:** mist clears, scaffolding goes up, then stone walls and the roof go on and the scaffolding comes down. The windows light up warm and the drawing becomes a finished, lit villa.
- **Clip, 6–10 s:** the camera glides so the villa travels to about 36% of the frame width and grows about 30%. The right side is left empty, then the camera holds.

**Sheet crops (2×2 sheets with thin gaps):**
- Constants: `CELL = .494`, `PITCH = .506`.
- For a box of size `w×h` showing cell `(col,row)`:
  - `S = max(w,h)/CELL`
  - `background-size: S px S px`
  - `background-position: -(col*PITCH*S) - (S*CELL - w)/2 px` horizontally, `-(row*PITCH*S) - (S*CELL - h)/2 px` vertically.
  - Recompute on resize.
- `background-repeat:no-repeat`.

---

## 4. Navigation

A fixed pill at top centre:
- **Position:** `top:18px; left:50%; translateX(-50%)`, `z-index:50`, flex, gap 4px.
- **Style:** background `rgba(30,25,21,.94)`, border `1px solid rgba(242,238,232,.14)`, radius 999px, padding `5px 5px 5px 14px`, colour `--lt`, font 12.5px, `white-space:nowrap`.
- **Contents, in order:**
  1. A wave mark: SVG `viewBox 0 0 26 14`, 26×14, margin-right 14px, stroke currentColor 1.6, round caps, path `M1 9c3-5 5-5 8 0s5 5 8 0 5-5 8 0`.
  2. Links `Process` (#process), `Services` (#proof), `Projects` (#gallery) and `FAQ` (#band). Padding 7px 13px, opacity .82, going to 1 on hover with `transition: opacity .25s`.
  3. The pill button `Get a quote` (#band): margin-left 8px, background `--lt`, colour `--ink`, radius 999px, padding 7px 15px, weight 500.

## 5. Hero (`#hero`)

### Structure
- **Section:** `height:330vh`, background `--sand`.
- **Pinned frame:** `.stick` is `position:sticky; top:0; height:100vh; overflow:hidden`.
- **Inside `.media`:** an absolute full-size layer. Its `img` and `canvas` are `object-fit:cover; object-position:72% 50%`.
  - `<img id="heroPlate">` (the plate).
  - `<canvas id="heroCv">` (scrub canvas, starts at opacity 0).
- **`.scrimL` (desktop only):** a full-size gradient behind the left copy, `linear-gradient(90deg, rgba(237,227,216,.9) 0%, rgba(237,227,216,.78) 30%, rgba(237,227,216,0) 50%)`.
- **`.scrim` (small screens only):** pinned to the bottom with height 62%, `linear-gradient(0deg, rgba(237,227,216,.95) 0%, rgba(237,227,216,.9) 48%, rgba(237,227,216,0) 100%)`.
- **`<canvas class="cells" id="cells">`:** the load-reveal cover, full size, pointer-events none.

### Copy A (shown at the top)
- **Position:** `.copy`, absolute, `left:100u; top:330u; width:560u`.
- **Paragraph** (`p.s fadeup`): "Custom homes, built for coastal living. Timeless design, natural materials, and a commitment to lasting quality." 14.5u, line-height 1.62, colour `--grey`, max-width 330u, margin-bottom 46u.
- **Headline** (`h1.split`): weight 300, 62u, line-height 1.12, letter-spacing −.025em, in two block lines:
  - `.l1` "Walls of stone", colour `#8B7F74`.
  - `.l2` "and open sea —", colour `--ink`, weight 500.

### Copy B (shown at the end of the build, on the right)
- **Position:** same `.copy` styles, but `left:auto; right:90u; width:600u; text-align:right`. Its paragraph has `margin-left:auto` and its CTA row is `justify-content:flex-end`. It has `pointer-events:none` until it gets the class `.on`.
- **Paragraph:** "From first survey to final handover, one team builds your home on the cliff edge and stands behind it for decades."
- **Headline:** `.l1` "— and a home", `.l2` "that's built to stay."
- **CTA row** (`.cta fadeup`): margin-top 34u, flex, gap 22u, font 13.5u.
  - Button "Request a quote" (#band): background `--ink`, colour `--sand`, radius 999px, padding 12u 22u, weight 500.
  - Link "See our work" (#gallery), colour `--grey`.

### Character blur text
- **Splitting:** each headline line is split into one `<span class="ch">` per character (`display:inline-block; white-space:pre; opacity:0; filter:blur(8px)`).
- **`.ch.in`:** `opacity:1; filter:blur(0); transition: opacity .18s ease-out, filter .18s ease-out`.
- **`charsIn(block, on)`:** character `i` of line `li` gets `.in` after `li*30 + i*8` ms. The block's `.fadeup` elements get `.in` after `120 + k*120` ms. When `on` is false, all of them lose the class at once. Pending timers are cleared on each call.
- **`.fadeup`:** `opacity:0; translateY(8px); transition: opacity .45s var(--ease), transform .45s var(--ease)`. `.fadeup.in` is `opacity:1; transform:none`.

### Load reveal: staggered vertical bars (measured frame by frame from the reference)
- **Bars:** the `#cells` canvas (size = `innerWidth × innerHeight`) is covered by `GC` tall vertical bars of colour `#F4EDE4`. `GC = 10` on desktop and `5` on small screens.
- **Timing:**
  - Each bar's cover edge sweeps from the top of the screen to the bottom in `BAR = 280 ms`, eased with `easeIO(x) = .5 − .5·cos(πx)`.
  - Bar `c` starts `c·STAG` ms after the first, `STAG = 52 ms` (90 ms on small screens).
  - Whole reveal: `DUR = (GC−1)·STAG + BAR`, about 748 ms on desktop.
- **Drawing, every frame:**
  - For each bar, `p = easeIO(clamp((ms − c·STAG)/BAR))`.
  - If `p < 1`, fill the rect `x0 = round(c·W/GC)`, `x1 = round((c+1)·W/GC)`, from `y0 = round(p·H)` down to `H`.
  - So the image is uncovered from the top down in each column, and the stagger makes a moving staircase from top-left to bottom-right.
  - Draw state 0 immediately on load, so the screen starts fully covered.
- **Start:** when the plate image has loaded (failsafe after 2500 ms), the clock starts 150 ms later and a rAF loop runs `drawCells(ms)` until `ms ≥ DUR`.
- **Copy and cleanup:**
  - At `150 + DUR − 250` ms, `introDone = true`, which lets copy A's characters blur in.
  - At `150 + DUR + 100` ms the canvas gets `display:none`.
- **Reduced motion:** hide the canvas at once and set `introDone`.

### Build clip decode (frames cached for smooth scrubbing)
- **Worker pipeline:** an inline Blob worker does fetch → mp4box demux → `VideoDecoder`.
  - Every decoded `VideoFrame` becomes an `ImageBitmap` and is sent, round-robin, to **4 nested encoder workers**.
  - Each encoder draws it to an `OffscreenCanvas` (1600×900; 1280×720 on small screens) and `convertToBlob({type:'image/jpeg', quality:.88})`.
  - Blobs are posted back to the page with their index.
  - **Back-pressure:** don't feed the decoder while more than 16 frames are outstanding or `decodeQueueSize > 6`.
- **Page side:**
  - `build.slots[i] = blob`.
  - `build.avail` is the first index that hasn't arrived yet, so frames are usable in order as soon as they arrive.
  - `build.ready = avail > 4`.
  - `build.done` is set on `{done}` or `{err}`.
  - All 250 frames arrive in about 6 s on desktop.
- **ImageBitmap cache:**
  - A `Map`, LRU-reordered, capped at 96 entries (48 on small screens).
  - **At most 6 `createImageBitmap` calls in flight.** The want-list is ordered with the shown frame first, then every frame towards the scroll target, plus 30 frames past it (16 on small screens), plus 3 frames behind.
  - Never close the bitmap that is currently on screen.
  - Once 60 frames have arrived, warm the first 60 frames.

### Scroll → clip time
- `raw = clamp(−heroRect.top / (heroHeight − innerHeight))`.
- `heroP = clamp(raw / .82)`, so the last 18% of the pin holds on the finished home.
- Target clip time, with `T_BUILD = 6.0` s and `T_END = 8.6` s:
  - `heroP < .42`: `tTarget = 6.0·heroP/.42` (construction).
  - Otherwise: `tTarget = 6.0 + 2.6·(heroP−.42)/.58` (travel and growth).
- **Damped scrub with speed cap**, each frame with `dt = clamp(Δt, 0, .05)` s:
  - `tGoal = min(tTarget, tAvail)`, where `tAvail = (avail−2)/25` while frames are still arriving (99 once done).
  - `step = (tGoal − tShow)·(1 − e^(−9·dt))`, then `tShow += clamp(step, −4·dt, +4·dt)` (at most 4 clip-seconds per second).
  - Snap when within .002.
- **Draw:**
  - Frame `f = tShow·25`; draw bitmap `floor(f)` and cross-fade bitmap `floor(f)+1` on top with alpha `f − floor(f)`.
  - Cover-fit to the canvas at DPR 1, from a 1600×900 source.
  - Horizontal anchor `ax = .72` on desktop. On small screens `ax = .76 − .5·travel`, so the camera follows the villa from right to left.
    - `travel = smoothstep(clamp((tShow − 6.0)/(8.6 − 6.0 − .6)))`.
  - Skip the redraw when frame, mix bucket and anchor are unchanged.
- **Plate/canvas visibility:** the canvas is visible once `tShow > .02` and a frame is drawn. Then the plate gets `visibility:hidden`, so nothing under the opaque canvas is composited.
- **Scrim:** `.scrimL` opacity is `1 − clamp((tShow − 1.2)/2)`, hidden at 0.
- **Copy A:**
  - Opacity `a = 1 − clamp((heroP − .47)/.09)`, with `filter: blur((1−a)·6 px)`.
  - Its characters blur in when `introDone && heroP < .44`, and reset when `heroP > .56`.
- **Copy B:** when `heroP > .58`, it gets `.on` and `charsIn(on)`. It reverses when scrolled back.

## 6. Proof (`#proof`, dark)

- **Section:** padding `190u 100u 40u`. `.top` is a flex row, space-between, align-items flex-end, gap 40px.
- **Heading** (`h2.rv`): weight 400, 64u, line-height 1.05, letter-spacing −.03em. Its two masked lines:
  - "Built, signed off,"
  - "and standing **today.**": the line is `.dim`, colour `rgba(242,238,232,.55)`, and "today." is in `--acc`.
- **Paragraph** (`.fadeup`): "A cross-section of recent work on the coast — private villas, terraced retreats and restorations. Every project is real, every figure is the contract value as signed." Max-width 360u, 14u, line-height 1.6, colour `rgba(242,238,232,.6)`.
- **Stats** (`.stats`):
  - Grid of 4 columns, margin-top 70u, border `1px solid rgba(242,238,232,.14)`, radius 12u.
  - Cells: padding 26u 28u, with a left border of the same colour (except the first).
  - Value `b`: weight 500, 30u, letter-spacing −.02em.
  - Label `span`: margin-top 8px, 10.5u, letter-spacing .24em, uppercase, colour `rgba(242,238,232,.5)`.
  - The four stats: `€24,000,000+` Value delivered · `140+` Homes completed · `22 yrs` On the coast · `98%` On-time handover.
- **Line mask reveal:**
  - Each `.ln` is `display:block; overflow:hidden; padding-bottom:.06em; margin-bottom:-.06em`.
  - The inner span starts at `translateY(105%)` with `transition: transform .9s var(--ease)`.
  - `.rv.in` lines go to `none`; line 2 is delayed .05 s and line 3 .1 s.
- **Trigger:** `.rv` and `.fadeup` elements get `.in` once, from an IntersectionObserver at threshold .25.
  - Transition delays: stats `k·.08 + .15` s; other fade-ups `.1` s.

## 7. Gallery (`#gallery`, dark, pinned horizontal track)

- **Layout:**
  - `.stick`: sticky, full height, overflow hidden, `perspective:1400px`.
  - `.track`: absolute, full size, `transform-style:preserve-3d`.
  - **Section height** (set each frame): `innerHeight + travel` (×1.1 on small screens), where `pitch = innerWidth·.8` (`innerWidth` on small screens) and `travel = pitch·3`.
- **Slides:** 4 `.slide` elements, absolute, full height, 80vw wide. Each contains:
  - **Text block** (`.txt`): absolute, `left:8vw; top:50%; translateY(-50%); width:27vw`.
    - Eyebrow "Project 0N / 04" (`.eyebrow`: 11u, letter-spacing .32em, uppercase, `rgba(242,238,232,.62)`).
    - Title `h3`: weight 500, 64u, line-height .98, letter-spacing −.02em, uppercase, margin 18u 0 30u, min-height 1.96em, two lines.
    - Rule `hr`: top border `rgba(242,238,232,.18)`, margin-bottom 18u.
    - Eyebrow "Project value".
    - Value (`.val`): 32u, weight 400, `--acc`, tabular numbers, margin 8u 0 20u.
    - Paragraph: 14u, line-height 1.6, `rgba(242,238,232,.66)`, max-width 330u.
    - Link "View project →" (`.more eyebrow`): margin-top 34u, 11u, letter-spacing .26em, bottom border `rgba(242,238,232,.4)`, padding-bottom 4px.
  - **Card:** absolute, `left:41vw; top:50%; width:44vw; height:min(62vh,34vw)`, vertically centred, radius 14u, overflow hidden, background `#222`, `box-shadow: 0 30px 80px rgba(0,0,0,.45)`. It shows the gallery sheet cell.
- **Projects:**

| # | Title | Value | Text | Sheet cell |
|---|---|---|---|---|
| 1 | Cliff / House | 2,140,000 | A modern coastal villa with panoramic sea views, natural textures and seamless indoor-outdoor living on a dramatic clifftop site. | (0,0) |
| 2 | Sun / Terrace | 3,480,000 | A low limestone house stepping down the headland, built around an infinity pool that faces the evening sun. | (1,0) |
| 3 | Olive / Steps | 1,760,000 | Two stacked whitewashed floors with deep shaded balconies, set among old olive trees and dry-stone terraces. | (0,1) |
| 4 | Cypress / Court | 1,290,000 | A quiet courtyard villa with blue-grey shutters and hand-laid stone walls, restored and extended for a family. | (1,1) |

  Values are formatted `'€' + toLocaleString('en-US')`.
- **Every frame:**
  - `p = clamp(−rect.top/(height − innerHeight))`, `x = −p·travel`.
  - Slide `i` gets `translate3d(i·pitch + x, 0, 0)`.
  - **Card turn:** measure the card centre `cl` in screen x, with rest position `rest = innerWidth·.63` (`innerWidth/2` on small screens). Then:
    - `d = (cl − rest)/innerWidth`
    - `rot = clamp(d<0 ? d·120 : d·70, −62, 32)` degrees
    - card transform `perspective(innerWidth·.9 px) rotateY(rot deg)`, with transform-origin `100% 50%` when `d<0`, else `0% 50%`.
    - Cards come in from the right angled one way, sit flat at rest, and turn hard away as they leave left, like a page turning.
  - Text opacity is `clamp(1 − |slideX/pitch|·1.1, .12, 1)`.
  - **Progress bar** (`.prog`): 2px tall along the bottom, track `rgba(242,238,232,.08)`, fill `--acc`, width `p·100%`.
- **Active slide:** `round(p·3)`, while the section straddles mid-screen. When it changes:
  - **Title glitch scramble, 340 ms:** characters resolve left to right (character n is done when `n/total < k·1.15 − .1`). Unresolved characters are random glyphs from `!<>-_\/[]{}=+*^?#A–Z` at opacity .55, with `text-shadow: (1−k)·3px 0 rgba(242,238,232,.35)`.
  - **Value count, 1000 ms:** digit `i` shows random digits until `i/12 < k`.
- **Arrows:**
  - 44×44 chevron buttons at 2vw from each side, vertically centred, colour `rgba(242,238,232,.7)`.
  - SVG paths: prev `M12.5 4 6.5 10l6 6`, next `M7.5 4l6 6-6 6`.
  - Each scrolls (Lenis, duration 1.1 s) to the previous or next slide's scroll position.

## 8. Process (`#process`, dark)

- **Section:** top border `1px solid rgba(242,238,232,.1)`.
- **Intro:** padding `170u 100u 40u`, flex row, space-between, aligned to the bottom.
  - **Heading** (`h2.rv`): 400, 60u, line-height 1.06, letter-spacing −.03em. Lines: "A skeleton becomes a home," and `.dim` "one careful **stage at a time.**", with the last three words in `--acc`.
  - **Paragraph** (`.fadeup`): "We plan, build and finish in-house, so every stage is handed to the next by the same people who will hand you the keys." Max-width 340u, 14u, colour `rgba(242,238,232,.6)`.
- **`.proc`:** 2-column grid, padding `0 100u`.
  - **Left column: 4 `.stage` blocks.** Each has min-height 100vh, flex column, vertically centred, max-width 460u.
    - Badge row: an `--acc` badge `b`, colour `--dark`, 600, 12u, padding 4px 7px, radius 3px; then an eyebrow label.
    - `h3`: 500, 46u, line-height 1.08, letter-spacing −.025em, margin 22u 0, as masked lines.
    - `p`: 14.5u, line-height 1.62, `rgba(242,238,232,.66)`.
    - List: 3 uppercase items, 11u, letter-spacing .24em, `rgba(242,238,232,.75)`, padding 7u 0. Each item starts with a 22×1px `--acc` dash.
    - Badge, heading, paragraph and list all reveal on view.
  - **Right column (`.pcol`):** holds `.pcard`, sticky at `top: calc(50vh − min(30vh,19vw))`, height `min(60vh,38vw)`, radius 14u, overflow hidden, margin-left 40u.
    - It stacks `.lay` image layers (process sheet cells).
    - Caption chip `.cap`: bottom-left at 18u, z 3, background `rgba(21,18,15,.82)`, radius 8u, padding 9u 14u, 10.5u, letter-spacing .24em, uppercase, two lines.
- **Stages:**

| Badge | Label | Heading (2 lines) | Paragraph | List | Cell | Caption |
|---|---|---|---|---|---|---|
| 01 | Stage / Design | It starts on paper, / not on the cliff. | Surveys, structure and permits come first. We draw the house around the rock, the wind and the view before a single stake goes in. | Site survey · Design & permits · Fixed price | (0,0) | Cliff House / Site survey 2022 |
| 02 | Stage / Structure | We get the bones / right first. | Foundations anchored into the limestone, a concrete frame poured in stages and inspected at every floor. | Foundations · Concrete frame · Roof & shell | (1,0) | Cliff House / Shell complete 2023 |
| 03 | Stage / Build | From foundation / to final detail. | We manage every stage with precision and care — from site preparation and structural work to finishes that bring your home to life. | Structure & shell · Interiors & finishes · Final handover | (0,1) | Cliff House / Completed 2024 |
| 04 | Stage / Handover | Done means / signed off. | Snagging closed, certificates filed, keys handed over — and a ten-year structural warranty that starts the day you move in. | Snagging & sign-off · Certificates & docs · Warranty & aftercare | (1,1) | Cliff House / Handed over 2024 |

- **Card start:** the card begins with cell (0,0) and the caption "Cliff House / Completed 2024".
- **Active stage, each frame:** the stage whose centre is nearest mid-screen. On small screens use `top + 0.7·innerHeight` as its reference point.
- **Wipe on change:**
  - Append a new `.lay.wipe` layer with the stage's cell, starting at `clip-path: inset(0 0 0 100%)`, and update the caption.
  - Two rAFs later add `.go`, which animates to `inset(0 0 0 0)` with `transition: clip-path .36s cubic-bezier(.65,0,.35,1)`. This is a straight vertical edge sweeping from right to left.
  - 420 ms later remove all older layers.

## 9. Strip and band

- **`.strip`:** 14u tall, `--sand`, between process and band.
- **`#band`:** 100vh, overflow hidden, background `#1d1a1a`, `clip-path: inset(0)` (this makes its fixed child clip to the band).
  - **`.img`:** `position:fixed; left:0; right:0; top:-5vh; height:110vh`, the band photo, `background-size:cover; background-position:62% 50%`.
    - Each frame while visible: `translate3d(0, rect.top·.05 px, 0)`, so the photo is held almost still while the band scrolls over it.
  - **`.shade`:** `linear-gradient(90deg, rgba(10,9,9,.45), rgba(10,9,9,0) 55%), linear-gradient(0deg, rgba(10,9,9,.4), rgba(10,9,9,0) 45%)`.
  - **`.wash`:** `--sand` overlay with opacity `.55·(1 − clamp((innerHeight − rect.top)/(innerHeight·.75)))`, so the band fades from washed-out to clean as it enters.
  - **Headline** (`h2.rv`, masked lines): "Cliff House" / "Built for a higher life", at `left:100u; bottom:80u`, 500, 92u, line-height .98, letter-spacing −.03em, uppercase, `--lt`.
  - **Stat** (`.st fadeup`): at `right:100u; bottom:86u`, right-aligned. `b` "140+" in 500, 40u; `span` "HOMES COMPLETED" in 10.5u, letter-spacing .26em, opacity .7.

## 10. Main loop and smooth scroll

- **Lenis:**
  - Inject the Lenis script. On load (and unless reduced motion), create `new Lenis({ lerp:.09, wheelMultiplier:1 })`.
  - Lenis 1.1.13 ignores autoRaf, so drive it from the page's own loop.
  - CSS: `html.lenis, html.lenis body {height:auto}`, `.lenis.lenis-smooth {scroll-behavior:auto !important}`.
- **One `requestAnimationFrame` loop:**
  - `lenis.raf(now)`, then `heroFrame(now)`, `galleryFrame()`, `processFrame()` and `bandFrame()`.
  - Each call is wrapped in try/catch, so one error can never stop the loop.
  - Off-screen sections return early.

## 11. Small screens (`max-width:820px` or portrait)

**Design unit and nav**
- `--u: 100vw/760`.
- Nav: top 12px, 11px text, link padding 6px, quote pill padding 7px 11px.

**Hero**
- `.scrimL` hidden and `.scrim` shown. The media is anchored at `74% 50%`.
- Both copy blocks sit at `left/right:6vw; bottom:9vh`, left-aligned.
- `h1` is `max(34px, 62u)`. `p` is `max(13px, 14.5u)` at max-width 80vw, margin-bottom 22px.
- CTA: 13px, gap 16px, button padding 11px 18px.
- Load reveal uses 5 bars with a 90 ms stagger.
- Frames are decoded at 1280×720, and the canvas anchor follows the villa (`.76 − .5·travel`).

**Proof**
- Padding `120px 6vw 30px`. The top row stacks.
- `h2` is `max(36px,64u)`.
- Stats become a 2×2 grid with inner borders. Values are 22px, labels 10px at letter-spacing .18em.

**Gallery**
- Slides are 100vw wide, with the pitch at full width and the section 10% longer.
- Text block sits at `left:7vw; top:12vh; width:86vw`. `h3` is `max(34px,64u)`, value 24px, paragraph 13px.
- Card: `left:7vw; width:86vw; bottom:8vh; height:38vh`.
- Arrows are hidden.

**Process**
- Intro stacks, with padding `110px 6vw 20px`.
- `.proc` becomes a flex column with padding `0 6vw 42vh`.
- `.pcol` moves first (`order:-1`), sticky at `top:64px`, height 0, z 2. The card is relative, 34vh tall.
- Each stage has `padding-top:40vh`. `h3` is `max(28px,46u)`.

**Band**
- Headline at `left:6vw; bottom:16vh; max(38px,92u)`.
- Stat at `left:6vw; bottom:7vh`, left-aligned, 26px.
- Photo anchored at `80% 50%`.

## 12. Reduced motion

`prefers-reduced-motion: reduce`:
- `.ch`, `.fadeup` and `.ln > span` are shown at once, with no transitions.
- The bar reveal is skipped and Lenis is not created.
- The hero still scrubs with scroll, because it is user-driven.