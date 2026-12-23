# Volta Haus: an interactive walk through an electric car showroom

Build a full-screen, single-page interactive tour of a fictional electric car showroom, **Volta Haus**: a glass-fronted building with a showroom floor, a spec bar, a workshop and a handover bay. It opens on a photoreal isometric dollhouse of the showroom with the roof off. Five switches change it live (spotlights, turntable light, chargers, car cover, front doors). One click on a bay drops the building's roof on, swoops to the forecourt at dusk and walks the visitor in at eye level. From there they walk between five stops with W/S or the scroll wheel, look around by dragging or with A/D, tap dots on cars and options to build a spec, follow themselves on a minimap, or lift up into a top-down plan. Nothing on the page scrolls: it is one fixed canvas with interface on top. One HTML file, inline CSS and JS, no framework. The only external script is mp4box.js 0.5.2, loaded inside a worker to read video frames. Recreate it exactly as specified.

## 1. Fonts

| Role | Font | Settings |
|---|---|---|
| Display: logo, headings, card titles, loader (`.d`) | **Archivo** variable, italic (width 62–125, weight 100–900) | weight 900, `font-stretch: 125%`, italic, uppercase, line-height .92, letter-spacing -.015em. This is the look of motorsport lettering: very heavy, very wide, slanted forward |
| Labels: tabs, chips, tags, switches, buttons (`.l`) | **Archivo** italic | weight 800, `font-stretch: 112%`, italic, uppercase, letter-spacing .01em |
| Body: paragraphs, hint, list rows | **Archivo** upright | weight 500, 16px/1.35 on body. The line under each heading is italic 700 |

Google Fonts stylesheet: `https://fonts.googleapis.com/css2?family=Archivo:ital,wdth,wght@0,62..125,100..900;1,62..125,100..900&display=swap`
Latin font files (the standalone embeds them as base64): `https://fonts.gstatic.com/s/archivo/v25/k3kQo8UDI-1M0wlSfdnoLmvDIaI.woff2` and `https://fonts.gstatic.com/s/archivo/v25/k3kSo8UDI-1M0wlSfdzYLGHEA6CF8Q.woff2`

## 2. Colours

| Token | Value | Use |
|---|---|---|
| `--cream` | `#F6F7F9` | text on photos, tags, spec panel, switch tracks that are off use grey, dots, minimap cone |
| `--butter` | `#1463FF` | electric blue: active view tab, tracks of switches that are on, count badge (white numeral), minimap dot |
| `--paper` | `#DFE1E6` | page background, loader, minimap background |
| `--cocoa` | `#0E1014` | near-black: headings on the pale page, active room chip, buttons, the spec button |
| `--ink` | `#000` | body text, button hover |
| `--line` | `rgba(14,16,20,.18)` | hairlines between rows |

Cards use `rgba(246,247,249,.95)`. Tint hover is `rgba(14,16,20,.1)`. The switch track when off is `rgba(14,16,20,.22)`. There is no dark gradient, scrim or text shadow anywhere: text sits straight on the photos.

## 3. Units

Every interface size is `calc(N * var(--u))`, N in design pixels at 1440 × 800. `--u: clamp(.86px, min(100vw/1440, 100vh/800), 1.35px)`. At 820px and narrower `--u: clamp(.9px, 100vw/400, 1.3px)`. UI easing everywhere: `cubic-bezier(.2,.7,.2,1)`. Cards have a 16u radius; every pill is 99px.

## 4. Assets (use these exact URLs)

Photos are loaded through a resizer: `https://images.higgs.ai/?default=1&output=webp&url=<encodeURIComponent(photo URL)>&w=3072&q=86` (w=1920 when the shorter screen side is under 700px). Both hosts send open CORS headers, so the pictures can be WebGL textures and the clips can be fetched.

### 4.1 Photos

There are seven places ("nodes"), numbered 0 to 6. Every switch photo is pixel-aligned with its own base photo, so they can be blended.


**Node 0: Plan** (16:9 model shot on a plain cool light-grey backdrop)

| State | URL |
|---|---|
| Base (everything on) | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261222_092208_95ec2954-2892-46bf-872b-3d286b9a001b.png |

**Node 1: Showroom model** (16:9 model shot on a plain cool light-grey backdrop)

