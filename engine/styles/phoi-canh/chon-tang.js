// Phim "chọn tầng": rê con trỏ chọn nhóm tầng trên ảnh trên cao, bấm nút, bay xuống toà nhà, qua sảnh, vào căn hộ.
document.write('<script src="thap.js"><\/script>')
;(async () => {
  const S = SPEC.moc, C = SPEC.chu, anh = {}; for (const k of ['anh', 'logo', 'plan', ...SPEC.canh.filter((c) => c.anh).map((c) => c.anh)]) anh[k] ??= await load(M[k])
  const td = el('left:88px;bottom:104px', `<div class="nho sh" style="font-size:34px">${C.nho}</div><div class="to sh" style="font-size:104px;line-height:1.08">${C.to}</div>`)
  const the = el('left:1300px;top:392px;width:524px;height:560px', '', 'glass'), trong = SPEC.tang.map((q) => el('left:40px;top:34px;width:444px', `<div class="nho sh" style="font-size:29px">Tầng</div><div class="to sh" style="font-size:118px;line-height:1.02;white-space:nowrap">${q.ten}</div><div class="to sh" style="font-size:36px;line-height:1.25;margin-top:16px;letter-spacing:0">${q.mo}</div><div class="nho sh" style="font-size:28px;line-height:1.45;margin-top:12px">${q.phu}</div>`, '', the))
  const can = el('left:40px;top:34px;width:444px', `<div class="to sh" style="font-size:56px;line-height:1.1">${C.can}</div><div class="nho sh" style="font-size:28px;margin-top:8px;line-height:1.4">${C.canphu}</div><div style="margin-top:20px;background:#fff;border-radius:18px;height:226px;display:flex;align-items:center;justify-content:center;overflow:hidden"><img src="${M.plan}" style="height:210px"></div>`, '', the)
  const nut = el('left:40px;bottom:34px;width:444px;height:76px;line-height:76px;font-size:30px', C.nut, 'nut', the)
  const tro = el('left:0;top:0;width:44px;height:56px;filter:drop-shadow(0 4px 8px rgba(0,0,0,.45))', '<svg width="44" height="56" viewBox="0 0 22 28"><path d="M2 2v20l5.2-4.6 3.4 8 3.6-1.6-3.4-7.8H18z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>')
  const nhan = SPEC.nhan.map((n) => el(`left:${n.x}px;top:${n.y}px`, `<div class="glass" style="border-radius:22px;padding:18px 30px;display:flex;gap:18px;align-items:center;background:rgba(28,24,22,.55)"><i style="width:18px;height:18px;border-radius:9px;background:#ee6a1f;flex:none"></i><div><div class="to" style="font-size:33px;letter-spacing:0;white-space:nowrap">${n.text}</div>${n.small ? `<div class="nho" style="font-size:24px;opacity:.9;white-space:nowrap;margin-top:2px">${n.small}</div>` : ''}</div></div>`))
  const cuoi = el('left:0;right:0;top:300px;text-align:center', `<img src="${M.logo}" style="width:600px;filter:drop-shadow(0 4px 24px rgba(10,14,24,.5))"><div class="to sh" style="font-size:60px;margin-top:44px">${C.cuoi}</div>`)
  el('', SPEC.src, 'src')
  const may = (t) => kf(t, [[0, [1010, 560, 1.0]], [S.bam, [1040, 580, 1.09]]], (x) => x)
  function trenCao(t, al = 1) {
    let [cx, cy, z] = may(t); if (t > S.bam) { const f = inn((t - S.bam) / S.lao); z *= Math.exp(f * 2.1); cx = mix(cx, 1000, ease((t - S.bam) / S.lao * 1.6)); cy = mix(cy, 640, ease((t - S.bam) / S.lao * 1.6)) }
    const f = W / 2048 * z, x = cl(W / 2 - cx * f, W - 2048 * f, 0), y = cl(H / 2 - cy * f, H - 1152 * f, 0); g.globalAlpha = al; g.drawImage(anh.anh, x, y, 2048 * f, 1152 * f); g.globalAlpha = 1; return [f, x, y]
  }
  const sang = (i, t) => { const q = SPEC.tang[i], n = SPEC.tang[i + 1]; return ease((t - q.t) / .28) * (1 - ease((t - (n ? n.t : 99)) / .28)) }
  async function veCanh(c, u, al) { // u: giây kể từ lúc cảnh bắt đầu
    const cam = kf(u, c.cam, c.nhanh ? io : ease)
    if (c.clip) { const k = await clip(c.clip, Math.max(0, u) * c.nhip); return (du, a) => phuClip(k, cam[0], cam[1], kf(u + du, c.cam, c.nhanh ? io : ease)[2], a * al) }
    return (du, a) => { const m = kf(u + du, c.cam, c.nhanh ? io : ease); phu(anh[c.anh], m[0], m[1], m[2], a * al) }
  }
  if (SPEC.xayCan) { await document.fonts.load('600 20px BVP', 'Tầng ầạ'); await import('./xay-can.js') }
  window.seek = async (t) => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; const het = S.bam + S.lao
    if (t < het) {
      if (t > S.bam + .15) nhoe(t, (tt, a) => trenCao(tt, a), 14, 1 / 30)
      else {
        const [f, x, y] = trenCao(t); g.save(); g.translate(x, y); g.scale(f, f)
        SPEC.tang.forEach((q, i) => { const v = sang(i, t) * (1 - ease((t - S.bam) / .15)); if (v <= 0) return; g.globalAlpha = v; g.globalCompositeOperation = 'multiply'; dai(g, q.a - 1, q.b, 3); g.fillStyle = '#ff9a52'; g.fill(); g.globalCompositeOperation = 'screen'; g.fillStyle = 'rgba(238,106,31,.42)'; g.fill(); g.globalCompositeOperation = 'source-over'; g.shadowColor = '#ff7a26'; g.shadowBlur = 26; g.strokeStyle = '#ffd9b8'; g.lineWidth = 2.6; g.stroke(); g.shadowBlur = 0 })
        g.restore(); toi(0, .35 * (1 - ease((t - S.bam) / .3)))
      }
    }
    for (const c of SPEC.canh) {
      if (t < c.t || t > c.den) continue
      const al = c.noi ? ease((t - c.t) / c.noi) : 1, ve = await veCanh(c, t - c.t, 1), v = Math.abs(kf(t - c.t + .02, c.cam, c.nhanh ? io : ease)[2] - kf(t - c.t - .02, c.cam, c.nhanh ? io : ease)[2])
      if (c.nhanh && v > .004 && !c.noi) nhoe(0, (d, a) => ve(d, a), 12, 1 / 30); else if (c.nhanh && v > .004 && al >= 1) nhoe(0, (d, a) => ve(d, a), 12, 1 / 30); else ve(0, al)
      if (c.toi) toi(0, c.toi)
    }
    if (window.xayCan) { g.save(); xayCan(t); g.restore() }
    if (t > S.cuoi) toi(.42 * ease((t - S.cuoi) / .6))
    const an = 1 - ease((t - S.bam) / .22); hien(td, t, .25, S.bam); the.style.opacity = out((t - .5) / .6) * an; the.style.visibility = an <= 0 ? 'hidden' : ''; the.style.transform = `translateX(${(1 - out((t - .5) / .7)) * 60}px)`
    trong.forEach((e, i) => { const n = SPEC.tang[i + 1]?.t ?? S.can; const v = ease((t - SPEC.tang[i].t - .1) / .22) * (1 - ease((t - n) / .16)); e.style.opacity = i ? v : (t < n ? 1 : v); e.style.filter = `blur(${(1 - e.style.opacity) * 10}px)` })
    const vc = ease((t - S.can - .1) / .3); can.style.opacity = vc; can.style.filter = `blur(${(1 - vc) * 10}px)`; const bam = Math.max(0, 1 - Math.abs(t - S.bam + .06) / .12); nut.style.opacity = vc; nut.style.transform = `translateY(${(1 - vc) * 16}px) scale(${1 - bam * .05})`
    const [px, py] = kf(t, S.tro, io); tro.style.transform = `translate(${px}px,${py}px) scale(${1 - bam * .14})`; tro.style.opacity = an
    nhan.forEach((e, i) => hien(e, t, SPEC.nhan[i].from, SPEC.nhan[i].to, 18, .45)); hien(cuoi, t, S.cuoi + .25)
  }
  await document.fonts.load('800 60px BVP', 'Tầng ầạ'); await document.fonts.load('600 60px BVP', 'Tầng ầạ'); window.READY = true
})()
