// Pulau Bantal: front page (.hal-depan) and story pack page (.hal-cerita).
// Every styled class. Publishing drops the style of a class it finds in no page part and no script,
// and some here are only inside drawings:
// hal-depan hal-cerita wrap hero bio hl wa ic tx arr sec block course stamp row btns btn sun ghost links lk tag m go reel shot img cap faq ans harga t rk c l r pl navy cream heroloop lead hand head center dark sm nav brandmark copy win wh dots3 viz bento feat wide txt tabs fitp wave b price faqgrid faqmain faqs final sticky on info purple co co-col in done co-f co-opts co-opt nm pr co-sum tot co-err vpop wv-t wv-b hal-404 logo em-mata empuk pemutar pl-latar pl-ombak duduk merem gelap melek zz bilang papan sbtn eq lampu langkah no gbr susun redup hpku kertas rak buku ket halaman x paket kotak isi sukses muncul ada merek nama slogan samping langit bin besar e404
// Prices and choices. Change them here; the page text shows the same numbers.
const CONFIG = {
  paket: { nama: 'Paket Dongeng Pulau Bantal', harga: 79000 },
  tambahan: { nama: 'Suara Semalaman', harga: 25000 },
}
const $ = (q, el = document) => el.querySelector(q)
const $$ = (q, el = document) => [...el.querySelectorAll(q)]
const rupiah = (n) => 'Rp ' + n.toLocaleString('id-ID')
const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches

// ---- stars
$$('[data-langit]').forEach((el, s) => {
  let x = 7 + s * 31
  const acak = () => (x = (x * 16807) % 2147483647) / 2147483647
  acak(); acak()
  el.innerHTML = Array.from({ length: 46 }, (_, i) => {
    const r = i % 9 === 0 ? 0 : 1 + acak() * 1.8
    const pos = `left:${(acak() * 100).toFixed(1)}%;top:${(acak() * 100).toFixed(1)}%;--t:${(2.5 + acak() * 4).toFixed(1)}s;--dl:-${(acak() * 5).toFixed(1)}s`
    return r ? `<i class="bin" style="${pos};width:${r.toFixed(1)}px;height:${r.toFixed(1)}px"></i>`
      : `<svg class="bin besar" style="${pos}" viewBox="0 0 24 24"><path d="M12 0c1 8 4 11 12 12-8 1-11 4-12 12-1-8-4-11-12-12 8-1 11-4 12-12Z" fill="currentColor"/></svg>`
  }).join('')
})