| State | URL |
|---|---|
| Base (everything on) | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261222_092019_fe4578da-1b19-49fb-856f-7c1f065d81ea.75391817d4d8952cf43067f174568c2fbe3667c723609e70a8f066d1e329271a.png |
| Spotlights off | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261222_092212_81eee771-8a02-4579-ba26-5b8f9188e963.fa1cf6b56b2a8fbf01084b0b994f2ce11a0755e8ce1c2fe395e58ffe72d03aaa.png |
| Turntable light off | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261222_092214_e1d39ff8-1497-487d-9ff8-8e7ebe880df7.2fbd93d73a949025d95e30e177493f859dd6325c41aaad813acab04ac989f8ab.png |
| Charger lights off | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261222_092309_8f6a73cc-cdcd-43f8-808b-939a77ac330d.24d704aa9ab2c132d30574b27f1b1998a17fc81e4b2d32e85f5d1182d3de2bc8.png |
| Car cover removed | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261222_092323_2bd9d4e1-601d-42c7-8e16-a3e87aaca5de.8989d3b69d419c35238777caa8e1867b109b467c771f027190fe7a0361cbdaaa.png |
| Front doors closed | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261222_092336_3f9cc4f0-be67-4566-99c8-8e6e90a48bad.f967cf28818d44bd280353ff3585c408abf021967c4efd55c1ee95d382ba9526.png |
| Spotlights off AND cover removed / doors closed | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261222_093340_a1a0a82b-ef80-4eb0-923b-777c65d04ffe.e43f90e76bcfd1971ccc4d23afd8248f976e35c2574e296f652f1dca1bb335fb.png |

**Node 2: Forecourt** (ultra-wide 21:9 eye-level photo, 3840 × 1648)

| State | URL |
|---|---|
| Base (everything on) | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261222_092024_0b5b25f8-1250-4167-8b80-7254850dbdeb.png |
| Spotlights off | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261222_092344_d743d4f3-be7d-4015-96f3-1788377f519a.2249d6e2d5141d11b309fda1e2b6eb9ba1d74cf86fd02f63ce072934e9d79c40.png |
| Charger lights off | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261222_092340_c5d157a1-5844-4acf-991d-4f319e0e903a.731acb9ace078ca347bbb078715de6ca18f366253bb8826ec5b5edf22c4cac36.png |
| Front doors closed | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261222_092343_869abbfa-19c7-4756-9603-ebe206a8cbef.b00a2194b8ad7af37018453ae9c5899268dee14a33e54afb4f995db9d33d2a7a.png |
| Spotlights off AND cover removed / doors closed | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261222_092633_cf090ffd-d31e-4ecb-9474-e800c76b53b1.2ffb9539639996215baadebf27d13333f03414326ef5bdec655b93fd27618919.png |

**Node 3: Showroom** (ultra-wide 21:9 eye-level photo, 3840 × 1648)

| State | URL |
|---|---|
| Base (everything on) | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261222_092024_0f0030c2-c0b7-4d55-bb4c-fa2a4e4aa973.png |
| Spotlights off | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261222_092344_65c9e7b5-e1e5-4981-9f26-4acfb2c58951.646cb59f57c18f898f854c16c93c02b285c8295ba9e08f998aacdbf59bd0d332.png |
| Turntable light off | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261222_092347_6e930c84-4932-4747-8f15-cd7173b96ba7.1dc0054c74c5fa29912e8ff84bbfd4303711594954800110973fb16897f640d2.png |

**Node 4: Spec bar** (ultra-wide 21:9 eye-level photo, 3840 × 1648)

| State | URL |
|---|---|
| Base (everything on) | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261222_092026_6d33bae4-abce-4a1b-a66a-d46576479b5f.png |
| Spotlights off | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261222_092413_af7097a0-af8c-4694-ad51-a1b49847fbe5.66b6653b084b3ad6b535f491e329b81adafab8b168dc8f67db97d96ad5002bce.png |

**Node 5: Workshop** (ultra-wide 21:9 eye-level photo, 3840 × 1648)

| State | URL |
|---|---|
| Base (everything on) | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261222_092021_ed6028cb-36c0-4ad9-965d-edfe4702f73a.png |
| Spotlights off | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261222_092418_a7140a69-e610-4e16-bd20-d02c35a97622.f9501cc929d523e81b88345b1bb119e5c8fc22ada560624620f6dca7e69e61b9.png |

**Node 6: Handover bay** (ultra-wide 21:9 eye-level photo, 3840 × 1648)

