// Phim "dựng toà": bãi đất trống, công trường, toà tháp mọc lên, tên dự án sau lưng toà, hoàng hôn.
document.write('<script src="thap.js"><\/script>')
;(async () => {
  const [A, NEN, BT, C1, C2] = await Promise.all(['anh', 'nen', 'betong', 'cau1', 'cau2'].map((k) => load(M[k])))
  const S = SPEC.moc, bd = document.createElement('canvas'), q = bd.getContext('2d'); bd.width = 2048; bd.height = 1152
  const ls = [SPEC.chu.nho, SPEC.chu.to]
  const src = el('', SPEC.src, 'src'), h1 = el('left:0;right:0;top:86px;text-align:center', `<div class="nho sh" style="font-size:40px">${ls[0]}</div><div class="to sh" style="font-size:92px;line-height:1.12">${ls[1]}</div>`)
  const tang = el('right:110px;top:236px;text-align:right', `<div class="to sh" style="font-size:46px">Tầng</div><div class="to sh so" style="font-size:190px;line-height:.95;font-variant-numeric:tabular-nums">1</div>`), so = tang.querySelector('.so')
  const cuoi = el('left:120px;top:250px;width:760px', `<img src="${M.logo}" style="width:520px;display:block;margin:0 0 44px -6px;filter:drop-shadow(0 4px 24px rgba(20,20,40,.45))"><div class="to sh" style="font-size:66px;line-height:1.16">${SPEC.chu.cuoi}</div><div class="nho sh" style="font-size:33px;margin-top:26px;line-height:1.45">${SPEC.chu.phu}</div>`)
  const cong = (t) => 40 * ease((t - S.xay) / S.dai) ** .92, kinh = (t) => 40 * ease((t - S.xay - S.tre) / S.dai) ** .92
  function troi(t) { // mây trôi nhanh, đường chân trời giữ nguyên
    const d = (t - S.tren) * 26; q.save(); q.beginPath(); q.rect(0, 0, 2048, 250); q.clip(); q.drawImage(A, 372, 0, 1676, 250, -260 + d, 0, 2420, 250); q.restore()
    const m = q.createLinearGradient(0, 150, 0, 250); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(1, '#000'); q.save(); q.globalCompositeOperation = 'destination-out'; q.fillStyle = m; q.fillRect(0, 150, 2048, 100); q.restore()
  }
  function canh(t) { // vẽ toàn cảnh trên cao vào bd
    const hc = cong(t), hk = kinh(t), xong = ease((t - S.xay - S.tre - S.dai * .92) / .5)
    q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, 2048, 1152); troi(t); q.globalCompositeOperation = 'destination-over'; q.drawImage(NEN, 0, 0); q.globalCompositeOperation = 'source-over'
    q.drawImage(A, 242, 0, 101, 252, 242, 0, 101, 252) // toà bên trái đứng trước mây
    if (xong < 1) {
      const len = ease((t - S.xay + .5) / 1) // cần cẩu vươn lên theo tầng đang xây, xong thì hạ
      const y = Y(mep(hc)[0]) - Y(mep(40)[0]), ha = ease((t - S.xay - S.dai - .1) / 1.2) * 620
      for (const [im, chan, them] of [[C1, 616, 0], [C2, 858, 26]]) { q.save(); q.beginPath(); q.rect(0, 0, 2048, chan); q.clip(); q.globalAlpha = len; q.drawImage(im, 0, Math.min(y, chan - 330) + ha + them * Math.sin(t * .9)); q.restore() }
      if (hc > .2) { q.save(); dai(q, -1, hc, 78); q.clip(); q.drawImage(BT, 0, 0); q.restore() }
      if (hk > .2) { q.save(); dai(q, -1, hk, 30); q.clip(); q.drawImage(A, 0, 0); q.restore(); const [l, r] = mep(hk); if (hk < 39.8) { q.save(); q.globalCompositeOperation = 'lighter'; q.strokeStyle = 'rgba(255,214,150,.55)'; q.lineWidth = 2.4; q.beginPath(); q.moveTo(X(68), Y(l)); q.lineTo(X(450), Y(l)); q.lineTo(X(548), Y(r)); q.lineTo(X(755), Y(r)); q.stroke(); q.restore() } }
    }
    if (xong > 0) { q.globalAlpha = xong; q.save(); dai(q, -1, 40, 45); q.clip(); q.drawImage(A, 0, 0); q.restore(); q.drawImage(A, 800, 760, 420, 180, 800, 760, 420, 180); q.globalAlpha = 1 }
    // bóng mây lướt trên thành phố
    q.save(); q.globalCompositeOperation = 'multiply'; for (let i = 0; i < 3; i++) { const x = ((t * 330 + i * 1050) % 3200) - 600, yy = 520 + i * 190, gr = q.createRadialGradient(x, yy, 0, x, yy, 520); gr.addColorStop(0, `rgba(70,84,110,${.34 * (1 - xong)})`); gr.addColorStop(1, 'rgba(70,84,110,0)'); q.save(); q.translate(0, yy * .55); q.scale(1, .45); q.fillStyle = gr; q.fillRect(-700, yy - 600, 3600, 1200); q.restore() } q.restore()
  }
  const chu = document.createElement('canvas'); chu.width = 2048; chu.height = 1152; const cg = chu.getContext('2d')
  function veChu(t) { // tên lớn nằm giữa nền và toà nhà
    const f = out((t - S.ten) / 1.1); if (f <= 0) return
    cg.clearRect(0, 0, 2048, 1152); cg.font = '800 222px BVP'; cg.textAlign = 'center'; cg.textBaseline = 'alphabetic'; cg.fillStyle = '#fff'; cg.letterSpacing = '6px'
    cg.globalAlpha = .93 * f; const dx = mix(70, 0, f) + (t - S.ten) * 5; cg.fillText(SPEC.chu.lon[0], 1046 + dx, 332); cg.font = '800 104px BVP'; cg.textAlign = 'left'; cg.letterSpacing = '26px'; cg.fillText(SPEC.chu.lon[1], 1124 - dx, 462); cg.globalAlpha = 1
    cg.globalCompositeOperation = 'destination-out'; cg.fillStyle = '#000'; thap(cg); cg.fillRect(243, 0, 98, 470); cg.globalCompositeOperation = 'source-over'
    q.drawImage(chu, 0, 0)
  }
  function thap(c) { c.beginPath(); for (const [i, p] of SPEC.vien.entries()) i ? c.lineTo(...p) : c.moveTo(...p); c.closePath(); c.fill() }
  window.seek = async (t) => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.filter = 'none'
    if (t < S.congtruong) { const c = await clip('dat', (t - 0) * SPEC.nhip.dat); phuClip(c, .5, .5, 1.02 + t * .012); toi(0, .25) }
    else if (t < S.tren) { const u = t - S.congtruong, c = await clip('cong', u * SPEC.nhip.cong); phuClip(c, .5, .5, 1.02 + u * .015); toi(0, .25) }
    else if (t < S.cuoi) {
      canh(t); veChu(t)
      const [cx, cy, z] = kf(t, SPEC.may, ease), f = W / 2048 * z; g.drawImage(bd, cl(W / 2 - cx * f, W - 2048 * f, 0), cl(H / 2 - cy * f, H - 1152 * f, 0), 2048 * f, 1152 * f)
      toi(0, .22)
    } else { const u = t - S.cuoi; if (SPEC.clips.hoang) phuClip(await clip('hoang', u * SPEC.nhip.hoang), .5, .5, 1.01 + u * .012); const l = g.createLinearGradient(0, 0, 1150, 0); l.addColorStop(0, 'rgba(24,26,44,.62)'); l.addColorStop(1, 'rgba(24,26,44,0)'); g.fillStyle = l; g.fillRect(0, 0, W, H) }
    // chớp sáng ấm rất nhẹ ở chỗ nối cảnh, như bụi bay qua ống kính
    for (const k of [S.congtruong, S.tren, S.cuoi]) { const a = .75 * Math.max(0, 1 - Math.abs(t - k) / .22); if (a > 0) { g.fillStyle = `rgba(226,205,176,${a})`; g.fillRect(0, 0, W, H) } }
    hien(h1, t, .5, S.congtruong - .35); const n = Math.round(cong(t)); so.textContent = Math.max(1, n); hien(tang, t, S.xay + .1, S.ten - .3); hien(cuoi, t, S.cuoi + .45)
  }
  await document.fonts.load('800 60px BVP', 'Tầng ầạ'); await document.fonts.load('600 60px BVP', 'Tầng ầạ'); window.READY = true
})()