// ---- night sounds, made in the browser: no sound files needed
const suara = (() => {
  let ac, induk
  const hidup = {}
  const mulai = () => {
    if (ac) return
    ac = new (window.AudioContext || window.webkitAudioContext)()
    induk = ac.createGain(); induk.gain.value = 0.9
    const jaga = ac.createDynamicsCompressor()
    induk.connect(jaga).connect(ac.destination)
  }
  const desis = (coklat) => {
    const buf = ac.createBuffer(1, ac.sampleRate * 6, ac.sampleRate), d = buf.getChannelData(0)
    let l = 0
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (coklat) { l = (l + 0.02 * w) / 1.02; d[i] = l * 3.4 } else d[i] = w }
    const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; return s
  }
  const saring = (type, f) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; return n }
  const denyut = (param, hz, besar) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = hz; g.gain.value = besar; o.connect(g).connect(param); o.start(); return o }
  const buat = {
    hujan(out) { const s = desis(), g = ac.createGain(); g.gain.value = 0.16; s.connect(saring('highpass', 900)).connect(saring('lowpass', 6500)).connect(g).connect(out); s.start(); return () => s.stop() },
    ombak(out) { const s = desis(true), g = ac.createGain(); g.gain.value = 0.42; const o = denyut(g.gain, 0.11, 0.32); s.connect(saring('lowpass', 620)).connect(g).connect(out); s.start(); return () => { s.stop(); o.stop() } },
    jangkrik(out) {
      const g = ac.createGain(); g.gain.value = 0; g.connect(out)
      const os = [4300, 4420].map((f) => { const o = ac.createOscillator(); o.frequency.value = f; o.connect(g); o.start(); return o })
      const krik = () => { const t = ac.currentTime + 0.05; for (let i = 0; i < 4; i++) { g.gain.setValueAtTime(0, t + i * 0.055); g.gain.linearRampToValueAtTime(0.022, t + i * 0.055 + 0.012); g.gain.linearRampToValueAtTime(0, t + i * 0.055 + 0.042) } }
      krik(); const id = setInterval(krik, 1150)
      return () => { clearInterval(id); os.forEach((o) => o.stop()) }
    },
    musik(out) {
      const nada = [0, 4, 7, 9, 7, 4, 2, null, 4, 7, 12, 9, 7, 2, 0, null]; let i = 0
      const ting = () => {
        const n = nada[i++ % nada.length]; if (n === null) return
        const t = ac.currentTime + 0.03
        ;[[1, 0.11], [3.01, 0.025]].forEach(([kali, v]) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 523.25 * 2 ** (n / 12) * kali; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.9); o.connect(g).connect(out); o.start(t); o.stop(t + 2) })
      }
      ting(); const id = setInterval(ting, 620)
      return () => clearInterval(id)
    },
  }
  return {
    ganti(nama) {
      mulai(); ac.resume()
      if (hidup[nama]) { const { g, henti } = hidup[nama]; delete hidup[nama]; g.gain.setTargetAtTime(0, ac.currentTime, 0.2); setTimeout(henti, 1200); return false }
      const g = ac.createGain(); g.gain.value = 0; g.connect(induk); g.gain.setTargetAtTime(1, ac.currentTime, 0.4)
      hidup[nama] = { g, henti: buat[nama](g) }; return true
    },
    redup(ya) { if (ac) induk.gain.setTargetAtTime(ya ? 0.4 : 0.9, ac.currentTime, 1.2) },
    ada: () => Object.keys(hidup).length,
  }
})()
const panggung = $('#panggung')
if (panggung) {
  const bilang = $('#bilang')
  const ucap = () => { bilang.textContent = panggung.classList.contains('gelap') ? 'sst… Empuk sudah tidur' : suara.ada() ? 'nah, enak. sekarang matikan lampunya' : 'pilih suaranya dulu, yuk' }
  $$('[data-suara]').forEach((b) => b.addEventListener('click', () => { b.setAttribute('aria-pressed', suara.ganti(b.dataset.suara)); ucap() }))
  $('#lampu').addEventListener('click', (e) => {
    const gelap = panggung.classList.toggle('gelap'); suara.redup(gelap)
    e.currentTarget.setAttribute('aria-pressed', gelap); $('span', e.currentTarget).textContent = gelap ? 'Nyalakan lampu' : 'Matikan lampu'; ucap()
  })
}

// ---- tabs
$$('[role=tablist]').forEach((bar) => {
  const t = $$('[role=tab]', bar)
  const pilih = (b) => t.forEach((x) => { const on = x === b; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')).hidden = !on })
  t.forEach((b, i) => {
    b.addEventListener('click', () => pilih(b))
    b.addEventListener('keydown', (e) => { const n = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (n) { const c = t[(i + n + t.length) % t.length]; pilih(c); c.focus() } })
  })
  pilih(t[0])
})

// ---- read the opening of a story
const pop = $('#bacaan')
if (pop) {
  let asal
  const tutup = () => { pop.hidden = true; document.documentElement.style.overflow = ''; asal?.focus() }
  const buka = (b) => {
    asal = b; $('#bacaJudul').textContent = $('b', b).textContent
    $('#bacaIsi').innerHTML = $('#awal-' + b.dataset.cerita).innerHTML
    pop.hidden = false; document.documentElement.style.overflow = 'hidden'; $('.x', pop).focus()
  }
  $$('[data-cerita]').forEach((b) => b.addEventListener('click', () => buka(b)))
  pop.addEventListener('click', (e) => { if (e.target === pop || e.target.closest('.x') || e.target.closest('a')) tutup() })
  pop.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') tutup()
    if (e.key === 'Tab') { const f = $$('button,a', pop), a = f[0], z = f.at(-1); if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus() } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus() } }
  })
}