| State | URL |
|---|---|
| Base (everything on) | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261222_092022_14d97fed-499d-40c8-9214-a0a5ddcf969c.png |
| Spotlights off | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261222_092422_7f1218d3-1571-404b-8c46-e4be37c77f49.0559cdc8eeeb78e93a212e5d2343d42c03f18c559bb6883fba7ce60ed2e0a63b.png |
| Car cover removed | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261222_092446_d549f739-7755-4a12-abc1-d2020e541c32.8048ae0066293417ce4264025721a04d370ec1a7aec8a12a3b3a1d1c264f0d25.png |
| Spotlights off AND cover removed / doors closed | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261222_092627_2362b78d-67df-4f39-b884-7af7ad5d0bc0.c46c6c86d89883be57366b0f1839e4dc4e5ac81630b8869ffda3a4142b85ec88.png |

### 4.2 Walk clips

Six H.264 clips, 1920 × 1080, 25 fps, 130 frames, no sound. Clip i joins node i to node i+1: its first frame is node i and its last frame is node i+1. Played backwards it walks back.

| Clip | What happens | URL |
|---|---|---|
| 0 | Plan to 3D view: the camera starts straight above the roofless model, then tilts and lowers to the three-quarter view | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261222_092611_196133b9-464c-45be-b366-22aab9d3295e.mp4 |
| 1 | 3D view to forecourt: a flat dark roof slab comes down like a lid and lands on the model, the camera swoops to street level while the sky turns to blue-hour dusk, trees slide in, it stops square to the open glass doors under the VOLTA HAUS sign | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261222_092215_d044ca90-8b48-47bb-93ab-e86e3245a420.mp4 |
| 2 | Forecourt to showroom: glides through the open glass doors and stops facing the silver car on the blue-lit turntable | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261222_092214_24341cbd-03b6-49ce-a481-d0839fee86c8.mp4 |
| 3 | Showroom to spec bar: turns right past the turntable and stops at the white counter, the wall of paint samples and the blue screen | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261222_092215_a33a134e-234d-43e6-9b41-0e1a9918cfa1.mp4 |
| 4 | Spec bar to workshop: turns left, crosses the showroom behind the turntable, goes through the blue-edged doorway and stops facing the car on the blue lift | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261222_092217_47821b36-aa4e-4619-9b78-b7fa8e36c001.mp4 |
| 5 | Workshop to handover bay: turns right through the doorway and stops in front of the car under the silver silk cover and the blue light wall | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261222_092212_8ad2c376-bcb5-4b40-ab8a-7ac3e903847c.mp4 |

Playback tables (17 evenly spaced points, linear between them) that even out each clip so it never sits still at its end. Input is progress along the hop, output is the fraction of the clip's frames:

| Clip | Table |
|---|---|
| 0 | 0.0, 0.0543, 0.1087, 0.163, 0.2166, 0.2706, 0.3258, 0.3805, 0.4345, 0.4892, 0.5452, 0.6016, 0.6591, 0.7201, 0.7864, 0.866, 1.0 |
| 1 | 0.0, 0.0911, 0.1603, 0.2242, 0.2861, 0.346, 0.4039, 0.4606, 0.5141, 0.5655, 0.6153, 0.664, 0.7129, 0.7632, 0.8165, 0.8772, 1.0 |
| 2 | 0.0, 0.0555, 0.1111, 0.1675, 0.224, 0.2796, 0.334, 0.3879, 0.4419, 0.4955, 0.5492, 0.6044, 0.6642, 0.7276, 0.7941, 0.871, 1.0 |
| 3 | 0.0, 0.0668, 0.1257, 0.1811, 0.2349, 0.2881, 0.3413, 0.395, 0.4494, 0.5049, 0.5609, 0.6169, 0.6735, 0.732, 0.7938, 0.8626, 1.0 |
| 4 | 0.0, 0.0518, 0.1047, 0.1586, 0.2134, 0.2696, 0.3274, 0.3864, 0.4472, 0.5105, 0.5732, 0.6331, 0.6924, 0.7535, 0.8168, 0.8853, 1.0 |
| 5 | 0.0, 0.07, 0.1271, 0.1818, 0.2352, 0.2875, 0.3402, 0.3937, 0.4479, 0.503, 0.5603, 0.6197, 0.6794, 0.7405, 0.8042, 0.8758, 1.0 |

Library (worker only): `https://unpkg.com/mp4box@0.5.2/dist/mp4box.all.min.js`

## 5. Layers, back to front

1. `canvas` fixed, full viewport, `touch-action: none`, cursor grab / grabbing.
2. Pins (z 4; an open pin goes to 8).
3. Interface (z 5), the spec panel (z 12), the loader (z 30).

`body.walk` is set whenever the position is above 1.3. It turns the logo, heading and text cream (no shadow, no shade behind them) and shows the minimap.

## 6. Interface (positions in u)

- **Logo** "Volta Haus" (size 23): left 40, top 26, size 34, stretch 72%. Click returns to the 3D view.
- **View tabs** (centred, top 22, height 44, 4 padding, cream card pill): "3D view", "Walk", "Plan". Size 14.5, padding 0 22. Size 12.5, uppercase. The active one is electric blue with white text. Walk goes to the last bay visited, the forecourt at first.
- **Spec button** (right 40, top 22, height 44, near-black pill, cream text, size 12.5): "Your spec" and a 28 round electric-blue badge with a white upright count in tabular numerals. The badge pops to 1.35 and back over .45s on each add.
- **Heading** (left 40, top 92, width 480): an h1 at size 54 and an italic 700 paragraph at 16.5/1.3, max 300 wide, 12 below. While walking it moves to the lower left, its bottom edge at `142 + 42 × (number of visible switches)`, so it sits directly above the switch panel. When the place changes, the heading and then the paragraph (.07s later) come in from .35em lower, blur 6px and opacity 0, over .6s.
- **Switch panel** (left 40, bottom 104, width 228, padding 8 16, cream card): rows 42 high, labels in Archivo italic 800 at 12.5, width 112%, uppercase, hairlines between them, each a `role="switch"` button with a 40 × 23 track and a 17 knob that slides 17 over .35s. On: electric-blue track, white knob. Off: pale grey track, cream knob. Only the switches that affect the current place are shown. The plan has none.
- **Room chips** (centred, bottom 28, cream pill, 5 padding, 6 gap): "Forecourt", "Showroom", "Spec bar", "Workshop", "Handover bay". Height 40, padding 0 18, size 12.5, uppercase; the current one is near-black with cream text.
- **Hint** (centred, bottom 92, `rgba(14,16,20,.78)` pill, cream text 14.5): a cream key cap "WASD" then "to walk. Drag to look around." Shown while walking until the visitor has dragged or used keys or the wheel three times. If a clip is not decoded yet it reads "Opening the way 43%" without the key cap.
- **Minimap** (right 40, top 84, width 248, ratio 3:2, 16 radius): the plan photo at w=900, cropped to the rectangle x 0.133, y 0.065, width 0.734, height 0.87 of the picture. On top, an SVG (viewBox 300 × 200) with an electric-blue dot (radius 8.5, cream 3.5 outline) and a cream 85% view cone (`M0 0 L-26 -46 A53 53 0 0 1 26 -46Z`). Clicking it opens the plan.
- **Loader**: full-screen paper colour with "Volta Haus" at `clamp(30px,6.4vw,96px)`, filled left to right from 16% near-black to solid near-black as it loads, then wiped upward (`clip-path: inset(0 0 100% 0)`, .7s, `cubic-bezier(.7,0,.2,1)`). It leaves as soon as the 3D photo and the fonts are ready; everything else loads behind.

## 7. Copy

| Node | Heading | Paragraph | Switches |
|---|---|---|---|
| 0 Plan | The plan | One glass front, four bays. Pick one and walk in. | none |
| 1 Showroom model | The showroom | Roof off, cars charged. Flip a switch, or pick a bay and walk in. | Spotlights, Turntable, Chargers, Car cover, Front doors |
| 2 Forecourt | Forecourt | Doors open at ten. The lights stay on for the cars. | Spotlights, Chargers, Front doors |
| 3 Showroom | Showroom | Two on the floor, yours to configure. Tap a dot to build your spec. | Spotlights, Turntable |
| 4 Spec bar | Spec bar | Sixteen paints, six leathers, one stool with your name on it. | Spotlights |
| 5 Workshop | Workshop | Every car goes up on the lift before it goes out of the door. | Spotlights |
| 6 Handover bay | Handover bay | One car, one cover, one key card. Flip the cover switch. | Spotlights, Car cover |