// ---- order: saved in this site's own "Pesanan" table. No money is taken here.
const pesan = $('#coForm')
if (pesan) {
  const err = $('#coErr'), btn = $('#coBtn'), tambah = pesan.elements.tambahan
  const total = () => CONFIG.paket.harga + (tambah.checked ? CONFIG.tambahan.harga : 0)
  const hitung = () => {
    $$('.co-opt', pesan).forEach((o) => o.classList.toggle('on', $('input', o)?.checked ?? true))
    $('#coSum').innerHTML = `<dt>${CONFIG.paket.nama}</dt><dd>${rupiah(CONFIG.paket.harga)}</dd>${tambah.checked ? `<dt>${CONFIG.tambahan.nama}</dt><dd>${rupiah(CONFIG.tambahan.harga)}</dd>` : ''}<dt class="tot">Total</dt><dd class="tot">${rupiah(total())}</dd>`
  }
  pesan.addEventListener('change', hitung); hitung()
  const salah = (el, teks) => { err.textContent = teks; err.hidden = false; el?.setAttribute('aria-invalid', 'true'); el?.focus() }
  const kirim = (isi) => new Promise((ok, no) => {
    const f = $('#pesananCms')
    for (const [k, v] of Object.entries(isi)) f.elements[k].value = v
    const selesai = (fn) => { clearTimeout(batas); lihat.disconnect(); fn() }
    const lihat = new MutationObserver(() => { const h = f.getAttribute('data-instatic-form-state'); if (h === 'success') selesai(ok); if (h === 'error') selesai(no) })
    const batas = setTimeout(() => selesai(no), 20000)
    f.addEventListener('submit', (e) => e.preventDefault(), { once: true })
    lihat.observe(f, { attributes: true, attributeFilter: ['data-instatic-form-state'] })
    f.requestSubmit()
  })
  pesan.addEventListener('submit', async (e) => {
    e.preventDefault(); err.hidden = true
    const { nama, wa, email } = pesan.elements
    ;[nama, wa, email].forEach((x) => x.removeAttribute('aria-invalid'))
    if (nama.value.trim().length < 2) return salah(nama, 'Isi namamu dulu, ya.')
    if (!/^(\+?62|0)8\d{7,12}$/.test(wa.value.replace(/[\s-]/g, ''))) return salah(wa, 'Nomor WhatsApp-nya belum pas. Contoh: 081234567890.')
    if (!/^\S+@\S+\.\S{2,}$/.test(email.value.trim())) return salah(email, 'Emailnya belum pas. Tautan unduhannya dikirim ke sana.')
    btn.disabled = true; btn.textContent = 'Mengirim pesanan…'
    try {
      await kirim({ name: nama.value.trim(), telepon: wa.value.trim(), email: email.value.trim(), paket: CONFIG.paket.nama, tambahan: tambah.checked ? CONFIG.tambahan.nama : '', pembayaran: pesan.elements.bayar.value, total: rupiah(total()) })
      pesan.hidden = true; $('#kepalaPesan').hidden = true
      const s = $('#sukses'); s.hidden = false; s.focus(); s.scrollIntoView({ block: 'center', behavior: tenang ? 'auto' : 'smooth' })
    } catch { salah(null, 'Pesanan belum terkirim. Coba lagi sebentar lagi, ya.') }
    btn.disabled = false; btn.textContent = 'Buat pesanan'
  })
}

// ---- price bar at the bottom, and parts that rise in
const bar = $('#sticky')
if (bar) {
  const lihat = new Map()
  const io = new IntersectionObserver((es) => { es.forEach((e) => lihat.set(e.target, e.isIntersecting)); bar.classList.toggle('on', ![...lihat.values()].some(Boolean)) })
  ;['#top', '#harga', '#pesan', '#daftar'].forEach((q) => io.observe($(q)))
}
if (!tenang) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('ada'); io.unobserve(e.target); setTimeout(() => e.target.classList.remove('muncul', 'ada'), 800) } }), { rootMargin: '0px 0px -8% 0px' })
  $$('[data-muncul]').forEach((el) => { if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('muncul'); io.observe(el) } })
}