### Pins

Positions are fractions of the 16:9 frame (0,0 top left; 1,1 bottom right). Values outside 0–1 sit in the wider part of the photo and appear when the visitor looks around.

| Node | Type | x, y | Title | Text | Price |
|---|---|---|---|---|---|
| Plan | room tag | 0.480, 0.865 | Forecourt | walks to that room | |
| Plan | room tag | 0.400, 0.560 | Showroom | walks to that room | |
| Plan | room tag | 0.630, 0.600 | Spec bar | walks to that room | |
| Plan | room tag | 0.390, 0.215 | Workshop | walks to that room | |
| Plan | room tag | 0.620, 0.200 | Handover bay | walks to that room | |
| Showroom model | room tag | 0.405, 0.745 | Forecourt | walks to that room | |
| Showroom model | room tag | 0.400, 0.505 | Showroom | walks to that room | |
| Showroom model | room tag | 0.600, 0.585 | Spec bar | walks to that room | |
| Showroom model | room tag | 0.455, 0.290 | Workshop | walks to that room | |
| Showroom model | room tag | 0.660, 0.375 | Handover bay | walks to that room | |
| Forecourt | room tag | 0.486, 0.522 | Showroom | walks to that room | |
| Forecourt | dot | 0.150, 0.576 | On the floor tonight | Two cars inside, both charged, both unlocked. Sit in them. |  |
| Forecourt | dot | 1.036, 0.565 | Charge while you look | Two 150 kW posts on the forecourt. Ten to eighty percent in twenty minutes. |  |
| Showroom | dot | 0.500, 0.609 | Volta One | The saloon on the turntable. 510 km on a charge, zero to a hundred in 4.6 seconds. | €48900.00 |
| Showroom | dot | 0.057, 0.609 | Volta One Launch | Dual motors, panoramic roof and the first hundred build numbers. | €56400.00 |
| Showroom | dot | 0.500, 0.080 | The ring | Forty spotlights on one circle, so the paint shows the way it will in daylight. |  |
| Showroom | room tag | 0.407, 0.331 | Workshop | walks to that room | |
| Showroom | room tag | 0.950, 0.500 | Spec bar | walks to that room | |
| Spec bar | dot | 0.486, 0.375 | Deep blue paint | Three coats and a pearl layer. Looks black until the sun finds it. | €1200.00 |
| Spec bar | dot | 0.571, 0.358 | Signal red paint | A solid, old-fashioned red with no metallic in it. | €1400.00 |
| Spec bar | dot | 0.893, 0.631 | Tan leather | Full-grain hides, perforated on the seat centres. | €2300.00 |
| Spec bar | dot | 0.521, 0.571 | The configurator | Everything you tap here turns up on the screen behind the bar. |  |
| Spec bar | dot | -0.021, 0.522 | Back to the car | The turntable is ten steps behind you. |  |
| Workshop | dot | 0.500, 0.326 | Flat underbody | One sealed floor from nose to tail. That is where the range comes from. |  |
| Workshop | dot | 0.007, 0.424 | 21-inch aero wheels | Forged, diamond-cut, with a closed face for less drag. | €1900.00 |
| Workshop | dot | 0.150, 0.527 | Health check | Battery, brakes and software read in four minutes. |  |
| Workshop | room tag | 0.993, 0.315 | Handover bay | walks to that room | |
| Handover bay | dot | 0.500, 0.500 | Yours | Built to your spec and checked twice. The cover comes off when you say so. |  |
| Handover bay | dot | -0.050, 0.413 | Driving jacket | Tan leather, cut short so it sits right in the seat. | €420.00 |
| Handover bay | dot | 1.079, 0.702 | Key card | Two cards and a phone key. One card lives in the glovebox. |  |

- **Room tag**: cream pill, height 32, padding 0 14, near-black text 11.5 uppercase, shadow `0 3px 14px rgba(0,0,0,.22)`; hover inverts to near-black.
- **Dot**: 44px hit area, a 26 cream circle with a 4.5-radius near-black centre, shadow `0 2px 12px rgba(0,0,0,.45)`, scales to 1.22 on hover and when open.
- **Pop card**: 268 wide, padding 18 20, shadow `0 10px 34px rgba(0,0,0,.28)`; title 22, text 15.5/1.32, then a row with the price (Archivo italic 800, 20, whole euros with a thousands comma, for example €48,900) and an "Add to spec" near-black pill. It opens from the dot's corner (scale .92 to 1 over .35s), up and to the right by default, to the left when the dot is past 62% of the width, downward when the dot is in the top 36%. One card open at a time; clicking the scene, walking or Escape closes it.
- Pins only show once the view has settled, and follow the photo as it pans.
- The button says "Added" for .9s after a click.

### Spec panel

Right 40, top 78, width 340, padding 22 24 24, solid cream, shadow `0 14px 44px rgba(0,0,0,.28)`; slides down 10px over .4s.
- Empty: "Still empty." / "Walk to the spec bar and tap a dot on anything you want on the car." / button "Go to the spec bar" (closes the panel and walks there).
- With items: "Your spec", rows 50 high with name, − quantity +, line total (price column 84 wide); a "Total" row in Archivo 800 at 19; button "Send to the workshop".
- After that button: "See you at handover." / "Your spec is with the workshop. The cover comes off in bay five. This is a demo, so nothing was ordered." and the spec empties.

## 8. The scene (WebGL 1, one full-screen triangle)

### 8.1 Coordinates

Everything is measured in a 16:9 frame, the same frame the clips use. Nodes 0 and 1 fill it exactly. The wide room photos contain it as a centred crop: x from .15 to .85 and y from .04126 to .95876 of the photo. So a photo's centre crop and the film's end frame line up, and the extra photo at the sides is what you see when you look around.

- Frame width on screen: cover (`max(W, H × 16/9)`). The plan is drawn at 90% of cover. On tall or narrow windows nodes 0 and 1 shrink so the whole model fits: `min(cover, W / .66)` up to 820px wide, `W / .8` above.
- On desktop the model views are shifted right to clear the interface: the camera centre moves by −.045 of the frame at node 1 and −.05 at node 0, easing to 0 at node 2.
- Outside the frame, the edge colour is stretched and blended to rgb(.875, .882, .902) over .14 of a frame, so the backdrop never ends.

### 8.2 Combining the switches

Each switch has a weight from 0 (on, the default) to 1 (off) that eases toward its target (rate 7 per second in, 9 out). For each pixel, with b = base:

1. Start with q = b.
2. **Car cover** and **Front doors** replace pixels: q mixes to that photo by its weight. The doors apply only inside a rectangle (edges feathered by .006) and the cover only outside it. On the 3D view the rectangle is x .345–.475, y .60–.80 of the photo; on the forecourt photo it is x .34–.635, y .20–.72.
3. **Spotlights**: q mixes to the spotlights-off photo. Where cover or doors were replaced, it mixes to the "spotlights off and cover removed / doors closed" photo instead. Skipping this leaves a ghost of the cover.
4. **Turntable** and **Chargers** multiply: q × (photo + .012) / (b + .012), blended by weight. So they work in any combination with the rest. Inside the doors rectangle the multiply fades out with the doors' weight.

### 8.3 Film

- Each clip is fetched and demuxed with mp4box in a worker, decoded with `VideoDecoder`, drawn at 1600 × 900 (1120 × 630 on small screens) and kept as JPEG blobs at quality .87. Two workers at a time, in the order 1, 2, 3, 4, 5, 0; a clip that is needed jumps the queue. Map frames by sorted timestamp.
- Around the playhead, `createImageBitmap` prepares 7 frames ahead in the direction of travel (cache of 40). Six reusable textures hold the latest frames so each is uploaded once.
- Each clip repeats one frame per second. Leave these frame numbers out of the sequence or the walk hitches: clip 0: 24, 49, 74, 99, 129; clip 1: 24, 49, 99, 129; clip 2: 24, 49, 74, 129; clip 3: 24, 49, 74, 99, 129; clip 4: 24, 74, 129; clip 5: 129.
- The frame position is fractional: the two neighbouring frames are mixed, which keeps slow walking smooth at 120 Hz.
- If Lights is off while walking, the film gets a colour transform fitted to the spotlights-off photos, new = M × colour + offset with M columns (0.596,-0.130,-0.153,-0.099,0.632,-0.064,0.189,0.256,1.031) and offset (-0.030,-0.022,-0.007) (dim and cool; strongly blue pixels, blue minus red above about .4, are left alone so the blue light lines keep glowing), fading in as you reach the street, so the dark follows you from room to room.
- On arrival the film hands over to the sharp photo over .2s. They show the same picture, so it only looks like focus settling.
- Photos are uploaded one at a time and only while standing still.

## 9. Movement

The position is one number from 0 (plan) to 6 (handover bay); whole numbers are the stops.

- **Going to a place** (tag, chip, tab, minimap, logo): first the look and the switches ease back (up to .45s), then the position moves with a soft start and stop, `mix(quadratic in-out, smoothstep, .55)`. One hop takes 3.5s; longer trips take `min(6.5, 2.1 × hops + .9)` seconds and pass through every room on the way.
- **W / Up and S / Down**: walk forward and back while held, easing to .34 stops per second. Released, the speed decays at rate 5, and within .16 of a stop you glide into it.
- **Wheel**: adds to the speed (`deltaY × .0011`, capped at .42). Walking starts from the 3D view too.
- **A / D, Left / Right**: look left and right at .42 frame widths per second.
- **Drag**: looks around 1.15 times the drag distance, limited to the edges of the photo, with an ease of rate 7. On the model views a drag tilts the picture slightly and springs back.
- **Mouse**: a small parallax of 1.2% horizontally and .8% vertically when settled.
- **Escape**: closes the box, then an open card, then returns to the 3D view.
- Passing between the forecourt and the showroom switches Front doors back on (open), so nobody walks through closed glass.
- If a needed clip is still decoding, wait and show the hint percentage.

Minimap path (position, x, y on the plan photo, heading in degrees, 0 = up), interpolated; looking around adds `look × 110` degrees:

| Position | x | y | Heading |
|---|---|---|---|
| 1.3 | 0.48 | 0.99 | 0 |
| 2 | 0.48 | 0.93 | 0 |
| 2.5 | 0.48 | 0.83 | 0 |
| 3 | 0.46 | 0.74 | 0 |
| 3.5 | 0.54 | 0.72 | 60 |
| 4 | 0.62 | 0.7 | 0 |
| 4.3 | 0.55 | 0.62 | -80 |
| 4.7 | 0.42 | 0.45 | -20 |
| 5 | 0.39 | 0.37 | 0 |
| 5.5 | 0.5 | 0.36 | 85 |
| 6 | 0.62 | 0.36 | 0 |

Draw only when something changed. Canvas resolution is CSS size × `min(devicePixelRatio, 1.5)`, or 2 on small screens.

## 10. Phones (820px and narrower)

- Logo 24px at 16, 18. Box button right 12, top 10, height 40. Tabs at left 12, top 60, height 42. Minimap at the right, top 60, 132 wide, 12px radius.
- Heading stays at the top (left 16, top 118) in every view: 26px, paragraph 15px, max 230px. Logo 16px. Tabs, chips and switch pills use 11.5px labels. No shade on phones either.
- Chips become separate 44px cream pills in a row that scrolls sideways at the bottom edge, with the current one scrolled to the middle. The switches become a second scrolling row of 44px pills above it, label and switch side by side.
- The hint reads "Drag to look around".
- Tapping a dot pans the photo to centre that item, and its card opens centred above it. Quantity buttons are 40px. The spec panel spans the width with 12px margins.
- Respect `env(safe-area-inset-bottom)`.

## 11. Fallbacks and accessibility

- Without `VideoDecoder` or `OffscreenCanvas`, or with `prefers-reduced-motion: reduce`, no clips are loaded and the view cuts straight to the chosen photo. Every switch, pin and the box still work.
- Switches use `role="switch"` and `aria-checked`, tabs `aria-pressed`, chips `aria-current`; the heading is `aria-live="polite"`; focus ring is 2.5px near-black, offset 3px.

## 12. Acceptance checks

- Turn any mix of the five switches off in the 3D view: no ghost of the cover, no colour fringes, and the blue turntable ring still glows in the dark if it is on.
- Click "Handover bay" from the 3D view: the roof lands, the camera goes through the glass doors, and passes the showroom, spec bar and workshop without a cut.
- In the handover bay, switch Car cover off: the silk is gone and the finished car stands there; switch it on and the cover is back.
- Tap the car on the turntable and add it: the badge reads 1 and the spec panel shows €48,900.
- Hold W from the forecourt: you walk the whole route and the minimap dot follows.
- All display type is heavy, wide and italic. No dark gradient or shadow behind any text.
- No scrollbars or sideways overflow at any size.