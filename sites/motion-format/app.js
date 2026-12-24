// Motion Format: link page (.hal-tautan) and Motion Course (.hal-kelas).
// Every styled class. Publishing drops the style of a class it finds in no page part and no script,
// and many here are only inside drawings or are put together by the code below:
// hal-tautan hal-kelas sky star spark shoot grain moon kiri on out pindah moon-f iseng fm fm-n fm-k fm-w fm-m fm-h moon-b ngomong wrap rise topbar status iconbtn hero avatar avatar-in hi lrw lr sr handle bio hl soon tape k draw ln note wa ic tx arr sec block course stamp row thumb tm tm-b tm-p tm-s s1 s2 btns btn sun ghost links lk tag m go shake reel shot img play cap tv tv-bg tv-box tall tv-fr tv-cap tv-x notify bell field faq js ans social mini h toast e loop body shine face wig blink look gm gm-ey gm-t gm-box gm-h gm-cl gm-chip gm-b gm-me gm-cur off gm-ai gm-say gm-vid wait gm-th gm-pl gm-meta gm-btns gm-sub buka cl harga t rk c l r pl nw3 ai3 m-only navy cream starfield tw tw2 diam heroloop eyebrow lead hand small muted tl head center dark sm card tchip contoh slider dots nav brandmark copy bullets studio win wh skill mf dots3 wb chatbox s-me s-ai say pvwrap done s-code s f s-input ph caret s-send flash ra ra-l ra-cut ra-moon ra-anno ra-hand ra-line w ra-hl pbar lbl peek viz nvz cvs flow-in a-pop a-rise mo b rd car st1 st2 st3 ttl earth orbit n why v-chat bub rep tlx trk v-same chip fr ok lb l1 l2 l3 v-kinds tile g g-moon g-promo g-ring g-type g-bottle g-play bento feat wide txt num v-board prm h1n grid h2n steps v-skill term th cmd bar v-prompt pc cp cur badge v-rev scene tagb taga v-voice src in wave lbv fx v-sh9 a vsh fmt nt komp rec scr ad cta chart ui sd r1 r2 r3 cam hd bd lv v-kom kom pk v-ease ball floor sq curve d projs work p5 v pwrap pnav tip tabs fitp v-tanpa app x nm cc subl bnd pain bridge how l6 dmw dm dm-cv dm-cap dm-win dm-wh sk dm-body dm-s d5 crt me d1 d2 ai inp snd d3 kc pick d4 nr vo vh wv pv mp af gr tg t1 t2 t3 t4 fl dn rv pg stt fc lk6 lands land vsy sx16 big f2 shorts sh sh-hp sh-dt kin keluar shkat exkat exgal shc yt playing shb shp scap full s-bulan bst s-kin w1 w2 w3 s-orb earth2 orb s-promo bt2 tag2 pt s-bars base br s-intro rg ms it s-ev mt1 mt2 snow pole alt s-laut sun2 sea sp s-mars arc rover s-rk wn f1 mn v-feed v-kelas hp lyr tgk v-steps v-cal v-fmt stp s3 ground flag mas day cell th9 row2 row2t f169 f916 f11 burst bt kt kt2 lab works hasvid product gallery stage track slide gdots thumbs pinfo sub price pnow circ anim variants bump desc one incl solo incl-main vcirc tiket tk-stub tk-main h2logo dealbox pgo incl-bonus open locked sx bnote bok cv nv cr st foot cover chips cgy cg-r1 cg-r2 cg-r3 cg-ch lmsv lscr lvp lsd lmn lls lhl lrip lcur rsc bf vid idea ar flow file fh prompts p1 p2 p3 rkp rw ch ow rf dv ob oh revisi sc road arrow suara plug rows ex lph rgv lbw lpt prinsip tiles lbb faqgrid faqmain faqs askcard asktext askact ig askbub asktxt askhand skx-v skx-c skx-no skx-yes skx-i skv an skv-p skv-t skv-sh skv-hen skx-note fcd fcd-h fcd-chip fcd-mf fcd-b fcd-me fcd-cur fcd-ai fcd-say fcd-vid fcd-th fcd-play fcd-meta fc-sub fcloop final mascot sticky info vsl vsp vsa no yes tsk mk vsx vsxx purple co co-col co-f co-opts co-paylist co-opt co-ket pr co-pkp co-grp amt co-sum co-disc dc-t dc-b dc-r dc-m dsc tot co-err co-note mail obump bm-b bm-v bm-hd bm-m bm-row bm-sfx run hit was phd np pop eq bm-t bn tp t-logo t-hook h1 h2 h3 h4 t-l3 bx t-sub bl t-quote q l4 by t-promo sp1 sp2 t-end v1 v2 av ln1 ln2 t-wipe sa sb bm-ck bm-p bm-r co-cta ytb pbtn vpop-on vpop vpop-b tegak vpop-f vpop-x vpop-t wv-t wv-b d-only hcara hcara-ar co-on skx-go v-dur ytl lg dbar sl ss rl rt c1 c2 c3 nw h1logo3 nw1 hchips mai m3 mln msk mgr mtu v-ai ti co-hp co-ai co-nw dvs u v-dev nt2 mdv igrup pU r0 r4 pgx jl jd dtx vdv upd4 hal-404 acts404
// Taken over from motionformat.com. Settings are in CONFIG, once per page.
const GAMBAR = (nama) => document.querySelector(`[data-gambar="${nama}"]`)?.getAttribute('src') ?? '';

/* Kunci zoom: halaman tidak bisa diperbesar/diperkecil (permintaan pemilik, 5 Okt 2026).
   Sumber: ../Brand | Motionformat/_bersama/kunci-zoom.html · pasang ulang ke semua halaman: python3 _bersama/pasang.py
   Yang TIDAK bisa dikunci dari halaman: zoom lewat menu browser dan fitur aksesibilitas perangkat. */
(function(){
  var d=document,w=window;
  /* HP: tag viewport (maximum-scale=1, user-scalable=no) + touch-action (cubit dan ketuk ganda tidak memperbesar; gulir tetap jalan) */
  d.documentElement.style.touchAction='pan-x pan-y';
  /* Safari (iPhone, iPad, Mac) mengabaikan user-scalable, jadi cubitan dua jari dibatalkan lewat event gesture */
  ['gesturestart','gesturechange','gestureend'].forEach(function(n){d.addEventListener(n,function(e){e.preventDefault()},{passive:false})});
  /* desktop: Ctrl/⌘ + roda (termasuk cubit di trackpad) dan Ctrl/⌘ + tombol + − = 0 */
  w.addEventListener('wheel',function(e){if(e.ctrlKey||e.metaKey)e.preventDefault()},{passive:false});
  w.addEventListener('keydown',function(e){
    if((e.ctrlKey||e.metaKey)&&!e.altKey&&(/^[-+=_0]$/.test(e.key)||/^(Equal|Minus|Digit0|Numpad0|NumpadAdd|NumpadSubtract)$/.test(e.code)))e.preventDefault();
  });
})();

function halamanTautan() {
/* ===== MF LOGO REVEAL: salinan ../logo-reveal/mf-logo-reveal.js (jangan diedit di sini; salin ulang dari sana) ===== */
/* Motion Format · logo reveal "Ngobrol jadi motion" — mesin gambar, tanpa pustaka.
   Balon chat (tiga titik mengetik) → titik jadi wajah → balon terurai jadi garis Si Loop → "motion format" → tagline.

   Dipakai oleh:
     index.html                      sumber video (panggung penuh + langit + suara)
     MFLogoReveal.pasang(el, opsi)   sematan berulang di halaman (LMS, link bio): latar tembus, tanpa suara

   Semua gambar = fungsi murni dari waktu: inst.frame(t). Tidak ada jam sistem di jalur gambar.
   Halaman yang memasang harus memuat font Fredoka 700 dan Gochi Hand. */
(function (G) {
  'use strict';

  const DUR = 5.7;       // panjang reveal (detik)
  const T = {            // waktu tiap babak (detik)
    pop: .12,      // balon chat meletup masuk
    ketik: .50,    // tiga titik "mengetik" (dua gelombang)
    ubah: 1.30,    // balon mengerut jadi kepala, titik jadi mata + senyum
    tarik: 1.56,   // garis terurai dari kepala, kamera mundur
    sampai: 2.46,  // ekor sampai, logo utuh
    geser: 2.62,   // logo pindah ke tempatnya
    huruf: 3.05,   // "motion format" meletup per huruf (setelah ekor logo lewat)
    tag: 3.78,     // tagline tulisan tangan
    kedip: 4.32,   // Si Loop mengedipkan mata + kilau
    komet: 4.64
  };

  /* warna = brand guideline Motion Format (src/logos.js) */
  const WARNA = {
    malam: {
      luar: '#0A0F2A', bg: ['#23346E', '#141E42', '#0B1130'], garis: '#FBEAB8', bayang: 'rgb(4,6,22)', bayangOp: .40,
      mata: '#3A3350', kilau: '#FFF3D6', pipi: '#FF8C7A',
      kata: '#FFF3D6', kataBayang: 'rgba(4,6,22,.42)', tag: '#8FE3C8',
      bintang: '#FFF3D6', bintang2: '#FFD45C', bintangOp: 1, kilat: '#FFD45C', komet: '#FFF3D6',
      cahaya: '#FBEAB8', cahayaOp: .16, blob1: '#8C6BFF', blob2: '#3FB8A0', blobOp: .16,
      butir: '255,243,214', butirOp: .05
    },
    krem: {
      luar: '#EBD9A8', bg: ['#FFFBEF', '#FFF3D6', '#F3DFAE'], garis: '#8C6BFF', bayang: 'rgb(4,6,22)', bayangOp: .30,
      mata: '#3A3350', kilau: '#FFF3D6', pipi: '#FF8C7A',
      kata: '#1B2346', kataBayang: 'rgba(27,35,70,.16)', tag: '#6B4EE6',
      bintang: '#1B2346', bintang2: '#E9A91E', bintangOp: .34, kilat: '#FF6B57', komet: '#8C6BFF',
      cahaya: '#FFFFFF', cahayaOp: .75, blob1: '#8C6BFF', blob2: '#FF6B57', blobOp: .13,
      butir: '110,80,20', butirOp: .07
    }
  };

  /* ================= alat kecil ================= */
  const f1 = v => (Math.round(v * 10) / 10), f3 = v => (Math.round(v * 1000) / 1000);
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, p) => a + (b - a) * p;
  /* easing (setara GSAP) */
  const pin = n => p => Math.pow(p, n), pout = n => p => 1 - Math.pow(1 - p, n);
  const pio = n => p => p < .5 ? .5 * Math.pow(2 * p, n) : 1 - .5 * Math.pow(2 * (1 - p), n);
  const sio = p => .5 - .5 * Math.cos(Math.PI * p);
  const backOut = (s = 1.70158) => p => { p -= 1; return p * p * ((s + 1) * p + s) + 1; };
  const elasticOut = (a = 1, per = .3) => p => {
    if (p <= 0) return 0; if (p >= 1) return 1;
    const s = per / (2 * Math.PI) * Math.asin(1 / a);
    return a * Math.pow(2, -10 * p) * Math.sin((p - s) * (2 * Math.PI) / per) + 1;
  };
  /* lintasan: K([t, nilai], [t, nilai, ease], …) → fungsi(t). Ease milik ruas yang BERAKHIR di kunci itu. */
  const K = (...k) => t => {
    if (t <= k[0][0]) return k[0][1];
    for (let i = 1; i < k.length; i++) if (t < k[i][0]) {
      const p = (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]);
      return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * (k[i][2] ? k[i][2](p) : p);
    }
    return k[k.length - 1][1];
  };
  const denyut = (t, mulai, lama) => { const p = (t - mulai) / lama; return p > 0 && p < 1 ? Math.sin(Math.PI * p) : 0; };
  const acak = seed => { let s = seed; return () => (s = s * 16807 % 2147483647, (s - 1) / 2147483646); };

  /* ================= bentuk logo: Si Loop (sama persis dengan src/logos.js) ================= */
  const fx1 = v => v.toFixed(1);
  function spline(p) {
    let d = `M${fx1(p[0][0])},${fx1(p[0][1])}`;
    for (let i = 0; i < p.length - 1; i++) {
      const p0 = p[Math.max(0, i - 1)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(p.length - 1, i + 2)];
      d += `C${fx1(p1[0] + (p2[0] - p0[0]) / 6)},${fx1(p1[1] + (p2[1] - p0[1]) / 6)} ${fx1(p2[0] - (p3[0] - p1[0]) / 6)},${fx1(p2[1] - (p3[1] - p1[1]) / 6)} ${fx1(p2[0])},${fx1(p2[1])}`;
    }
    return d;
  }
  const LOOP = spline([[96, 58], [96, 118], [128, 178], [192, 206], [264, 196], [318, 150], [314, 88], [262, 60], [214, 92], [204, 160], [224, 240], [262, 302], [318, 338], [372, 342]]);
  const TEBAL = 62, PAD = .84, OFF = 200 - 200 * PAD;        // logo digambar di kotak 400, diperkecil .84 ke tengah
  const WJ = { x: 96, y: 86 };                                 // pusat wajah (koordinat gambar, sebelum PAD)
  const kotak = v => OFF + v * PAD;                            // koordinat gambar → koordinat kotak 400
  const VL = kotak(65), VR = kotak(403), VT = kotak(27), VB = kotak(373), VCX = (VL + VR) / 2, VCY = 200; // batas yang terlihat
  const KX = kotak(WJ.x), KY = kotak(WJ.y);
  const B4 = 'M0,-1 Q.14,-.14 1,0 Q.14,.14 0,1 Q-.14,.14 -1,0 Q-.14,-.14 0,-1Z';   // bintang empat sudut

  /* ================= gaya (dipasang sekali per halaman) ================= */
  const CSS = `
.mflr{position:relative;-webkit-font-smoothing:antialiased}
.mflr.mflr-latar{overflow:hidden}
.mflr .mflr-scene{position:absolute;left:0;top:0;display:block;overflow:visible;max-width:none}
.mflr .mflr-butir{position:absolute;left:0;top:0;right:0;bottom:0;pointer-events:none;background-size:240px 240px}
.mflr .mflr-word{position:absolute;left:0;top:0;margin:0;font:700 100px/.9 "Fredoka",sans-serif;letter-spacing:-.02em;white-space:nowrap;text-align:left}
.mflr .mflr-word .ln{display:block}
.mflr .mflr-word .ch{display:inline-block;transform-origin:50% 86%;opacity:0}
.mflr .mflr-word .sp{display:inline-block;width:.26em}
.mflr .mflr-tag{position:absolute;left:0;top:0;margin:0;font:400 74px/1.15 "Gochi Hand",cursive;white-space:nowrap;transform-origin:50% 50%;padding:.1em .18em;visibility:hidden}
.mflr-wadah{position:relative;width:100%;line-height:0}
.mflr-wadah .mflr-skala{position:absolute;left:0;top:0;transform-origin:0 0}
.mflr-wadah .mflr-panggung{transform-origin:50% 50%}
.mflr-wadah.mflr-klik{cursor:pointer}`;
  let UID = 0;
  function pasangCSS() {
    if (document.getElementById('mflr-css')) return;
    const s = document.createElement('style'); s.id = 'mflr-css'; s.textContent = CSS; document.head.appendChild(s);
  }

  /* ================= satu panggung =================
     opsi: W, H, tegak (logo di atas, tulisan di bawah), tema 'malam'|'krem', latar (langit + bintang), tagline, kabur (blur gerak huruf)
           + tata letak: S (ukuran kotak logo akhir), cy (tinggi pusat logo akhir), s1 (skala logo saat terurai), c1y, Z0 (kamera dekat),
             fTag (ukuran tagline), lebarKata (lebar "motion format" di susunan tegak)
     Panggil inst.susun() setelah font siap, lalu inst.frame(t). */
  function buat(panggung, o) {
    o = o || {};
    pasangCSS();
    const C = WARNA[o.tema === 'krem' ? 'krem' : 'malam'];
    const TEGAK = !!o.tegak, W = o.W || (TEGAK ? 1080 : 1920), H = o.H || (TEGAK ? 1920 : 1080), CX = W / 2, CY = H / 2;
    const LATAR = o.latar !== false, TAGLINE = o.tagline !== false, KABUR = o.kabur !== false;
    const HEMAT = !!o.hemat;                  // sematan: daerah filter tepi kertas mengikuti bentuk yang terlihat (ringan di HP)
    const pilih = (v, bawaan) => v == null ? bawaan : v;
    const SLOGO = pilih(o.S, TEGAK ? 620 : 500), cyAkhir = pilih(o.cy, H * (TEGAK ? .385 : .44));
    const Z0 = pilih(o.Z0, TEGAK ? 2.0 : 2.25);                    // kamera dekat ke balon
    const s1 = pilih(o.s1, TEGAK ? 2.2 : 1.9), c1 = { x: CX, y: pilih(o.c1y, TEGAK ? H * .46 : CY) };
    const fTag = pilih(o.fTag, TEGAK ? 80 : 90), lebarKata = pilih(o.lebarKata, 890);
    const pre = 'mflr' + (++UID) + '-', id = n => pre + n, url = n => `url(#${pre}${n})`;
    const BAYANG = (C.bayang.match(/\d+/g) || [0, 0, 0]).map(v => +(v / 255).toFixed(4));   // warna bayangan 0–1 (untuk filter hemat)

    panggung.classList.add('mflr'); if (LATAR) panggung.classList.add('mflr-latar');
    panggung.style.width = W + 'px'; panggung.style.height = H + 'px';
    panggung.innerHTML = `<svg class="mflr-scene" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"></svg>`
      + (LATAR ? '<div class="mflr-butir"></div>' : '')
      + '<div class="mflr-word"></div><div class="mflr-tag">Ngobrol jadi motion.</div>'
      + '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs class="mflr-mb"></defs></svg>';
    const scene = panggung.querySelector('.mflr-scene'), word = panggung.querySelector('.mflr-word'), tag = panggung.querySelector('.mflr-tag');
    word.style.color = C.kata; tag.style.color = C.tag;
    if (LATAR) {
      const b = C.butir.split(',');
      panggung.querySelector('.mflr-butir').style.cssText += `;opacity:${C.butirOp};background-image:url("${"data:image/svg"+"+xml,"}${encodeURIComponent(
        `<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' seed='7' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 ${b[0] / 255} 0 0 0 0 ${b[1] / 255} 0 0 0 0 ${b[2] / 255} 0 0 0 1.6 -.35'/></filter><rect width='240' height='240' filter='url(#n)'/></svg>`)}")`;
    }

    /* bintang (acak berbenih → selalu sama) */
    const rnd = acak(20260927), BINTANG = [];
    if (LATAR) for (let i = 0; i < 74; i++) {
      const besar = rnd() < .13;
      BINTANG.push({
        x: (-.14 + rnd() * 1.28) * W, y: (-.14 + rnd() * 1.28) * H, besar,
        r: besar ? 7 + rnd() * 7 : 1.6 + rnd() * 2.4, emas: rnd() < .2,
        fase: rnd() * 6.283, laju: 1.5 + rnd() * 2.8, dasar: besar ? .95 : .35 + rnd() * .5, putar: rnd() * 40 - 20
      });
    }
    const bintangSVG = BINTANG.map((b, i) => b.besar
      ? `<path id="${id('bt' + i)}" d="${B4}" fill="${b.emas ? C.bintang2 : C.bintang}"/>`
      : `<circle id="${id('bt' + i)}" cx="${f1(b.x)}" cy="${f1(b.y)}" r="${f1(b.r)}" fill="${b.emas ? C.bintang2 : C.bintang}"/>`).join('');

    scene.innerHTML = `
  <defs>
    <radialGradient id="${id('gBg')}" gradientUnits="userSpaceOnUse" cx="${W * .72}" cy="${H * .2}" r="${Math.hypot(W, H) * .8}">
      <stop offset="0" stop-color="${C.bg[0]}"/><stop offset=".55" stop-color="${C.bg[1]}"/><stop offset="1" stop-color="${C.bg[2]}"/></radialGradient>
    <radialGradient id="${id('gCahaya')}"><stop offset="0" stop-color="${C.cahaya}" stop-opacity="${C.cahayaOp}"/><stop offset="1" stop-color="${C.cahaya}" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id('gB1')}"><stop offset="0" stop-color="${C.blob1}" stop-opacity="${C.blobOp}"/><stop offset="1" stop-color="${C.blob1}" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id('gB2')}"><stop offset="0" stop-color="${C.blob2}" stop-opacity="${C.blobOp}"/><stop offset="1" stop-color="${C.blob2}" stop-opacity="0"/></radialGradient>
    <linearGradient id="${id('gKomet')}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="-300" y2="0"><stop offset="0" stop-color="${C.komet}" stop-opacity=".9"/><stop offset="1" stop-color="${C.komet}" stop-opacity="0"/></linearGradient>
    <!-- tepi "guntingan kertas" -->
    <filter id="${id('kasar')}" filterUnits="userSpaceOnUse" x="-80" y="-80" width="560" height="560"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter>
    ${HEMAT ? `<!-- hemat: tepi kasar + bayangan dalam SATU filter (turbulensi dihitung sekali per frame, bukan dua kali) -->
    <filter id="${id('kasarH')}" filterUnits="userSpaceOnUse" x="0" y="0" width="520" height="480" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="5" result="d"/><feOffset in="d" dx="9" dy="12"/><feColorMatrix type="matrix" values="0 0 0 0 ${BAYANG[0]} 0 0 0 0 ${BAYANG[1]} 0 0 0 0 ${BAYANG[2]} 0 0 0 ${C.bayangOp} 0" result="s"/><feMerge><feMergeNode in="s"/><feMergeNode in="d"/></feMerge></filter>` : ''}
    <!-- badan: balon chat (pil + ekor) lalu garis loop. Dipakai dua kali: bayangan dan badan. -->
    <g id="${id('badan')}" fill="none" stroke="currentColor" stroke-width="${TEBAL}" stroke-linecap="round" stroke-linejoin="round">
      <g id="${id('balon')}"><line id="${id('pil')}" x1="${WJ.x - 44}" y1="${WJ.y}" x2="${WJ.x + 44}" y2="${WJ.y}"/>
        <path id="${id('ekorBalon')}" d="M46,106 C45,124 37,135 24,141 C45,144 67,136 78,112 Z" fill="currentColor" stroke="none"/></g>
      <path id="${id('garis')}" d="${LOOP}"/>
    </g>
  </defs>
  ${LATAR ? `<rect width="${W}" height="${H}" fill="${url('gBg')}"/>
  <circle id="${id('b1')}" r="${Math.max(W, H) * .42}" fill="${url('gB1')}"/><circle id="${id('b2')}" r="${Math.max(W, H) * .38}" fill="${url('gB2')}"/>
  <g id="${id('bintang')}">${bintangSVG}</g>
  <g id="${id('komet')}" opacity="0"><path d="M0,0 L-300,-3.4 L-300,3.4 Z" fill="${url('gKomet')}"/><circle r="4.6" fill="${C.komet}"/></g>` : ''}
  <g id="${id('kam')}">
    <g id="${id('logo')}">
      ${LATAR ? `<circle id="${id('cahaya')}" r="1" fill="${url('gCahaya')}"/>` : ''}
      <g transform="translate(${OFF} ${OFF}) scale(${PAD})"><g id="${id('rig')}">
        ${HEMAT ? `<g style="color:${C.garis}" filter="${url('kasarH')}"><use href="#${id('badan')}"/></g>`
          : `<g opacity="${C.bayangOp}" style="color:${C.bayang}" filter="${url('kasar')}" transform="translate(9 12)"><use href="#${id('badan')}"/></g>
        <g style="color:${C.garis}" filter="${url('kasar')}"><use href="#${id('badan')}"/></g>`}
        <g id="${id('wajahB')}"><g transform="translate(${WJ.x} ${WJ.y})">
          <circle id="${id('pipiL')}" cx="-21.6" cy="16.86" r="6.6" fill="${C.pipi}" opacity="0"/><circle id="${id('pipiR')}" cx="21.6" cy="16.86" r="6.6" fill="${C.pipi}" opacity="0"/>
          <ellipse id="${id('mL')}" fill="${C.mata}"/><ellipse id="${id('mR')}" fill="${C.mata}"/>
          <circle id="${id('kL')}" fill="${C.kilau}"/><circle id="${id('kR')}" fill="${C.kilau}"/>
          <circle id="${id('tM')}" fill="${C.mata}"/>
          <path id="${id('senyum')}" d="M-7.2 16.86 q7.2 7.2 14.4 0" fill="none" stroke="${C.mata}" stroke-width="4.08" stroke-linecap="round" opacity="0"/>
          <path id="${id('kedip')}" d="M7.8 0 q10.2 11.22 20.4 0" fill="none" stroke="${C.mata}" stroke-width="4.8" stroke-linecap="round" opacity="0"/>
        </g></g>
      </g></g>
    </g>
    <g id="${id('kilat')}"></g>
  </g>`;

    const el = {};
    ['kam', 'bintang', 'komet', 'b1', 'b2', 'logo', 'cahaya', 'rig', 'balon', 'pil', 'ekorBalon', 'garis', 'wajahB',
      'pipiL', 'pipiR', 'mL', 'mR', 'kL', 'kR', 'tM', 'senyum', 'kedip', 'kilat'].forEach(n => el[n] = scene.querySelector('#' + id(n)));
    const btEl = BINTANG.map((b, i) => scene.querySelector('#' + id('bt' + i)));
    const PANJANG = el.garis.getTotalLength(), PSENYUM = el.senyum.getTotalLength();
    /* titik di garis yang setinggi wajah: dari sinilah garis mulai memanjang */
    let S0 = 0; for (let s = 0; s < 80; s += .25) if (el.garis.getPointAtLength(s).y >= WJ.y) { S0 = s; break; }
    /* hemat: filter "kasar" (feTurbulence) dihitung ulang tiap frame untuk SELURUH daerahnya. Saat kamera dekat (balon di awal)
       daerah penuh 560×560 berarti jutaan piksel per frame di layar HP → tersendat. Di sini daerahnya dipersempit ke bentuk
       yang sedang terlihat: titik asal tetap (0,0) supaya corak tepinya tidak bergeser, hanya lebar/tinggi yang tumbuh. */
    const flt = scene.querySelector('#' + id(HEMAT ? 'kasarH' : 'kasar')); let PMX = null, PMY = null, fw = 0, fh = 0;
    if (HEMAT) {
      PMX = []; PMY = []; let mx = 0, my = 0;
      for (let s = 0; s <= PANJANG + 6; s += 6) { const p = el.garis.getPointAtLength(Math.min(s, PANJANG)); mx = Math.max(mx, p.x); my = Math.max(my, p.y); PMX.push(mx); PMY.push(my); }
    }

    /* ---------- tata letak (dihitung setelah font siap) ---------- */
    const P1 = { s: s1, x: c1.x - VCX * s1, y: c1.y - VCY * s1 }; // logo besar di tengah (saat garis terurai)
    const kepala = { x: P1.x + KX * s1, y: P1.y + KY * s1 };      // letak kepala di panggung = fokus kamera awal
    let P2, F, HURUF = [], KILAT = [], TAGBOX, A = null;

    function susun() {
      tag.__s = null;
      const baris = TEGAK ? ['motion format'] : ['motion', 'format'];
      word.innerHTML = baris.map(b => `<span class="ln">${[...b].map(c => c === ' ' ? '<span class="sp"></span>' : `<span class="ch">${c}</span>`).join('')}</span>`).join('');
      tag.style.display = TAGLINE ? '' : 'none';
      word.style.fontSize = '100px';
      if (!word.offsetWidth) return false;     // belum punya ukuran (wadah/iframe masih tersembunyi): coba lagi nanti
      let wordX, wordY, tagY;
      const S = SLOGO, s2 = S / 400, cy = cyAkhir;
      if (!TEGAK) {
        F = Math.round(S * .43);
        word.style.fontSize = F + 'px';
        const ww = word.offsetWidth, wh = word.offsetHeight, gap = S * .035;
        const kiri = (W - ((400 - VL) * s2 + gap + ww)) / 2;
        P2 = { s: s2, x: kiri - VL * s2, y: cy - 200 * s2 };
        wordX = P2.x + S + gap; wordY = cy - wh / 2 + F * .03;
        tag.style.fontSize = fTag + 'px'; tagY = cy + wh / 2 + 44;
      } else {
        word.style.fontSize = '100px'; F = Math.min(150, Math.floor(lebarKata / word.offsetWidth * 100));
        word.style.fontSize = F + 'px';
        P2 = { s: s2, x: CX - VCX * s2, y: cy - 200 * s2 };
        wordX = CX - word.offsetWidth / 2; wordY = P2.y + VB * s2 + 46;
        tag.style.fontSize = fTag + 'px'; tagY = wordY + word.offsetHeight + 34;
      }
      word.style.transform = `translate(${f1(wordX)}px,${f1(wordY)}px)`;
      TAGBOX = { x: CX - tag.offsetWidth / 2, y: tagY, w: tag.offsetWidth, h: tag.offsetHeight };
      const ts = Math.max(5, Math.round(F * .045));
      HURUF = [...word.querySelectorAll('.ch')].map((e, i) => {
        e.style.textShadow = `${ts}px ${Math.round(ts * 1.3)}px 0 ${C.kataBayang}`;
        return { e, i, mulai: 0, putar: 0 };
      });
      /* urutan muncul: kiri → kanan; baris/kata kedua menyusul sedikit */
      const r = acak(77); let n = 0, kata = 0;
      word.querySelectorAll('.ln').forEach((ln, li) => [...ln.children].forEach(c => {
        if (c.classList.contains('sp')) { kata++; return; }
        const h = HURUF[n]; h.mulai = T.huruf + n * .032 + (li + kata) * .1; h.putar = (r() * 2 - 1) * 12; n++;
      }));
      if (KABUR) {
        panggung.querySelector('.mflr-mb').innerHTML = HURUF.map(h => `<filter id="${id('mb' + h.i)}" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="0 0"/></filter>`).join('');
        HURUF.forEach(h => h.blur = panggung.querySelector(`#${id('mb' + h.i)} feGaussianBlur`));
      }

      /* kilau bintang kecil: saat ekor sampai, dan saat kedip di akhir */
      const ekor = { x: P1.x + kotak(372) * s1, y: P1.y + kotak(342) * s1 };
      const wr = wordX + word.offsetWidth, wt = wordY;
      KILAT = [
        { x: ekor.x + 74, y: ekor.y - 70, r: 26, t: T.sampai - .04, d: .44, putar: 12 },
        { x: ekor.x + 128, y: ekor.y + 6, r: 15, t: T.sampai + .03, d: .38, putar: -20 },
        { x: ekor.x + 26, y: ekor.y - 128, r: 12, t: T.sampai + .08, d: .34, putar: 30 },
        TEGAK ? { x: P2.x + VR * P2.s + 34, y: P2.y + VT * P2.s + 96, r: 34, t: T.kedip, d: .95, putar: 10 }
          : { x: wr + 26, y: wt + F * .12, r: 34, t: T.kedip, d: .95, putar: 10 },
        TEGAK ? { x: P2.x + VR * P2.s + 84, y: P2.y + VT * P2.s + 150, r: 15, t: T.kedip + .1, d: .8, putar: -25 }
          : { x: wr + 68, y: wt + F * .12 + 58, r: 15, t: T.kedip + .1, d: .8, putar: -25 }
      ];
      /* kantong teks: bintang yang jatuh di belakang lockup akhir disembunyikan supaya tulisan bersih */
      const kt = { x0: Math.min(P2.x + VL * P2.s, wordX, TAGBOX.x) - 36, x1: Math.max(P2.x + VR * P2.s, wr, TAGBOX.x + TAGBOX.w) + 36,
        y0: P2.y + VT * P2.s - 36, y1: TAGBOX.y + TAGBOX.h + 30 };
      BINTANG.forEach(b => { b.sembunyi = b.x > kt.x0 && b.x < kt.x1 && b.y - 14 > kt.y0 && b.y - 14 < kt.y1; });
      el.kilat.innerHTML = KILAT.map((k, i) => `<path id="${id('kl' + i)}" d="${B4}" fill="${C.kilat}" opacity="0"/>`).join('');
      KILAT.forEach((k, i) => k.e = scene.querySelector('#' + id('kl' + i)));

      /* ---------- lintasan gerak ---------- */
      const u = T.ubah, g = T.geser;
      A = {
        /* kamera: dekat ke balon, mendorong pelan, lalu mundur saat garis terurai */
        z: K([0, HEMAT ? Z0 : Z0 - .28], [T.tarik, Z0, sio], [T.tarik + 1.0, 1, pio(2.6)]),
        fx: K([T.tarik, kepala.x], [T.tarik + 1.0, CX, pio(2.6)]),
        fy: K([T.tarik, kepala.y], [T.tarik + 1.0, CY, pio(2.6)]),
        /* balon chat */
        bs: K([T.pop, 0], [T.pop + .46, 1, backOut(2.3)]),
        br: K([T.pop, -18], [T.pop + .5, 0, backOut(2.6)]),
        bsy: K([u, 1], [u + .1, .86, pout(2)], [u + .26, 1, pin(2)]),
        d: K([u, 44], [u + .1, 51, pout(2)], [u + .26, 0, pin(2.2)]),
        ekorB: K([u + .04, 1], [u + .18, 0, pin(2)]),
        /* titik → wajah */
        ts: K([T.pop + .2, 0], [T.pop + .5, 1, backOut(3)]),
        gel: K([u - .04, 1], [u + .06, 0]),
        redup: K([u, .5], [u + .14, 0]),
        dx: K([u + .08, 30], [u + .32, 18, backOut(2.2)]),
        rx: K([u + .08, 8.2], [u + .34, 10.2, backOut(3)]),
        ry: K([u + .08, 8.2], [u + .34, 13.26, backOut(3)]),
        my: K([u + .08, 0], [u + .26, 20.46, pio(2)]),
        mr: K([u + .08, 8.2], [u + .26, 2.04, pio(2)]),
        senyum: K([u + .26, 0], [u + .5, 1, pout(3)]),
        kilau: K([u + .26, 0], [u + .5, 1, backOut(3.2)]),
        pipi: K([T.tarik + .22, 0], [T.tarik + .55, .55]),
        lirik: K([T.tarik + .1, 0], [T.tarik + .38, 1, pio(2)], [T.sampai - .1, 1], [T.sampai + .3, 0, pio(2)]),
        /* garis terurai dari kepala */
        a: K([T.tarik, S0], [T.tarik + .2, 0, pout(2)]),
        b: K([T.tarik, S0], [T.sampai, PANJANG, pio(2.5)]),
        /* badan ikut condong lalu memantul saat ekor sampai */
        rr: K([T.tarik + .3, 0], [T.sampai - .02, 3.4, pin(2)], [T.sampai + 1.0, 0, elasticOut(1, .36)]),
        rs: K([T.sampai - .06, 1], [T.sampai + .04, 1.05, pout(2)], [T.sampai + .6, 1, elasticOut(1, .42)]),
        cz: K([T.pop, 0], [T.pop + .5, 1, pout(2)]),
        cp: K([T.tarik, 0], [T.sampai, 1, pio(2)]),
        /* logo pindah ke tempat akhirnya */
        ls: K([g, P1.s], [g + .6, P2.s, pio(3)]),
        lx: K([g, P1.x], [g + .6, P2.x, pio(3)]),
        ly: K([g, P1.y], [g + .6, P2.y, pio(3)]),
        apung: HEMAT ? () => 0 : K([g + .7, 0], [g + 1.4, 1, sio]),
        tag: K([T.tag, 0], [T.tag + .56, 1, pio(2)])
      };
      return true;
    }

    /* tulis atribut/gaya hanya bila nilainya berubah: frame yang sama persis tidak memicu gambar ulang (filter tidak dihitung lagi) */
    const A_ = (e, k, v) => { const c = e.__a || (e.__a = {}); v = '' + v; if (c[k] !== v) { c[k] = v; e.setAttribute(k, v); } };
    const S_ = (e, k, v) => { const c = e.__s || (e.__s = {}); v = '' + v; if (c[k] !== v) { c[k] = v; e.style[k] = v; return true; } return false; };

    /* ---------- gambar satu frame — fungsi murni dari t ---------- */
    function frame(t) {
      if (!A) return;
      /* kamera + latar */
      const z = A.z(t), fx = A.fx(t), fy = A.fy(t);
      A_(el.kam, 'transform', `translate(${f1(CX - fx * z)} ${f1(CY - fy * z)}) scale(${f3(z)})`);
      if (LATAR) {
        const zs = 1 + (z - 1) * .2, px = CX + (fx - CX) * .35 + Math.sin(t * .35) * 10, py = CY + (fy - CY) * .35 + t * 5;
        A_(el.bintang, 'transform', `translate(${f1(CX - px * zs)} ${f1(CY - py * zs)}) scale(${f3(zs)})`);
        for (let i = 0; i < BINTANG.length; i++) {
          const b = BINTANG[i], k = .5 + .5 * Math.sin(t * b.laju + b.fase);
          if (b.sembunyi) { A_(btEl[i], 'opacity', 0); continue; }
          if (b.besar) {
            A_(btEl[i], 'transform', `translate(${f1(b.x)} ${f1(b.y)}) rotate(${f1(b.putar + k * 24)}) scale(${f3(b.r * (.35 + .65 * k))})`);
            A_(btEl[i], 'opacity', f3(C.bintangOp * (.25 + .75 * k)));
          } else A_(btEl[i], 'opacity', f3(C.bintangOp * b.dasar * (.3 + .7 * k)));
        }
        A_(el.b1, 'cx', f1(W * .78 + Math.sin(t * .5) * 46)); A_(el.b1, 'cy', f1(H * .16 + Math.cos(t * .42) * 30));
        A_(el.b2, 'cx', f1(W * .14 - Math.sin(t * .44) * 40)); A_(el.b2, 'cy', f1(H * .9 - Math.cos(t * .37) * 34));
        /* komet lewat di kejauhan */
        const kp = (t - T.komet) / .7;
        if (kp > 0 && kp < 1) {
          const a = TEGAK ? [W * 1.04, H * .07, W * .3, H * .2] : [W * 1.02, H * .04, W * .62, H * .23];
          const e = pout(1.6)(kp);
          A_(el.komet, 'transform', `translate(${f1(lerp(a[0], a[2], e))} ${f1(lerp(a[1], a[3], e))}) rotate(${f1(Math.atan2(a[3] - a[1], a[2] - a[0]) * 180 / Math.PI)})`);
          A_(el.komet, 'opacity', f3(Math.sin(Math.PI * kp)));
        } else A_(el.komet, 'opacity', 0);
      }

      /* logo */
      const ap = A.apung(t), bob = Math.sin((t - T.geser) * 2.3) * 5 * ap;
      A_(el.logo, 'transform', `translate(${f1(A.lx(t))} ${f1(A.ly(t) + bob)}) scale(${f3(A.ls(t))})`);
      A_(el.rig, 'transform', `rotate(${f3(A.rr(t) + Math.sin((t - T.geser) * 1.7) * .8 * ap)} 234 200) translate(234 200) scale(${f3(A.rs(t))}) translate(-234 -200)`);
      if (LATAR) {
        const cp = A.cp(t);
        A_(el.cahaya, 'cx', f1(lerp(KX, VCX, cp))); A_(el.cahaya, 'cy', f1(lerp(KY, VCY, cp)));
        A_(el.cahaya, 'r', f1(A.cz(t) * lerp(120, 250, cp)));
      }

      /* balon chat → kepala → garis */
      const bs = A.bs(t), pilNyala = t < T.tarik, tb = `translate(${WJ.x} ${WJ.y}) rotate(${f3(A.br(t))}) scale(${f3(bs)} ${f3(bs * A.bsy(t))}) translate(${-WJ.x} ${-WJ.y})`;
      A_(el.balon, 'transform', tb); A_(el.wajahB, 'transform', pilNyala ? tb : '');
      A_(el.balon, 'visibility', pilNyala && bs > .001 ? 'visible' : 'hidden');
      const d = Math.max(A.d(t), .01);
      A_(el.pil, 'x1', f3(WJ.x - d)); A_(el.pil, 'x2', f3(WJ.x + d));
      A_(el.ekorBalon, 'transform', `translate(62 108) scale(${f3(A.ekorB(t))}) translate(-62 -108)`);
      A_(el.garis, 'visibility', pilNyala ? 'hidden' : 'visible');
      const a = A.a(t), b = A.b(t);
      A_(el.garis, 'stroke-dasharray', `${f3(Math.max(b - a, .01))} ${f1(PANJANG + 200)}`);
      A_(el.garis, 'stroke-dashoffset', f3(-a));
      if (HEMAT) {
        let mx = 192, my = 168;                                   // balon chat + ekornya (termasuk lonjakan saat meletup)
        if (!pilNyala) { const i = Math.min(PMX.length - 1, Math.ceil(b / 6)); mx = Math.max(PMX[i], WJ.x) + TEBAL / 2; my = Math.max(PMY[i], WJ.y) + TEBAL / 2; }
        const w = Math.min(520, Math.ceil((mx + 28) / 16) * 16), h = Math.min(480, Math.ceil((my + 30) / 16) * 16);   // + ruang bayangan (9,12)
        if (w !== fw || h !== fh) { fw = w; fh = h; A_(flt, 'width', w); A_(flt, 'height', h); }
      }

      /* wajah: tiga titik mengetik → dua mata + senyum */
      const ts = A.ts(t), gel = A.gel(t), redup = A.redup(t);
      const lompat = i => Math.max(denyut(t, T.ketik + i * .09, .26), denyut(t, T.ketik + .36 + i * .09, .26)) * gel;
      const dx = A.dx(t), rx = A.rx(t) * ts, ry = A.ry(t) * ts, sudahMata = t > T.ubah + .08;
      const kedipDua = 1 - .93 * denyut(t, T.sampai + .16, .17);            // kedip biasa setelah logo utuh
      const kdp = denyut(t, T.kedip, .5) > .2;                              // kedip sebelah mata di akhir
      [['mL', -1, 0], ['mR', 1, 2]].forEach(([n, sisi, i]) => {
        const l = lompat(i), e = el[n];
        A_(e, 'cx', f3(sisi * dx)); A_(e, 'cy', f3(-l * 10));
        A_(e, 'rx', f3(Math.max(rx, 0))); A_(e, 'ry', f3(Math.max(ry * (sudahMata ? kedipDua : 1), 0)));
        A_(e, 'opacity', (sisi === 1 && kdp) ? 0 : f3(1 - redup * (1 - l)));
      });
      const lm = lompat(1), sny = A.senyum(t);
      A_(el.tM, 'cy', f3(A.my(t) - lm * 10)); A_(el.tM, 'r', f3(Math.max(A.mr(t) * ts, 0)));
      A_(el.tM, 'opacity', sny > 0 ? 0 : f3(1 - redup * (1 - lm)));
      A_(el.senyum, 'opacity', sny > 0 ? 1 : 0);
      const sl = clamp(sny) * PSENYUM;
      A_(el.senyum, 'stroke-dasharray', `${f3(Math.max(sl, .01))} ${PSENYUM + 10}`);
      A_(el.senyum, 'stroke-dashoffset', f3(-(PSENYUM - sl) / 2));
      const ki = A.kilau(t), lr = A.lirik(t), buka = kedipDua > .5;
      [['kL', -1], ['kR', 1]].forEach(([n, sisi]) => {
        const e = el[n];
        A_(e, 'cx', f3(sisi * dx + 3.57 + lr * 1.5)); A_(e, 'cy', f3(-5.967 + lr * 2.6));
        A_(e, 'r', f3(Math.max(3.672 * ki, 0)));
        A_(e, 'opacity', (buka && !(sisi === 1 && kdp)) ? 1 : 0);
      });
      A_(el.kedip, 'opacity', kdp ? 1 : 0);
      const pp = A.pipi(t); A_(el.pipiL, 'opacity', f3(pp)); A_(el.pipiR, 'opacity', f3(pp));

      /* kilau bintang */
      for (const k of KILAT) {
        const p = (t - k.t) / k.d;
        if (p > 0 && p < 1) {
          const s = backOut(2.4)(clamp(p / .34)) * (1 - pin(2)(clamp((p - .5) / .5)));
          A_(k.e, 'transform', `translate(${f1(k.x)} ${f1(k.y)}) rotate(${f1(k.putar + p * 70)}) scale(${f3(k.r * s)})`);
          A_(k.e, 'opacity', 1);
        } else A_(k.e, 'opacity', 0);
      }

      /* huruf "motion format": meletup dari bawah, meregang lalu mendarat */
      for (const h of HURUF) {
        const p = clamp((t - h.mulai) / .46);
        if (p <= 0) { S_(h.e, 'opacity', 0); continue; }
        const e = backOut(2.5)(p), r = 1 - pout(3)(p);
        S_(h.e, 'opacity', f3(clamp(p / .14)));
        S_(h.e, 'transform', `translate(0,${f1((1 - e) * F * .82)}px) rotate(${f3((1 - e) * h.putar)}deg) scale(${f3(1 - r * .26)},${f3(1 + r * .46)})`);
        if (KABUR) {
          const bl = p < .55 ? Math.pow(1 - p / .55, 1.6) * F * .07 : 0;
          if (bl > .4) { A_(h.blur, 'stdDeviation', `0 ${f1(bl)}`); S_(h.e, 'filter', `url(#${id('mb' + h.i)})`); } else S_(h.e, 'filter', 'none');
        }
      }

      /* tagline: ditulis dari kiri ke kanan */
      if (TAGLINE) {
        const tg = A.tag(t);
        S_(tag, 'visibility', tg > 0 ? 'visible' : 'hidden');
        S_(tag, 'transform', `translate(${f1(TAGBOX.x)}px,${f1(TAGBOX.y + (1 - pout(2)(clamp(tg * 1.6))) * 12)}px) rotate(-2deg)`);
        const kanan = f3((1 - tg) * 100);
        if (S_(tag, 'clipPath', `inset(-30% ${kanan}% -30% -4%)`)) tag.style.webkitClipPath = tag.style.clipPath;
      }
    }

    return { W, H, DUR, T, C, susun, frame };
  }

  /* ================= suara (untuk video; sematan di halaman tidak bersuara) =================
     jenis = bunyi tiga titik: 'c' nada marimba (bawaan, pilihan user) · 'a' hening · 'b' plop bernada */
  function rencanaSuara(jenis, akar) {
    const f = n => (akar || 'assets/audio/') + n + '.mp3';
    const saatTitik = (gel, i) => T.ketik + gel * .36 + i * .09 + .02;   // tepat saat tiap titik mulai melompat (lihat lompat() di frame)
    const titik = jenis === 'b' ? [0, 1].flatMap(g => [0, 1, 2].map(i => ({ at: saatTitik(g, i) - .02, src: f('plop-' + (i + 1)), vol: g ? .24 : .4 })))
      : jenis === 'a' ? []
        : [0, 1].flatMap(g => [0, 1, 2].map(i => ({ at: saatTitik(g, i), src: f('marimba-' + (i + 1 + g)), vol: .42 })));
    return { sfx: [
      { at: T.pop, src: f('pop'), vol: .5 },
      ...titik,
      { at: T.ubah + .06, src: f('boing'), vol: .95 },
      { at: T.tarik - .04, src: f('whoosh'), vol: .36 },
      { at: T.sampai - .02, src: f('pop'), vol: .3 },
      { at: T.geser, src: f('geser'), vol: .32 },
      { at: T.huruf + .02, src: f('pop'), vol: .34 },
      { at: T.huruf + .31, src: f('pop'), vol: .3 },
      { at: T.kedip - .5, src: f('kilau'), vol: .34 },
      { at: T.kedip, src: f('ding'), vol: .8 },
      { at: T.komet, src: f('kelip'), vol: 1.6 }
    ] };
  }

  /* ================= sematan berulang di halaman =================
     MFLogoReveal.pasang(el, { tema: 'malam'|'krem', susun: 'datar'|'tumpuk', tagline: true, jeda: 2.4, klik: true, tunda: .3 })
     - lebar mengikuti el (tingginya otomatis), latar tembus pandang, tanpa suara
     - main saat terlihat, berhenti saat di luar layar; logo utuh ditahan `jeda` detik lalu diulang
     - putaran pertama baru mulai setelah halaman selesai dimuat + `tunda` detik (supaya tidak berebut dengan pemuatan halaman)
     - prefers-reduced-motion: logo utuh, diam
     - opsi beku: <detik> = tidak bergerak, berhenti di detik itu (untuk memeriksa tampilan) */
  function pasang(wadah, o) {
    o = o || {};
    const tegak = o.susun === 'tumpuk', tagline = o.tagline !== false;
    const W = tegak ? 900 : 1200, H = tegak ? (tagline ? 770 : 630) : (tagline ? 640 : 460);
    const letak = tegak ? { S: 560, cy: 233.4, s1: 1.9, c1y: H / 2, Z0: 2.0, fTag: 80, lebarKata: 820 }
      : { S: 480, cy: tagline ? 232 : 230, s1: tagline ? 1.9 : 1.4, c1y: H / 2, Z0: tagline ? 2.0 : 2.4, fTag: 86 };
    pasangCSS();
    wadah.classList.add('mflr-wadah'); wadah.setAttribute('role', 'img');
    wadah.setAttribute('aria-label', 'Logo Motion Format' + (tagline ? '. Ngobrol jadi motion.' : ''));
    wadah.innerHTML = `<div style="padding-top:${(H / W * 100).toFixed(3)}%"></div><div class="mflr-skala"><div class="mflr-panggung" aria-hidden="true"></div></div>`;
    const skala = wadah.querySelector('.mflr-skala'), pg = wadah.querySelector('.mflr-panggung');
    const inst = buat(pg, Object.assign({ W, H, tegak, tema: o.tema, latar: false, tagline, kabur: false, hemat: o.hemat !== false }, letak));
    const ukur = () => { skala.style.transform = `scale(${(wadah.clientWidth / W).toFixed(5)})`; if (!siap && fontDicoba) mulai(); };
    const MAIN = 5.25, jeda = o.jeda == null ? 2.4 : o.jeda, KELUAR = .4, TOTAL = MAIN + jeda + KELUAR;
    const beku = o.beku == null ? null : +o.beku;
    const diam = beku !== null || !!(G.matchMedia && G.matchMedia('(prefers-reduced-motion: reduce)').matches);
    let t0 = null, hidup = false, terlihat = true, siap = false, raf = 0, fontDicoba = false, bolehMain = false, beres = false;
    function langkah(now) {
      raf = 0; if (!hidup) return;
      if (!wadah.isConnected) { hidup = false; return; }   // halaman sudah menggambar ulang (SPA): berhenti
      if (t0 === null) t0 = now;
      let t = (now - t0) / 1000;
      if (t >= TOTAL) { t0 = now; t = 0; }
      if (t < MAIN + .1 || !beres) { inst.frame(Math.min(t, MAIN + .1)); beres = t >= MAIN + .1; }   // setelah itu logo diam: tidak perlu menggambar ulang
      if (t < .05) beres = false;
      const k = t > TOTAL - KELUAR ? 1 - (t - (TOTAL - KELUAR)) / KELUAR : 1;   // keluar: memudar + mengecil sedikit, lalu ulang
      pg.style.opacity = k < 1 ? f3(k * k) : '';
      pg.style.transform = k < 1 ? `scale(${f3(.94 + .06 * k)})` : '';
      raf = requestAnimationFrame(langkah);
    }
    function atur() {
      const mau = siap && bolehMain && terlihat && !diam;
      if (mau && !hidup) { hidup = true; t0 = null; if (!raf) raf = requestAnimationFrame(langkah); }
      else if (!mau && hidup) { hidup = false; }
    }
    const ulang = () => { t0 = null; pg.style.opacity = ''; pg.style.transform = ''; atur(); };
    ukur();
    if (G.ResizeObserver) new ResizeObserver(ukur).observe(wadah); else G.addEventListener('resize', ukur);
    if (G.IntersectionObserver) new IntersectionObserver(es => { terlihat = es[es.length - 1].isIntersecting; atur(); }, { threshold: .15 }).observe(wadah);
    if (o.klik !== false && !diam) { wadah.classList.add('mflr-klik'); wadah.addEventListener('click', ulang); }
    const fontSiap = document.fonts && document.fonts.load
      ? Promise.all([document.fonts.load('700 100px "Fredoka"', 'motion format'), document.fonts.load('400 80px "Gochi Hand"', 'Ngobrol jadi motion.')]).then(() => document.fonts.ready)
      : Promise.resolve();
    /* tata letak butuh ukuran huruf yang sebenarnya: tunggu font, dan tunggu wadah punya lebar (ukur() memanggil lagi saat wadah muncul) */
    function mulai() {
      fontDicoba = true;
      if (!wadah.clientWidth || inst.susun() === false) return;
      const baru = !siap; siap = true;
      if (baru) {
        ukur(); inst.frame(beku !== null ? beku : diam ? DUR : 0);
        const jalan = () => setTimeout(() => { bolehMain = true; atur(); }, (o.tunda == null ? .3 : +o.tunda) * 1000);
        if (document.readyState === 'complete') jalan(); else G.addEventListener('load', jalan, { once: true });
      } else if (!hidup) inst.frame(beku !== null ? beku : DUR);
    }
    Promise.race([fontSiap, new Promise(r => setTimeout(r, 5000))]).then(mulai, mulai);
    fontSiap.then(() => { if (siap) mulai(); }, () => {});   // font datang setelah batas tunggu: hitung ulang tata letak
    return { ulang, inst };
  }

  /* pasang semua elemen ber-atribut data-mflr='{"tema":"malam","susun":"tumpuk"}' yang belum terpasang.
     Dipanggil sendiri saat halaman siap; halaman yang menggambar ulang isinya (SPA) memanggilnya lagi setelah menggambar. */
  function otomatis(akar) {
    (akar || document).querySelectorAll('[data-mflr]').forEach(e => {
      if (e.__mflr) return;
      let o = {}; try { o = JSON.parse(e.getAttribute('data-mflr') || '{}'); } catch (x) {}
      e.__mflr = pasang(e, o);
    });
  }

  G.MFLogoReveal = { DUR, T, WARNA, buat, pasang, otomatis, rencanaSuara };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => otomatis()); else otomatis();
})(window);


/* ================== UBAH DI SINI ================== */
// Tidak ada tautan keluar: alamat halaman kelas ditulis langsung di pages/index.html.
/* ================================================== */

(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* langit berbintang */
  const sky = $("#sky");
  const n = innerWidth < 600 ? 55 : 110;
  for (let i = 0; i < n; i++) {
    const s = document.createElement("i");
    const z = Math.random() < .85 ? 1 + Math.random() * 1.6 : 2.6 + Math.random();
    s.className = "star";
    s.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 100}%;width:${z}px;height:${z}px;--o:${.35 + Math.random() * .6};--t:${2 + Math.random() * 4}s;--dl:${-Math.random() * 5}s`;
    sky.appendChild(s);
  }
  for (let i = 0; i < 9; i++) {
    const z = 10 + Math.random() * 12;
    sky.insertAdjacentHTML("beforeend", `<svg class="spark" viewBox="0 0 20 20" style="left:${Math.random() * 96}%;top:${Math.random() * 96}%;--s:${z}px;--o:.85;--t:${3 + Math.random() * 3}s;--dl:${-Math.random() * 4}s"><path d="M10 0C11 7 13 9 20 10 13 11 11 13 10 20 9 13 7 11 0 10 7 9 9 7 10 0Z" fill="#FFF3D6"/></svg>`);
  }

  /* toast */
  const toast = $("#toast"), msg = $("#toastMsg");
  let tt;
  function say(text, emoji = "🌙") {
    msg.textContent = text; toast.querySelector(".e").textContent = emoji;
    toast.classList.add("on"); clearTimeout(tt);
    tt = setTimeout(() => toast.classList.remove("on"), 3400);
  }


  /* gulir halus untuk tautan di dalam halaman (#karya, #faq): bergerak pelan dengan awal dan akhir yang lembut, tidak melompat.
     Dibuat sendiri (bukan scroll-behavior CSS) supaya sama di semua browser HP; berhenti kalau pengguna menggulir sendiri. */
  function gulirKe(y, ms) {
    const y0 = scrollY, maks = document.documentElement.scrollHeight - innerHeight, d = Math.max(0, Math.min(y, maks)) - y0;
    const ke = v => scrollTo({ top: v, behavior: "instant" });
    if (reduce || Math.abs(d) < 4) { ke(y0 + d); return; }
    const lama = ms || Math.min(1150, Math.max(560, Math.abs(d) * .55)), t0 = performance.now();
    const ease = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    let batal = false; const stop = () => { batal = true; };
    addEventListener("wheel", stop, { passive: true, once: true }); addEventListener("touchstart", stop, { passive: true, once: true });
    requestAnimationFrame(function langkah(now) {
      if (batal) return;
      const p = Math.min(1, Math.max(0, (now - t0) / lama)); ke(y0 + d * ease(p));
      if (p < 1) requestAnimationFrame(langkah); else { removeEventListener("wheel", stop); removeEventListener("touchstart", stop); }
    });
  }
  document.addEventListener("click", e => {
    const a = e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
    const id = a.getAttribute("href").slice(1), el = id && document.getElementById(id); if (!el) return;
    e.preventDefault();
    gulirKe(el.getBoundingClientRect().top + scrollY - 14);
    try { history.replaceState(null, "", "#" + id); } catch (_) {}
  });

  /* FAQ: membuka dan menutup dengan gerak halus (tinggi kartu tumbuh/menyusut, jawaban muncul pelan) */
  const faq = $(".faq"); if (faq) faq.classList.add("js");
  $$(".faq details").forEach(d => {
    const sm = d.querySelector("summary"), ans = d.querySelector(".ans"); let an = null;
    d.classList.toggle("on", d.open);
    sm.addEventListener("click", e => {
      e.preventDefault();
      const buka = !d.classList.contains("on"); d.classList.toggle("on", buka);
      if (reduce || !d.animate) { d.open = buka; return; }
      const h0 = d.offsetHeight; if (an) an.cancel();
      if (buka) d.open = true;
      const h1 = buka ? d.offsetHeight : sm.offsetHeight + (d.offsetHeight - d.clientHeight);
      an = d.animate([{ height: h0 + "px" }, { height: h1 + "px" }], { duration: buka ? 380 : 300, easing: "cubic-bezier(.22,.9,.3,1)" });
      if (buka && ans) ans.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: .82, transform: "none" }], { duration: 380, easing: "ease-out" });
      const ini = an;
      an.onfinish = () => { if (an === ini) an = null; if (!buka) d.open = false;
        else { const b = d.getBoundingClientRect().bottom - innerHeight + 18; if (b > 0) gulirKe(scrollY + b, 420); } };   // jawaban terpotong layar → geser pelan
    });
  });

  /* contoh karya: ketuk kartu = video diputar di halaman ini (YouTube disematkan), bukan pindah ke YouTube.
     Tidak ada tautan ke YouTube. */
  const tv = $("#tv"), tvVid = $("#tvVid");
  function bukaTv(a) {
    const id = a.dataset.video; if (!id || !tv) return false;
    const judul = (a.querySelector(".cap b") || {}).textContent || "Video";
    tv.classList.toggle("tall", a.classList.contains("t"));          // Shorts = tegak 9:16
    $("#tvJudul").textContent = judul;
    tvVid.innerHTML = `<iframe src="https://www.youtube.com/embed/${id}?autoplay=1&playsinline=1&rel=0&modestbranding=1" title="${judul.replace(/"/g, "&quot;")}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    tv.hidden = false; document.documentElement.style.overflow = "hidden";
    requestAnimationFrame(() => requestAnimationFrame(() => tv.classList.add("on")));
    return true;
  }
  function tutupTv() {
    if (!tv || tv.hidden) return;
    tv.classList.remove("on"); tvVid.innerHTML = ""; document.documentElement.style.overflow = "";   // iframe dibuang → video berhenti
    setTimeout(() => { tv.hidden = true; }, 230);
  }
  $$("a.shot").forEach(a => a.addEventListener("click", e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; if (bukaTv(a)) e.preventDefault(); }));
  /* "Giliranmu": kartu video membuka pemutar link bio; topik diketik bergantian (berhenti di luar layar) */
  (() => {
    const box = $("#gmBox"), t = $("#gmT"), ai = $("#gmA"), v = $("#gmV"); if (!box || !t) return;
    v.addEventListener("click", e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; if (bukaTv(v)) e.preventDefault(); });
    const T = [{"t": "Sriwijaya yang terlupa", "id": "R06dXbwjzA0", "n": "sriwijaya.mp4", "d": "0:45", "j": "Sriwijaya yang terlupa", "u": GAMBAR('mf_13b91ec18d_jpg')}, {"t": "Pompeii hilang sehari", "id": "Iv6EqIl3KwM", "n": "pompeii.mp4", "d": "0:46", "j": "Pompeii hilang sehari", "u": GAMBAR('mf_8014f35c03_jpg')}, {"t": "misteri Mary Celeste", "id": "D8zCNyo2JnQ", "n": "mary-celeste.mp4", "d": "0:40", "j": "Misteri Mary Celeste", "u": GAMBAR('mf_3ecac41c62_jpg')}, {"t": "jalan Anyer–Panarukan", "id": "9e3i08uS0uU", "n": "anyer-panarukan.mp4", "d": "0:43", "j": "Jalan 1.000 km setahun", "u": GAMBAR('mf_947b7c8854_jpg')}, {"t": "Toba dulu gunung api", "id": "wqy43rLTpkw", "n": "toba.mp4", "d": "0:38", "j": "Toba dulu gunung api", "u": GAMBAR('mf_180c683246_jpg')}];
    if (reduce) return;
    const img = $("#gmI"), nm = $("#gmN"), du = $("#gmD"), jd = $("#gmJ");
    let k = 0, n = T[0].t.length, fase = "tahan", jalan = false, tm = 0, siap = false, vis = false;
    const isi = x => { img.src = x.u; nm.textContent = x.n; du.textContent = "9:16 · " + x.d; jd.textContent = x.j; v.dataset.video = x.id; };
    const step = () => {
      tm = 0; if (!jalan) return; let d = 60;
      if (fase === "tahan") { fase = "hapus"; d = 3400; }
      else if (fase === "hapus") { ai.classList.add("wait"); if (n > 0) { n--; t.textContent = T[k].t.slice(0, n); d = 26; } else { k = (k + 1) % T.length; isi(T[k]); fase = "ketik"; d = 300; } }
      else { const w = T[k].t; if (n < w.length) { n++; t.textContent = w.slice(0, n); d = 55 + Math.random() * 40; } else { ai.classList.remove("wait"); fase = "tahan"; d = 400; } }
      tm = setTimeout(step, d);
    };
    const set = () => { if (vis && !siap) { siap = true; T.forEach(x => { const im = new Image(); im.src = x.u; }); }
      jalan = vis && !document.hidden; box.classList.toggle("off", !jalan); if (jalan && !tm) tm = setTimeout(step, 600); if (!jalan && tm) { clearTimeout(tm); tm = 0; } };
    if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => { vis = e.isIntersecting; set(); }).observe(box);
    document.addEventListener("visibilitychange", set);
  })();
  $$("[data-tv-tutup]").forEach(b => b.addEventListener("click", tutupTv));
  addEventListener("keydown", e => { if (e.key === "Escape") tutupTv(); });


  /* Si Loop: desktop bergantian ngintip kanan atas <-> kiri bawah; HP (<720 px) kiri bawah saja. Ekspresi & balon berganti, berhenti saat tab tersembunyi */
  (() => {
    const el = $("#lbLoop"), bb = $("#lbLoopB"); if (!el) return;
    const desk = matchMedia("(min-width:720px)");
    if (reduce) { el.classList.toggle("kiri", !desk.matches); el.classList.add("on"); return; }
    const MUKA = ["n", "k", "w", "m", "h"], KATA = ["hai!", "psst…", "udah lihat karya?", "cek kelasnya ✨", "bikin video yuk!", "aku diketik lho", "hehe"];
    const acak = (arr, bukan) => { let x; do { x = arr[Math.floor(Math.random() * arr.length)]; } while (x === bukan && arr.length > 1); return x; };
    let tm = [], jalan = false, kiri = false, muka = "n", kata = "";
    const later = (f, ms) => tm.push(setTimeout(f, ms));
    const stop = () => { tm.forEach(clearTimeout); tm = []; };
    const tampil = () => {
      muka = acak(MUKA, muka); el.dataset.m = muka; el.classList.add("pindah"); el.classList.toggle("kiri", kiri || !desk.matches); void el.offsetWidth; el.classList.remove("pindah");
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("on")));
      later(() => { el.classList.add("iseng"); later(() => el.classList.remove("iseng"), 1200); }, 900);
      if (Math.random() < .7) later(() => { kata = acak(KATA, kata); bb.textContent = kata; el.classList.add("ngomong"); later(() => el.classList.remove("ngomong"), 2300); }, 1800);
      later(() => { const lama = el.dataset.m; el.dataset.m = acak(MUKA, lama); later(() => { el.dataset.m = lama; }, 900); }, 4300);
      later(() => { el.classList.remove("ngomong"); el.classList.add("out"); el.classList.remove("on");
        later(() => { el.classList.remove("out"); kiri = !kiri; tampil(); }, desk.matches ? 380 : 3400); }, 6800);   // HP: sembunyi ±3 dtk tiap siklus supaya teks di belakangnya terbaca
    };
    const set = e => { const v = !document.hidden; if (v === jalan && !(e && e.media)) return; jalan = v; stop(); el.classList.remove("on", "ngomong", "iseng", "out");
      if (v) later(tampil, 700); };
    set(); document.addEventListener("visibilitychange", set); (desk.addEventListener ? desk.addEventListener("change", set) : desk.addListener(set));
  })();
  /* mata yang mengikuti kamu (seperti bulan) */
  if (!reduce) {
    const eyes = $$(".eyes, .wa .ic svg");
    let px = innerWidth / 2, py = innerHeight / 3, raf = 0;
    const upd = () => {
      raf = 0;
      eyes.forEach(svg => {
        const r = svg.getBoundingClientRect();
        const dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height / 2);
        const d = Math.hypot(dx, dy) || 1, m = Math.min(1, d / 260) * (svg.classList.contains("loop") ? 5 : 4);
        const sx = svg.closest(".kiri") ? -1 : 1; svg.querySelectorAll(".look").forEach(g => g.style.transform = `translate(${sx * (dx / d) * m}px,${(dy / d) * m}px)`);
      });
    };
    const move = (x, y) => { px = x; py = y; if (!raf) raf = requestAnimationFrame(upd); };
    addEventListener("pointermove", e => move(e.clientX, e.clientY), { passive: true });
    addEventListener("touchstart", e => move(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
    addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
  }

  $("#yr").textContent = new Date().getFullYear();
})();
}
// The shop part. The page asks window.Scalev for products, ways to pay and to
// place an order; here the products are listed below and an order is saved in
// this site's own "Pesanan" table. No money is taken on the site.
function siapkanToko() {
  const produk = [
    { uniqueId: 'kelas', name: 'Motion Course Mandiri', price: 249000 },
    { uniqueId: 'template', name: 'Paket Template Motion', price: 49000 },
  ]
  const bayar = { qris: 'QRIS', va_bca: 'Virtual Account BCA', va_bni: 'Virtual Account BNI', va_bri: 'Virtual Account BRI', va_mandiri: 'Virtual Account Mandiri' }
  const store = {
    products: produk.map((p) => ({ name: p.name, variants: [{ uniqueId: p.uniqueId, name: p.name, price: p.price, priceMode: 'fixed' }] })),
    paymentMethodOptions: Object.entries(bayar).map(([value, display]) => ({ value, display: display.replace('Virtual Account ', 'Bank '), logoUrl: value === 'qris' ? GAMBAR('qris_png') : '' })),
  }
  const createOrder = ({ customer, items, paymentMethod }) => new Promise((resolve, reject) => {
    const form = document.querySelector('#pesananCms')
    const pilih = items.map((item) => produk.find((p) => p.uniqueId === item.variantUniqueId))
    const isi = {
      name: customer.name, telepon: customer.phone, email: customer.email,
      paket: pilih[0].name, tambahan: pilih[1]?.name ?? '', pembayaran: bayar[paymentMethod] ?? paymentMethod,
      total: 'Rp ' + pilih.reduce((sum, p) => sum + p.price, 0).toLocaleString('id-ID'),
    }
    for (const [nama, nilai] of Object.entries(isi)) form.elements[nama].value = nilai
    const selesai = (fn, nilai) => { clearTimeout(batas); lihat.disconnect(); fn(nilai) }
    const gagal = () => selesai(reject, new Error('Pesanan belum terkirim. Coba lagi, ya.'))
    const lihat = new MutationObserver(() => {
      const hasil = form.getAttribute('data-instatic-form-state')
      if (hasil === 'success') selesai(resolve, {})
      if (hasil === 'error') gagal()
    })
    const batas = setTimeout(gagal, 20000)
    // Where the site's form script is missing (a demo), the form must not leave the page.
    form.addEventListener('submit', (event) => event.preventDefault(), { once: true })
    lihat.observe(form, { attributes: true, attributeFilter: ['data-instatic-form-state'] })
    form.requestSubmit()
  })
  window.Scalev = { data: { get: () => ({ store }) }, checkout: { createOrder } }
}

function halamanKelas() {
/* Motion Format — generator logo "garis bermata" (gaya kartun kertas seperti explainer Bulan Mengikuti Kita) */
(function (G) {
  const C = {
    navy: '#141E42', deep: '#0A0F2A', moon: '#FBEAB8', moon2: '#EAD08C', cream: '#FFF3D6',
    ungu: '#8C6BFF', unguTua: '#2B1F5C', unguPenuh: '#6B4EE6', mata: '#3A3350',
    coral: '#FF6B57', sun: '#FFD45C', mint: '#8FE3C8', ink: '#1B2346', blush: '#FF8C7A'
  };

  /* varian warna: garis / latar / mata */
  const VARIANTS = {
    malam: { name: 'Malam', line: C.moon, bg: C.navy, eye: C.mata, dot: C.coral },
    ungu:  { name: 'Ungu',  line: C.ungu, bg: C.cream, eye: C.mata, dot: C.coral },
    senja: { name: 'Senja', line: C.sun,  bg: C.unguPenuh, eye: C.mata, dot: C.cream }
  };

  /* Catmull-Rom terbuka -> path kubik */
  const f = v => v.toFixed(1);
  function spline(p) {
    let d = `M${f(p[0][0])},${f(p[0][1])}`;
    for (let i = 0; i < p.length - 1; i++) {
      const p0 = p[Math.max(0, i - 1)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(p.length - 1, i + 2)];
      d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])},${f(p2[1])}`;
    }
    return d;
  }

  /* wajah ala Bulan: mata oval ungu + kilau, senyum kecil, pipi merona */
  function face(x, y, s, v, o = {}) {
    const rot = o.rot || 0, gap = 15 * s, e = 8.5 * s, ey = e * 1.3;
    let g = `<g transform="translate(${x} ${y}) rotate(${rot})">`;
    if (o.mood === 'merem') {
      g += `<path d="M${-gap - e} 0 q${e} ${e * 1.1} ${e * 2} 0 M${gap - e} 0 q${e} ${e * 1.1} ${e * 2} 0" fill="none" stroke="${v.eye}" stroke-width="${4 * s}" stroke-linecap="round"/>`;
    } else if (o.mood === 'kaget') {
      [-gap, gap].forEach(dx => g += `<ellipse cx="${dx}" cy="${-2 * s}" rx="${e * 1.15}" ry="${ey * 1.2}" fill="${v.eye}"/><circle cx="${dx + e * .35}" cy="${-2 * s - ey * .45}" r="${e * .4}" fill="${C.cream}"/>`);
    } else if (o.mood === 'kedip') {
      g += `<ellipse cx="${-gap}" cy="0" rx="${e}" ry="${ey}" fill="${v.eye}"/><circle cx="${-gap + e * .35}" cy="${-ey * .45}" r="${e * .36}" fill="${C.cream}"/>`;
      g += `<path d="M${gap - e} 0 q${e} ${e * 1.1} ${e * 2} 0" fill="none" stroke="${v.eye}" stroke-width="${4 * s}" stroke-linecap="round"/>`;
    } else {
      [-gap, gap].forEach(dx => g += `<ellipse cx="${dx}" cy="0" rx="${e}" ry="${ey}" fill="${v.eye}"/><circle cx="${dx + e * .35}" cy="${-ey * .45}" r="${e * .36}" fill="${C.cream}"/>`);
    }
    if (o.smile !== false) {
      if (o.mood === 'kaget') g += `<ellipse cx="0" cy="${ey + 7 * s}" rx="${4 * s}" ry="${5 * s}" fill="${v.eye}"/>`;
      else g += `<path d="M${-6 * s} ${ey + 3 * s} q${6 * s} ${6 * s} ${12 * s} 0" fill="none" stroke="${v.eye}" stroke-width="${3.4 * s}" stroke-linecap="round"/>`;
    }
    if (o.blush !== false) g += `<circle cx="${-gap - 3 * s}" cy="${ey + 3 * s}" r="${5.5 * s}" fill="${C.blush}" opacity=".55"/><circle cx="${gap + 3 * s}" cy="${ey + 3 * s}" r="${5.5 * s}" fill="${C.blush}" opacity=".55"/>`;
    return g + '</g>';
  }

  /* ---------- 5 opsi bentuk (viewBox 400×400) ---------- */
  const W = 62; // tebal garis utama
  const SHAPES = {
    loop: {
      name: 'Si Loop', tag: 'Opsi A',
      idea: 'Paling dekat dengan semangat logo Higgsfield: satu garis meliuk bebas, membuat satu loop, lalu melesat keluar. Kepalanya ada di ujung atas. Kesannya luwes dan "gerak".',
      draw() {
        const d = spline([[96, 58], [96, 118], [128, 178], [192, 206], [264, 196], [318, 150], [314, 88], [262, 60], [214, 92], [204, 160], [224, 240], [262, 302], [318, 338], [372, 342]]);
        return { strokes: [{ d, w: W }], face: [96, 86, 1.2, {}] };
      }
    },
    mie: {
      name: 'Si Mie', tag: 'Opsi B',
      idea: 'Garis berdiri seperti maskot yang sedang berjalan. Bentuk S-nya memberi kesan hidup dan bergoyang. Paling mudah dibaca saat kecil, jadi paling aman untuk foto profil.',
      draw() {
        const d = spline([[178, 60], [178, 118], [214, 170], [236, 224], [206, 270], [170, 304], [196, 342], [262, 346], [330, 324]]);
        return { strokes: [{ d, w: 76 }], face: [178, 92, 1.45, {}] };
      }
    },
    pantul: {
      name: 'Si Pantul', tag: 'Opsi C',
      idea: 'Latihan pertama setiap animator adalah bola memantul. Garisnya menjadi lintasan gerak, dan di ujungnya ada bola berwajah bulan. Opsi paling "motion course".',
      draw() {
        const d = 'M34,96 Q92,96 116,326 Q176,86 236,326 Q268,206 292,318';
        return { strokes: [{ d, w: 22, dash: '0 34' }], ball: [316, 266, 62], face: [316, 264, 1.4, {}] };
      }
    },
    mf: {
      name: 'Si mf', tag: 'Opsi D',
      idea: 'Monogram: satu garis menulis huruf "mf" (motion format) tanpa terputus, dan ujung huruf f menjadi kepala. Paling kuat sebagai identitas nama.',
      draw() {
        const d = 'M44,330 L44,228 Q44,176 89,176 Q134,176 134,228 L134,330 M134,228 Q134,176 179,176 Q224,176 224,228 L224,296 Q224,332 256,332 Q282,332 282,296 L282,132 Q282,70 336,70 L350,70';
        return { strokes: [{ d, w: 50 }, { d: 'M246,196 L330,196', w: 42 }], face: [338, 70, 1.05, {}] };
      }
    },
    kurva: {
      name: 'Si Kurva', tag: 'Opsi E',
      idea: 'Kurva easing dari Graph Editor, bahasa rahasia para motion designer. Handle bezier menjadi aksen, dan kepalanya ada di ujung kurva, di akhir gerakan.',
      draw() {
        const d = 'M66,318 C214,318 196,112 322,112';
        return { strokes: [{ d, w: 58 }], handles: [[66, 318, 176, 318], [276, 112, 204, 112]], face: [318, 112, 1.2, {}] };
      }
    }
  };

  let uid = 0;
  /* style: 'kertas' (tepi gunting + bayangan) | 'flat' */
  function logo(shape, variant = 'malam', o = {}) {
    const v = typeof variant === 'string' ? VARIANTS[variant] : variant, S = SHAPES[shape], g = S.draw(v), id = 'mf' + (uid++);
    const paper = o.style !== 'flat', size = o.size || 400, bg = o.bg === undefined ? false : o.bg;
    const sh = o.shadow || 'rgba(4,6,22,.38)';
    let body = '', shadow = '';
    const strokeEl = (s, col, ex = '') => `<path d="${s.d}" fill="none" stroke="${col}" stroke-width="${s.w}" stroke-linecap="round" stroke-linejoin="round"${s.dash ? ` stroke-dasharray="${s.dash}"` : ''} ${ex}/>`;
    g.strokes.forEach(s => { if (!s.dash) shadow += strokeEl(s, sh); body += strokeEl(s, v.line); });
    let top = '';
    if (g.handles) g.handles.forEach(h => {
      top += `<path d="M${h[0]},${h[1]} L${h[2]},${h[3]}" stroke="${v.dot}" stroke-width="7" stroke-linecap="round"/>`;
      top += `<circle cx="${h[2]}" cy="${h[3]}" r="15" fill="${v.dot}" stroke="${v.bg}" stroke-width="5"/>`;
    });
    if (g.ball) {
      const [bx, by, br] = g.ball;
      shadow += `<circle cx="${bx}" cy="${by}" r="${br}" fill="${sh}"/>`;
      body += `<circle cx="${bx}" cy="${by}" r="${br}" fill="${v.line}"/>`;
      if (paper) [[-.45, -.45, .17], [.5, .3, .2], [.42, -.5, .11], [-.35, .55, .12]].forEach(k => body += `<circle cx="${bx + k[0] * br}" cy="${by + k[1] * br}" r="${k[2] * br}" fill="${C.moon2}" opacity="${v.line === C.moon ? .9 : .35}"/>`);
    }
    /* sorotan kertas: garis tipis lebih terang di dalam badan */
    let hi = '';
    if (paper) g.strokes.forEach(s => { hi += `<path d="${s.d}" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="${s.w * .34}" stroke-linecap="round" stroke-linejoin="round" transform="translate(-${s.w * .14} -${s.w * .16})"/>`; });
    const fc = g.face, fcSVG = face(fc[0], fc[1], fc[2], v, Object.assign({}, fc[3], o.face || {}));
    const filt = paper ? `<filter id="${id}r" filterUnits="userSpaceOnUse" x="-60" y="-60" width="520" height="520"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="${o.seed || 4}"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter><clipPath id="${id}c"><g filter="url(#${id}r)">${body}</g></clipPath>` : '';
    const vb = o.viewBox || '0 0 400 400';
    let out = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${vb}"${o.cls ? ` class="${o.cls}"` : ''}><defs>${filt}</defs>`;
    if (bg) out += bg === 'circle' ? `<circle cx="200" cy="200" r="200" fill="${v.bg}"/>` : `<rect width="400" height="400" fill="${v.bg}"/>`;
    const sx = paper ? 9 : 0, sy = paper ? 12 : 0, k = o.pad || .84;
    out += `<g transform="translate(${200 - 200 * k} ${200 - 200 * k}) scale(${k})">`;
    if (paper) out += `<g transform="translate(${sx} ${sy})" filter="url(#${id}r)">${shadow}</g><g filter="url(#${id}r)">${body}</g><g clip-path="url(#${id}c)">${hi}</g>${top}`;
    else out += `<g>${body}</g>${top}`;
    out += fcSVG + '</g></svg>';
    return out;
  }

  G.MF = { C, VARIANTS, SHAPES, logo, face };
})(typeof window !== 'undefined' ? window : globalThis);

/* Logo resmi tools (path dari Simple Icons, CC0) — wajib tampil setiap kali tool disebut */
(function (G) {
  const P = {"claudecode": "M21 10.5h3v3h-3v3h-1.5v3H18v-3h-1.5v3H15v-3H9v3H7.5v-3H6v3H4.5v-3H3v-3H0v-3h3v-6h18Zm-15 0h1.5v-3H6Zm10.5 0H18v-3h-1.5z", "elevenlabs": "M4.6035 0v24h4.9317V0zm9.8613 0v24h4.9317V0z", "claude": "m4.7144 15.9555 4.7174-2.6471.079-.2307-.079-.1275h-.2307l-.7893-.0486-2.6956-.0729-2.3375-.0971-2.2646-.1214-.5707-.1215-.5343-.7042.0546-.3522.4797-.3218.686.0608 1.5179.1032 2.2767.1578 1.6514.0972 2.4468.255h.3886l.0546-.1579-.1336-.0971-.1032-.0972L6.973 9.8356l-2.55-1.6879-1.3356-.9714-.7225-.4918-.3643-.4614-.1578-1.0078.6557-.7225.8803.0607.2246.0607.8925.686 1.9064 1.4754 2.4893 1.8336.3643.3035.1457-.1032.0182-.0728-.164-.2733-1.3539-2.4467-1.445-2.4893-.6435-1.032-.17-.6194c-.0607-.255-.1032-.4674-.1032-.7285L6.287.1335 6.6997 0l.9957.1336.419.3642.6192 1.4147 1.0018 2.2282 1.5543 3.0296.4553.8985.2429.8318.091.255h.1579v-.1457l.1275-1.706.2368-2.0947.2307-2.6957.0789-.7589.3764-.9107.7468-.4918.5828.2793.4797.686-.0668.4433-.2853 1.8517-.5586 2.9021-.3643 1.9429h.2125l.2429-.2429.9835-1.3053 1.6514-2.0643.7286-.8196.85-.9046.5464-.4311h1.0321l.759 1.1293-.34 1.1657-1.0625 1.3478-.8804 1.1414-1.2628 1.7-.7893 1.36.0729.1093.1882-.0183 2.8535-.607 1.5421-.2794 1.8396-.3157.8318.3886.091.3946-.3278.8075-1.967.4857-2.3072.4614-3.4364.8136-.0425.0304.0486.0607 1.5482.1457.6618.0364h1.621l3.0175.2247.7892.522.4736.6376-.079.4857-1.2142.6193-1.6393-.3886-3.825-.9107-1.3113-.3279h-.1822v.1093l1.0929 1.0686 2.0035 1.8092 2.5075 2.3314.1275.5768-.3218.4554-.34-.0486-2.2039-1.6575-.85-.7468-1.9246-1.621h-.1275v.17l.4432.6496 2.3436 3.5214.1214 1.0807-.17.3521-.6071.2125-.6679-.1214-1.3721-1.9246L14.38 17.959l-1.1414-1.9428-.1397.079-.674 7.2552-.3156.3703-.7286.2793-.6071-.4614-.3218-.7468.3218-1.4753.3886-1.9246.3157-1.53.2853-1.9004.17-.6314-.0121-.0425-.1397.0182-1.4328 1.9672-2.1796 2.9446-1.7243 1.8456-.4128.164-.7164-.3704.0667-.6618.4008-.5889 2.386-3.0357 1.4389-1.882.929-1.0868-.0062-.1579h-.0546l-6.3385 4.1164-1.1293.1457-.4857-.4554.0608-.7467.2307-.2429 1.9064-1.3114Z", "ae": "M8.54 10.73c-.1-.31-.19-.61-.29-.92s-.19-.6-.27-.89c-.08-.28-.15-.54-.22-.78h-.02c-.09.43-.2.86-.34 1.29-.15.48-.3.98-.46 1.48-.13.51-.29.98-.44 1.4h2.54c-.06-.21-.14-.46-.23-.72-.09-.27-.18-.56-.27-.86zm8.58-.29c-.55-.03-1.07.26-1.33.76-.12.23-.19.47-.22.72h2.109c.26 0 .45 0 .57-.01.08-.01.16-.03.23-.08v-.1c0-.13-.021-.25-.061-.37-.178-.56-.708-.94-1.298-.92zM19.75.3H4.25C1.9.3 0 2.2 0 4.55v14.9c0 2.35 1.9 4.25 4.25 4.25h15.5c2.35 0 4.25-1.9 4.25-4.25V4.55C24 2.2 22.1.3 19.75.3zm-7.04 16.511h-2.09c-.07.01-.14-.041-.16-.11l-.82-2.4H5.92l-.76 2.36c-.02.09-.1.15-.19.14H3.09c-.11 0-.14-.06-.11-.18L6.2 7.39c.03-.1.06-.19.1-.31.04-.21.06-.43.06-.65-.01-.05.03-.1.08-.11h2.59c.07 0 .12.03.13.08l3.65 10.25c.03.11.001.161-.1.161zm7.851-3.991c-.021.189-.031.33-.041.42-.01.07-.069.13-.14.13-.06 0-.17.01-.33.021-.159.02-.35.029-.579.029-.23 0-.471-.04-.73-.04h-3.17c.039.31.14.62.31.89.181.271.431.48.729.601.4.17.841.26 1.281.25.35-.011.699-.04 1.039-.11.311-.039.61-.119.891-.23.05-.039.08-.02.08.08v1.531c0 .039-.01.08-.021.119-.021.03-.04.051-.069.07-.32.14-.65.24-1 .3-.471.09-.94.13-1.42.12-.761 0-1.4-.12-1.92-.35-.49-.211-.921-.541-1.261-.95-.319-.39-.55-.83-.69-1.31-.14-.471-.209-.961-.209-1.461 0-.539.08-1.07.25-1.59.16-.5.41-.96.75-1.37.33-.4.739-.72 1.209-.95.471-.23 1.03-.31 1.67-.31.531-.01 1.06.09 1.55.31.41.18.77.45 1.05.8.26.34.47.72.601 1.14.129.4.189.81.189 1.22 0 .24-.01.45-.019.64z", "openai": "M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z", "anthropic": "M17.3041 3.541h-3.6718l6.696 16.918H24Zm-10.6082 0L0 20.459h3.7442l1.3693-3.5527h7.0052l1.3693 3.5528h3.7442L10.5363 3.5409Zm-.3712 10.2232 2.2914-5.9456 2.2914 5.9456Z"};
  function toolLogo(k, size) {
    const s = size;
    if (k === 'ae') return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" style="display:block;flex:none"><rect x="1.2" y="1.9" width="21.6" height="20.2" rx="3" fill="#9999FF"/><path d="${P.ae}" fill="#00005B"/></svg>`;
    if (k === 'claude') return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" style="display:block;flex:none"><path d="${P.claude}" fill="#D97757"/></svg>`;
    if (k === 'claudecode') return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" style="display:block;flex:none"><path d="${P.claudecode}" fill="#D97757"/></svg>`;
    if (k === 'capcut') return `<span style="display:flex;flex:none;width:${s}px;height:${s}px;border-radius:${s * .22}px;background:#fff;box-shadow:inset 0 0 0 ${Math.max(1, s * .03)}px rgba(0,0,0,.12);align-items:center;justify-content:center"><img src="data:image/${'svg'}+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiIHN0YW5kYWxvbmU9Im5vIj8+CjwhLS0gQ3JlYXRlZCB3aXRoIElua3NjYXBlIChodHRwOi8vd3d3Lmlua3NjYXBlLm9yZy8pIC0tPgoKPHN2ZwogICB2ZXJzaW9uPSIxLjEiCiAgIGlkPSJzdmcxIgogICB3aWR0aD0iMTgyIgogICBoZWlnaHQ9IjE4MiIKICAgdmlld0JveD0iLTQgMCAxOTAgMTgyIgogICBzb2RpcG9kaTpkb2NuYW1lPSJDYXBDdXRfbG9nby5zdmciCiAgIGlua3NjYXBlOnZlcnNpb249IjEuNC4zICgwZDE1Zjc1LCAyMDI1LTEyLTI1KSIKICAgeG1sbnM6aW5rc2NhcGU9Imh0dHA6Ly93d3cuaW5rc2NhcGUub3JnL25hbWVzcGFjZXMvaW5rc2NhcGUiCiAgIHhtbG5zOnNvZGlwb2RpPSJodHRwOi8vc29kaXBvZGkuc291cmNlZm9yZ2UubmV0L0RURC9zb2RpcG9kaS0wLmR0ZCIKICAgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiCiAgIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIKICAgeG1sbnM6c3ZnPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CiAgPGRlZnMKICAgICBpZD0iZGVmczEiIC8+CiAgPHNvZGlwb2RpOm5hbWVkdmlldwogICAgIGlkPSJuYW1lZHZpZXcxIgogICAgIHBhZ2Vjb2xvcj0iI2ZmZmZmZiIKICAgICBib3JkZXJjb2xvcj0iIzAwMDAwMCIKICAgICBib3JkZXJvcGFjaXR5PSIwLjI1IgogICAgIGlua3NjYXBlOnNob3dwYWdlc2hhZG93PSIyIgogICAgIGlua3NjYXBlOnBhZ2VvcGFjaXR5PSIwLjAiCiAgICAgaW5rc2NhcGU6cGFnZWNoZWNrZXJib2FyZD0iMCIKICAgICBpbmtzY2FwZTpkZXNrY29sb3I9IiNkMWQxZDEiCiAgICAgaW5rc2NhcGU6em9vbT0iMS44NSIKICAgICBpbmtzY2FwZTpjeD0iNDgwIgogICAgIGlua3NjYXBlOmN5PSI5MS4wODEwODEiCiAgICAgaW5rc2NhcGU6d2luZG93LXdpZHRoPSIxOTIwIgogICAgIGlua3NjYXBlOndpbmRvdy1oZWlnaHQ9IjEwMDkiCiAgICAgaW5rc2NhcGU6d2luZG93LXg9Ii04IgogICAgIGlua3NjYXBlOndpbmRvdy15PSItOCIKICAgICBpbmtzY2FwZTp3aW5kb3ctbWF4aW1pemVkPSIxIgogICAgIGlua3NjYXBlOmN1cnJlbnQtbGF5ZXI9ImcxIiAvPgogIDxnCiAgICAgaW5rc2NhcGU6Z3JvdXBtb2RlPSJsYXllciIKICAgICBpbmtzY2FwZTpsYWJlbD0iSW1hZ2UiCiAgICAgaWQ9ImcxIj4KICAgIDxpbWFnZQogICAgICAgd2lkdGg9Ijk2MCIKICAgICAgIGhlaWdodD0iMTgyIgogICAgICAgcHJlc2VydmVBc3BlY3RSYXRpbz0ibm9uZSIKICAgICAgIHhsaW5rOmhyZWY9ImRhdGE6aW1hZ2UvcG5nO2Jhc2U2NCxpVkJPUncwS0dnb0FBQUFOU1VoRVVnQUFBOEFBQUFDMkNBWUFBQUFXUmVUYUFBQUFCR2RCVFVFQUFMR1BDL3hoQlFBQUFDQmpTRkpOJiMxMDtBQUI2SmdBQWdJUUFBUG9BQUFDQTZBQUFkVEFBQU9wZ0FBQTZtQUFBRjNDY3VsRThBQUFBQm1KTFIwUUEvd0QvQVArZ3ZhZVRBQUFBJiMxMDtCM1JKVFVVSDZRd1ZBeFlLb2FOSTFnQUFWdlpKUkVGVWVOcnRuWGw0WEZYNXg3L3ZtVW5TQmJxa2MrOU5rN25URkZLMnNwZDlrMVZrJiMxMDtFMEVFQkFSbEJ4VVUvTEZEV1dWVlVWQkJSQVVFV1VTUUhXU1JIWUd5bHpXVWRHWVNjdStkTGdrMGJUSnp6L3Y3STJGdmFadk8zR1htJiMxMDsvVHlQejZPMW5YUHVlOTV6enZzOXkzc0lLMGhUVTVQaCsvWGJBcndGRWFZQ1dKY0k5UkNFWWNJTUQ0REhqRHhBTHl0Rkw2eThjdDNUJiMxMDs3ZTN0L1dJZFFSQUVRUkFFUVJDR0N3M25IMDJkT3JYZTgzcDJaOGFQaUdnWEFBa3hwVkJoVi8ySWlCOWd4cDlkTi9jZkFGek5IenRoJiMxMDtRcnA1enB4OHA3UzdJQWlDSUFpQ0lJUWtnSWVFNy9FQS9SOEFROHduaE9LMHhHOERkTGJqNUc2dE5pRnNXWmtkbVBrQ2dKNXczZXhKJiMxMDswdHFDSUFpQ0lBaUNVRDdVc2dmbTlyYzlyL2NOZ0M0UjhTdUVDVE90d1l5YlRkTit0cWtwTTdVNmhHOTZVOU5NUDh6TUR3UFlWRnBaJiMxMDtFQVJCRUFSQkVFSVF3TTNOemFNTXcvNEhNLzROWUlxWVRJZ1FtMnJOTDFwVzV2aTRma0JUVTJhcWFkcDNNTk96QU8wZ1RTb0lnaUFJJiMxMDtnaUFJbFNQNWRmL25oQW5wbG1LUjdpREN4bUlxSWFLTVlPYkxUZFBlZE5Tb3hLRWRIUjJMNGxEcDV1Ym1US21rVHRlYUQ0UGNvUmNFJiMxMDtRUkFFUVJDRVFGamlEckJwdHF5WFNPQWxFYjlDVFBoK1g1OS9SMnRyNjRnb1Z6S1ZtalRSTk8zZmwwcUo5d0E2VXNTdklBaUNJQWlDJiMxMDtJSVFzZ0MxcjBtUkEzUStRS1NZU1lzUzMrdnI4TzRCcGRWR3JXRHFkYnJTczlFVks2WFlBeHdMeVZKZ2dDSUlnQ0lJZ2hDNkFtNXViJiMxMDtVOHg4UDRDSlloNGhqaUxZc3R5cm8xSVp5N0pHRzBibTVJRUJlcCtaVGdZd1NwcElFQVJCRUFSQkVLSWhnS2xVVXJjQXZMcVlSb2dyJiMxMDt6UGlSWWFSL0dtWWQydHJhR2d3amN4eHovZnRFZkJHQWNkSXlnaUFJZ2lBSWdoQXVYMGlDWlZucHc1aHBlekdMRUhlSTZCTFRiSG5DJiMxMDtkVHRmRGJqb2hHSFlCL2YyTHBwT1JKT2tKUVJCRUFTaGRqQU1ZNldCZ1pGMUFEQnFWR0tNMW40Q0FKSkp2NmRVS2kxeUhHZUJXRWtRJiMxMDtJaUtBVXltN21SbVhpa21FS21FRW9LNERzQkdBVWhDYTJ6QXkzMVZLbjhlTU5RQ1NGaEErUVRVMk5yY2tFc2xKUkpnTWNDc3pKaEhCJiMxMDtJTUpZWmg0RDBGZ2lqR2ZHR0N3NU1Wb1B3UE1CbWsrRStjeVlEMkErTTNKS2NaYVpzcjZmbUQxeVpHbDJQcDlmS0dZWEJFRW9INm1VJiMxMDszWnhJMEZwYTZ6VUFzZ0JNQk5naUloTkFNd0FEUUFNQU5EUXdBTUQzUHdzL2lrVUZvQjZtYVFOQUw4Q0xBSm9Qd0FFb0M2Q0xHWGtpJiMxMDtuU05DMTZKRjZ0MmVudXc4c2J3Z1ZDQm8vK1MvbUtaOUhZQ0R4U1JDbFhHaTYrWitYY2tDVE5QZW1RZ1hNR05hR2J2bXBhNmJQVW1hJiMxMDtMMTQwTnJhTlNTVDYxMWVLTm1UbURRQnNDR0IxQUFFblptTVh3QnRFZUFQQTYwUjRqYms0VTNZZUJFRVFsc2EwT3RQczNvZ29zUWt6JiMxMDtwZ0s4Rm9DcENPY3FVeDdBVElCZVk4Wk1acnl4MGtwcVpseWVmQlNFU0F2Z1ZNcHVWZ29mUURMVEN0VkhiekxwcjlyVjFWVW85dzgzJiMxMDtOYVUzOFgxMUVSRnZWNEd1S1FJNEJvd2RteGxmWDQ4ZGlQUk9BRzBMWUFxaXUvMnZBYndQNEZraWVwb0lUM2QzWjk4RXdOS1NnaURVJiMxMDtLbTF0YlEwOVBmMmJLSVZ2TUdNYkFGc0FHQjNoS2c4QS9DS2duaUxDVTNWMSt1bDhQajlYV2xJUWxsTUFXNWI5UzJhY0t1WVFxcFJmJiMxMDt1Vzd1RitYNnNRa1RXdGRJSlBUNUFPOWRPYkVqQWppcVk2WnBUdG9jME44QzhFME1IckdQN1Z2T1JKZ0g4RFBNZUFMQUE2NmJmMDJhJiMxMDtXQkNFYW1kdzhaTDNWSXEreDh6YkF4Z1I0ODloQURNQlBNSE05NDRlblh4VWRvZ0ZZU254VDJ0cjY0aStQajhQWUlLWVE2aFMrdnI3JiMxMDtLYjJpZDJrYUcxdlNpVVJpT2hIL0VGOUtJQ2NDdUxwcGFzcE1aZVlEbWZGOUFLMVYvS21kekhRL2tiNi9WQnJ4OE55NTdiM1Mrb0lnJiMxMDtWS0hvM1JIVmUrcHhBWUQvRVBFOXpIWDN1TzRIanJTK0lId3B5azZsSnUybWxMNUhUQ0ZVdGFNVC9keHhzcGNQNTkrbTArbkdnUUYxJiMxMDtNc0EvQlRBeW9CcUxBQTRaMDV4c0FjV0RBVG9Rd0hvMWFJSWlnTWVZY2N2QUFOMGh5VmdFUVlnamhtRnZveFIrd293OVVYdFgvVFNBJiMxMDs1NW41eHZwNi9rZG5aK2NjOFFoQkFNZzA3VDhBT0VaTUlWUzVxNy9qdXRrMXNSejNIWnVibTBjVmk4bmppUGhrQko3OFFnUndXRFExJiMxMDtaZGJ5ZmZ5Y2lBOUN2SS9GbFpNQlpuNklDTGVVU2lQdWtwMWhRUkNpVERxZEhsa3M0Z0JtK2lscWN3RnpzZU00Z1BzQVhHY1lZKzZiJiMxMDtPWFBtZ0poRXFHVUIvSW9NRGtKTk9EdlJUbzZUZlhnWi9tclNORE9IQVh3V0JwODJDS08ySW9BRHhySXlPekR6aVFDK0JYbkg2dXRZJiMxMDtDUEEvbWRXZlBDLzdsSmhERUlUb2pPT1dDZFNkd0V5SFE2NzJmUjF6aU9nbTMvZXZMQlE2M3hWekNMVW9nRXVJY1JJWFFWZ09ibkxkJiMxMDszSUZmMXg4TUk3TVBFWjhQWUxXUXU2WUk0SUJvYW1yWnp2ZlZ4VVRZV0t5eDNMeEpSTmZVMWVuckpRdXBJQWhoa1VxbFZsWnExSWtBJiMxMDtud2hnSmJISU1xT0orSDVBL2NaeHNvK0lPWVJhRXNEeUJJWlFLOHh4M1p3RndQL3kvMkZabVIwQnZwQVpHMFdrYTRvQXJyand6YXpsJiMxMDsrL3BpSXRwZHJMSENMR0xtZFQwdi81NllRaENFb0pnNmRXcTk2MzUwTkpFK0hTQlRMTEpDdk1hTTM0NGQyM0JqZTN0N3Y1aERxR2FTJiMxMDtZZ0toaHBoZ1dTMGJPMDduYzUvOFFTcGxiNlFVTGh6S0NDblVBS25VcElsSzhUbGE4NkZFSktkZnlzT0lSSUxHaVJrRVFRZ0t3OGpzJiMxMDs2M205RnhGaHN0eGFLUXZyRXVIYTN0NkJPZ0JYaXprRUVjQ0NVQ1V3Sjc0RjRMbW1wdFpXclV1bkFqZ2NnQkxMMUFhbW1Ua1k0Q3NCJiMxMDtYbG1zVVY1OFh4S0dDWUlRaFBCdGJTTHlmdy93M21JTlFSQkVBQXZDMGlYdzNxWnBOMm50SHdwUW5kaWpObWh1YnM2VVNvbHJBUDZtJiMxMDtXS015RUpFSVlFRVFLaXgrN1I4cTVmK2FHZVBGR29JZ2lBQVdoR1ZqbmFIL0NEVVRNR1crNS90OE5TQUJVMlVGc093QUM0SlFHUWF2JiMxMDtydWcvQXRpVEpYT05JQWdpZ0FWQkVMNkthVTYyZ05MZkFQNldCRXlWUjJzUndJSWdsSi9CMXhuMHRRREdpRFVFUVNnSGN2ZFJFSVNxJiMxMDtvNm1wWlR1ZzlCSUczL1FWQW9CSU40Z1ZCRUVvSTBuTFNsOUV4TGVLK0JVRW9heURpNWhBRUlScTBtR21tWm11Tlo4SldlQUxXQUJqJiMxMDtwRmhCRUlSeTBOVFVaR2hkZHdjenRoUnJDSUlnQWxnUUJHRXh0TFcxTmZUMjl2OEY0QVBFR3NHak5XUUhXQkNFRmNZdzBsTzBwbnNBJiMxMDtyQ2JXRUFSQkJMQWdDTUppc0N6TDdPM3QvemVBemNRYTRTQlpvQVZCV0ZGU3FjdzBJbjRRd0FTeGhpQUlJb0FGUVJBV1EyTmpTNXBaJiMxMDtQUXBnaWxnalRBRXNTYkFFUVJnK3BwblpDY0R0QU9TZGRrRVFLb3Jja1JNRUliWk1uRGg1VWpLcEhoZnhHejZTQlZvUWhPRmlXZlorJiMxMDtBTjhEc0loZlFSQXFqdXdBQzRJUVcvSHIrOFhIQVpvazFnZ2YyUUVXQkdFNEdFWm1IMmIrdThTa2dpQUVoZXdBQzRJUU8xcGFXaVpvJiMxMDtYWHhBeEcra0VBRXNDTUp5WVZuMnQ0bjRKaEcvZ2xEZEdJYXhVcFRxVTRrQnB4ZkFIUUQzRC81UDBrVGM4NlcvdzFxcitWOVI0d3J6JiMxMDt2dnhuV21NK0FQNzhueEZoUHRHWC80eDdTaVhTWC93ejNhdVU4aXRwd0ZKSjk1ZEtxcS9za2VTSS9qcWdvYUxPd3N5a05ZMkxZa2RKJiMxMDtKSFNTbVE0R2NEaUFlaGs2aEU5SXA5TWpCd1p3RjBCcmlEV2lBek5KRm1oQkVKYVpWQ3I5RFdiY0NxQk9yQ0VJMVVsalk5dVlSS0wvJiMxMDtaSUEyQjdCOU5RdmdNUUIySWxLWEpoS2xQM1YxZGZWSjh5OC9QWU5MQm00TmZqb05Ib2RTNXdHOHVuaUM4R1gvR0JoUU53QzhoWmdpJiMxMDtZZzFETERzNGdpQXNvL2h0V1UwcCtoY2d6NmNKUW5VeXJjNHduS09JK3M4Q1lBRDhYSlJxVjZrajBNM00vSnRTS2RGaEdKbFRHaHZiJiMxMDt4b2dqQ0V2RE1OTGZNazM3UlNLK1ZjU3ZzSGdmeVp3TThIZkZFbEdFRTJJRFFSQ1dSa3RMeXdTbDFEMEFHc1VhZ2xCMWtHbW12MnVhJiMxMDs3a3dpdW1KUS9FYVBTcS9ZRzBSOFlWMWQvMG1tbWZsZGZiMytYVDZmbnl1K0lYd2UwOHhzQ2ZBdkFXd2oxZ0NZa1NQQ2Y4UVNYL0dUJiMxMDtuUUErdjRwYTJnWHdPcEY2azFubm1KVUxhSStaM0VTQ1BoMG5pWlJldUZEM2pCcVZHT1A3QStPVW92RmEwemhtakNPQ1RZUldabTRGJiMxMDtxQldBamRDT0U1SUlZRUVRbG9ZcUZ0V05xSjdNL1NVQXN3RzBBMmdud3ZzQXVyVG1IcVY0dmxMSkhxMC91Ukw0K1hsZXI2UVVUL0Q5JiMxMDtoRUhFS1FBVGlEQ1pHYXNDV0JWQWk3aUtFTTk0SHBjQ3ZIblU2eHJJa1RWbWpBZDQrc0NBT3NFME0zOGs2ditWNHppdXVFcHRZeGd0JiMxMDs2eXRGNXpQemJtSU5BTUJjQUJlT0hwMjRzcU9qWTVHWTQvTyswdG9FK0RjQmlLdklLZ0o0RnNERFJPcHBvdjdYdTd1N3ZlWDVnWjRlJiMxMDt6QnNLdEw2R2FYV20yYjBXYzJKOUlsNFA0UFVBMmdpRFYxTXFQYzZMQUJZRVlTbGplZVprZ0hlT2EvMlprVk1LendMMExPQS9sMHFOJiMxMDtlMm5tekprRDVTNG5uVTZQN085UHJLR1V2eUV6YlFoZ1F3RHJBUmdwWGlSRWpjRXJEZXBDZ1BlT1M1M0pORzBPb2R3K1pyN0c5L215JiMxMDt1WE03OCtJNnRUWUJwcWNBZEM0UjlvVmtJZ2VBUGlMK1hYOS84dUw1OHp2bWl6bStpbVdsNzJHbXVDMlV6QVZ3czlicVBxSyt4ejNQJiMxMDsremlrZWlSU3FVbnJKUks4TlROdkEvQldBSmtWbUU1dWQ5M3NQdUt0Z2lBc1FmeHVSY1NQSVY0Wm54bkE4OHgwSjNQcGprS2g2NTBRJiMxMDs2NUswckphTnRFNXNTOFRiQXRnU1FBV1NwZExScnB1OVdqeFdXSHBzWnBuTTlXY0JPQkpMUDMzMm5Pdm1Jck16SEpZQS9vUitBSDhqJiMxMDtVaGM3enV3UHhKV3FtOGJHbG5ReW1UZ0w0QjlCbmp3QWdCSkFmL1Y5ZmM2Y09mbE9NY2NTeGUvaHpIUk5YTnFVbVI4QTFIVmp4OWJmJiMxMDszZDdlM2gvQk9sSXFsZGxRS2Q0VndHNEFOa1o1RnFMdWROM2NYdUt4Z2lBc0psQWV6VnovR29CVjRsQmZJbjRiVUZmNVB0OVdLT1M2JiMxMDtJbHJOWkNxVjNsSXAyZ1BBbmdEYVJBQUxRZERjM0R6Szl4TS9aOFpKV1BZVFppS0FGeThFY0pQdkp5NmNNNmZqYlhHdHF1c29xVklwJiMxMDtjU3FBWXlGdmhRS0RLOHAzK0g3aWRQSDNyMmRvMGVSTmdGZU9lRlg3QUZ5bHRicXNVSmo5WWN3Q1UxUHIrdDJHVG1Uc2dHSGVJV2JHJiMxMDszWjZYKzdaNHJTQUlYeDFuMHI5bHB1TWlYczBTZ0x1STZBK09rMzBVWDNxQ00rbzBOV1hXOG4zc1NjVGZCN0NPQ0dDaEFpUU13ejZFJiMxMDtDT2RpK2UrcGl3RCtHalFSL3NuTUY3aHUvalh4czdpTGw3WXh5ZVRBQ1FCT2lJR0FDYWJERVI0SDlDbU8wL21jV0dOWmdpYjdGbWJzJiMxMDtHK0VxTGdEd1I2S0JTNnNocjBGTFM4dUVVb24yWnNaK0FHMkg1ZHNadnQ5MWM3dUsxd3FDOEhtR2pqNC9qdWhlZWZLSmNGMGk0Wi9UJiMxMDsxZFdWclFhYm0yWjZYVUFkeU16Zko0SXRBbGhZOFg2YzNvV0lMc2J3RjFkRUFDOERET0J1clhGZW9aQjdVZHd1WHFUVDZaRURBM1FzJiMxMDtnRk1BcE1RaUFJRFhtUGxVejh2Zko2WllWdkdiMlpHWm81b05tNW54bDBTaWVPcnlKck9LQzQyTnpYWXlxWDRFMEE4QlRGNkdmL0tRJiMxMDs2K1oyRnM4VkJPRnpKRXpUbm9IQkJFNFJqRFhwWDc2dnpxamkwMWpLTk8yZEFCd05ZQThzVXlKSkVjRENaNlJTa3paVXlyOEVvQjFXJiMxMDs4S2NpSllDamVnK1RBSHhiS2V4aG12YmR6SHE2NTNXK0ltNFlkYWJWV1piM280RUJQZ3VTd3YrVCtYVTJvTTUwM2V5TkFMVFlZOW1EJiMxMDtKcTM1ZDBTUnJOdTdTdkZSM2QzNS8xWnpBOHlkMjVVRGNDNkE4eTByczUzV2ZBUVI5c1lTajBqTE84Q0NJSHdSeThvY3hzeVJFNzlFJiMxMDttRUhFeDNaMzU1NnY4aWJRcnB0N0VNQ0RRMWVLamdENENBQVR4VHVGcjJQaXhNbVRmTjgvSDlBSEFGUjFDV3VqL2tFRTROdEU2aVhUJiMxMDt6UHpUc3V5MXhTV2o2VWVXWlgvZk5OMDNtZmxxRWI4QWdBSVJUaGd6WnNUcXJwdTlRY1R2OG1FWTlzRkVXRE5pMVNveTQ0SlJveExyJiMxMDtWYnY0L1hJQTVUalpSend2dDcvV2FBVndIZ0RucXdFbFNXSTdRUkErWmZ6NFZjWXk2L01pVnExRkFFNTBuTnltM2QzNTUydXBQZWJPJiMxMDs3Y3k3Ym5iNm1ERU5rNWx4R0RQZUVpOFZ2c3k0Y2EzalRETnppZStYM2diNElGVHBheTF4K1NnQytMdk1lTlV3N0g5TW1OQzZocmhvJiMxMDtOTENzek82bWFiL0VqSnRRdGd5RXNXWUJNeTRvbFJwV2RaemNieUthQlRqU3RMVzFOUkR4OUVnTlFNUnZhNDB0UEM5M1JpMi8wVndvJiMxMDs1THBjTjNlV1lZekpBSFF3Z0U5ek5jZzd3SUlnZko2NnVvR2ZWZWJKdFdIekxyUGUzSFZ6dndiZzEycTd0TGUzOTN0ZTdpK2VsNXRLJiMxMDtSTjhHOExSNHF6QjE2dFI2eTdKL1hsL3Z2dy93LzZIS2s5YkdUZFVySXV5ZlNQaHZtR2JtaHNIM1pJVXdTS1hTM3pETjlOUE1mRGVpJiMxMDtlYmNuYUlvWXpBSTh4Zk55Wjh5ZDI5NHJKaGtlUFQyTGpnQm9VblJxeERja0VucWE1Q1A0akprelp3NjRidllHMTgydHo4eTdBWGdTJiMxMDtJQkhBZ2lBQUdOeEZBdWhuRWFyU2c4VmkzU1p5bmU2TGs1dmpaTzkyM2R4V0FIWUdJTWs1YXhUTHN0ZjJ2TjYzbVBGckFJMjE4TTF4JiMxMDtQYktXQVBnZ0l0cmZzdXdiQUhXZXZDTWNsUEROVEZPS0x4Z2FMQVdBaWZCUDM5ZG5GQXFkNzRvNVZueE1JcUlUSTFJWERmQXBycHUvJiMxMDtWSnBseWY0L2xOanRQdE8wVnhWekNJSUFBUFgxK21jQXhrV2pOblNONjJhUHhlQXpSOEppY04zY1F3QWVNb3owcmtxcFJXS1JHcHZJJiMxMDttVmNEYUpWYSt1YW9ab0ZlWG9vQS96V1oxQmRVU3dyN3FERmhRdXNhaVVUcFBJQytpOEc3MlFMNFVhWG9sTzd1M0F0aWkvSmdXZmIrJiMxMDt6UGhIQktwU0F1alFvZnZiZ2dCZ1d0M1lzZDVLbzBlWFZ2YjlaTEpZTEJWOVAvbHhUMC8ySXdtc2hlYm01bEcrNzY4RU5LdzBGRjd4JiMxMDtva1U4Zi94NHRiRFdyazAwTnplUEtwVVNPVVJnSjRtSXJuQ2M3UEdJMlp1K2doQWtwcG5lQzZCL1ZiZ1l5UUpkQWVvQU9ySlVTdnpRJiMxMDtOTzFyZko4dm5ETW4zeWt1dmVKTW5EaDVrdGFsNmN6K3dYTEU4VlBoK3pKQXA3cHUva0d4UmRtSnd1NnZ6MHdIZUY3Mk5tbU8yaE14JiMxMDt4V0ppSXlKc0FtQlZBS3NNL1djUzROWUJRS21VQU1CSUpoTklKaG1tYVFQQUFJRFpBRG9BL29CWnpWSUtNNHJGK3VmbE9rVDFZRm5XJiMxMDthSzBiTmxDS045YWExaUxTa3dHYURNQXVsVkEzK01MTUp6cUwwZEFBOVBYNU1FMTdMb0F1SXNvQytuV0FYbEZLdmZyaGg3UGZya1poJiMxMDs1dnZxUUVUakdPWGZSUHdLd3JKQU5kZEhxbVVIK01zc0dzeEduTHpJOHpxNnhiR1hIOU9jYkJFVlQyT21vd0EwaUVVQWdONGg0dW1PJiMxMDtrN3RWSnRUeTA5U1Uza1JyK2wvWXF4dEVkTFRqWlA4a0xWSVRKRktwOUZaSzBaN00ySW9JNjJPSnp6d05DdzNnTFdaNmxramZSMVI4JiMxMDt5SEdjQldMMmVEQjE2dFQ2T1hQbWI4bE1PelBqbXdDdEM1UXoyUnU3Z0hvSTBBOG1rL3FCcnE2dVFuWEVEL1pyQU5ZSnVScFBHTWFZJiMxMDtuV2JPbkRrZ25oeC94bzdOalAva3Z4dEdmWjhrR0MwdmxtVi9teG4vcm5BeGtkb0JybFlCL0FsOUFQNmdWUEdTN3U1dVQxeDg2WXdiJiMxMDsxenF1cnM3L0JSR09CN0NTV0FRQWtDWGljeDBuZngza3FHTUZnNmIwMVFBZEdlcUFTSHlSNCtSUGxkYW9icHFhMHR0cVRmc0R2RmZBJiMxMDtXV29YTXZNakFQMUxxWUZiUlF4SGtvUmxaYlpqNW9NQTdBVmdURURsRGdDNGp3aC9jeHp6UG1CR01ZN0dNd3g3YXlJOEVYSTEydXZxJiMxMDs5R2FkbloxenhKMERuOGRQSXFKOVAvOW5XbU1VMFZjMlVvam9xM2ZFbVRFU1M4OCtmS3pyNXY0WS9iN1Eya1RrTC9jMXFpRzdMTk5WJiMxMDtRNjN4bnVmbHZyL2lBaml6QnpQZlZUdWV5bzlXKzd1Tm93RDhRdXU2b3czRHZyeFVxcnRzM3J4WlBUSkVMYzc1cmRGYU4veVV5UDgvJiMxMDsxRWdHdUdYb0lDNlIrdVhLSzlkZkphdU5sZmMvWnRvLzVHcmM3emo1TTZRMXFwUFcxdFlSQ3hiNEJ4RGhaMXAvc2pzVmVEcURrVVMwJiMxMDtPNERkbWVzdk4wMzc3MFI4bGVQa1g1Y1dDbjBNTXBucmpnSG9TR1p1RHFFSzlRQyt3NHp2bUtickFKbXJnTVFmWGZjREoyYW1QQ1RjJiMxMDs0dWtqclV1N2QzWjJpZmdOeC82VG1ESHRTNEp1OFJIV01MZmZtRGtXMS9HVTBxT1lzZVB5Zjk5eWllVnluVmlxdVZPTnlScjV6cFdJJiMxMDtjRVpkWGZGWTAweGZWRitQSy9QNS9FSVpxQWJmWFAzb280R2ptZmxVSXJiRUlnQ0ErVVM0VE92KzM3cXU5N0hqaUVFcXZ0VEFEWHNEJiMxMDtQQ2JFS25RclZUd0VOZncyWkRXUGNiMjlpNDd2Nnl1ZFNCU3BOMG5IQURpV21ZNDFqTXhqQUUvM3ZOeVR5L1pQcDlXWnBudGZ4VU5aJiMxMDtvdHZLZFIzQU1Pd2ZFdUhBQ284a2YzRGQvQjNMOHk5U3FaYlZFZ2wxQ2pNT1FIU3UrMWdBVHdkS3A1aW0vUmV0MVhtRnd1d1BvOTdYJiMxMDtCcE5mNFh2aHppVjhhcUhROVk2TWZPRXA0TW9MU3hVTDdjTE1GQmQ3YTYwMVVXM2x0MDNXV01kc0JPaVNnUUVjYjVxWjgxelgrRXRjJiMxMDtqeG10T05QcUxNdjVZVTlQLzVsRXNHWE1CZ0FzSU9JckZpMVNsL1QwWk9lSk9RS2RLdllKczNTdDFlR3VLOWNrcWczRHlPelQyOXQvJiMxMDt5VkNpb3VoR2pNVGJBZGpPTk8ySGlQZ3N4OGt2NVM3OGpDSmdid2xnWkdVRE9MeGN2bS9FS3NEeTc0WXNaeW0zTDNNdzBOaVNUaVFTJiMxMDswNG40aDh5UmpZVWFBQnlqbEQ3RU1Pekw2K3I4QzdxNnV2cWk2c2Urbi9nMmdqc3l2amllOUx6b0g0MFZBYnpDd2pJdUFsakZTRlRXJiMxMDszQTZ3cXRFTzJnTHdWYWJwdm1sWjl2ZHJ6QTdLTkRNL01FMzNMV2I2azRoZkFNQUFFVjNCbkdoem5QeXBJbjZESlpWS3JRemdteUZXJiMxMDs0YTVDWWZhOTBoTFZnMm5hcTVxbS9UZ1Izd1pnY295cS9rMW1lczQwMDljM056ZW5sdkozNVlqblZ3WDdVcStxdExhMmpqRE56RG5KJiMxMDtwSHFQaUE5SFBEWUNSaEhodEZJcE1kTXcwcnRHdUo1N2hWajJRcTMxNFJoTVBDZUUxd3RWNWZzNXhVUUE2eUMwUmJrVXRnamdHcU9OJiMxMDtHVGVacHYxU0tqVnB0eXIvVmpLTXpENm1hYjhPOFBVWWZPS2oxdkdKOE5kRUlybWE0MlNQazR6aDRaQklqTndOUzA5NlVTbUtXdXYvJiMxMDtrMWFvSGd3amN3aEFMd1BZSnNiRDlROUtwY1JicHBrNVdBVHdjZ1EwQ2wvNzNxNXAyanYzOWZtdkEzeFdpR1BPaXRCS1JQY2FodjNuJiMxMDs1dWJtVVZHcTJOU3BVK3VaOGEwUXEzQmhvZEQ1cnZTQzBIdGhBRWVnNDNFSG1MaytOdHUvUkZSekMwZEtPaXNBWUQybDlEMm1hVDlsJiMxMDtHUGJXMWZaeHFkU2szVXd6UFdOb04yUXRhVzR3RVc3ei9jVGFqcE03OU1NUFA1Z3RKZ2x6a3NBdUlaYjlld21hcW9PeFl6UGpEY08rJiMxMDttWWovQnZESzFUQjBBM3lkWmFYdlNhZlRqVi8xWFpvcnJmNWxtL0JpZDRBdHl4cHRtcGsvQVhnQVFGdmN2NU1JaHhXTGlSZWJtakpUJiMxMDtvMUlueit2ZER1RWRmNTZyOWNMTHBRZEVZajZYSTlCRDFOWEZhUWVZYW5JSCtIN3BzcCt5SlJHZU1FMzdQc05vV1QvdUgyTlprN1kzJiMxMDt6ZlRUU3VsN0FOcEFtaGNBY0wvV2FpUEh5ZTA3WjA3SDIyS09TTEJqR0lVU1lWNURBNThuNW84L1RVMlpxUTBOL0FJUjlxdStnSkoyJiMxMDtHeGlnRjFPcHpKY3lxMnJaQWY1cThQMlZIZUJVYXRLR3pBMHpBRDZpbXI2VkNHdHF6YzlFNkVqMHppSGE0amVGUXVFajZRR1I2SVVCJiMxMDs3SHFxdUd6ZXhTWUpGbEVOSG9GMjNkeXVBRzNGalA5S3gvMlVYWWpVUzRaaDMyd1k2U2x4cTd4cHRteHVtdWxIbVBVakFHMGh6UWtBJiMxMDtlSktadG5iZDNLNkZ3dXlYeEJ5UkVTNXJBUWpqeVJFdzQ5cDhQaSs3YURISE1OSzdhczNQb0xxdmRVeFdpcDh5RFB2UXo0VXNJb0MvJiMxMDtFaGFyL2kvT2habURsZExQQUx4NmxYN3lHQ0s2eXpUdFl5SlFsMitFSkg3bkZZc052eFB2ajBvZkRPUmthU3pFV2tCM2dNdlZrMnJ6JiMxMDtDTFRyWnAvMnZOeDJSTFFUZ09la0N3K05xNFQ5aU9oTjA4ejhxYkd4SlIzOVFIRFNCcGFWdmdkUXp3QzB2VFFoQU9BbFp0N1ZkWFBiJiMxMDtlRjcyS1RGSHRQQjlIWmFmYWlLU2JLRXh4N0xzL1lqb1RvU2JlVFlvUmhEaFdzUEluRElVK012aXpaYzd0ZjQwQ1ZiQ05PMUxBYjRPJiMxMDswWG5hcUZJa0FQemVOTzBUd3FyQTJMR1o4UURXRDBkazBCVno1N2IzaXZkSFJmUUZzZXVwWXlLQWcwZ0lWcTRkNEZKdEo4RnluT3pEJiMxMDtycHZibklqMkFPZ1Y2Y29BZ0NUQVJ5U1Q2bDNUdEM5cmFXbVpFTFVLTmpWbDFqTE45RzFFZWdZejdTWk5CaER4Mjh5MHIrdm1Odks4JiMxMDt2Qnp6ajJ3N1laTnd5cVVISENjN1Mxb2d2aGhHNWhCbTNBaWdyc2JHdGdzdEszMGhzeVRCK29vU1RIRC8xS2xUNjAzVHZnM0FMMnJKJiMxMDtMUUQ4eWpUdEU4TW9mTVFJYklsd2Nzb3dFYTRUejQrY0wxYTgzV1V4WUVqRUtaWTd3T1VRd0o4VHd2ZTRiblpEWnZvZWdEZWxQd01ZJiMxMDtmRy94eEdKUnpUTE45Rm1HWWF3VWRvVUduL3BJWDY4MXZ3YlFQZ0VOUEZFZmNtWXo0MGVPazEvYjg3SzNvUVpUdThkc0NBcEZBUHMrJiMxMDsvVUZzSDE5TU03MFhFVitMd2QydjJodmxtRTRCY0xSNHdsZjFrT2YxL2h2aFBzY1RKcGN1SlhONGhmeFJieGpTOXo0akM1bTFLSUFwJiMxMDtKZ0k0R1pzajBMNHZXYUMvMEhhZWwvMm42K2JXQmVoZ0FPOUx2d1lBakFIb0hLSVJzeXdyYzN4Ylcxdmd4NnNhRzV0dDAweGZEZUF0JiMxMDtnSDVRcTBIZ2wzQ1krVGpER0x1YTUrWCtCc0FYazBTYndXTnp2Rm9JUmM4dEZHWS9JQzBRVDFLcDlEY0F1a25HdmZobk15NDNXcXZyJiMxMDtnVkNmNG9tQStPQS9XMVltNE1TQ29TWFovTHQ0ZmVSY3NPS2lMejRKbXppQWpOaEtOcjRxSUlBL1hSaHczZXdOcm11dVNjUkhNaU1uJiMxMDtaZ01BR014OGVXOXYvN3VHWWY4b2lHRE1OQ2RiaHBHK1BKbE12QWZRa2FpeG8zOUxZRDRSVGljYVdOWHo4bGZNbkRselFFd1NEK3JyJiMxMDtlUjJFY0dxQkdROUJGa2hpU1ZOVGE2dFM5Qy9FOHcxWG9mSzllM1d4QWVxWStlYW1wdGJXQU8wZWhnQWVxSy9uVzZXNW82ZUFnM0M0JiMxMDtPQmdpbWVUWTdBQXpjODBKNmVWb25CbEZ4OGxmTTNac3d4Um1PaDVBdC9SekFFQ0dDSCt4clBRYnBwbitiaVU2ZnpxZGJyU3M5SVZBJiMxMDs2WDBpT2g3Vm45UmpXZWdqNG92Nisya1Z4OG45MG5HY0JXS1NtQTAraXRZSVpYWW1ranZoTWFTMXRYV0Uxdjd0QUJyRkdvTHd0VXpRJiMxMDsycjg5aUJOcWc5ZkJLQlBDTno0dldmd2pLYVZFQUFkcWkvS1VrVXhDQlBEU2FHOXY3L2U4N08rU1NYOVZnRThHSkJFSEFERFRHZ0Q5JiMxMDswN0xzNTAzVC9tWTVmck94c1cyTWFhYW5Ed3pRcktFN1g2UEYwaGdBOEh1dFZadmo1RS90NmNuT0U1UEV0Yzl3R0FKWUE0a0h4ZnJ4JiMxMDtvNi9QL3cyQURjVVNnckJNYk5qYk94REFPK2YxYlFqaEpBOFJucFFtamlRQkhQdmxVaHdNVVNvRmNxKzJUUGFXSGVCbHBxdXJxODkxJiMxMDs4NWVVU2cyckFIdzJnQjdwOXdBek5nTHdvR0ZrSHJXc2xzMkc4eHZOemMyalRETjlVakxaUHd1Z3N3R01GY3RDQTN3RGtWckRkWE0vJiMxMDtLUlJtZnlnbWlma3NTUlRHY2NYWFhmY0RSNndmTHd3anZRdUFvOFFTZ3JCY0VjbUpobUZ2VTlreUVsTkNDUWcwaXdDT1pnd2N3TEZmJiMxMDtpc1VWSmlMbHg2ZmRraUtBbDVlNWM5dDdYVGQvVG4wOXIwTEVGd0dRbzZnQWlIZzdadldzYWRwM1dwYTk5ckw4bTdhMnRnYkRTUCswJiMxMDtWRXEwQTNReGdBbGlTVENBTzVXaWRWMDNmN0RqelA1QVRGSXRFeVdIY1d6dVZiRjh2Qmc3TmpPZWlQNE15WEl2Q01zZDR4SFJueXA4JiMxMDtGSHFWRUw3TDkvMFJUMHZ6UnREaFZPWEhhU0tLeFE0d2tSK0VBSlo1Y1pna3kvVkRRM2N4VGpYTnlaY3pGMDhsb3FNZ2lVb0FZRTltJiMxMDs3R0dhNlJ1SkV0T1hJT0NTbHBYK1lXOXYvNWxFb2R5bGlhcEVlb1FJcHp0Ty9uOWlpNnFrT1FTZm1pbG1qeGNORFh4ZU9MNnlYTXdCJiMxMDtNSk1JRGdBd293aWdCS0FWNEVrQXBTRlpxK05JUDRBY3dDNUFMalA2aVRBQ2c5ZVJEQUJUQUl5SytEeTYra2NmOWY4Q3dBVVYrdjJtJiMxMDtFRDdxN2JsejIzdkZQYU9wK3lwZGdOYnhPQUt0bFBLMTVwall1L2FPUUNmTC9ZTkR4d3QvMXRqWWNsa3lxYzRBY0Nna1c3RUM2QWZNJiMxMDtlai9UdEs5aFRwenZlUjNkQUpScHByOFAwTm5NOHFURjUzaWVpRTV6bk53allvb3FWYjdOemFOS3BlQ1RHV21kRUFFY0kweXpaVDFFJiMxMDs4NzNiTGdCM0FMaExxZUxMM2QzZDN0Zi85V2wxbHRVOURWQTdhRTA3RVBHV0FPcWxoU05IaVlnZVl0Yi9CZmdwd3hnM1l5a3ZDeWpEJiMxMDtTSzlDaFBVQTJnbkFIb2pnWWcwelRwc3dJZjIzT1hQeW5XV1B2Z2xXQ044amIvOUdsTUZzd3BYVlVrVHhlTVdoV0ZSK0loR2JVOUFpJiMxMDtnTXZGM0xtZGVRQkhXMWJtRW1hZUR1QkF5QXA0UFlBZkUvay90S3pNWDVoNU93QnJRL2lFbVFET2NOM2N2eEdiTEgvQ2NQRDlPZ3NJJiMxMDsvdDMxWkpKRUFNY0srbldFNW8wQ0VXNW1wcHRkTi9zc2xzdUJaeFFkQjg4QmVBN0FCVTFOVFliV3lSOE5QV2UzcXJSejZIeEFoRC83JiMxMDt2dnJyNS9OTHVPNVM5YUwydkh3N2dIWUF0d000cHFuSjNraHJIQXJnWUVSbmQzaFVJb0d6VUpGNzlHd0ZIVHNyeFhJVktycGpkZ0R2JiMxMDtBTWRsQjdoVUNxQnZsS1VBNWtBNmNSY3ovU3dLYmNQTWJyTFNoVGhPZGhhQVF5Wk1hTDB3bWZUUFljWStBRlNOanhDam1mbW5NbEIrJiMxMDtGbndBZExiclp2K09NRlNSRU1MZzQ2OGN4aFBBM2QwZFdiRitQR2hxU20rck5XMGZnYXE4VDhRWHJyenlpTCszdDdmM2wrTUhoM2FNJiMxMDtMd0Z3bVdYWmV3QjgwZUJMQWtMQVBBZndKYTZiLzNlWjVoN3U3czY5QU9DRmxwYVdNMG9sZFJRelRrQWs4bm5Rb1lhUnZzeno4dStWJiMxMDsrWWZIaHlBdFJBQkhXQUZYdWdDdDQ1RUVTNm1Fenh5WGtEYVFJOUNMUEM5N1cyVGFKNmlDNXN6cGVOdHhjdnNCZWtObTNDMWpoQUNnJiMxMDtteGsvTVl3eGE3aHU5bm9SdjdXRVdqbUVRajhTSDRzUFd0TzVJVmRoZ0Jubmp4cVZXTnR4OHRlV1MveCsrVE1kSi9kdng4bXZBK0RIJiMxMDtBQXJTOGdHRWVvd2NNKzNudXJrdFhEZC9SeVhHaGM3T3pqbU9rL3RsWFoxZUhjRFZFUmg3a2tUNFJRWEc4bEhCdHg5M2lCZlhyZ0NPJiMxMDtTeEtzUktJWXB5UllBVHhmRmEzcnNJSHZ4THB1NTZ1ZWwvdTJVdGlFaU8rVnNhSUdSMGZDUEdZNk5abjBWL1c4M08rWGNzZEtxTW9BJiMxMDtWSThKb1ZoSm1oSVRocDZRMnpyRUtqeXZGRzNnZWJrek96bzZGZ1ZRWHNsMWMzOWdUcXdENEQvaUFSV2RnZjVlS3RXdDQzblpXeEhBJiMxMDtWWnZPenM0NXJwczdXbXRzQ3RBN0lYLzd3YVk1dWF4M2RwazVjQUdzTmM4VFA2NWxBYXhqc1FQYzM2OWlJNEFINzI1WFBQYXZiUUg4JiMxMDtDZDNkdVJjY0o3KzdVcndwRWQwblkwWk5zSUFadit6dlQ2emllZG1MdXJxNitzUWt0WWxTRkVZQ0lIbXJQQ1l3cStOQ2pOOXVyNi9uJiMxMDtiYnU3czI4R1hiTG5kWFM3YnU1YkFKOEVvQ2llVU41RkJtWSt6bld6UDVnM2IxYmdZMEdoa0h0UjY3Nk5tWEZMaURZWUFSVExtbFNPJiMxMDtDQ09Ebno5WUZzMGpPM1pYWGxkb3JXSnlCempwaTBkOEFSSEFYeFRDK2VjZEo3dWJDT0dxcGdqZzk4eUpOcy9MblQ1L2ZzZDhNVW5OJiMxMDtUNUloWkJ3azJRR09BYW5VcElrQTlnbXArRis3Ym5iZmZENi9NRVFUYU5mTlg2cTEyZ3ZBUXZHSXN1QVQ0UWVlbDc4aXpFb1VDb1dQJiMxMDtQQyszUDREL1EyaUpIdWxRbERleFhPRGZvWFZDQkhCMFovY2dkb0JqY2dSNmtSOGpld2NSazRrQS9qb2hUTVNiQWJoZkJwRXEwVG1NJiMxMDtXNWg1TGRmTi9XVG82U2RCUUJodnpoR3hQRHNUQTVUU0I0WXhVUkxoU3RmTm5ZaUkzQk12RkdiZnk0eWRJU2NYeWpFUEhlazR1WnVqJiMxMDtVaUhYelYyR3dUdmZZWWpnakdHa2R5cm40a0lJWTRTY2pvanMrQjNJSGVCWTdLd21rMEhzQUZPY0JIQ2tjckJFTGh1ejQrVC81N3E1JiMxMDtYVVVJeHo3bWVFUnJiT0o1dWYySG5va1FoSkNqWUZwSnJCQUxEZzZoekFjY0ovZnpxQm5DODNKUEV2SE9rSjNnRlFrUFQvUzgzRitpJiMxMDtWaS9YemYyUmlJOEtRd1FUNFlCNEMyQWxSMHVqSzRFckxxUjhQeDVIb0Jjc3FJK05uekluZ2hEQWtXcTN5RDVIOUprUTFwc0RlRUFHJiMxMDtsZGgwbzVjQjdPeTYrUjBMaGR5TFlnOWhDU0ZZQ1BlL1dRUnd4TEdzOURvQTFnbllGOThwbFJyMmk5cmsvUG01a0prT2hyeU5Qb3lnJiMxMDtEbmM3VHU0M0VZNXpyZ0hvMGhERzMyKzN0YlUxbE9uSEZnVmRlOS9uQ2VMZFVlMXpITUE3d0g0c2hHVjkvWUpTNWUxZG5wM2JSSUpGJiMxMDtBRWR2Z3VoOHpuVnp1d3dKNFFkbGVJa3NzNGo0UU5mTmIrUzZ1WWZFSE1KU3ByQ1BReWgwWmJGNzVQMWlqNEFMMU13NGZPN2M5a2pmJiMxMDtEL2U4N0QrSmNLYjR4L0taalNoNVJOUXI2YnJaMHdBOEhIQ3hZM3Q2RnUxUXBoQThoTDVEbHJoM0RjOFNSTEY0empDUlNNaWlwUWpnJiMxMDtzZ25oYndGNkN4SEMwUW95bVBrNHd4aXpwdVBrYjRLOHN5b3NtKzc0S0lSQ1Y1bzZkYXJjQTQ0d3pBaGFBRi9qZWRtbjRqRUg1aTRFJiMxMDs4SlI0eVRKNzB6R3UrNEVUZzRyNnlhVC9mUUJld0NKaXUvTDBXUXJoampxYjR0L1IxYWNpZ0ljNnR1OEg4YlFReDZYZFJBQ3ZJSzdiJiMxMDsrZXpuaExEc05JYkh4d0NkcS9YQ1ZUMHZmNFc4NVNzc0Q0bEVYUmlKZmRTY09SOU5FZXRIazdGak0rTUJiQkpna1lXQmdjUXBNVEtSJiMxMDsxbG9mQnJrUHZDejh6M1h6dDhlbHNsMWRYUVZtbkJ5c0FNYTJaZnFkd01keUloSUJYTnZJem1yNVRScUVBSTVVOGpvVjE2WWFFc0k3JiMxMDtBMnBMRWNLQlVnTDRUOHlKS2E2Ym5WNG9GRDRTa3dqTHkralJpZTR3SmpIZng1cGkvV2d5WWdTMkNuWk80aXZqOWlSYm9kRDVMak9kJiMxMDtKOTZ5VktiSHJjS2VsL3NiUU04RzV2Mk1EUm9iMjhhVVE3K0hFS3kzaVl2WExrUitMSGFBdGRZVVNFK09ENHVpVkJrVjk0N2d1ck9mJiMxMDsrWndRL284TURaVWNkUGhlcFdnOTE4MGZKVThhQ1N0Q2UzdDdQNEE1SWZpd0NPQ0l3b3l0QXl5dUw1blV2NCtqblpUcS94MENQaTRiJiMxMDtNMDk2eG5WekQ4YXlDekFIdVF1Y1NDUVdiYlhpWXlyeUlVUWowOFRQb3hzcUJsQ0U3QUNYM3haQkhOZnVGd0ZjT1NIOFRZQzJFaUZjJiMxMDs5bm41WlNLMWcrUGtkKy91enI0cDloREt4SWNobENrQ09LclRPSEdReDUrdjYrcnFLc1RSVG83akxDREM1ZUl4U3d4cnJvNXJ6VDB2JiMxMDs5eVJBcndUWDU5UzJLNjdhS1FRQnpGUEt0SHN0eEpCU0tSNUhvSmtET1ZZY0h5WEJJb0FyTElTelQzOU9DRDhzTHJkQ3pwb0Q2QkRYJiMxMDt6Vy9rT0xNZkZZc0laZWFERUx4NkN6RjdaRmszUUxsOVk1d05OVEJROTNzQXZlSXlYMkZScVZSL1o3em5YYjRpd05MV0swTjlPOEtJJiMxMDtYWlZhdElHNGUyMFNseVJZV284TFFnQ1haVEdnWE04cExhVVVFY0FCQ3VHZG1HbHJnQitSSVdPNTZHV20weG9hZUhYWHpWNFB5ZXdzJiMxMDtWR1lhZXllRU1pZE5tTkM2aHRnK1dqUTJOdHZNR0I5UWNSKzZidmJaT050cjNyeFpQUURkTFo3ekZlNkwrcE5XUzZPdXpyOFp3ZDJWJiMxMDtXK0c3dElsRThhMVFnbGVGVGNYZG96bXhWMXhHQmZEV2NJd28wMjU0RUx2VkpBSTRTRHd2KzVUcjVuY1VJYnhNRkFIOFFhbGltK2RsJiMxMDtMOHpuODVKdFZLamNVRWo2blRES1ZVcC9VNndmdGFBL3VYcUF4ZjBiVmJHb3AyOFh6L2xLRUhkSDNMK2dxNnVyRCtCbkFpcHUwb28rJiMxMDtEZGZkM2UwQkNPTTZ3WjdpNzdWSklxR1NzUmlOV01zUjZDOGlBamdzSWN5TVl3QzhKajY0K0tCUWEzOGQxODM5ZUdoQ0U0UUtUdzZKJiMxMDtzSFlPZGhiclIwN010UWJvZVZWeE5TYVoxQThDV0NDKzgva3hCYzlWeDNlb29IdzA0VGp6SnBmaGQwSVl5Mm16Q1JQU0xlTDF0ZGpQJiMxMDtPU0ZXK013YzVlcFFBWXpQSW9DRHhySXMwelR0SzRsb0pnSzlaeFl2TXltVnpJZ1poTURDRjFyMEtnQS9oTWx6VzBtZ0VqSDVxNmsxJiMxMDtPTDlUTDFlRHpRWjNDakZEdk9kVDVuaGUvdjNxR0J2eFJIQ2wxYTN3TVdqbVVQeFFLWVc5eE8yajU3NEJ6T0d5QXh6RGRwTXMwTUVLJiMxMDszOUdtYVovSjNOQU80TWNBNm1Sc1dpS2JBZnlRYWRwUE5EV2x0eFZ6Q0pYR2Nad0ZDR1huQUtPU3lmNkRwQVVpUlZOQTVmUTRUdmFEJiMxMDtLckxiRytJNm4vSWlnS3A0SHNYM2RVZHdZdHRmNFIxZ3BmQy9VQUpZUmZ1STI5Y2VTbEZTclBDWnpvNVJWZVVkNEFCSVdsYm1TT2I2JiMxMDs5d0NjQy9ESzBrZVdtYTIxcHNkTU0vMklhV2EyRkhNSWxRMis4RUpJUlI4dDFvK1VIelFHVk5UcjFTS1NSQUIvMllmbzNXcjVsamx6JiMxMDs4dDBBU2dHRmdXV0lqK2o1VU1KcHhqYVdaYTh0M2w5amlrOTJnTXN1Z0psVkFEdkFTbmFBSzRsbDJYc2FodjBhTTE4TllLSU1GY04yJiMxMDsxZTBCZnNvMDdRZWFtdEtiaUQyRUNvM2R6NFJVOERxR2tkbEs3RjliQXBnb2xMZW5LL2xGN2VJOW40NGxiaFY5ak04Y2xLL3k2Qlg5JiMxMDtCY2ZKemtJNDc3b1RNNThrdmgrcGZoakFFV2dsZDRCamlOWTZVc2tucTBZQVcxYkxacVpwUDhHTU80bXdwcmhhMmRoWmEvcWZZZGgzJiMxMDtHY1lrZVhkUEtQY1FGT0w3MHZ4anNYOVVKa2FNQ3FURkdYT3FLdFRrYUIwcEMza3h3SzJxcjZGZzhpTVFsYXZ2aFpWY2p2YWZPSEh5JiMxMDtKUEgvR3VycHBCdmlVTS9SbzB0QkNQWFlKTUdLWFBRWjl3OHdqUFFVMDB6ZnhxeWVBYkMxREEwVm15VDNJTkl6VE5PKzNiTFM2NGhGJiMxMDtoSEl3dEhNd0t5U2YzamVWbXJTaHRFSVV4aGNLSkQ5RHRRbGdwWGhBdk9lVHR0V0ZLdnVrMFFGWnJremxxTEN5cTllVlNzV2ZTdytJJiMxMDt6R2dld01LTkdoMEhTL1QzcXdDRU9zVklBRk9rcmgvRlZnQi9NYk16N1lNYVhMMElZMlFEc0RjenZXSVk5czBUSjA2U25YYWhIRzRWJiMxMDsxdnZjaWtqL1N1d2ZDZmtTaUFCV0NsVzFZNnAxUWdSd29BRmNvSXdLcGhnMXFqeSt5QThqcFB2MVJIU2taVTJhTEYwZ0VnUWdnRGtXJiMxMDtBbGdwakl6VGRGSnJqaG83QVd3WXhrcW1tVDVMTWp1SDZ6ZEUyTS8zOWV1bW1ibkJNTkpUeENUQzhJTVgzQlZpMmR1YXB2MGRhWVhRJiMxMDtDU2poVHp3Q3AyVVBzSGlDdU02bmpCQUJQS3crVVpZNHNGRElkUUdoSlRVY3lTeUxtZEdZenprQUljVXJ4V044cGhHVnQ3Zm1NdjJPJiMxMDtybnhkSVR2QXc2R3RyYTNCc2pMSEU0MllCZEE1a3RrNUVpUUFQb2lJM3JRcyt5K3lBaXNNSzNJWnFSNEc2S01RcTNCSmEydnJDR21KJiMxMDtVTU9tdm9DbXZOSFZaVGN0WSs1bndkWElLdm9jaGVCMnRIdktLRXh1RDlGbWU1bG1lbS9wQ2VIQ0xFZWdQOEgzNDdNb1IxVDVkaU9LJiMxMDsxb1psSEFSdzBqRHNRM3Q3Kzk5bDVzc0JHRExFUksrTm1QRWpadjJPYWRwWE5UWTIyMklTWVZucDZPaFl4TXozaGxpRktYMTkvaStsJiMxMDtKVUlWY2dzRENzOVdxaTY3a1FqZ3p3THZNVlVtZ0FNS2ZMbU1BcGh1RDdrL1hHV2FreTNwRGVIcXZnQjZleXdFY0JDTGNscVg2MTR0JiMxMDtWWHdIbUJtUm1uK2pMSURKTURMZnM2ejA2MFM0RmtCR3hwWElVd2ZncUdReThaNWwyVmVrVW5hem1FUll4b25pbHBDcmNMeHAyanRMJiMxMDtTNFRHM0lES1dhV3FsZzEwZFgzUENySmF0WHhJVzF0YklqZ2ZVcjNsK2kzWHpiMFA0UGtRVFdjQXhac0F5RE01b2NGQlpDK1BpUUFPJiMxMDs0Z2gwZVk0VmE2MkQyQUdPVkx0RlVnQ2JwcjJ6WmRrdkVQR3R6TFNHRENpeG80RVpQMUVLN2FacC85cXlMRk5NSW54OTRHVGVDOEFKJiMxMDtlU3k4eWJJeUlpakNDUlVDZWNLR21hc3FjUjhSWkg2c1FsdDgvSEZwWW5CMksrY09NQURRWDBMMmhPMU4wNzVZZWtSSThqZVFJOUNJJiMxMDt4V2tQSXBZa1dGKzBpQWpnSlF2ZlNWdFlsdjFmQUE4d1k1b01KYkZuSklDZk05ZlBzcXowUlMwdExaS3dSVmdDTTRvQWJnaTVFbzNNJiMxMDtmTmZZc1pueDBoNkJoMDBCdmVGS1puTnpjNnBLakpaQUZlMTZybmpnWFQyTEc3NWZXaXZBSUgxK09YK3ZXRXplREtBdlpCT2VhQmpwJiMxMDtuMGl2Q0VQMEJmSitkU3pHY0dZYUcwUXg1V20zSUk1QXN4eUIvcXJ3VGE5ckdPbTdBZjAwTTc0aFEwalZNWnFaVGk0V0V4K1ladWJzJiMxMDs4ZU5YR1NzbUViNGE5Q1d1QlVMUEVqaTFvUUgzV3BZMVdsb2t5RUJCZFFSVlZyR29OcW9HbTVtbTNRcFVWZUtuRlEzaHpLYW0xdGJxJiMxMDtFQkcwVm5COUwxSFd2amR2M3F3ZUFMZEd3SWEvTmMzMFFkSXZBcmQ4RUhkSlk1RUxpRm1QaTVFQURtRGhJbHA1R2tJVndJYVJiak5OJiMxMDsrMGFBWGlhaTNXWGdxUG93ZDJXQXA5ZlZGV2NaUnVaa0VSbkM1NWt6cCtOdEFBOUd3RTgzWjY2L1R4WnFnZ3hXMFI3WXBLZXdTM1VzJiMxMDtHbUJyOFp3djR2ditibFhTdG9FdDB2VDM4MXNWK0lMZklQekZUQVhRZFphVlBreDZScURlRzhSZDBsaGNxeU9pY1hGcE5TSS9pT2VyJiMxMDtXbXBlQUUrWWtHNHhUZnNxSW5vVHdBR0k0WHZFd2dyUlNNUVhNZGUzRzBibXVMYTJ0Z1l4aVRBMFlVVGxMY2R0NnVxS2p4cEdhNU8wJiMxMDt5aktUSEg2Nzk3OFhuTGlvbHNWVy9xNjQzSmNDR2tXN3h2MGJXbHRiUnhBRjloM2RQVDNaZWVYK1VkZk52d2JnNFNpNEJETmRZNXJwJiMxMDs2UWp1V2FrYW44TURPUUk5ZmtYbW13QUo0anBWV1JhYWZGOEZjblE5U2s5T0JpbzhtNXFhRE5PMGY1VklVRHVBbzRCb3ZRa2xCRTRUJiMxMDtFZisydDdmL1hjdEtIeDZUQVUyb0lJNlRmUmlnVnlKU25RMkovQmVibXRLYlNNdDh6UXcvZnBXeHBwazUyelR0NjRiZjdvNExvRHVnJiMxMDtLcTlpV2ZiYWNiWjVZMlBiR0NMYVVienZTNUVnODNhcFZHcmxPSC9Ed29YK3pvT25wWUt3RjcxVndaKy9MQ3FhREtDekxjdSsyVENNJiMxMDtsYVNYZk4yNDBteGJWdnEzbG1YdnR3SStGWVNRVXFZNU9mSTVaWWd3TGtaTEZ6cUlRdnI2L01qc0FnY2lnTWVOYXgxbkdQWjVXdGZOJiMxMDtBbkFDRUovSG9TdklMRVJqaFRRS1pBWlhhZTIzVEROOUlPUkVRSTBIc2JnZ1F0VnAwWnFlTUUzN0YrS1hYOFF3akpVc3l6NnRycTQ0JiMxMDtDK0Rwekx4QzkzdUk2S1VBZmV5WU9OdStybTdSdmpLUExwYVJpY1NvUTJQK0RRY0dGNkJ6eFFTdzYrWWVBdmlaQ00wcit4S05mTkUwJiMxMDtXOWFUYnZMbHNUdzl4YkxzYTVQSlJEc3pIYWYxaXVRV0NPUVpKQkNWSW44UG1Ea1FBVnltTzhCK0lPMm1OYWRyUWdCYmxqWGFNREtuJiMxMDsxTmY3N3hQaERBQ3krZ1owQWpqR2RjMDFYRGUzazFKNmV3RC9FN01BQU5vQStydHAycSthWm5vdnlKR2xtc1R6c3JjVFlVYUVxdFFBJiMxMDs0RkxMc2g4MWpIUmJyYmZQNEVtZXpEbEVJenFHRmlzYXl4TXNjSkJ0ZmtnNm5XNk1ad3RNcTJPbVUyV2tXS0lmSFkrWXZnTTdjZUtrJiMxMDtOWmtSNE5GMmVxMmlBYWJpTXlMbUhhc0Q2bG5MeWh3cFBRVm9ha3B2YTVyMnY0am9iV1ljQ3FCK1VBeXQwRzZnSDB3L1IzTU1CSEJzJiMxMDtqa0FIa1FWNmNFeFFtYW9Xd0cxdGJRMkdrVG1PdWY1OUlyNndYQUZTM09ONkFDZlcxL01VMTgxZE5mVHNDN3E3T3g5ejNkem1BTzhOJiMxMDs0RTB4RXdCZ2JZRCtaVm4yODRhUi9wYVlveFpqV0p3ZXdjbnNHMFQwbW1Ga1RnR20xZHoxRGN2S3JHS2E5cFZhMTNVQWZCYUFNaDlCJiMxMDtveWNEL0p6Ui9mM3FxSGkyZzNNSUFIbXZlc2xNTm96TTNuR3NlS21rejBLQUowMlVRa1g3WEhkMzUyTUFQeEl4TTQ5azVxc053LzVIJiMxMDtVMU9UVVd1ZG83VzFkWVJoMkllYXB2MksxdlFZZ0wwVzQzUERGbFZFL0hGQU0vSm1FVGUxVWdwQm5EWW95M2dSbEFBR3NFNjFDdUNrJiMxMDtaYVVQNiszdGY1ZUlmd3ZBa3JrWTg0bHdwdFlMVjNYZDNLL3orZnpDeGZWazE4M2Y0YnE1ZFlkVzRiSml0c0ZNbUVSMHYybmFUeHFHJiMxMDt2WTFZcEhadzNkeURBUDRUd2FxTkpPSUxUZE45b1VidUJpdkRTTzlxR1BaZHpQd3VnQjhER0ZXSmdwTEowdE1BK29QNk1DSStLWldhJiMxMDtOREZPalRGKy9DcGp0YWF6WklSWWF0dWVINlZrSzh0Q0ttVnZSSVI5QXl6UzYrN092bFg1WXZoRUJMUXJ1SHcrZ3YyWjY5NHhqTXh4JiMxMDtxSUg4STZhWlh0ZXkwci90Ni9QelJMZ1crRHB4cG9jdGdMVlc4d05xd1owaTNwODNER2dIdUN5blhVb2xGVkFmMWRPcVRRQXJ5N0svJiMxMDtiNXIybTh6MFp3QVpDQXVJY0dGOVBhL3FPTG56QzRYQ1I4dndiM3pQeS8xMTFLakU2a1E0QVVCQnpBZ0EySW9JajV1bS9hQWtKS29kJiMxMDt0UFovQ21BZ290VmJUMnQ2eGpRemYwK2xtbGV2TnR1blVuYXpaZG1ubWFiOVBoSGRTNFE5VU9GanBWMWRYWDFFZUM3QXp4eEhwSDhUJiMxMDtwM2FwcXh1NGdnaTJqQTVMWmJVRkMvd3o0bExaNXVibVVZa0UzNEFBZDMrWjhRZ0NlS3JJZFR0ZkJYQlZGTzNPalBGRS9GdlR0Rit4JiMxMDtyRW5iVjFzblNLZlRqYVpwSDJ0Wjlvc0F2Y3BNeDJFWlR1NFFZZGk3Z1VTWUY5RG5iUm5sZDcrVnd2NEJGVlVzeTNJQ2xRTGFBYVlOJiMxMDtFWkhyalNzODJGcVcvVzNUdEY5aHhrMEFwc2k4aTM0aS9oMlFYTlZ4Y3FmbDgvbTV5L3NESFIwZGl4d245NXRTcVdGVkFPY0IrRmpNJiMxMDtDZ0Q0cHRiMG5HbmFkMXBXZWgweFIzVlRLSFM5UThTL2puQVZFd0FmcUZSaXBtbW1yemVNZEt6SHYvSGpWeGxyR1BZUFRkUCtqMUxJJiMxMDtEdDN2RFRUQVlNWmRRWlpIaFAwTUl4MkxkNEV0eTk0Zm9CL0l5TERNYlh0U1hMSjlsMHFKUzVocGpXQURkTDQ3cUxMcTYva3NERjREJiMxMDtpeXBUbWZVanBtay9OSFR0S3JiNVI0YVN6djdRTk8zN0JnYW9HOER2bWJHY3UyNDA3SVVSNXNBRU1HbnRIeGZGTm1odWJoNEY0T0NBJiMxMDs1c3l5MkR1WlRBWjErbXFjWWFSWGpiVUF0cXpNanFacFA4ZU1meU5DWjdyRG5NT1k2Yytsa2ovRmNmTEh1KzRIem9yKzROeTU3YjJ1JiMxMDttenVMYUdCVklyb0MwZDBOQ3pTdUFiQW5NNzFpR1BZL1VxbVcxY1FrMVV6eGZBeG1USTh5Q1lCK1FFUnZtV2I2dGlGQkZZc2tQTTNOJiMxMDt6U25UelB6QU5OTzMxZFVWdTRud1Z3QTdobFYvSXJvemhES3ZOMDE3MVNpM1UxT1R2VEV6L1VuR2crV2lUbXZjT25ac1pueVVLMmxaJiMxMDs2Y01BSEJ0MHZGSlhod2VDS2l5Zno4OGx3bkV4OEptZGhxNWR2V0ZaNmNQamNveCs0c1RKazB3emM1UmhwTyt1ci9lZG9YRjhGd3ovJiMxMDtxZEZoN3dZbUVyb2p3RTgvcXJHeEpSMjE5aWlWRXNjQUNPUitPUkdYNWFSb3NhaDdBaE9laWphS3BRQTJ6VWxiR0VibVVXYitENEJOJiMxMDtaWTZGQm5BVE02L2xlZGtqNXM3dHlwVzdBTWR4WE1mSkhrZWsxZ0Q0aGhVWm5Lb0lSWVQ5bFZJekxjdStkdUxFeVpQRUpOV0g0emdMJiMxMDttT2tRUlBBTzJSS0U4RDVFZEo5cDJoMkdZWjhmd1YxaFpSZ3Q2eHRHNWhUVHRKOHFsUkxkQUY4UDBENkl3TE02anBPZEJmRExBUmViJiMxMDtBdWplcUdhRnRxejBPbHJqZ2FEZWhxMG1pTEJtUXdQZkdWVWhZNXIyZDVqcGFnUzg0MGhFRHczbmROcUs5ZTNjelFEL015YXVzeFl6JiMxMDtYZFBYNStjTncvNnpZYVIzbVRwMWFuMVVLcGRLcFZZMlRYdG4wN1IvYlJqMm03NWY2Z0Q0S2lMYUhVT1puRmNvcU5YRDN3RldTcjhSJiMxMDs0SHc5S3BsVVYwVEpjU1pNU0xjQU9DdTR2b3ozeS9FN0kwWndVRHYzWU1ieGlNQ3prc3RjQWNOb1dkK3kwdmNBK21raTNrNm1WakNBJiMxMDtPNG13bnV2bUR2UzgvSHVWbjBCbWYrQzYrWU9KZUgxbXZrZWFBQUNRWk1haHZsOTYxelR0SytPVzFFWllPcDZYZllxSUw0dFp0ZE5FJiMxMDtPSjJJM2pWTit4M0xzcTlJcFNidFpsblc2Q0FyMGRyYU9zSTBXelkzemZSSmxwVyt4elR0T1VUcTVhSHMvRnNpZ2p2VnpPcHZJWlM2JiMxMDsrc0FBM2RIWTJEWW1Tcll3akpiMW1la2h5RXNLSzhJMkN4ZjYxMFhOMTFPcFNic0IrRWM0OWVJYlFnazRWZWxZZ04wWStjNEVJaHhHJiMxMDtSUGQ1WHE5am11bnJMY3ZlUCtnRjk4RU0vT2tEVGRPKzBqUXpMeXMxY2g2QUJ3RDhuQWhyVmlpK0hSWmRYVjE5ekhnM1FQTjh4elR0JiMxMDtxTHpybmtnazZLOEFBcHRIdEtaM3l2RTdRd2w2Z3pvR3ZabGxaUTRQdTdHV3V1bzRZVUxyR3Nta2Z3NHp2Z2Q1bC9VVEhsSUtaM1IzJiMxMDs1MTRJc3hLbW1ka1M0SXNBYkNWTjhpbDlSSHpGb2tYcTRwNmU3RHd4UjNYUTF0Ylc4TkZIL1U4di8xMm15TkVQNEdXQVh3UG9GWUJlJiMxMDswN3J2dFdWTWtyZEVtcHViUjJtZGJDMlZhRElScndQd2VrUllGOEJxQ0NqREtUUGY0M241UFZiMGQ1cWJtMU9sVXFJVFpkakpHQWF2JiMxMDtKNVArN2wxZFhhRm40amVNekw1RS9CY0FvOE9yQlYzcXV0bVR5ak5mMmVjQ09ETkVrLzQ3bWZRUDZPcnE2Z3U3YlMwcjh6Tm12aXdNJiMxMDs4VXVFZVhWMTNMS0VGeW1DaUZ0MkF2Z0JSR0FIYUFYNUVNRC9tT2s1cGZBbW9EdDhmMUhIY01meWNlTmF4NDBZb1Z0OFgyZUlhRTFtJiMxMDtyRVdFZFFCYU0valRIN3lQNitadkgvN1laZitES0xBa1VBQXd3TXg3ZWw3K2dUQWR3akRTbHhQUjhjR1dxdGNmU2pSWGh2cmIyUUNUJiMxMDtMUFlTWVV2SHliMFJPUUhjMU5UYXFyVS9IY0FQRU5OSDVTdkFVMXJ6R1lWQy92RW9WU3FWbXJTYlV2NTVBRzBnVGZRcDg0bHdLVER3JiMxMDtXOGR4Rm9nNTRzL0VpWk1uK1g1cEJzcisvbXcwL0JWQUY4RGRnT29DMkNIaTBxQ3dSQit6NmlmU0RZQWFEZWh4QUswOEpJelNHTXk2JiMxMDtud3I3QThvbGdJZkUwazBBdmgvU3AzUXJ4WHQyZCtlZkQ2UHd0cmEyaHQ3ZWdYTUIvaitFdnVoY1ZRSVlBRjd6L2NSK2MrWjB2QjJPJiMxMDs4TFZHYTkxd09SR0h1ZnZ4YTlmTm5SaG1JNWhtNW15QXAxZnBWRFVYb0N6QUJTTHVCNmdQd0VmTWcrTTVRQ3NUSWNtTXNVUm9ZS1ltJiMxMDtnRzFVNkhtNVlZN20zM1hkL0w5V1FBaitaQ2h2VFpBczFGcDlyMUNZZlc4WUE2VmxwWC9KVEtjRVhPN0hycHNiaHpJZE9UY00rNjZoJiMxMDtGeCtDb29NNXNibm5kWFJIUWdDblVwTW1LcVZQQjNBRXdsbUJqeHhFbUtFMW4rbDUrZnVqWEUzRHlId1g0SE1yZENRbXJuUXo0M3pUJiMxMDtISFBOekprekpZbFl6Qm5hUGJnZnNpZ1hPY29wZ0p1YTdJMjF4dk1oZms2UkdaZU9IcDA0cjZPalkxRndBaW16QXpQL0FZTTc5MUdZJiMxMDtWcXBOQUFQQUFvRFBjVjNyY21CR01lQzJ2UWJBNUJDL1hSUFJsTUc3OXFHaVROTytEOERPTW5KR2NqVGYyM1h6ZHd6M1h6YzNOMmRLJiMxMDtwVVFIZ2wvQTh3R2M0cnE1WHlHQUo3NEcrN1UxbXJuK1R3QU9pUE9jT3poR3A4OEM2SnlBUCtOOTMwL3NIc2FpNUtkSFVGcGFXaWFZJiMxMDtadVlTcFhRN2dCK0wrQVVBdkFud1BvNlQyemppNGhjQTJQT3kvL1M4M0RvQUhZTG9aODROaWlZaVhPbDV2VytiWnVZSGlQK3hxNXJHJiMxMDtkYlAvSWNML2lTV3FtNkhySlUrR1dJVTZJcHpXMStlL09yam9VbGxNczJVOXk3SnZZZWFIb3lOK3E1YlJBRjFpV2M1cmxwVStvTkp6JiMxMDtnbUdrcDVobSt2cWh4S0ZoaWw4dzQ3WUlpRjhBME1WaTNYNEEzaEIzakI1RXRFS0pWZ2V2a1BBcklWUTlBZUJTMDdRZmFtcktUSzEwJiMxMDtZWVpoYjgzY01DTU04UXNBU3BYMzJVQ3RFek5DK0l4Vmswbi9tYUd4T0REUzZmUkkxZGpZTnNZMDA5T0xSVFZyNk1qVktPbittQVhRJiMxMDt3YTZiVzNmb0hnVEhxTzYrNjJhdmQxMXpEWUNPQnBDWDVnUUdBdysrM2pUdFZ5M0wzbFBNRVY4Y0ovY2JBTDhTUzFSOUVIWnVCS3F4JiMxMDtHc0FQV1piOWdtRms5a1Y1VHg0a0xDdXp3K0JPbUhxWkdmdEtxd2NwQm1rTlpyclJOTzIzTFN0elpMa3pSWnRtZWwzVHpOeEFSRzhOJiMxMDt2ZDhjZGc0Vm5ValFlVkd4Lzd4NXMzcVNTWDgzRE42bEZTTFdQY3J3Ry84T3NmNDdhczJ2V3BaOWJTV2VTVEtNU1J0WVZ1WmVJandCJiMxMDs4T29oZmVNQVVlbk9jdjVnTXRuL1BFSjRaWVlaNDRmRzR2OE01allxUDQyTnpiWmhaTDVuR1BadlROTitibUNBUERKTnU0RHF2Rk0zJiMxMDtIRG9CT3M5MWpiOEVlVFNxa3JTMnRvNVl1RkFmemF4UEJjaVVKdjZVNTVUaVU3dTc4LzhWVThSVEg1bW0vWGVFdFBJcUxHNFNLKzl4JiMxMDtyTUZBSS9Ob2xGNGRZRVpPS2Z5YkdmZU1HZFB3My9iMjl2N2wreDVqSmFLUm13TzhONEM5QUZnUjcyYlZlQVI2U1RoRS9GZG12c3QxJiMxMDtPLzgzbkVCd01IZEs2WHNBSFFSZzNZaDkzMDJ1bXpzd2FrWTNqRWtiRU9sSEFZeVRVVFFpdlo3bzI0NlR2WHRGZmlPVmFsbE5LZlVXJiMxMDt3ajkxTndEZ0FXYTZjZlJvZGRkd3I3U01HOWM2cnE3Ty84NVFjcTl2SXZ3RnJYKzVidTY3NWUrUDltTkUyRFpjLzhPTHpMZ2xrVkQzJiMxMDtmdmpoN0xlVzU5OU9uVHExM25IbXR5cWwxbUxHTkNKTUEzamFZdlJQTDVtbXpkTGQ0Ukhod3BFakUzOE04cjVYc0pPTXNaSlNJNDREJiMxMDs4QXRtakpjbS81U0h0S2JUQ29Yc0RERkYzSmhXWjVyZVB3RCtydGlpT2dXd1piVnN4cXllUVRSZklQZ1lvTmVaK1UwaXZNMU1zd0c5JiMxMDtRQ2sxNFB1Nm1FalFXSzJSVWdwTnpKZ0NZQ01BYXlKVzk5ZHJTZ0IvSVNZQThEQVIzdENhM2xWS3Z3T29CVUQveDRzV05SVHI2bmhrJiMxMDtNb2tXWmt3RXNLclcySlFJVzJJd0tWMFU2VXNtL1RXamtOMTg4UXNINlUyMHB2OGd3T2RqaENXanRkcTlITW1rVE5PK0UwQ1VUdHoxJiMxMDtBbmdHd0F0RTlBS0FtYjdmNTMwNWMvZlF2ZDRtWnRvQTRQV0pzQkdBYlFFMFJHaVJZaWZIeVQ1Yzd0KzFyTXlSekh4MWhOcHNMaEZlJiMxMDsxeHJ0QUxvQityU3RsT0lFTTQwRjJHTEdKQ0tzTWpRR0w4dWlpMVByQW5nK0VYNmw5YUxMUGMvN3VCWStlR2dWNjhUQlZPMUJwOWFQJiMxMDtidXdPOE8yK256d3pyT3lnd3JCSm1xWjlQY0xMR0N4VVVBQVBCVkYvQmZCRHNiQUlZR0hZN1hpTzYyYlBqbklOVFhQU0ZvUFBJMGxjJiMxMDtFb0d4ZkRmUHk5KzNvcjlqR1BZMlJIZzhCcDg4QUdBT0VVWXdZd3dpdmtqSmpCYzhMN2RKSlg2N3BhVmxRckdvUGdSUVYrVnUzbEdyJiMxMDtDWUVXRU9IQy9uNWF4WEZ5NTllSytBV0ErZk03NW50ZTdreWxCbFlGOEdzQUN5RVFRUHNrRXY3cmhtSC91Ykd4MlJhVHhJYVM2K1orJiMxMDtRSVMvaUNtcXRIUFN3TWtZZkNaS0VJVGxENWJmR2pWS1hSVDFlcnJ1N0dlMHhuWUF1OUpxNGJ0Tk9YN0U4M0pQTU9PRkdIeHZQWUNKJiMxMDtRNmNqSTM5Q1I2bks1Y2ZvN095Y0ErRGVxbmR3eHNKYUU4QURBUDlKYXpYRmNYS245ZlJrNTlYcTZOYmQzZTI1YnU1RW9vRldJcjRZJiMxMDt3Q0lJU1NJY2xrd20yazB6ZmJWaHREYUpTV0tCN3ppNXc0am9ad2doZ1lOUVdSekhjWm54YzdHRUlDdzNtb2lPaU12VnJrSWhPNE1vJiMxMDtzUm1BOTZUcHdtTkZzMEIvVVdqdy95RmVpV1NqTHQwZWRaenNQUlVkTkRTZFgrMXRSbFE3QXJnSTBEV2xrdC9tdXZtakNvWFprblh3JiMxMDtjOEdsNCtSUFVTcXhKb0Mvb1V3UGFzZWNlb0NPSk5Mdm1tYm03RlFxSlVleVl1SEwyZDhTNFFESVlrN1Y0WG01dndHNFV5d2hDTXZGJiMxMDtCYTZiZlRwZTQvanNENERrMWdqM0diU2FWMW5sK3FGQ0lmODRRRGVKU2N0Q3YxTHF1RW9YTXBRVDUrNHF0MlhWQzJBTjBJM012SmJyJiMxMDtabytjTzdjckovMW44WFIzZDNTNGJ1NUh2cDlZRytCL1FsYnNNSGdYaWFjck5YS1dhZG9ubFB1WkRLRVN3VlB1RnEzVmxwQWRoS3BEJiMxMDtxZUtSQURyRkVvS3dETE1YNDcrdW16c25qblYzM1E4YzF6VjNJT0xmU1V1R0FaVTUva3VjU0lSNVl0Y1Y3ZE0wdmJzN096T1lzdFRaJiMxMDsxYTBEZUZHMUNtQUdjQWNSMW5QZDdFR2VsMitYcnJOc3pKblQ4YmJyNXIrbnRkb0l3QU5pRVFCQUNzQ3ZGaXp3MzdXczlHRUFrbUtTJiMxMDs2Rklvekg1SjY0WFRBTHBSckZFOWRIZDNlMFI2SHdEOVlnMUIrRnJ5ek9vQXhQcEUxNHlpNCtTUEorSURNWmk5VndoSy9sSjVyeEs1JiMxMDs3Z2NPd0NlSlpWZEkxanpxZWRuTGdpck44MmEvRE9ENjZsMU1xTTRkNEFlVndxYXVtOXZiY1hKdlNLY1p2b2h3M2R3dXpOZ0d3Rk5pJiMxMDtFWUFJTmpQOTJUUXpieGhHNW51STV0TXNBb0JDb2ZDUjYyWVBZc2FoQUJhSVJhb0R4K2w4am9oL0twWVFoQ1d5UUd1MVo3VmM5WEtjJiMxMDsvRTFLSmRZRDhJUTBiV0RSRGxlZ0hmOE1RSTVDRDArczVaUXE3WStBRjdTS3hicmpBWjVkalRaVmlxcEtBRC9GakcrNGJ1NWIzZDI1JiMxMDtGNlRMbEFmUHl6M3B1cm10bVhrM2dGOFdpd0FBcjA3RXQxcVcvWUpwMmp1TFBTTHR2MzlOSk5UR0FGNFZhMVNMQ001Znc0d0x4QktDJiMxMDs4TldZVld1MVg2RXcrNlZxK3FpaEsxcmJBWHd5QnArc0VTb3BmNm5FbGZuZGdTT0o4S0pZZUhsc2hubEs4VzdkM2QxZTBHWFBtemVyJiMxMDtSMnNjZ2lwTUxsb1ZPOEJFbU1ITXU3aHVibXZQeThrS1ljV0VSUDQrMTgxUFk2YjlBSHBITEFJd1l4cUFCd3pEZnN3MFd6WVhpMFNUJiMxMDtEeitjL1picm1oc0QrQVdBajhVaTFUQWU1YzVrcGovWHNBbGVCL0NhZU1KWGVBcEF0a2EvM1NmQ0R3cUYyZFg2aElsMjNmd2xnTjRFJiMxMDtnSnp1cXlDbEVsVkU4RGlPc3dBWTJBMkFYRXRjTmo1bXBqMGNKLzk2V0JVb0ZQS1BFL0dsVldqYitBcGdacnpGVFBzNlRtNWp6OHZMJiMxMDtYZFdBek81NTJWdGRON3NXTSswTFlKYVlCQ0RDdG9CNnhqVHQveGhHeS9waWtTZ3lvK2k2dVY5cGpkVUJ2a0hzVVJWajBWSE11TGJtJiMxMDtQcHpwc1dLeGJtdUFQWEdEcjR6R3M3Vldtd0Y0cWNZK3ZJOEllenRPN3BacS8xRFg3WHpWZGMwTmg1Njk2eEdmcjBSTVF4WGI4UnQ4JiMxMDsxaTZ4TldRUlkybk1COVRPVWNqaTdqajUwd0RjVVYzemFEd0Y4UHNBSGV4NXViVTlMM3NiSkZ0eEdHalB5OTQyWmt6RFdzeDBQQUJIJiMxMDtUQUlBMkpGSXpURE56QTJXbFZsRnpCRTlDb1ZjbCt2bUR3YndMY2dxZExtRHBxQ1BKbXJQeXgxQmhDdHJ5TW8zamgxYnY4dThlYk1rJiMxMDs4RitzRDNKOW9URDdRNjBYYmd2Z29kcjRhbmFKZUh2SHlkMVZPeTA5bytnNDJkOEN5ZFdIVG9MSSsrL2w3VWtWamFzOXI2T2JhR0FIJiMxMDtBRStMclJldmM0aXd0ZXZPZmlZcU1YOHk2UjlFaE1lcnhjQkt4U3NMZEI2Z28xM1hYTk4xc3pmSWdCYys3ZTN0L1o2WC9SM1J3S3BFJiMxMDtPQjNBZkxFS0ZNQUhNZk5icG1sZmFSaXRUV0tTNk9HNnVRZkhqR2xZRzhDeHFOMGprMlVTSFpnQjBDRmp4alFjRUViMDd6aTVudzVsJiMxMDtHSzNtT1dFUmdHTmROM3RRZTN1N1pNRmVrak13Nm9CUGt1Q1p1d1A0RGFwN2tmeGRnTFp3blB6L2FuTWMvOER4dk93UnpHb2pTSktzJiMxMDtjdkFTRVIzVjBLQm5WTG9neDNGY3d4aXpQWUEvUWpheVBqZWY4cjM5L2JSeDFKTDRkblYxOVNVUy9xNEFIcTZTdVNJT084RHNFdUdFJiMxMDtVYU1TVTF3M2V6VXdveWhkSkZvNGpyUEFjWEsvN08rblZZaHdJU1RyTGdEVUEvZ3hrZDl1V2ZZdng0N05qQmVUUkl2Mjl2WisxODM5JiMxMDswVERHVEFIbzZHck5kbGdoU2tTNEZhQ3RIQ2Uza2V0bXJ3OVRtTGx1L2xJaStnNUFIMVdocmQ5alZsdTRidTZQNG5aTERSN3JQdnRmJiMxMDtNNHF1bXp1QmlMNko2bncvK20vRll0MG1ycHQ3djliYjNmTm12K3k2dVc4dzh5N005SmowaE9WaUFUT3VWUXFidUc1dW11TmsvNVRQJiMxMDs1eGNHVWZETW1UTUhYRGQzN0dDU1ZlUnJ2UjBBSE9NNCtUMTZlcktSZkRPNXE2dXJ6M1hOWGFzay8wYWtCZkI4SXB6QjNMK3E0K1IrJiMxMDswOUhSc1VqR3FXalQwNU9kNXppNTA1Z1RiUUIrRDBBV0s0RFJ6RGgxeEFoKzN6QXlwelEzTjQ4U2swU0x3VWs0ZTdWaGpGMk5pSThFJiMxMDs4TDVZWmNsaURNQlpwWktlN0RpNS9hSndQK2tUSENkN044QWJBS2lXM2JBaUVWK1VUUHJyRDczSktDd0ZacXBmakY4OFhGL1A2eExoJiMxMDt0aXI1VEljSTMzSGQzSS9rS1B5WGhYRCtBYy9MYnE4VWJ3cmdYNUNUZ2t2c0toaE1HSGRzc1ZqWDRubTV3OE44UGNYejh2Y25rLzdxJiMxMDtBSitOMmt0VXljeTRwVlR5MTNUZDNGV0kvRzc0aktMblpZOGc0c01SNDgwdVppd2swN1NqWnV5UG1mRzdnUUc2TEtxcklNS3lZUmpwJiMxMDtOcVhvQW1iSW03bWY4U0dBODEzWHZFWk9NMFFXWlZtWjdRRStnaG5md2VCdWZpMHpGOEF0Z0w3QmRUdWZqWDUxcDlXWnBuc21nRk1BJiMxMDsxTVhVNWs4VDhURmZsLzNUTk5NUEE3UkRaYXRCbDdwdTlxUnkvSkpwMnVjQ09MUENRYzEvUFMrMzNkZlVZV2NBbHdCWU42YWk1UjlLJiMxMDtGWDhXeHBNb2NTU1ZhbGxOS1hVQ2dQMEJqQldMMEN1QXZpbVoxTGQwZFhWRjh1cFBPcDF1SEJpZ0h3UDRLUUNqdW9VdjM2c1V6by9yJiMxMDtGUWJEU0U4aG90OEQyQ2wyUFlINDhDZ0o0RVhNdUVxcGdRc2R4M0Zsb0tvZW1wcnNqYlhtaXdEYVhxenhLYk1BbnU2Nitac2dxOVNSJiMxMDt4YklzazdudUVJQ09BRENsaGo1OURrRDNBL3BmWThhTXVDK085MDZibWpKcitUNy9makJMZTJ4NG5RaG5MRXRDSXhIQWk0MHBuM0hkJiMxMDsvSlpMK1V2S01PeERpSEF1Z0hSTS9PSkJyZFZwMWZhK2I0Q2lhbVN4U045aHhzRkR3WHFpUmo3ZEIvaC9SSFJ2cVpUNDE1dzVIVy9IJiMxMDtwZUxOemMyamlzWEVqNGh3RElDcFZkUW1Id1A0T3hIL0ljem5qY3FKYWRyZkFXZzZ3T3ZIYVAzaG9DZ0k0Q0xBZnkyVjlQbHo1M2JsJiMxMDtaS2l1WGd3ai9TMGl1Z2pBZW1LTnp3ZThkUHJnOFUwaHdsQlRVM3BqMzZjOWlmQnRBR3RYNFRlK0NkQTl6TGpiODdMUERnWlA4VzgzJiMxMDt5N0wzMEpwK1JzVGJSWFlxWnJ5Z0ZIN3RPTGxic1l3TFlpS0FGMjlIejh0dHNxd0JkcW1VK0NHQUh3TllLNkt1OFpSUytxenU3azY1JiMxMDsxMW9tVWltN1dTaytrSWoyWThZR0FGU1ZmZUljQUE4UzhiM0pKRC9ZMmRrNUovNnhZMllySW4wa1FQc0FHQm5MaVlnd1EydjgxZmNiJiMxMDticGc3dDcyM0dtTWt5OHJzenN5bkFkZ3NCZ0w0dTJFS1lBM1FUY3o2SE0vTHkzTWt0WU15emZRQkFKMEhvRlhNOFdsbmZFWnJuRllvJiMxMDs1QjhYVzBTZndXZXVlRSt0YVE4aTNoTHhQQ2I5UG9DbmlQaEpRRDNtT05tcWZ0ZmJORnZXWTFZL0pjSStpTVp4eUlVQS8xTXBYTm5kJiMxMDtuWDkrK2I5SEJQQmk2dnVLNjJZM0dFYmd0ajB6L3dUQUhnaDVkNUFJOHdENk84Qi9pbG9tMk9vYnh5MlR1ZTZiQU8yQ3daM2hPQjY1JiMxMDs3UWI0S1NMMWxPL2pxVUloK3dxcVkvRnlNVUxZV0VtcEVYc3dZMThNUG1VNEl0cWlsOTltVnJkbzdkOVVLSFMrV3p2OWF0TDJ6UG80JiMxMDtBTHNCU0VZeTRtYmVOUXdCekFEdVZJck83TzdPenBRaHVEWnBhMnRyNk8zdC8vRmdvak5JaHVUUGVFQnJkYm9jZFlzUHJhMnRJeFlzJiMxMDswQnNSNlMwQTJnTGd6UUV5STFiTlhvQm1FdkVNQUUvNVBwNHNGSEpkdGRwZWZYMmxYUUU2RU1ET0FFWUhXSHcvZ0FjQnZsWHJSWGNWJiMxMDtDb1ZoWjYxT3BTYnRsa2h3Q3dCb3ZXSmpxRko2c2Y5ZWF6emhlZm43NGlPQThhYnI1cVlPdjQ2VExhTGlIbHBqVHlMYUFjSHROdlVBJiMxMDs5RENBZjlmWDYzOEdsWVZYK0dJM2FHcXlwMm1OclFGTUE3QVJCcSs5UkNaL0NSSG1NZU4xQUs4ejQwV0FuL2E4L0h1MTJGaXBWR3BsJiMxMDtwVWJ1TURTRzd3eGdjZ1NxdFJEQUU4eDBINkR2cS9YTlBjTm9iU0x5RHdKNEw0QTJRN2luTFFhWThUNFIzaWJpZHhNSi9ZZWdCZkNEJiMxMDtXdU9NUWlIM29veTFBakNZOEtDL0gyY1IwYkdJYjhLYWNzUE1mTHpuNWE4UVU4UjE0RTlQSWNLNnpHbzFJbDRkd0JwRVdLM0NpejBNJiMxMDtvQnRBRGtBN003M09USzhua3pTenU3dWpRMXJscTB5ZE9yWGVjWG8ySjZJZGliQWRnUFhMTElpTEFGNEc2TC9NK2pHZy95blA4ejZ1JiMxMDtSVnNISklEZmM5M2NhdVg0SWN1eVJqUFg3d1JnS3dBYkE5Z1F3RXBscXVmSEFMMU9wQi8zZlR4UUtPU2ZCbENTSGhrdHhvOWZaV3g5JiMxMDt2VCtOMmQrSWlGYlhHcXNROFdTQTBxamNTWUVCQUZtQVp4UFJiSzNwUFVDLzV2djZkYmttK0hYOU5iTUtzOTZjU0cycU5XOUdoSFVCJiMxMDtORlI0dnAwOU9MN2pLVUEvYXhqalpzeWNPWE5BV21PeDQra25weTIyR2hwVDE2aFFIOG9EL0M1QTd4TGhYYTM1YlNKNjEzVnpIZmpTJiMxMDt5WWlnQlBDVHpEamQ4M0pQaWhzSVN4WU1kREdBdmNRYVFEbVBIZ3JSb2FtcHlTaVY2aVlSc1VHa1VrU2N3dUN4T3d2QXlvT3JIMWdKJiMxMDtYMW9NSXFJQmdEOW01dmtBZlR6NEgvNEk0RzVtbXEyVXlxZFNLM1hLNUx2Q0pDWk1hSjJTVFByck05TWFSR3d6STgwTW13Z3JFMkUwJiMxMDtNOFppY0NYYkowSXZNelF6WENMK0VFQW5FVHFaOFFhQTExM1hla3V5dlFjcWdEdGNOMWVwbmFDRVpkbHJBcnl1MXNwV0NpM01uQ0ZDJiMxMDtDek1hUDQyS0dYVkVHTUdNQWhFS0FPWUE3QUtVQi9nTmdGNXozZHdzUlA2NUUySEpUS3N6VFRkRFJKTUJOcGd4anBuR0VXRWNvTWNSJiMxMDswUklYT3BteGtJam5NNnY1UkR4ZmE4d240dm1BY3JYbUR3cUYzSWZpRytYcHI0YVJucXdVcmFVMXJVbkVOZ0NiR1JPSjBJekJ4YXl2JiMxMDt1d3F6RUVEUFlGdWhjN0QvMG14bW5wMUk4QnVsMHFLM1Z1UUVUNjNUMXRiVzBOT3pjRTJsMUJxRDQ2aEtBOXpFakFZQW93QWFUY1QxJiMxMDt6TFFTRVgvTWpBVUFGaEdoaHhrTG1ER2ZDRG1BSFdiS01ldnUrbnJPZDNWMTlTMXpsRjFKQVV5RUY3WG1NejB2LzRBMHQ3QnNRdGplJiMxMDtCc0JsUk5oWUJMQUlZRUVRUkFBdkIxblh6VTBTYXd1Q3NDdzBOcmFOOGYyQkwreEVwdE1yTDVERjVPcW5JcGVUbWZFV1FOTmROL3RQJiMxMDt5RXFXc0J4NFh1NEpBSnNhUm1ZZklyNFkwYmpYSVFpQ0lFUWZKU1lRQkdGWldWeEc1cDRlc1lzSTRHRXllTHhBWDJxYTlrWEw4Yy9tJiMxMDtFeTJiV05ZYW1nakw0NkpGSWtUNjNoVXo2bEMrKzBWaHNienQ4blVXZ2RZOGs0aHNSRFNMbkNBSWdpQUNXQkFFUVJBQkRBQmpBVnJ1JiMxMDtaeVo0R2ZlS2FSZzUrVmoyb1lNUzhtV0RpTVNnZ2lBSXdqSlBHMklDUVJBRVlXbklhcWtnQ0lJZ0NCTFRDSUlnQ0RKWkNJSWdDSUlnJiMxMDtTRXdqQ0lJZ3lHUWhDSUlnQ0lJZ01ZMGdDSUlnazRVZ0NJSWdDRUp3RUVsTUl3aUNJSWdBRmdSQkVBU2hCbUNXbUVZUUJFRVFBU3dJJiMxMDtnaUFJUWsxQUV0TUlnaUFJSW9BRlFSQUVRYWdGV0dJYVFSQUVRUVN3SUFpQ0lBZzFRVUpNSUFpQ0lDeU5wSmhBcUNXWWNUTUFFR0UvJiMxMDtBQ1FXRVFSQkVBUkJFSVRhUVhhQWhSb1R3T3J2bnBmN3Z0YlloSmtlRTRzSWdpQlV6eEF2SmhBRVFSQkVBQXZDWjVTMHJuc1NBQXFGJiMxMDszSXVlbDkyZWlIWUM4SnFZUmhBRVFSQUVRUkJFQUF0Q05mSGMzTG50dlovL0E4ZkpQdXk2dVEwQU9nVEFoMklpUVJBRVFSQUVRUkFCJiMxMDtMQWl4aDVudVc4TC9wVjAzZXozem90VUFQaHZBeDJJdFFSQUVRUkFFUVJBQkxBaHhSZnQrNmU5Zjl4Yzh6L3ZZZGZQbk1DZW1BTGdhJiMxMDtRRW5NSmdpQ0lBaUNJQWdpZ0FVaFp2QmpjK2QyNVpibGIzcGVSN2ZyNW83VzJsK2JDTGRCRXFzSWdpQUlnaUFJZ2doZ1FZaVJxMSszJiMxMDt2UCtpVU9oNngzRnkrMnFOVFFBOExEWVVCRUVRQkVFUWhKaXJBcUlsM29zVWhDcUIzV1N5ZFB0dy8zV2hrSHZSZFhNN0VkR096SGhCJiMxMDs3Q2tJZ2lBSWdpQUlNUlhBelBwVUFGcE1JVlF2ZEhGWFYxZmZpdjZLNDJRZjhiemNKdkowa2lBSVFpU1I2eXFDSUFqQzBnV3c2K1pmJiMxMDtZOFp0WWdxaFN2a3dtZlN2S3VjUERqMmROSTJJRDJkR1Rrd3NDSUlRQ1VoTUlBaUNJQ3hWQUFNQU0wNEFNRmZNSVZSZE5FVGwyZjFkJiMxMDtEQ1hIeVY4N2VuUmlOUUMvQU9DSnRRVkJFQVJCRUFRaEJnSzRVTWgxQVh5Y21FT29Ndm43aXVNWWY2aGtDUjBkSFl0Y04vY3Jvb0hKJiMxMDt6SFFLRWVhSjNRVkJFRUpCamtBTGdpQUl5eWFBQWNCMTh6Y3k0eFl4aVZBbDlCUHBnNEVaeFNBS2N4eG5nZWRsTDE2MGlGWmx4aThCJiMxMDtmQ3hOSUFpQ0lBaUNJQWdSRmNBQTBOREFQd0x3UHpHTEVIZVk2V3pIeWI4ZWRMazlQZGw1bnBjN1BabjBKeFB4eFFBV1Ntc0lnaUFJJiMxMDtnaUFJUWdRRmNENmZYNmcxOWdhUUY5TUlNWmEvajNwZTlySXdhOURWMVZWd25Qd3BwWkplRGNCVkFJclNMb0lnQ0lJZ0NJSVFJUUVNJiMxMDtETjRIWnVidEFXVEZQRUxjSU9LMysvdlZQZ0JLVWFqUDNMbWRlZGZOSFVORWF3QzRIb0F2clNRSWdpQUlnaUFJRVJIQUFPQjUrZmVTJiMxMDtTWDlyQU8xaUlpRSs4R3lpNUM0OVBkbklKYUp5bk93czE4MGQ0dnVKdFFHK0FmTDJ0aUFJUXRrbkFUR0JJQWlDTUN3QkRBQmRYVjFaJiMxMDtJTGtWRVI0WE13a3hZR2FwcExmdTd1N29pSElsNTh6cGVOdDE4d2N6NjJuTWZJODBteUFJUXRtUWQ0QUZRUkNFNFF0Z0FIRGREeHpIJiMxMDt5ZTBJMENXUWxWVWh1anhRTE5adE9YZHVWeTR1RmZhOHpsYzhMNzhIa2Q0YzRFZWtDUVZCRUFSQkVBUWhaQUU4Uk1sMXN5Y1RxUjBCJiMxMDtla2RNSmtTSUFXWTZ4WFZ6dTgyYk42c25qaC9nT0ozUHVXNStSNlgwOWdBL0kwMHFDSUl3YkdTaFhoQUVRU2lMQUI0SzFHYy9PbVpNJiMxMDsvWHBFT0FOQXI1aE9DSm1IdFBiWDlienN4YWlDKzdUZDNaMlB1VzUrUzJiZURjQkwwcnlDSUFpQ0lBaUNVSDZHZFY5bTNMaldjUTBOJiMxMDsvaytZY1R5QWxKaFJDQWdHOEI5bVhPQjV1U2VxdVY4Mk5qYW40M1NrV3hBRTRlc3dUZnRjQUdkV3VKZ0ZycHRiU2F3dENJSWdmQjFxJiMxMDtPUDlvL3Z5TytZNlRPNysrbmpORStENHo3Z1l3SU9ZVUtpUjZYd0xvSENKcWM5M2N6bFV1ZmdHQVJmd0tnaUFJZ2lBSVF2a3BXOGJFJiMxMDs4ZU5YR1Z0Zlg1b2dKaFhLU1NKUjZ1M3E2aXFJSlFSQkVPTEwyTEdaOFNOR1lIeUZReHAybk5rZmlMVUZRUkNFcitQL0FXY3JUS0ZJJiMxMDtxSUhtQUFBQUpYUkZXSFJrWVhSbE9tTnlaV0YwWlFBeU1ESTFMVEV5TFRJeFZEQXpPakl5T2pFd0t6QXdPakF3QVd1b2Z3QUFBQ1YwJiMxMDtSVmgwWkdGMFpUcHRiMlJwWm5rQU1qQXlOUzB4TWkweU1WUXdNem95TWpveE1Dc3dNRG93TUhBMkVNTUFBQUFBU1VWT1JLNUNZSUk9JiMxMDsiCiAgICAgICBpZD0iaW1hZ2UxIiAvPgogIDwvZz4KPC9zdmc+Cg==" style="width:${s * .66}px;height:${s * .66}px;display:block"></span>`;
    if (k === 'higgsfield') return `<img src="data:image/png;base64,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" style="width:${s}px;height:${s}px;border-radius:${s * .22}px;display:block;flex:none">`;
    if (k === 'elevenlabs') return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" style="display:block;flex:none"><rect x=".4" y=".4" width="23.2" height="23.2" rx="5.4" fill="#fff" stroke="rgba(0,0,0,.14)" stroke-width=".8"/><path d="${P.elevenlabs}" fill="#000" transform="translate(5.76 5.76) scale(.52)"/></svg>`;
    if (k === 'whatsapp') return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" style="display:block;flex:none"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" fill="#25D366"/></svg>`;
    if (k === 'gemini' || k === 'antigravity') return `<img src="${k === 'gemini' ? 'data:image/png;base64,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' : 'data:image/png;base64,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'}" width="${s}" height="${s}" alt="" style="display:block;flex:none;object-fit:contain">`;
    if (k === 'openai') return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" style="display:block;flex:none"><path d="${P.openai}" fill="currentColor"/></svg>`;
    return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" style="display:block;flex:none"><path d="${P[k]}" fill="currentColor"/></svg>`;
  }
  const NAME = { ae: 'After Effects', claude: 'Claude', openai: 'ChatGPT', anthropic: 'Anthropic', elevenlabs: 'ElevenLabs', claudecode: 'Claude Code', capcut: 'CapCut', higgsfield: 'Higgsfield', whatsapp: 'WhatsApp', gemini: 'Gemini', antigravity: 'Antigravity' };
  /* chip: logo + nama, di atas kartu krem */
  const toolChip = (k, size = 44, label) => `<span class="tchip">${toolLogo(k, size)}<span>${label || NAME[k]}</span></span>`;
  G.TOOLS = { toolLogo, toolChip, NAME };
})(window);


/* ========= ATUR DI SINI =========
   deadline : batas harga spesial (WIB, +07:00). Kosongkan ('') untuk menyembunyikan countdown.
   paket    : nama, harga, harga coret, link checkout (Lynk.id / Mayar / WhatsApp, dll), dan isi tiap paket. */
/* 2 Des 2026: rekap dikelompokkan 4 judul, di dalamnya urut dari belajar → alat → AI → akses */
const ISI_GRUP = [
  ['Materi kelas', [
    '<b>29 video di LMS,</b> urut per modul + progres belajar tersimpan',
    '<b>Video materi:</b> persiapan, pasang skill &amp; <span class="nw1"><span class="tl" data-tool="elevenlabs"></span>ElevenLabs</span>, video pertama',
    '<b>Workflow lengkap</b> dari brief sampai MP4 bersuara',
    '<b>Real study case</b> dari tim Motion Format, dari pasang skill sampai jadi MP4',
    '<span class="nw">BARU</span><b>Revisi Sampai Puas:</b> ganti teks, gaya visual, suara, durasi &amp; rasio',
  ]],
  ['Alat siap pakai', [
    '<span class="nw">BARU</span><b>Skill Motion Format v4</b> siap pasang: hasil rapi &amp; konsisten, bukan untung-untungan prompt',
    '<span class="nw">BARU</span><b>Library Gaya terus bertambah:</b> isometrik, 3D, kartun, anime, kertas, peta, dan banyak lagi, siap pakai',
    '<b>Bikin gaya sendiri:</b> diajarin meracik gaya dari selera atau gambar referensimu, jadi gayanya gak terbatas',
    '<span class="nw">BARU</span><b>Racik Prompt:</b> pilih atau ketik gaya &amp; formatnya, prompt langsung jadi',
    '<span class="nw">BETA</span><b>Resep Gaya:</b> prompt gaya siap salin + revisinya, gaya baru menyusul',
    '<b>50+ prompt</b> siap tempel &amp; Kamus Motion',
  ]],
  ['AI &amp; perangkat', [
    '<span class="nw">BARU</span><b>Bisa dipakai di AI yang kamu punya:</b> <span class="nw1"><span class="tl" data-tool="claude"></span>Claude</span>, <span class="nw1"><span class="tl" data-tool="openai"></span>ChatGPT</span>, <span class="nw1"><span class="tl" data-tool="gemini"></span>Gemini</span>, sampai <span class="nw1"><span class="tl" data-tool="antigravity"></span>Antigravity</span> yang bisa gratis di laptop',
    '<b>Laptop, tablet, atau HP,</b> tutorial setup-nya ada',
    '<b>Voiceover &amp; efek suara</b> lewat plugin <span class="nw1"><span class="tl" data-tool="elevenlabs"></span>ElevenLabs</span>',
  ]],
  ['Akses &amp; bantuan', [
    '<b>Akses selamanya,</b> sekali bayar',
    '<b>Update materi &amp; gaya baru</b> gratis',
    '<b>Support admin</b> lewat <span class="nw1"><span class="tl" data-tool="whatsapp"></span>WhatsApp</span> atau DM Instagram, dibantu sampai jalan',
  ]],
];
const ISI_DASAR = ISI_GRUP.flatMap(g => g[1]);
const ISI_BONUS = [];   // paket Kreator dihapus (11 Okt 2026): sekarang hanya satu paket
const CONFIG = {
  deadline: '',   // hitung mundur harga spesial dimatikan (isi mis. '2026-10-12T23:59:00+07:00' untuk menampilkan lagi)
  paketAwal: 'mandiri',
  paketSticky: 'mandiri',
  /* metode bayar yang ditampilkan di form checkout (urut sesuai daftar). 'bt:BCA' = transfer manual BCA.
     Kosongkan [] untuk menampilkan semua metode aktif di toko Scalev. */
  bayar: ['qris', 'va_bca', 'va_bni', 'va_bri', 'va_bsi', 'va_mandiri'],
  /* upsell (order bump) di form checkout: produk Scalev yang namanya memuat `cocok` tidak jadi pilihan paket,
     tapi tampil sebagai kotak centang + pratinjau template di atas ringkasan. Harga diambil dari Scalev.
     Produk Scalev "Paket Template Motion" Rp49.000 (toko Motion Format, products/465857; isinya zip 12 template). Isi null untuk mematikan. */
  upsell: {
    cocok: 'template',
    nama: 'Paket Template Motion',
    chip: '<b>12 template</b><span class="bm-r"> · 16:9 &amp; 9:16</span>',
    judul: 'Ya, tambah <em>Paket Template Motion</em>',
    isi: '12 template siap pakai: logo reveal, intro, lower third, hook Reels, promo &amp; transisi. Tinggal minta <span class="tl" data-tool="claude"></span>Claude ganti teks &amp; warna, lalu render MP4. <span class="bn">+&nbsp;Bonus 34 sound effect untuk videomu.</span>',
    /* bonus di dalam produk yang sama (zip terpisah: ../Brand | Motionformat | LMS/dist/bonus-sfx-motion-format-v1.0.0.zip).
       Ada → strip timeline SFX berjalan di bawah pratinjau template; null → strip disembunyikan.
       sfx = klip di strip: [nama, lebar px]; bentuk gelombangnya digambar dari nama (lihat `env` di blok Checkout) */
    bonus: { label: 'Bonus · 34 SFX', sfx: [['whoosh', 72], ['pop', 48], ['riser', 92], ['impact', 62], ['ketik', 78], ['glitch', 66], ['kaching', 80], ['swish', 52], ['drop', 70], ['notif', 56], ['zap', 50], ['sting', 86]] },
    coret: 'Rp 99.000',
    badge: 'Khusus di halaman ini',
    ok: '✓ Template + bonus 34 sound effect ditambahkan',
    baris: 'Template + Bonus SFX'
  },   // harga yang tampil di bar Daftar yang menempel di bawah layar HP
  paket: {
    // form checkout memilih produk Scalev yang namanya memuat `nama` (mis. "Motion Course Mandiri"); `item` = cadangan urutan (0 = pertama)
    // SATU PAKET. `nama` dipakai untuk mencocokkan produk Scalev ("Motion Course Mandiri"); `tampil` = tulisan di kartu harga
    // label/ket = nama & penjelasan yang tampil di form checkout (produk Scalev tetap "Motion Course Mandiri")
    mandiri:   { nama: 'Mandiri', tampil: 'Sekali bayar, akses selamanya', harga: 'Rp 249rb', coret: 'Rp 599.000', checkout: '#', item: 0, isi: ISI_DASAR,
                 label: 'Full AI Motion Course<span class="tl" data-tool="claude"></span><span class="tl" data-tool="openai"></span><span class="tl" data-tool="gemini"></span>', ket: '<span class="co-hp">Bisa dari HP, tablet, atau laptop</span><span class="co-ai"><span><span class="tl" data-tool="claude"></span>Claude</span><span><span class="tl" data-tool="openai"></span>ChatGPT</span><span><span class="tl" data-tool="gemini"></span>Gemini</span><span><span class="tl" data-tool="antigravity"></span>Antigravity, bisa gratis</span></span>29 video materi di LMS, tutorial setup tiap AI sudah termasuk. Skill siap pasang, 50+ prompt siap tempel, dan support admin lewat <span class="co-nw"><span class="tl" data-tool="whatsapp"></span>WhatsApp</span>. Bikin explainer &amp; Shorts yang udah bersuara lewat <span class="co-nw"><span class="tl" data-tool="elevenlabs"></span>ElevenLabs</span>. Sekali bayar, akses selamanya.' }   // ket = HTML (logo tool lewat .tl)
  },
  /* video contoh karya: isi dengan link cloud/CDN (mis. cdn.scalev.com) supaya bisa diputar saat di-embed.
     Kalau link belum ada / gagal dimuat, kartu tetap tampil sebagai gambar tanpa tombol play. */
  videos: {   // video di kartu "Gaya kartun" (Isi kelas): diputar di kartunya saat diklik. yt = ID YouTube, mp4 = link MP4 Scalev (opsional, diutamakan)
    /* EXPL2D-VID:mulai */
    hati:        { yt: 'u8lwKOzMAJQ', mp4: '' },
    battuta:     { yt: 'jDI7cZHOfKg', mp4: '' },
    sangkuriang: { yt: '0H8hh3ynXbc', mp4: '' },
    kahfi:       { yt: 'Lj71yvuf7bo', mp4: '' },
    dajjal:      { yt: '2ij9P80WvWI', mp4: '' },
    /* EXPL2D-VID:selesai */
    bulan:   { yt: 'wh1EkBVTyek', mp4: '' },
    everest: { yt: 'yK2z-yTxuP8', mp4: '' },
    tata:    { yt: 'xDmN4rktkpc', mp4: '' },
    dino:    { yt: 'CJZCxaP6HZg', mp4: '' },
    lapas:   { yt: 'llhhwPZRb7U', mp4: '' }
  }};

(function () {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const { logo } = window.MF, { toolLogo, NAME } = window.TOOLS;
  const R = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const fluid = s => s.replace(/width="\d+" height="\d+"/, 'width="100%" height="100%"');

  /* bintang: dibuat sesuai ukuran asli wadahnya (kepadatan sama seperti hero), dibuat ulang saat lebarnya berubah.
     Kartu & panel biru ikut diberi bintang. */
  $$('.feat, .viz.nvz, .askcard').forEach(el => el.insertAdjacentHTML('beforeend', '<svg class="starfield" data-dens="15000"></svg>'));
  // 20 Nov 2026: section krem juga diberi langit bintang (warna tinta, tipis supaya teks tetap terbaca)
  $$('section.cream').forEach(el => el.insertAdjacentHTML('afterbegin', '<svg class="starfield" data-dens="8500"></svg>'));
  let starSeed = 0;
  /* 20 Nov 2026 (permintaan user): bintang 4 sudut + bulat, lebih banyak, ukuran beragam (kecil sampai besar) */
  /* 2 Des 2026: di HP, bintang di belakang rekap isi kelas dibuang supaya teksnya tidak ketutup (desktop tetap) */
  const hapusDiRekap = (svg, host) => {
    const rk = host.querySelector(':scope .incl'); if (!rk || innerWidth > 700) return;
    const H = host.getBoundingClientRect(), K = rk.getBoundingClientRect(), y0 = K.top - H.top - 14, y1 = K.bottom - H.top + 14;
    [...svg.children].forEach(e => { const y = e.hasAttribute('cy') ? +e.getAttribute('cy') : +(/^M[\d.-]+ ([\d.-]+)/.exec(e.getAttribute('d')) || [])[1]; if (y > y0 && y < y1) e.remove(); });
  };
  const drawStars = svg => {
    const host = svg.parentNode, w = host.clientWidth, h = host.clientHeight;
    if (!w || !h || (svg._w === w && Math.abs(svg._h - h) < 80)) return;
    svg._w = w; svg._h = h; svg._k = svg._k || ++starSeed;
    const sec = host.tagName === 'SECTION', cr = host.classList.contains('cream');
    const col = cr ? '#1B2346' : '#FFF3D6', om = cr ? .42 : 1; // krem: tinta navy, opasitas diturunkan
    const n = Math.min(sec ? 620 : 260, Math.max(8, Math.round(w * h / (+svg.dataset.dens || (sec ? 6500 : 20000))))), q = R(svg._k * 131 + 7); let s = '';
    const sp = (X, Y, a) => `M${X} ${(Y - a).toFixed(1)}Q${X} ${Y} ${(X + a).toFixed(1)} ${Y}Q${X} ${Y} ${X} ${(Y + a).toFixed(1)}Q${X} ${Y} ${(X - a).toFixed(1)} ${Y}Q${X} ${Y} ${X} ${(Y - a).toFixed(1)}Z`;
    for (let i = 0; i < n; i++) {
      const X = +(q() * w).toFixed(1), Y = +(q() * h).toFixed(1), t = q(), z = q();
      if (t < .32) { // bintang 4 sudut: kebanyakan kecil, sesekali besar
        const a = z < .08 ? 9 + q() * 6 : 2.6 + z * z * 7.5, o = ((z < .08 ? .95 : .6 + q() * .4) * om).toFixed(2);
        s += `<path class="tw" style="animation-delay:${(q() * 4).toFixed(2)}s;animation-duration:${(2.4 + q() * 2.6).toFixed(1)}s" d="${sp(X, Y, a)}" fill="${col}" opacity="${o}"/>`;
      } else { // titik bulat: dari debu halus sampai bulat besar
        const r = z < .45 ? .6 + q() * .7 : z < .86 ? 1.2 + q() * 1.1 : 2.3 + q() * 1.6, o = ((.25 + q() * .55) * om).toFixed(2);
        s += q() < .35 ? `<circle class="tw2" style="--o:${o};--d:${(2.6 + q() * 3.4).toFixed(1)}s;animation-delay:${(q() * 4).toFixed(2)}s" cx="${X}" cy="${Y}" r="${r.toFixed(1)}" fill="${col}" opacity="${o}"/>`
          : `<circle cx="${X}" cy="${Y}" r="${r.toFixed(1)}" fill="${col}" opacity="${o}"/>`;
      }
    }
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true'); svg.innerHTML = s;
    hapusDiRekap(svg, host);
  };
  const STARS = $$('svg.starfield');
  const noMo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // komet jatuh: 2–3 per section berbintang (bukan kartu), waktu & sudut acak supaya tidak serempak
  // 20 Nov 2026: komet lebih sering & tersebar (biru 3-4, krem 2), panjang beragam; berhenti saat section di luar layar
  if (!noMo) $$('section > svg.starfield').forEach((sv, i) => {
    const sec = sv.parentNode, n = sec.classList.contains('hero') ? 4 : sec.classList.contains('cream') ? 2 : 3, q = R(i * 97 + 13); let h = '';
    for (let j = 0; j < n; j++) h += `<i class="shoot" style="--y:${(q() * 70).toFixed(0)}%;--dl:${(1 + q() * 4 + j * 3.5).toFixed(1)}s;--dur:${(7 + q() * 6).toFixed(1)}s;--a:${(18 + q() * 16).toFixed(0)}deg;--k:${(.32 + q() * .3).toFixed(2)};--w:${(80 + q() * 110).toFixed(0)}px"></i>`;
    sv.insertAdjacentHTML('afterend', `<div class="sky" aria-hidden="true">${h}</div>`);
  });
  if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('diam', !e.isIntersecting)), { rootMargin: '100px 0px' });
    $$('section > svg.starfield').forEach(sv => io.observe(sv.parentNode)); }
  // mata Si Loop di hero mengikuti kursor / jari
  if (!noMo) {
    const HL = $$('.heroloop svg, .fcloop svg'); let px = innerWidth / 2, py = innerHeight / 3, lraf = 0;
    const upd = () => { lraf = 0; HL.forEach(hl => { const r = hl.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
      const dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height / 2), d = Math.hypot(dx, dy) || 1, m = Math.min(1, d / 260) * 5;
      $$('.look', hl).forEach(g => g.style.transform = `translate(${(dx / d) * m}px,${(dy / d) * m}px)`); }); };
    const mv = (x, y) => { px = x; py = y; if (!lraf) lraf = requestAnimationFrame(upd); };
    addEventListener('pointermove', e => mv(e.clientX, e.clientY), { passive: true });
    addEventListener('touchstart', e => mv(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  }
  STARS.forEach(drawStars);
  if ('ResizeObserver' in window) { const so = new ResizeObserver(es => es.forEach(e => $$(':scope > svg.starfield', e.target).forEach(drawStars))); STARS.forEach(s => so.observe(s.parentNode)); }
  else addEventListener('resize', () => STARS.forEach(drawStars));

  /* logo & maskot Si Loop */
  $$('[data-logo-mini]').forEach(el => el.innerHTML = logo('loop', 'malam', { size: 18, style: 'flat', pad: .95 }));
  $$('[data-logo-small]').forEach(el => el.innerHTML = logo('loop', 'malam', { size: 32, style: 'flat', pad: .95 }));
  $$('[data-logo-chip]').forEach(el => el.innerHTML = logo('loop', 'malam', { size: 26, style: 'flat', pad: .9 }));
  $$('[data-mascot]').forEach(el => {
    const m = el.dataset.mascot;
    el.innerHTML = fluid(logo('loop', 'malam', { size: 200, face: { mood: m === 'senang' ? '' : m } }));
  });

  /* logo tools: tampil setiap kali tool disebut */
  $$('.tl[data-tool]').forEach(el => el.innerHTML = toolLogo(el.dataset.tool, 64));
  $$('[data-chip]').forEach(el => { const k = el.dataset.chip; el.innerHTML = toolLogo(k, 26) + `<span>${el.dataset.label || NAME[k]}</span>`; });

  /* hero: animasi "cuma ngobrol, jadi video" (diadaptasi dari Reels #5).
     JavaScript murni tanpa library & tanpa file video, supaya tetap jalan saat di-embed di platform mana pun.
     Setiap frame dihitung dari waktu T (0–16 dtk, berulang): prompt diketik → Claude menulis kode
     → adegan terbangun keping demi keping → "diputar" sebagai video: mobil melaju, Bulan tetap mengikuti. */
  (function studio() {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const PROMPT = 'bikinin explainer kartun: kenapa Bulan ngikutin mobil kita?';
    const SAY = 'Siap! Aku bangun adegannya dulu ya…', SAY_DONE = 'Selesai! ✓ bulan-mengikuti-kita.mp4';
    const k = t => `<span class="k">${t}</span>`, f = t => `<span class="f">${t}</span>`, str = t => `<span class="s">${t}</span>`;
    /* 30 Okt 2026: baris kode ASLI dari project Bulan (../Motion explainer cartoon/bulan-mengikuti/index.html), urut sesuai keping adegan */
    const n = t => `<span class="s">${t}</span>`, q = t => `<span class="s">'${t}'</span>`;
    const CODE = [
      '<span class="c">/* ADEGAN 1 — hook: Bulan di jendela */</span>',
      `${f('strip')}(${q('#A-mtn')},${n(2400)},${n(1080)},()=>${f('mountain')}(${n(300)},${n(780)},${n(900)},${n(330)},${n(31)})`,
      `$(${q('#moonA .boil')}).innerHTML=${f('moonSVG')}(${n(380)},${n(21)});`,
      `${f('strip')}(${q('#A-house')},${n(2400)},${n(1080)},()=>{${k('let')} o=${q('')};`,
      `${f('strip')}(${q('#A-pole')},${n(2400)},${n(1080)},()=>{${k('for')}(${k('let')} i=${n(0)};i<${n(3)};i++)`,
      `$(${q('#carA .boil')}).innerHTML=${f('carSVG')}(${n(640)},${n(91)});`,
      `${f('say')}(${q('#t1')},${n(3.05)});`,
      `${f('draw')}(${q('#ringA path')},${n(7.6)},${n('.75')});`,
      `${f('scrib')}(${q('#h1')},${n(10.5)},${n('.7')});`
    ];
    $('#sCode').innerHTML = CODE.map(h => `<div>${h}</div>`).join('');
    $('#sMe').textContent = PROMPT;

    /* 30 Okt 2026: adegan = ADEGAN 1 render asli "Kenapa Bulan Mengikuti Kita?" (../Motion explainer cartoon/bulan-mengikuti/index.html).
       Fungsi gambar (gunting kertas, bulan, mobil, gunung, rumah, pohon, tiang, semak) & koordinat 1920×1080 disalin dari sana.
       Supaya ringan: tiap lapisan yang bergeser dipotong ke pita tingginya sendiri dan digambar seukuran kotak preview (bukan 1920 px),
       gerak hanya transform (geser lapisan, mobil, roda), tanpa grain/kamera/audio. */
    const RA = (() => {
      const Rn = seed => { let s = (seed * 9301 + 49297) % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647, (s - 1) / 2147483646); };
      const f1 = v => v.toFixed(1);
      const smooth = p => { const n = p.length; let d = `M${f1(p[0][0])},${f1(p[0][1])}`;
        for (let i = 0; i < n; i++) { const p0 = p[(i - 1 + n) % n], p1 = p[i], p2 = p[(i + 1) % n], p3 = p[(i + 2) % n];
          d += `C${f1(p1[0] + (p2[0] - p0[0]) / 6)},${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)},${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])},${f1(p2[1])}`; }
        return d + 'Z'; };
      const blob = (cx, cy, r, seed, amp = .04, n = 16, ry = r) => { const q = Rn(seed), p = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = 1 + amp * (q() * 2 - 1); p.push([cx + Math.cos(a) * r * k, cy + Math.sin(a) * ry * k]); } return smooth(p); };
      const cut = (pts, seed, amp = 3) => { const q = Rn(seed), o = [], n = pts.length;
        for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; o.push([a[0] + (q() - .5) * amp, a[1] + (q() - .5) * amp]); o.push([(a[0] + b[0]) / 2 + (q() - .5) * amp * 1.5, (a[1] + b[1]) / 2 + (q() - .5) * amp * 1.5]); }
        return 'M' + o.map(p => f1(p[0]) + ',' + f1(p[1])).join('L') + 'Z'; };
      const rect = (x, y, w, h, seed, amp = 3) => cut([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], seed, amp);
      const P = (d, fill, x = '') => `<path d="${d}" fill="${fill}" ${x}/>`;
      const SH = (d, dx = 6, dy = 8, a = .34) => `<path d="${d}" fill="rgba(4,6,22,${a})" transform="translate(${dx} ${dy})"/>`;
      const piece = (d, fill) => SH(d) + P(d, fill);
      const moon = (size, seed) => { const c = size / 2, r = size * .25, e = r * .075;
        let s = `<defs><radialGradient id="mfRAh"><stop offset="0" stop-color="#FBEAB8" stop-opacity=".55"/><stop offset=".45" stop-color="#FBEAB8" stop-opacity=".16"/><stop offset="1" stop-color="#FBEAB8" stop-opacity="0"/></radialGradient></defs>`;
        s += `<circle cx="${c}" cy="${c}" r="${size * .5}" fill="url(#mfRAh)"/>`;
        const body = blob(c, c, r, seed, .025, 20); s += SH(body, r * .05, r * .07, .3) + P(body, '#FBEAB8');
        s += P(blob(c + r * .12, c + r * .1, r * .9, seed + 3, .03, 18), 'rgba(234,208,140,.45)');
        [[-.42, -.4, .16], [.38, .34, .2], [.5, -.3, .11], [-.3, .5, .12]].forEach((k, i) => s += P(blob(c + k[0] * r, c + k[1] * r, k[2] * r, seed + 10 + i, .08, 10), '#E8CB85'));
        s += `<ellipse cx="${c - r * .3}" cy="${c - r * .02}" rx="${e}" ry="${e * 1.35}" fill="#3A3350"/><ellipse cx="${c + r * .12}" cy="${c - r * .02}" rx="${e}" ry="${e * 1.35}" fill="#3A3350"/><circle cx="${c - r * .3 + e * .35}" cy="${c - r * .02 - e * .5}" r="${e * .35}" fill="#FFF3D6"/><circle cx="${c + r * .12 + e * .35}" cy="${c - r * .02 - e * .5}" r="${e * .35}" fill="#FFF3D6"/>`;
        s += `<path d="M${c - r * .17} ${c + r * .2} q${r * .08} ${r * .09} ${r * .16} 0" fill="none" stroke="#3A3350" stroke-width="${r * .04}" stroke-linecap="round"/>`;
        s += `<circle cx="${c - r * .5}" cy="${c + r * .17}" r="${r * .09}" fill="#FF8C7A" opacity=".45"/><circle cx="${c + r * .3}" cy="${c + r * .17}" r="${r * .09}" fill="#FF8C7A" opacity=".45"/>`;
        return s; };
      const car = seed => { const g = [`<defs><linearGradient id="mfRAb" x1="0" x2="1"><stop offset="0" stop-color="#FFE39A" stop-opacity=".5"/><stop offset="1" stop-color="#FFE39A" stop-opacity="0"/></linearGradient></defs><path d="M570 116 L900 60 L900 200 L570 128Z" fill="url(#mfRAb)"/>`];
        g.push(`<ellipse cx="300" cy="186" rx="280" ry="12" fill="rgba(3,5,18,.45)"/>`);
        g.push(piece(cut([[40, 150], [48, 108], [120, 92], [190, 36], [380, 32], [450, 92], [560, 104], [580, 130], [578, 165], [44, 165]], seed, 5), '#E4553B'));
        g.push(P(cut([[48, 150], [578, 150], [578, 165], [44, 165]], seed + 1, 3), '#B43A28'));
        g.push(P(cut([[200, 48], [285, 46], [285, 92], [150, 94]], seed + 2, 4), '#22305E'));
        g.push(P(cut([[300, 46], [372, 44], [430, 92], [300, 92]], seed + 3, 4), '#22305E'));
        g.push(P(blob(250, 78, 17, seed + 4, .05, 12), '#E0A77A')); g.push(P(blob(247, 68, 16, seed + 5, .06, 12, 10), '#2A1E2E'));
        g.push(P(rect(292, 46, 8, 48, seed + 6, 2), '#B43A28')); g.push(P(rect(330, 106, 34, 8, seed + 7, 2), '#7C2A1E'));
        g.push(P(blob(566, 120, 11, seed + 8, .1, 10), '#FFE08A')); g.push(P(blob(50, 118, 9, seed + 9, .1, 10), '#FF6B57'));
        const wheel = cx => `<g class="ra-wh" data-cx="${cx}">${P(blob(cx, 160, 38, seed + cx, .03, 14), '#171826')}${P(blob(cx, 160, 17, seed + cx + 1, .05, 10), '#FFF3D6')}<path d="M${cx - 12} 160 L${cx + 12} 160 M${cx} 148 L${cx} 172" stroke="#171826" stroke-width="5" stroke-linecap="round"/></g>`;
        g.push(wheel(150), wheel(470)); return g.join(''); };
      const pine = (x, b, h, s, c1 = '#1D4A4A', c2 = '#2A6358') => { let o = P(rect(x - 7, b - h * .18, 14, h * .2, s, 2), '#3B2A2A');
        for (let i = 0; i < 3; i++) { const y0 = b - h * .12 - i * h * .26, w = h * (.42 - i * .09); o += piece(cut([[x - w, y0], [x + w, y0], [x, y0 - h * .42]], s + i, 5), i % 2 ? c2 : c1); } return o; };
      const roundTree = (x, b, h, s) => P(rect(x - 8, b - h * .45, 16, h * .46, s, 2), '#3B2A2A') + piece(blob(x, b - h * .62, h * .34, s + 1, .12, 12), '#27605A') + P(blob(x - h * .08, b - h * .7, h * .16, s + 2, .12, 10), 'rgba(143,227,200,.14)');
      const house = (x, b, w, h, s, wall = '#394A82', roof = '#27325F') => { let o = piece(rect(x, b - h, w, h, s, 3), wall);
        o += piece(cut([[x - w * .1, b - h], [x + w * 1.1, b - h], [x + w * .5, b - h - w * .5]], s + 1, 4), roof);
        const q = Rn(s + 2), nx = Math.max(1, Math.round(w / 70));
        for (let i = 0; i < nx; i++) { const wx = x + w * (i + .5) / nx - 14, lit = q() > .25; o += P(rect(wx, b - h * .72, 28, 30, s + 3 + i, 2), lit ? '#FFD27A' : '#1B2348'); } return o; };
      const pole = (x, top, b, s) => SH(rect(x - 9, top, 18, b - top, s, 2)) + P(rect(x - 9, top, 18, b - top, s, 2), '#6A4838') + piece(rect(x - 70, top + 26, 140, 14, s + 1, 2), '#5A3B2E') + P(blob(x - 56, top + 20, 7, s + 2, .1, 8), '#C9D4E8') + P(blob(x + 56, top + 20, 7, s + 3, .1, 8), '#C9D4E8');
      const mountain = (x, b, w, h, s, c = '#2C3B70', ridge = '#3A4C88') => piece(cut([[x - w / 2, b], [x + w / 2, b], [x + w * .06, b - h]], s, 8), c) + P(cut([[x + w * .06, b - h], [x + w / 2, b], [x + w * .18, b]], s + 1, 6), ridge) + P(cut([[x + w * .06, b - h], [x + w * .06 + w * .11, b - h * .72], [x + w * .03, b - h * .78], [x - w * .08, b - h * .7]], s + 2, 4), 'rgba(255,243,214,.55)');
      const bush = (x, b, w, h, s) => P(blob(x, b, w, s, .14, 12, h), '#0F1B34');
      /* lapisan yang bergeser: [nama, pita y0–y1, faktor kecepatan asli, isi 1 periode 2400 px] */
      const LAY = [
        ['mtn', 400, 800, .03, () => mountain(300, 780, 900, 330, 31) + mountain(900, 780, 760, 250, 32, '#27366A', '#33457F') + mountain(1500, 780, 1000, 360, 33) + mountain(2100, 780, 700, 230, 34, '#27366A', '#33457F')],
        ['house', 590, 815, .14, () => { let o = ''; const q = Rn(41); for (let x = 80; x < 2400; x += 260 + Math.floor(q() * 160)) o += house(x, 800, 110 + q() * 60, 70 + q() * 40, Math.floor(q() * 900)); return o; }],
        ['tree', 580, 850, .42, () => { let o = ''; const q = Rn(51); for (let x = 60; x < 2340; x += 150 + Math.floor(q() * 170)) o += q() < .55 ? pine(x, 835, 150 + q() * 80, Math.floor(q() * 900)) : roundTree(x, 835, 140 + q() * 60, Math.floor(q() * 900)); return o; }],
        ['pole', 505, 850, .9, () => { let o = ''; for (let i = 0; i < 3; i++) o += pole(150 + i * 800, 520, 840, 60 + i); for (let i = 0; i < 3; i++) { const x = 150 + i * 800; o += `<path d="M${x - 56} 548 Q${x + 344} 610 ${x + 744} 548 M${x + 56} 548 Q${x + 456} 604 ${x + 856} 548" fill="none" stroke="rgba(201,212,232,.45)" stroke-width="3"/>`; } return o; }],
        ['dash', 896, 922, 1, () => { let o = ''; for (let x = 0; x < 2400; x += 240) o += P(rect(x, 904, 120, 12, 80 + x, 2), '#F2E3B3'); return o; }],
        ['front', 960, 1100, 1.7, () => { let o = ''; const q = Rn(61); for (let x = 0; x < 2400; x += 190 + Math.floor(q() * 230)) o += bush(x, 1090, 90 + q() * 70, 55 + q() * 50, Math.floor(q() * 900)); return o; }]
      ];
      const pct = (v, of) => (v / of * 100).toFixed(3) + '%';
      const box = (x, y, w, h) => `left:${pct(x, 1920)};top:${pct(y, 1080)};width:${pct(w, 1920)};height:${pct(h, 1080)}`;
      const lay = ([nm, y0, y1, , make]) => { const one = make(); return `<svg class="ra-l ra-${nm}" viewBox="0 ${y0} 4800 ${y1 - y0}" preserveAspectRatio="none" style="${box(0, y0, 4800, y1 - y0)}"><g>${one}</g><g transform="translate(2400 0)">${one}</g></svg>`; };
      let stars = ''; { const q = Rn(11); for (let i = 0; i < 95; i++) { const x = -240 + q() * 2400, y = -160 + q() * 800, r = 1.4 + q() * 3.2;
        if (q() < .18) { const a = r * 2.6; q(); q(); stars += `<path d="M${f1(x)} ${f1(y - a)}Q${f1(x)} ${f1(y)} ${f1(x + a)} ${f1(y)}Q${f1(x)} ${f1(y)} ${f1(x)} ${f1(y + a)}Q${f1(x)} ${f1(y)} ${f1(x - a)} ${f1(y)}Q${f1(x)} ${f1(y)} ${f1(x)} ${f1(y - a)}Z" fill="#FFF3D6" opacity=".8"/>`; }
        else { const ph = q(); q(); stars += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="#FFF3D6" opacity="${(.5 + ph / 6.28 * .45).toFixed(2)}"/>`; } } }
      const road = piece(rect(-300, 832, 2600, 170, 71, 4), '#232842') + P(rect(-300, 826, 2600, 12, 72, 2), '#3B4270') + P(rect(-300, 996, 2600, 260, 73, 3), '#101A33');
      const ra = $('#mfRA');
      ra.innerHTML = `<svg class="ra-sky" viewBox="0 0 1920 1080" style="${box(0, 0, 1920, 1080)}">${stars}</svg>`
        + `<svg class="ra-cut ra-moon" viewBox="0 0 380 380" style="${box(1210, 60, 380, 380)}">${moon(380, 21)}</svg>`
        + lay(LAY[0]) + lay(LAY[1]) + lay(LAY[2]) + lay(LAY[3])
        + `<svg class="ra-road" viewBox="0 820 1920 260" preserveAspectRatio="none" style="${box(0, 820, 1920, 260)}">${road}</svg>` + lay(LAY[4])
        + `<svg class="ra-cut ra-car" viewBox="0 0 640 200" style="${box(640, 790, 640, 200)}">${car(91)}</svg>` + lay(LAY[5])
        + `<svg class="ra-anno" viewBox="0 0 1920 1080" style="${box(0, 0, 1920, 1080)}"><path class="ra-ring" pathLength="1" d="${blob(1400, 250, 150, 5, .05, 14)}" stroke="#FF6B57" stroke-width="8"/><path class="ra-arr" pathLength="1" d="M1290 380 C1180 470 1120 560 1060 720 M1060 720 L1052 676 M1060 720 L1093 694" stroke="#8FE3C8" stroke-width="7"/></svg>`
        + `<div class="ra-hand" style="left:${pct(1245, 1920)};top:${pct(425, 1080)}">kok ngikut terus?</div>`
        + `<div class="ra-line" style="left:${pct(120, 1920)};top:${pct(110, 1080)}"><span class="w">Kenapa</span><span class="w">Bulan</span><span class="w ra-hl"><i></i><span>ikut kita?</span></span></div>`;
      const fit = () => { ra.style.fontSize = (ra.clientWidth / 19.2).toFixed(2) + 'px'; };
      fit(); if ('ResizeObserver' in window) new ResizeObserver(fit).observe(ra); else addEventListener('resize', fit);
      return { ra, sky: $('.ra-sky', ra), moon: $('.ra-moon', ra), car: $('.ra-car', ra), road: $('.ra-road', ra), ring: $('.ra-ring', ra), arr: $('.ra-arr', ra), hand: $('.ra-hand', ra),
        words: $$('.ra-line .w', ra), hl: $('.ra-hl i', ra), wheels: $$('.ra-wh', ra), L: LAY.map(l => ({ el: $('.ra-' + l[0], ra), f: l[3] })) };
    })();

    const el = id => document.getElementById(id);
    const E = { type: el('sType'), ph: el('sPh'), input: el('sInput'), send: el('sSend'), me: el('sMe'), ai: el('sAi'), say: el('sSay'),
      flash: el('sFlash'), done: el('sDone'), lbl: el('sLbl'), bar: el('sBar') };
    const LN = $$('#sCode div');

    /* easing & helper waktu */
    const cl = v => v < 0 ? 0 : v > 1 ? 1 : v;
    const seg = (T, a, d) => cl((T - a) / d);
    const back = (p, s = 1.7) => 1 + (s + 1) * Math.pow(p - 1, 3) + s * Math.pow(p - 1, 2);
    const out3 = p => 1 - Math.pow(1 - p, 3);
    const inOut = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    const css = (e, o, tf) => { e.style.opacity = o.toFixed(3); if (tf !== undefined) e.style.transform = tf; };
    const setText = (e, s, key) => { if (e[key] !== s) { e.textContent = s; e[key] = s; } };
    const hash = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
    const rise = (e, p, dy) => css(e, cl(p * 2), `translate3d(0,${(dy * (1 - back(p, 1.3))).toFixed(2)}%,0)`);

    /* Adegan mulai terbangun di 2,3 dtk seiring baris kodenya, "video" diputar di 5,1 dtk. */
    const DUR = 10.4, PLAY = 5.1, OUT = 9.8, SA = 1400;
    function render(T) {
      /* 1 · ketik prompt lalu kirim */
      E.ph.style.display = T < .2 ? 'inline' : 'none';
      setText(E.type, PROMPT.slice(0, Math.round(seg(T, .2, 1) * PROMPT.length)), '_t');
      const inp = seg(T, 1.35, .3); css(E.input, 1 - inp, `translateY(${16 * inp}px)`);
      const sp = seg(T, 1.2, .38), sc = sp === 0 || sp === 1 ? 1 : sp < .21 ? 1 - .22 * sp / .21 : sp < .53 ? .78 + .37 * (sp - .21) / .32 : 1.15 - .15 * (sp - .53) / .47;
      E.send.style.transform = `scale(${sc})`;
      const mi = seg(T, 1.3, .4), mo = inOut(seg(T, 1.95, .35)), mb = back(mi, 1.6);
      css(E.me, cl(mi * 2) * (1 - mo), `translateY(${30 * (1 - mb) - 40 * mo}px) scale(${.92 + .08 * mb})`);

      /* 2 · Claude membalas dan menulis kode asli */
      const ai = seg(T, 1.95, .35), aiOut = seg(T, OUT, .4);
      css(E.ai, cl(ai * 2) * (1 - aiOut), `translateY(${20 * (1 - back(ai, 1.6))}px)`);
      setText(E.say, T < PLAY ? SAY.slice(0, Math.round(seg(T, 2, .5) * SAY.length)) : SAY_DONE, '_t');
      LN.forEach((l, i) => { const t = 2.3 + i * .2; l.style.display = T >= t ? 'block' : 'none'; l.style.opacity = seg(T, t, .12); });

      /* 3 · adegan asli terbangun keping demi keping, seiring baris kodenya */
      RA.ra.style.opacity = (Math.min(seg(T, 2.3, .3), 1 - seg(T, OUT, .4))).toFixed(3);
      const play = T >= PLAY, v = play ? T - PLAY : 0, dA = SA * v;
      const m = seg(T, 2.5, .45), h = seg(T, 2.9, .4), pl = seg(T, 3.1, .35);
      RA.L.forEach((L, i) => { const p = i === 0 ? m : i < 3 ? seg(T, 2.9 + (i - 1) * .06, .4) : pl;
        const x = -(300 + (dA * L.f) % 2400) / 48;
        L.el.style.opacity = cl(p * 2).toFixed(3); L.el.style.transform = `translate3d(${x.toFixed(3)}%,${((i < 3 ? 30 : 12) * (1 - back(p, 1.3))).toFixed(2)}%,0)`; });
      css(RA.road, cl(pl * 2));
      const mn = seg(T, 2.7, .4), st = Math.floor(T * 8);
      const boil = i => play ? `translate(${((hash(st, i) - .5) * 2.4 / 19.2).toFixed(3)}%,${((hash(i, st) - .5) * 2.4 / 10.8).toFixed(3)}%) rotate(${((hash(st + 3, i) - .5) * 1.1).toFixed(2)}deg)` : '';
      css(RA.moon, cl(mn * 3), `scale(${(.6 + .4 * back(mn, 2.2)).toFixed(3)}) ${boil(1)}`);
      const cr = seg(T, 3.3, .6);
      css(RA.car, cl(cr * 3), `translate3d(${(-110 * (1 - out3(cr))).toFixed(2)}%,${play ? (Math.sin(T * 17) * 0.8).toFixed(2) : 0}%,0) ${boil(2)}`);
      const rot = ((SA * (T - 3.3) / 38) * 57.3) % 360;
      RA.wheels.forEach(w => w.setAttribute('transform', `rotate(${rot.toFixed(1)} ${w.dataset.cx} 160)`));
      RA.words.forEach((w, i) => { const p = seg(T, 3.5 + i * .09, .6); css(w, cl(p * 2.5), `translateY(${(70 * (1 - back(p, 1.7))).toFixed(1)}%) scaleY(${(1.3 - .3 * cl(p * 1.6)).toFixed(3)}) rotate(${(-4 * (1 - cl(p * 1.6))).toFixed(2)}deg)`); });
      RA.hl.style.transform = `scaleX(${out3(seg(T, 3.75, .45)).toFixed(3)}) skewX(-6deg)`;
      RA.ring.style.strokeDashoffset = (1 - inOut(seg(T, 3.7, .5))).toFixed(3);
      RA.arr.style.strokeDashoffset = (1 - inOut(seg(T, 3.9, .5))).toFixed(3);
      const hd = seg(T, 4, .6); RA.hand.style.clipPath = `inset(-40% ${((1 - hd) * 100).toFixed(1)}% -40% -10%)`; RA.hand.style.opacity = hd > 0 ? 1 : 0;
      const dn = seg(T, 4.5, .3); css(E.done, cl(dn * 2) * (1 - seg(T, OUT, .4)), `scale(${.5 + .5 * back(dn, 2.4)})`);

      /* 4 · kilat, lalu adegan diputar seperti video aslinya: lapisan bergeser beda kecepatan, Bulan tetap di tempat */
      const fp = seg(T, PLAY - .12, .5); E.flash.style.opacity = fp === 0 || fp === 1 ? 0 : fp < .23 ? .9 * fp / .23 : .9 * (1 - (fp - .23) / .77);
      setText(E.lbl, T < PLAY ? 'preview' : '▶ diputar', '_t');
      E.bar.style.transform = `scaleX(${T < PLAY ? 0 : seg(T, PLAY, OUT - PLAY)})`;
    }

    if (reduce) { render(8.6); return; }
    // loop hanya berjalan saat studio terlihat & tab aktif (berhenti total di luar layar supaya ringan di HP)
    let T = 0, last = 0, visible = true, raf = 0;
    const frame = now => { if (!visible || document.hidden) { raf = 0; return; }
      const dt = last ? Math.min(.1, (now - last) / 1000) : 0; last = now; T = (T + dt) % DUR; render(T); raf = requestAnimationFrame(frame); };
    const go = () => { if (!raf && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { visible = e.isIntersecting; go(); }).observe(el('studio'));
    document.addEventListener('visibilitychange', go);
    go();
  })();

  /* slider materi: geser/panah/thumbnail. Slide buatan kode (.cv) diskalakan dari kanvas 800×700. */
  (function gallery() {
    const track = $('#gTrack'), slides = [...track.children], th = $('#gThumbs'), dots = $('#gDots'), N = slides.length;
    th.innerHTML = slides.map((sl, i) => `<button type="button" aria-label="Lihat slide ${i + 1}">${sl.innerHTML}</button>`).join('');
    dots.innerHTML = slides.map((_, i) => `<button type="button" role="tab" aria-label="Slide ${i + 1}"></button>`).join('');
    const tbs = [...th.children], dbs = [...dots.children];
    const fit = () => $$('.cv', $('.gallery')).forEach(c => { const w = c.parentNode.clientWidth; if (w) c.style.transform = `scale(${w / 800})`; });
    let idx = -1, holdUntil = 0;
    const hold = () => { holdUntil = Date.now() + 8000; };
    let pageAt = 0; addEventListener('scroll', () => { pageAt = Date.now(); }, { passive: true });
    const idle = () => Date.now() - pageAt > 1500;   // 3 Des 2026: halaman sedang di-scroll → carousel diam
    const go = i => { const n = (i + N) % N; track.scrollTo({ left: n * track.clientWidth, behavior: 'smooth' }); };
    const sync = () => {
      const i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
      if (i === idx) return; idx = i;
      tbs.forEach((b, j) => b.setAttribute('aria-current', j === i));
      dbs.forEach((b, j) => b.setAttribute('aria-selected', j === i));
      const b = tbs[i]; if (b) th.scrollTo({ left: b.offsetLeft - (th.clientWidth - b.offsetWidth) / 2, behavior: idle() ? 'smooth' : 'auto' });
    };
    track.addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true });
    tbs.forEach((b, j) => b.addEventListener('click', () => { hold(); go(j); }));
    dbs.forEach((b, j) => b.addEventListener('click', () => { hold(); go(j); }));
    fit(); sync();
    if ('ResizeObserver' in window) new ResizeObserver(() => { fit(); track.scrollLeft = idx * track.clientWidth; }).observe(track); else addEventListener('resize', fit);

    /* geser otomatis tiap 3,5 detik lalu kembali ke awal; berhenti sebentar saat disentuh/disorot, dan saat tidak terlihat */
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let visible = false, hover = false;
    const gal = $('.gallery');
    gal.addEventListener('mouseenter', () => hover = true); gal.addEventListener('mouseleave', () => hover = false);
    ['touchstart', 'pointerdown', 'wheel'].forEach(ev => track.addEventListener(ev, hold, { passive: true }));
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => visible = e.isIntersecting, { threshold: .4 }).observe(track); else visible = true;
    setInterval(() => { if (visible && !hover && !document.hidden && idle() && Date.now() > holdUntil) go(idx + 1); }, 3500);
  })();

  /* pilihan paket: harga, isi, tombol daftar, dan bar bawah ikut berubah */
  /* animasi harga: angka naik dari 0 (atau dari harga sebelumnya) sampai harga paket, format "Rp 249rb" / "Rp 249.000" tetap terjaga */
  const reduceMo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const numOf = t => { const m = String(t).match(/\d[\d.]*/); return m ? +m[0].replace(/\./g, '') : 0; };
  const countTo = (el, text, from = 0, dur = 1000, done) => {
    const m = String(text).match(/\d[\d.]*/);
    if (!m || reduceMo) { el.textContent = text; if (done) done(); return; }
    const pre = text.slice(0, m.index), suf = text.slice(m.index + m[0].length), to = numOf(text), dots = m[0].includes('.');
    const fmt = n => dots ? n.toLocaleString('id-ID') : String(n), t0 = performance.now();
    cancelAnimationFrame(el._raf);
    const step = now => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = pre + fmt(Math.round(from + (to - from) * e)) + suf;
      if (k < 1) el._raf = requestAnimationFrame(step); else { el.textContent = text; if (done) done(); }
    };
    el._raf = requestAnimationFrame(step);
  };
  const priceBox = $('#priceBox');
  let priceSeen = false;
  const playPrice = (from, delay) => {
    const p = CONFIG.paket[priceBox.dataset.plan];
    if (reduceMo) return;
    priceBox.classList.remove('go'); void priceBox.offsetWidth; priceBox.classList.add('go');
    clearTimeout(priceBox._t);
    $('#pNow').textContent = p.harga.replace(/\d[\d.]*/, from.toLocaleString('id-ID'));
    priceBox._t = setTimeout(() => countTo($('#pNow'), p.harga, from, 900), delay);
  };

  function pickPlan(key) {
    const p = CONFIG.paket[key]; if (!p) return;
    const prev = priceBox.dataset.plan ? numOf(CONFIG.paket[priceBox.dataset.plan].harga) : 0;
    priceBox.dataset.plan = key; $('#pNormal').textContent = p.coret;
    if (priceSeen) playPrice(prev, 150); else $('#pNow').textContent = p.harga;
    // isi paket: materi utama untuk semua paket + kotak bonus yang terkunci (Mandiri) / terbuka (Kreator)
    if (!$('#pIncl').children.length) {
      $('#pIncl').innerHTML = ISI_GRUP.map(([n, isi]) => `<div class="ig"><h4>${n}</h4><ul>${isi.map(t => `<li><span>${t}</span></li>`).join('')}</ul></div>`).join('');
      $$('.tl[data-tool]', $('#pIncl')).forEach(el => el.innerHTML = toolLogo(el.dataset.tool, 64));
    }
    const buy = $('#pBuy'); buy.textContent = `Akses Sekarang (${p.harga})`;
    if (p.checkout && p.checkout !== '#') { buy.href = p.checkout; buy.target = '_blank'; buy.rel = 'noopener'; } else { buy.href = '#harga'; buy.removeAttribute('target'); }
  }
  pickPlan(CONFIG.paketAwal);
  { const sp = CONFIG.paket[CONFIG.paketSticky] || CONFIG.paket[CONFIG.paketAwal]; $('#stPrice').textContent = sp.harga; $('#stName').textContent = 'Motion Course · sekali bayar'; }

  /* pertama kali tiket harga terlihat: harga coret dicoret, harga dihitung naik, lalu dilingkari (SEKALI saja, supaya ringan) */
  if (!reduceMo && 'IntersectionObserver' in window) {
    priceBox.classList.add('anim');
    const po = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      po.disconnect(); priceSeen = true; playPrice(0, 350);
    }, { threshold: .5 });
    po.observe($('#tiket'));
  }


  /* countdown harga spesial */
  const dealBox = $('#dealBox');
  if (!CONFIG.deadline) dealBox.hidden = true;
  else {
    const end = new Date(CONFIG.deadline).getTime(), pad = n => String(n).padStart(2, '0');
    const tick = () => {
      const ms = Math.max(0, end - Date.now());
      if (!ms) { dealBox.hidden = true; return; }
      $('#dealT').textContent = `${Math.floor(ms / 864e5)} hari ${pad(Math.floor(ms / 36e5) % 24)}:${pad(Math.floor(ms / 6e4) % 60)}:${pad(Math.floor(ms / 1e3) % 60)}`;
    };
    tick(); setInterval(tick, 1000);
  }

  /* thumbnail dari CDN; kalau gagal dimuat, pakai file lokal */
  $$('img[data-fallback]').forEach(img => {
    const fb = () => { if (img.src.indexOf(img.dataset.fallback) < 0) img.src = img.dataset.fallback; };
    img.addEventListener('error', fb, { once: true });
    if (img.complete && !img.naturalWidth) fb();
  });


  /* visual buatan kode (.viz > .cvs): kanvas ukuran tetap diskalakan mengikuti lebar bingkainya */
  const fitViz = v => { const c = v.firstElementChild, w = parseFloat(getComputedStyle(v).getPropertyValue('--w')); if (c && c.classList.contains('cvs') && v.clientWidth && w) c.style.transform = `scale(${v.clientWidth / w})`; };
  const VIZ = $$('.viz');
  VIZ.forEach(fitViz);
  if ('ResizeObserver' in window) { const ro = new ResizeObserver(es => es.forEach(e => fitViz(e.target))); VIZ.forEach(v => ro.observe(v)); }
  else addEventListener('resize', () => VIZ.forEach(fitViz));

  /* pemisah section bergelombang: warna gelombang = warna section tetangga, jadi perpindahannya menyatu */
  const WAVE_C = { cream: '#FFF3D6', deep: '#0D1533' };
  const WAVE_P = [
    'M0 100V58C240 8 480 8 720 48S1200 92 1440 38V100Z',
    'M0 100V34C300 96 620 96 900 50S1300 16 1440 56V100Z',
    'M0 100V70C360 18 720 92 1080 40C1250 16 1360 28 1440 48V100Z'
  ];
  let wk = 0;
  $$('[data-wave-t],[data-wave-b]').forEach(s => {
    [['t', s.dataset.waveT], ['b', s.dataset.waveB]].forEach(([pos, c]) => {
      if (!c) return;
      s.insertAdjacentHTML('afterbegin', `<svg class="wave ${pos}" viewBox="0 0 1440 100" preserveAspectRatio="none" aria-hidden="true"><path d="${WAVE_P[wk++ % WAVE_P.length]}" fill="${WAVE_C[c] || c}"/></svg>`);
      s.classList.add('wv-' + pos);
    });
  });

  /* animasi visual berhenti saat di luar layar supaya ringan di HP */
  if ('IntersectionObserver' in window) {
    const vo = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('off', !e.isIntersecting)), { rootMargin: '120px' });
    VIZ.forEach(v => vo.observe(v));
  }

  /* tab "cocok buat kamu?" (bisa pakai panah kiri/kanan) */
  /* peragaan 6 langkah (section #cara): JS murni, setiap frame dihitung dari waktu T; langkah di samping ikut menyala.
     Pola dari LP Realistic Content (panggung + daftar langkah yang bisa diklik). */
  (function caraDemo() {
    const dm = $('#mfDemo'); if (!dm) return;
    const ls = $$('#mfSteps li'), g = id => document.getElementById(id), q = (s2) => $$(s2, dm);
    const fitK = () => dm.style.setProperty('--k', dm.clientWidth / 800); fitK();
    if ('ResizeObserver' in window) new ResizeObserver(fitK).observe(dm); else addEventListener('resize', fitK);
    const MF_T0 = [0, 3.2, 6.4, 9.8, 13.2, 16.6], DUR = 20.4;
    const NAMA = ['Pasang skill', 'Ceritain idemu', 'Pilih 1 dari 3 konsep', 'Cek naskah & suara', 'Tunggu dirender', 'Revisi 1 kalimat'];
    const CMD = 'pasang skill motion-format', IDE = g('mfD2m').textContent, SAY = 'Siap! Aku siapin 3 konsep dulu ya…', REV = 'tambahin label luas km²-nya ya';
    const S = q('.dm-s'), d1li = q('.d1 li'), kc = q('.d3 .kc'), nr = q('.d4 .nr'), wv = q('#mfD4w i'), tg = q('.d5 .tg');
    const cl = v => v < 0 ? 0 : v > 1 ? 1 : v, seg = (T, a, d) => cl((T - a) / d);
    const back = (p, k = 1.7) => 1 + (k + 1) * Math.pow(p - 1, 3) + k * Math.pow(p - 1, 2);
    const io3 = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    const txt = (e, v) => { if (e._v !== v) { e.textContent = v; e._v = v; } };
    const pop = (e, p, k) => { e.style.opacity = cl(p * 2); e.style.transform = `scale(${.6 + .4 * back(p, k || 2)})`; };
    let step = -1;
    const mark = i => { if (i === step) return; step = i; ls.forEach((l, k) => l.classList.toggle('on', k === i)); txt(g('mfDmN'), String(i + 1)); txt(g('mfDmT'), NAMA[i]); };

    function render(T) {
      let i = 0; MF_T0.forEach((t0, k) => { if (T >= t0) i = k; }); mark(i);
      /* tampil/hilang tiap adegan (adegan 5 dipakai langkah 5 dan 6) */
      const vis = (a, b) => Math.min(seg(T, a, .3), 1 - seg(T, b - .3, .3));
      S[0].style.opacity = vis(0, MF_T0[1]); S[1].style.opacity = vis(MF_T0[1], MF_T0[2]); S[2].style.opacity = vis(MF_T0[2], MF_T0[3]);
      S[3].style.opacity = vis(MF_T0[3], MF_T0[4]); S[4].style.opacity = vis(MF_T0[4], DUR);
      /* 1 · pasang skill */
      let t = T;
      txt(g('mfD1c'), CMD.slice(0, Math.round(seg(t, .3, 1) * CMD.length)));
      g('mfD1b').style.transform = `scaleX(${io3(seg(t, 1.35, .8))})`;
      d1li.forEach((l, k) => { const p = seg(t, 1.65 + k * .18, .3); l.style.opacity = p; l.style.transform = `translateX(${-18 * (1 - p)}px)`; });
      pop(g('mfD1k'), seg(t, 2.45, .35));
      /* 2 · ceritain idemu */
      t = T - MF_T0[1];
      const sent = t >= 1.75;
      txt(g('mfD2t'), sent ? '' : IDE.slice(0, Math.round(seg(t, .3, 1.3) * IDE.length)));
      const sp = seg(t, 1.65, .35); g('mfD2b').style.transform = `scale(${sp === 0 || sp === 1 ? 1 : sp < .3 ? 1 - .2 * sp / .3 : .8 + .2 * (sp - .3) / .7})`;
      const mp = seg(t, 1.75, .4); g('mfD2m').style.opacity = cl(mp * 2); g('mfD2m').style.transform = `translateY(${40 * (1 - back(mp, 1.5))}px)`;
      const ap = seg(t, 2.2, .3); g('mfD2a').style.opacity = ap; txt(g('mfD2s'), SAY.slice(0, Math.round(seg(t, 2.25, .6) * SAY.length)));
      /* 3 · pilih 1 dari 3 konsep (kursor memilih kartu ke-2) */
      t = T - MF_T0[2];
      const picked = t >= 2.15;
      kc.forEach((c, k) => { const p = seg(t, .25 + k * .16, .35); c.style.opacity = cl(p * 2) * (picked && k !== 1 ? .45 : 1); c.style.transform = `translateY(${30 * (1 - back(p, 1.6))}px)`; c.classList.toggle('pick', picked && k === 1); c.lastElementChild.style.opacity = picked && k === 1 ? 1 : 0; });
      const cp = io3(seg(t, 1.15, .85)), ck = seg(t, 2.05, .25), cur = g('mfD3c');
      cur.style.opacity = seg(t, 1, .2); cur.style.transform = `translate(${610 - 130 * cp}px,${640 - 270 * cp}px) scale(${ck > 0 && ck < 1 ? .85 : 1})`;
      /* 4 · naskah per adegan + suara */
      t = T - MF_T0[3];
      nr.forEach((r, k) => { const p = seg(t, .2 + k * .26, .3); r.style.opacity = p; r.style.transform = `translateX(${-24 * (1 - p)}px)`; r.lastElementChild.style.opacity = seg(t, .55 + k * .26, .2); });
      const vp = seg(t, 1.45, .4); g('mfD4v').style.opacity = cl(vp * 2); g('mfD4v').style.transform = `translateY(${30 * (1 - back(vp, 1.5))}px)`;
      wv.forEach((b, k) => { b.style.transform = `scaleY(${vp < 1 ? .15 : .2 + .8 * Math.abs(Math.sin(T * 5.2 + k * .7) * Math.sin(T * 1.9 + k * .31))})`; });
      pop(g('mfD4k'), seg(t, 2.6, .35));
      /* 5 · render: Greenland (ukuran peta Mercator) digeser ke Afrika lalu menyusut ke ukuran asli (±14× lebih kecil), bar berjalan, lalu "jadi" */
      t = T - MF_T0[4];
      const rp = seg(t, .35, 2.2);
      { const mv = io3(seg(rp, .25, .45)), sh = io3(seg(rp, .62, .3));
        g('mfD5g').setAttribute('transform', `translate(${500 - 6 * mv} ${120 + 110 * mv}) scale(${1 - .73 * sh})`); }
      tg.forEach((x, k) => { x.style.opacity = seg(rp, .08 + k * .24, .08); });
      g('mfD5t').style.opacity = seg(t, .6, .4);
      g('mfD5p').style.transform = `scaleX(${rp})`;
      txt(g('mfD5s'), T < MF_T0[4] ? 'merender… 0%' : rp < 1 ? `merender… ${Math.round(rp * 100)}%` : T < MF_T0[5] + 2.1 ? '✓ greenland.mp4 · siap upload' : '✓ greenland-v2.mp4 · siap upload');
      const fp = seg(t, 2.55, .5); g('mfD5f').style.opacity = fp === 0 || fp === 1 ? 0 : fp < .25 ? .85 * fp / .25 : .85 * (1 - (fp - .25) / .75);
      /* 6 · revisi 1 kalimat: gelas membesar */
      const t6 = T - MF_T0[5], rv = seg(t6, 2.1, .35);
      pop(g('mfD5d'), seg(t, 2.7, .35)); if (rv > 0) g('mfD5d').style.opacity = 1 - rv;
      const fcp = seg(t, 2.75, .4); g('mfD5c').style.opacity = cl(fcp * 2); g('mfD5c').style.transform = `translateY(${24 * (1 - back(fcp, 1.5))}px)`; txt(g('mfD5n'), T < MF_T0[5] + 2.1 ? 'greenland.mp4' : 'greenland-v2.mp4');
      const bp = seg(t6, .2, .35); g('mfD6m').style.opacity = cl(bp * 2); g('mfD6m').style.transform = `translateY(${30 * (1 - back(bp, 1.5))}px)`;
      txt(g('mfD6t'), REV.slice(0, Math.round(seg(t6, .45, .8) * REV.length)));
      /* revisi: label luas km² muncul, label proses (tag) memudar supaya tidak bertumpuk */
      { const lp = seg(t6, 1.5, .6); ['mfD5L1', 'mfD5L2'].forEach(id => { g(id).style.opacity = lp; }); tg.forEach(x => { x.style.opacity = String(+x.style.opacity * (1 - lp)); }); }
      pop(g('mfD6k'), rv);
    }

    if (reduceMo) { render(MF_T0[4] + 3.1); return; }
    // loop hanya berjalan saat peragaan terlihat & tab aktif
    let T = 0, last = 0, visible = false, raf = 0;
    ls.forEach((l, i) => $('button', l).addEventListener('click', () => { T = MF_T0[i] + .02; render(T); }));
    const frame = now => { if (!visible || document.hidden) { raf = 0; return; }
      const dt = last ? Math.min(.1, (now - last) / 1000) : 0; last = now; T = (T + dt) % DUR; render(T); raf = requestAnimationFrame(frame); };
    const go = () => { if (!raf && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { visible = e.isIntersecting; go(); }, { threshold: .25 }).observe(dm); else visible = true;
    document.addEventListener('visibilitychange', go);
    render(0); go();
  })();

  /* tombol hero "Lihat cara kerjanya": gulir halus ke section Memperkenalkan (tidak bergantung pada scroll-behavior CSS) */
  $$('a[data-gulir]').forEach(a => a.addEventListener('click', e => {
    const t = document.getElementById((a.getAttribute('href') || '').slice(1)); if (!t) return;
    e.preventDefault();
    const nav = $('.nav'), off = nav && getComputedStyle(nav).position === 'sticky' ? nav.offsetHeight : 0;
    const dari = window.scrollY, ke = Math.max(0, t.getBoundingClientRect().top + dari - off), lama = reduceMo ? 0 : Math.min(1100, Math.max(550, Math.abs(ke - dari) * .6));
    if (!lama) { window.scrollTo(0, ke); return; }
    document.documentElement.style.scrollBehavior = 'auto';
    const t0 = performance.now(), ease = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    let batal = false; const stop = () => { batal = true; };
    ['wheel', 'touchstart'].forEach(ev => addEventListener(ev, stop, { passive: true, once: true }));
    (function langkah(now) {
      const p = Math.min(1, (now - t0) / lama);
      if (!batal) window.scrollTo(0, dari + (ke - dari) * ease(p));
      if (p < 1 && !batal) requestAnimationFrame(langkah); else document.documentElement.style.scrollBehavior = '';
    })(t0);
  }));

  $$('.tabs[role=tablist]').forEach(list => {
    const TABS = $$('[role=tab]', list);
    const pickTab = t => {
      TABS.forEach(b => { const on = b === t; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; document.getElementById(b.getAttribute('aria-controls')).hidden = !on; });
      $$('.viz', document.getElementById(t.getAttribute('aria-controls'))).forEach(fitViz);
    };
    TABS.forEach((b, i) => {
      b.addEventListener('click', () => pickTab(b));
      b.addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { const n = TABS[(i + d + TABS.length) % TABS.length]; pickTab(n); n.focus(); } });
    });
    if (TABS[0]) pickTab(TABS[0]);
  });

  /* ============ Pop-up pemutar video (#mfPop) ============
     mfPop({ yt, mp4, judul, tegak }) memutar video besar dengan suara di jendela (tidak layar penuh).
     Tutup: tombol ×, klik latar gelap, atau Escape. Saat terbuka/tertutup dikirim event 'mfpop:buka' / 'mfpop:tutup'
     (galeri bukti menjeda video autoplay-nya selama pop-up terbuka). Kalau YouTube diblokir halaman (window.mfYtBlok), tidak dibuka. */
  const pop = $('#mfPop'), popF = $('.vpop-f', pop), popT = $('.vpop-t', pop), popX = $('.vpop-x', pop);
  let popBalik = null;
  const tutupPop = () => {
    if (pop.hidden) return;
    popF.innerHTML = ''; pop.hidden = true; document.documentElement.classList.remove('vpop-on');
    document.dispatchEvent(new Event('mfpop:tutup'));
    if (popBalik && popBalik.focus) popBalik.focus({ preventScroll: true }); popBalik = null;
  };
  window.mfPop = ({ yt, mp4, judul, tegak }) => {
    if (!mp4 && !yt) return;
    if (!mp4 && window.mfYtBlok) return;
    let el;
    if (mp4) { el = document.createElement('video'); Object.assign(el, { src: mp4, controls: true, playsInline: true, autoplay: true }); }
    else {
      el = document.createElement('iframe');
      el.src = `https://www.youtube.com/embed/${yt}?autoplay=1&controls=1&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3`;
      el.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; el.allowFullscreen = true;
      el.referrerPolicy = 'strict-origin-when-cross-origin';
    }
    el.title = judul || 'Video';
    popF.innerHTML = ''; popF.appendChild(el); popT.textContent = judul || '';
    pop.classList.toggle('tegak', !!tegak);
    popBalik = document.activeElement;
    pop.hidden = false; document.documentElement.classList.add('vpop-on');
    document.dispatchEvent(new Event('mfpop:buka'));
    popX.focus({ preventScroll: true });
    if (el.play) el.play().catch(() => {});
  };
  pop.addEventListener('click', e => { if (e.target === pop || e.target.closest('.vpop-x')) tutupPop(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') tutupPop(); });

  /* kartu "Bikin Shorts & Reels": kartu depan (Venus) = gambar biasa; klik = pop-up YouTube Shorts bersuara.
     (Versi animasi kode src/venus-short.html dimatikan 21 Okt 2026 karena terlalu berat di HP.) */
  (() => {
    const box = $('.v-sh9 .vsh'); if (!box) return;
    const buka = () => mfPop({ yt: '2qahTGG3dxQ', judul: 'Di Venus, sehari lebih lama dari setahun', tegak: true });
    box.addEventListener('click', buka);
    box.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); buka(); } });
  })();

  /* 26 Okt 2026: slider kartu "Bikin video explainer" — tombol ‹ › geser satu kartu */
  (() => { const tr = $('.projs.p5'), nav = $('.pnav'); if (!tr || !nav) return;
    const pv = $('.pv', nav), nx = $('.nx', nav);
    const step = () => { const c = tr.querySelector('.work'); return c ? c.getBoundingClientRect().width + 22 : tr.clientWidth * .8; };
    const upd = () => { pv.disabled = tr.scrollLeft < 8; nx.disabled = tr.scrollLeft > tr.scrollWidth - tr.clientWidth - 8; };
    pv.addEventListener('click', () => tr.scrollBy({ left: -step(), behavior: 'smooth' }));
    nx.addEventListener('click', () => tr.scrollBy({ left: step(), behavior: 'smooth' }));
    tr.addEventListener('scroll', () => requestAnimationFrame(upd), { passive: true }); addEventListener('resize', upd); upd();
  })();

  /* karya (kartu "Gaya kartun"): klik = video dibuka di pop-up (YouTube, atau MP4 Scalev kalau diisi) */
  $$('.work').forEach(w => {
    const src = CONFIG.videos[w.dataset.key] || {};
    if (!src.yt && !src.mp4) return;
    w.classList.add('hasvid'); $$('.vhint').forEach(h => h.hidden = false);
    const play = () => mfPop({ yt: src.yt, mp4: src.mp4, judul: w.dataset.title });
    w.addEventListener('click', play);
    w.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(); } });
  });

  /* ============ Checkout (Scalev HTML Checkout Page) ============
     Aktif hanya kalau window.Scalev berisi data toko. Produk & bundel diambil dari Scalev.data.get().store,
     metode bayar dari store.paymentMethodOptions, pesanan dibuat dengan Scalev.checkout.createOrder(),
     lalu pembeli dibuka ke order.redirectUrl (halaman pembayaran / instruksi dari Scalev). */
  (() => {
    const S = window.Scalev; let data = null;
    try { data = S && S.data && S.data.get(); } catch (_) {}
    const store = data && data.store, sec = $('#checkout');
    if (!store || !sec) return;
    const items = [];
    (store.products || []).forEach(p => (p.variants || []).forEach(v => items.push({
      type: 'product', uid: v.uniqueId, name: p.name, sub: (p.variants.length > 1 ? v.name : ''), price: +v.price || 0,
      custom: v.priceMode === 'customer_defined', min: +v.minimumCustomerPrice || 0 })));
    (store.bundlePriceOptions || []).forEach(b => items.push({ type: 'bundle', uid: b.uniqueId, name: b.name, sub: '', price: +b.price || 0 }));
    // upsell: produk yang namanya memuat CONFIG.upsell.cocok dikeluarkan dari pilihan paket → tampil sebagai centang tambahan
    const U = CONFIG.upsell; let bump = null;
    if (U && U.cocok) { const bi = items.findIndex(it => it.name.toLowerCase().includes(U.cocok.toLowerCase())); if (bi >= 0 && items.length > 1) bump = items.splice(bi, 1)[0]; }
    // hanya produk yang namanya cocok dengan CONFIG.paket yang ditawarkan (produk lain di Scalev, mis. Kreator lama, diabaikan)
    { const nm = Object.values(CONFIG.paket).map(p => (p.nama || '').toLowerCase()).filter(Boolean), keep = items.filter(it => nm.some(n => it.name.toLowerCase().includes(n)));
      if (keep.length && keep.length < items.length) { items.length = 0; keep.forEach(k => items.push(k)); } }
    if (!items.length) return;
    sec.hidden = false;
    const rp = n => 'Rp ' + Math.round(n).toLocaleString('id-ID');
    const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const form = $('#coForm'), err = $('#coErr'), btn = $('#coBtn'), sum = $('#coSum');

    // kotak upsell: pratinjau 8 template mini yang bergeser (dua salinan supaya geserannya tanpa sambungan)
    const bx = bump && $('#coBump');
    if (bx) {
      const TPL = [
        ['', 'logo', 'Logo reveal', '<i class="r"></i><i class="c"></i><b>brand<span>.</span></b>'],
        ['t', 'hook', 'Hook', '<i class="h1">3</i><i class="h2">TIPS</i><i class="h3">biar</i><i class="h4"><span>VIRAL</span></i>'],
        ['', 'l3', 'Lower third', '<i class="hd"></i><i class="bd"></i><i class="bar"></i><span class="bx"><b>Rina Putri</b><i>Founder · Kopi Senja</i></span>'],
        ['', 'sub', 'Subscribe', '<span class="bt"><i class="s1">Subscribe</i><i class="s2">Subscribed ✓</i></span><svg class="bl" viewBox="0 0 24 24"><path d="M6 17v-6a6 6 0 0 1 12 0v6l1.6 2.2H4.4z" fill="#FFF3D6"/><circle cx="12" cy="21.3" r="1.9" fill="#FFF3D6"/></svg><svg class="cur" viewBox="0 0 24 24"><path d="M4 2.5l14.5 9.3-6.6 1.4 3.4 6.6-2.9 1.5-3.4-6.7L4 19.3z" fill="#fff" stroke="#141E42" stroke-width="1.6" stroke-linejoin="round"/></svg>'],
        ['t', 'quote', 'Quote', '<b class="q">“</b><i class="l l1"></i><i class="l l2"></i><i class="l l3"></i><i class="l l4"></i><i class="by"></i>'],
        ['', 'promo', 'Promo', '<b>FLASH<br>SALE</b><span class="st"><i>50%</i><small>OFF</small></span><i class="sp sp1"></i><i class="sp sp2"></i>'],
        ['', 'end', 'End screen', '<b>Tonton juga</b><i class="v v1"></i><i class="v v2"></i><i class="av"></i><i class="fl">Follow</i><i class="ln ln1"></i><i class="ln ln2"></i>'],
        ['', 'wipe', 'Transisi', '<span class="sa">Scene 1</span><span class="sb">Scene 2</span><i class="w w1"></i><i class="w w2"></i><i class="w w3"></i>']
      ].map(([f, k, nm, h]) => `<span class="tp ${f} t-${k}"><em>${nm}</em>${h}</span>`).join('');
      // klip SFX trek A1: gelombang digambar dari amplop tiap jenis suara
      const SF = (U.bonus && U.bonus.sfx) || [];
      const env = { whoosh: k => Math.sin(Math.PI * k), pop: k => Math.exp(-6 * k), riser: k => k ** 1.6, impact: k => Math.exp(-4 * k), ketik: (k, i) => i % 3 ? .18 : .95,
        glitch: (k, i) => (i >> 1) % 2 ? .9 : .25, kaching: k => Math.max(Math.exp(-9 * k), k > .45 ? Math.exp(-5 * (k - .45)) : 0), swish: k => Math.sin(Math.PI * k) ** 2,
        drop: k => Math.exp(-2.5 * k), notif: k => Math.max(Math.exp(-7 * k), k > .4 ? Math.exp(-6 * (k - .4)) : 0), zap: k => Math.exp(-3 * k) * (.6 + .4 * Math.sin(20 * k)),
        sting: k => k < .15 ? k / .15 : Math.exp(-1.6 * (k - .15)) };
      let sd = 3; const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
      const CLIP = SF.map(([nm, w]) => { const n = Math.floor((w - 10) / 3), f = env[nm] || env.whoosh; let d = '';
        for (let i = 0; i < n; i++) { const h = Math.max(.6, 7 * f(i / (n - 1), i) * (.45 + .55 * rnd())); d += `M${i * 3 + 1.5} ${(8 - h).toFixed(1)}V${(8 + h).toFixed(1)}`; }
        return `<i class="cl" style="width:${w}px"><b>${nm}</b><svg viewBox="0 0 ${n * 3} 16" preserveAspectRatio="none"><path d="${d}"/></svg></i>`; }).join('');
      bx.innerHTML = `<i class="bm-b">${esc(U.badge)}</i>
        <span class="bm-v" aria-hidden="true"><span class="bm-hd"><span>${logo('loop', 'malam', { size: 16, style: 'flat', pad: .95 })}${esc(U.nama)}</span><span>${U.chip}</span></span>
          <span class="bm-m"><span class="bm-row">${TPL + TPL}</span></span>${U.bonus ? `
          <span class="bm-sfx"><span class="np"><i class="g">${esc(U.bonus.label)}</i><span><i class="eq"><b></b><b></b><b></b></i><em>${esc(SF[0][0])}.wav</em></span></span><span class="run">${CLIP + CLIP}</span><i class="phd"></i></span>` : ''}</span>
        <input type="checkbox" name="bump" value="1"><span class="bm-ck" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>
        <span class="bm-t"><b>${U.judul}</b><small>${U.isi}</small><span class="ok">${esc(U.ok)}</span></span>
        <span class="bm-p">${U.coret ? `<s>${esc(U.coret)}</s>` : ''}<b>${rp(bump.price)}</b></span>`;
      $$('.tl[data-tool]', bx).forEach(el => el.innerHTML = toolLogo(el.dataset.tool, 64));
      $('#coBumpW').hidden = false;
      // strip SFX: klip bergeser 46 px/detik; yang menyentuh playhead menyala dan namanya tampil di kiri
      const sx = U.bonus && $('.bm-sfx', bx);
      if (sx && SF.length) {
        const run = $('.run', sx), now = $('.np em', sx), phd = $('.phd', sx), cls = [...run.children], N = SF.length;
        const pos = []; let half = 0; SF.forEach(c => { pos.push(half); half += c[1] + 6; });
        let ph = 0, off = 0, cur = -1;
        const ukur = () => { ph = innerWidth < 641 ? 158 : 176; phd.style.left = ph + 'px'; };
        const place = () => { run.style.transform = `translate3d(${-off.toFixed(2)}px,0,0)`;
          const x = (ph + off) % half; let hit = -1;
          for (let i = 0; i < N; i++) if (x >= pos[i] && x < pos[i] + SF[i][1]) { hit = i; break; }
          if (hit < 0 || hit === cur) return;
          if (cur >= 0) [cur, cur + N].forEach(j => { cls[j].classList.remove('hit'); cls[j].classList.add('was'); });
          cur = hit; [hit, hit + N].forEach(j => { cls[j].classList.remove('was'); cls[j].classList.add('hit'); });
          if (hit === 0) cls.forEach((c, j) => { if (j && j !== N) c.classList.remove('was'); });
          now.textContent = SF[hit][0] + '.wav'; now.classList.remove('pop'); phd.classList.remove('pg'); void now.offsetWidth; now.classList.add('pop'); phd.classList.add('pg'); };
        ukur(); off = half - ph + 10; place();
        addEventListener('resize', () => { ukur(); place(); });
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
          let raf = 0, last = 0, vis = false;
          const tick = t => { if (!vis || document.hidden) { raf = 0; return; } const dt = last ? Math.min(.05, (t - last) / 1000) : 0; last = t;
            off = (off + dt * 46) % half; place(); raf = requestAnimationFrame(tick); };
          const go = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
          new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis) go(); }, { threshold: .2 }).observe(sx);
          document.addEventListener('visibilitychange', () => { if (!document.hidden && vis) go(); });
        }
      }
    }
    const hasBump = () => !!(bx && form.elements.bump && form.elements.bump.checked);

    // pilihan paket (dari Scalev)
    // nama tampil & penjelasan dari CONFIG.paket (label/ket) bila produk Scalev cocok; kalau tidak, nama asli Scalev
    const tampil = it => Object.values(CONFIG.paket).find(p => p.nama && it.name.toLowerCase().includes(p.nama.toLowerCase())) || {};
    // paket dengan label/ket di CONFIG: nama + paragraf selebar kartu, harga di bawah (coret + harga, seperti kotak upsell)
    $('#coItems').innerHTML = items.map((it, i) => { const P = tampil(it); return `<label class="co-opt${P.label ? ' co-pkg' : ''}"><input type="radio" name="paket" value="${i}"${i ? '' : ' checked'}>
      <span class="nm">${P.label || esc(it.name)}${P.ket ? `<small class="co-ket">${P.ket}</small>` : it.sub ? `<small>${esc(it.sub)}</small>` : ''}${P.label && !it.custom ? `<span class="co-pkp">${P.coret ? `<s>${esc(P.coret)}</s>` : ''}<b>${rp(it.price)}</b></span>` : ''}</span>${P.label && !it.custom ? '' : `<span class="pr">${it.custom ? 'min. ' + rp(it.min) : rp(it.price)}</span>`}
      ${it.custom ? `<span class="amt"><span class="small">Nominal (Rp)</span><input type="number" name="amt${i}" min="${it.min}" step="1" value="${it.min}" inputmode="numeric"></span>` : ''}</label>`; }).join('');
    $$('#coItems .tl[data-tool]').forEach(el => el.innerHTML = toolLogo(el.dataset.tool, 64));

    // metode pembayaran (dari Scalev); PayLink dipaksa → tanpa pilihan
    const forced = store.isPaymentLinkEnabled === true;
    const all = forced ? [] : (store.paymentMethodOptions || []).map(o => ({ value: o.value, display: o.display, logo: o.logoUrl }));
    const want = CONFIG.bayar || [];
    // hanya metode di CONFIG.bayar (urut sesuai daftar); nama pemilik rekening transfer tidak ditampilkan
    let pays = want.length ? want.map(w => all.find(o => o.value === w || o.value.indexOf(w + ':') === 0)).filter(Boolean) : all;
    if (!pays.length) pays = all;
    if (!forced && !pays.length) pays = [{ value: 'payment_link', display: 'Pilih cara bayar di langkah berikutnya (QRIS, virtual account, e-wallet)' }];
    if (forced) $('#coPayBox').hidden = true;
    else {
      // satu grid 2 kolom, urut sesuai CONFIG.bayar; label pendek (QRIS, VA BRI, Transfer BCA)
      const label = o => /^va_/.test(o.value) ? 'Virtual Account ' + o.display.replace(/^Bank\s+/i, '').replace(/\s*Virtual Account$/i, '')
        : /^bt:/.test(o.value) ? 'Transfer ' + (o.value.split(':')[1] || 'bank') : o.value === 'qris' ? 'QRIS' : esc(o.display);
      const first = (pays.find(o => o.value === 'qris') || pays[0]).value;
      // logo VA bawaan Scalev (icons/va_*.png) rusak → pakai logo bank dari folder yang sama dengan logo BCA
      const logo = o => /^va_/.test(o.value) ? GAMBAR('bank_' + o.value.slice(3) + '_png') : o.logo;
      $('#coPay').innerHTML = pays.map(o => `<label class="co-opt sm"><input type="radio" name="pay" value="${esc(o.value)}"${o.value === first ? ' checked' : ''}>
        <span class="nm">${label(o)}</span>${logo(o) ? `<img src="${esc(logo(o))}" alt="" loading="lazy">` : ''}</label>`).join('');
    }

    const pick = () => { const i = +(form.elements.paket.value || 0); return { i, it: items[i] }; };
    const payMethod = () => { if (forced) return 'payment_link'; const r = form.elements.pay; return (r && (r.value || (r.length ? '' : r.value))) || pays[0].value; };
    const itemPayload = () => {
      const { i, it } = pick(), o = { type: it.type, quantity: 1 };
      if (it.type === 'bundle') o.bundlePriceOptionUniqueId = it.uid; else o.variantUniqueId = it.uid;
      if (it.custom) o.customerPrice = Math.round(+form.elements['amt' + i].value || 0);
      const arr = [o];
      if (hasBump()) { const b = { type: bump.type, quantity: 1 }; if (bump.type === 'bundle') b.bundlePriceOptionUniqueId = bump.uid; else b.variantUniqueId = bump.uid; arr.push(b); }
      return arr;
    };

    // ringkasan harga (opsional; kalau Scalev tidak bisa menghitung, tampilkan harga paket saja)
    let sumT = 0, lastTotal = 0, disc = null;   // disc = { code, amount } bila kode diskon sah
    const renderSum = () => {
      clearTimeout(sumT);
      sumT = setTimeout(async () => {
        const { it } = pick(), base = it.custom ? +(itemPayload()[0].customerPrice || 0) : it.price, hb = hasBump();
        const rows0 = [['Harga paket', rp(base)]].concat(hb ? [[U.baris, rp(bump.price)]] : []);
        let rows = rows0.slice(), total = base + (hb ? bump.price : 0); const produk = total;
        try {
          if (S.checkout && S.checkout.estimateSummary) {
            const s = await S.checkout.estimateSummary({ items: itemPayload(), paymentMethod: payMethod() });
            if (s) {
              rows = rows0.slice();
              if (+s.otherIncome) rows.push([s.otherIncomeName || 'Biaya lainnya', rp(+s.otherIncome)]);
              if (+s.serviceFee) rows.push(['Biaya layanan', rp(+s.serviceFee)]);
              total = +s.grossRevenue || total;
            }
          }
        } catch (_) {}
        if (disc && disc.amount > 0) { const pot = Math.min(disc.amount, produk); rows.push([`Diskon (${disc.code})`, '− ' + rp(pot), 'dsc']); total = Math.max(0, total - pot); }
        sum.innerHTML = rows.map(([a, b, c]) => `<dt${c ? ` class="${c}"` : ''}>${esc(a)}</dt><dd${c ? ` class="${c}"` : ''}>${b}</dd>`).join('') + `<dt class="tot">Total</dt><dd class="tot" id="coTot">${rp(total)}</dd>`;
        countTo($('#coTot'), rp(total), lastTotal, 700); lastTotal = total;
      }, 150);
    };
    const mark = () => { $$('.co-opt', form).forEach(l => l.classList.toggle('on', l.querySelector('input').checked)); if (bx) bx.classList.toggle('on', hasBump()); };
    mark();
    /* ---- kode diskon: dicek ke Scalev (validateDiscount), lalu dikirim sebagai discountCode saat pesanan dibuat ---- */
    const dWrap = $('#coDisc'), dIn = $('#coDiscIn'), dBtn = $('#coDiscBtn'), dMsg = $('#coDiscMsg');
    const produkTotal = () => { const { it } = pick(), base = it.custom ? +(itemPayload()[0].customerPrice || 0) : it.price; return base + (hasBump() ? bump.price : 0); };
    const dSay = (cls, html) => { dMsg.className = 'dc-m ' + cls; dMsg.innerHTML = html; dMsg.hidden = !html; };
    const dClear = () => { disc = null; dIn.value = ''; dIn.disabled = false; dBtn.hidden = false; dSay('', ''); renderSum(); };
    let dBusy = false;
    const dApply = async diam => {   // diam = cek ulang otomatis (paket/metode bayar berubah), tanpa pesan "mengecek"
      const code = (diam && disc ? disc.code : dIn.value).trim().toUpperCase();
      if (!code) { if (!diam) dSay('no', 'Isi kodenya dulu, ya.'); return; }
      if (dBusy) return; dBusy = true; dBtn.disabled = true; if (!diam) dSay('', 'Mengecek kode…');
      try {
        const tot = produkTotal();
        const r = await S.checkout.validateDiscount({ discountCode: code, grossRevenue: tot, netProductPrice: tot, shippingCost: 0, paymentMethod: payMethod() });
        const amt = r ? +r.discountCodeDiscount || 0 : 0;
        if (r && r.isEligible && amt > 0) {
          disc = { code: (r.discountCode && r.discountCode.code) || code, amount: amt };
          dIn.value = disc.code; dIn.disabled = true; dBtn.hidden = true;
          dSay('ok', `✓ Kode <b>${esc(disc.code)}</b> terpasang, hemat ${rp(Math.min(amt, tot))}.<button type="button" id="coDiscX">Hapus</button>`);
        } else {
          disc = null; dIn.disabled = false; dBtn.hidden = false;
          dSay('no', diam ? `Kode <b>${esc(code)}</b> tidak berlaku untuk pilihan ini, jadi dilepas.` : 'Kode ini tidak berlaku. Cek lagi tulisannya, atau mungkin sudah habis masa berlakunya.');
        }
      } catch (e2) {
        disc = null; dIn.disabled = false; dBtn.hidden = false;
        // Scalev menolak kode yang tidak dikenal dengan galat ("Not Found"); pesan mentahnya tidak ditampilkan ke pembeli
        const jaringan = e2 && (e2.name === 'TypeError' || /fetch|network|timeout/i.test(e2.message || ''));
        dSay('no', jaringan ? 'Kode tidak bisa dicek sekarang. Coba lagi sebentar, ya.' : diam ? `Kode <b>${esc(code)}</b> tidak berlaku untuk pilihan ini, jadi dilepas.` : 'Kode ini tidak berlaku. Cek lagi tulisannya, atau mungkin sudah habis masa berlakunya.');
      }
      dBusy = false; dBtn.disabled = false; renderSum();
    };
    if (dWrap && S.checkout && S.checkout.validateDiscount) {
      dWrap.hidden = false;
      $('#coDiscT').addEventListener('click', e => { const b = $('#coDiscB'), buka = b.hidden; b.hidden = !buka; e.currentTarget.setAttribute('aria-expanded', buka); if (buka) dIn.focus({ preventScroll: true }); });
      dBtn.addEventListener('click', () => dApply(false));
      dIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); dApply(false); } });   // Enter di kotak kode tidak boleh mengirim pesanan
      dMsg.addEventListener('click', e => { if (e.target.id === 'coDiscX') dClear(); });
    }
    form.addEventListener('change', e => { mark(); renderSum(); if (disc && e.target !== dIn) dApply(true); });
    form.addEventListener('input', e => { if (/^amt/.test(e.target.name)) renderSum(); });
    renderSum();

    // paket yang dipilih di section harga → tercentang di form (CONFIG.paket.*.item = urutan produk/bundel di Scalev)
    const selectPlan = key => {
      // cari produk/bundel Scalev yang namanya memuat nama paket ("Mandiri"/"Kreator"); cadangan: urutan CONFIG.paket.*.item
      const pk = CONFIG.paket[key] || {}, byName = items.findIndex(it => pk.nama && it.name.toLowerCase().includes(pk.nama.toLowerCase()));
      const n = byName >= 0 ? byName : pk.item;
      const r = form.elements.paket; const el = r.length ? r[Math.min(n || 0, r.length - 1)] : r;
      if (el) { el.checked = true; mark(); renderSum(); }
    };
    const go = e => { e.preventDefault(); selectPlan(priceBox.dataset.plan); sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); setTimeout(() => form.elements.name.focus({ preventScroll: true }), 600); };
    $('#pBuy').addEventListener('click', go, true);
    const stickyBtn = $('#sticky .btn'); if (stickyBtn) stickyBtn.addEventListener('click', go, true);
    $('#pGo').addEventListener('click', go);
    document.documentElement.classList.add('co-on');   // di HP: tombol Daftar di section paket diganti penunjuk ke form

    const step2 = $$('legend b', form)[1];
    // Scalev hanya menerima nomor berformat 08…: rapikan +62 / 62 / spasi / strip / kurung
    const normPhone = v => { const d = v.replace(/\D/g, ''); return d.startsWith('62') ? '0' + d.slice(2) : d; };
    const checkStep2 = () => {
      const f = form.elements, ok = f.name.value.trim().length >= 2 && /^08\d{7,12}$/.test(normPhone(f.phone.value)) && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.value.trim());
      if (ok === step2.classList.contains('done')) return;
      step2.classList.toggle('done', ok); step2.textContent = ok ? '✓' : '2';
    };
    form.addEventListener('input', checkStep2);
    if (reduceMo || !('IntersectionObserver' in window)) form.classList.add('in');
    else new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { form.classList.add('in'); o.disconnect(); } }, { threshold: .12 }).observe(form);
    // gelombang bawah section harga ikut ungu supaya menyambung ke section checkout
    const hw = $('#harga > svg.wave.b path'); if (hw) hw.setAttribute('fill', '#231250');

    // isi otomatis dari kunjungan sebelumnya (cookie terenkripsi Scalev)
    if (S.prefill && S.prefill.get) S.prefill.get().then(p => {
      const c = (p && p.customer) || {};
      ['name', 'phone', 'email'].forEach(k => { if (c[k] && !form.elements[k].value) form.elements[k].value = c[k]; });
      checkStep2();
    }).catch(() => {});

    const bad = (el, msg) => { el.setAttribute('aria-invalid', 'true'); err.textContent = msg; err.hidden = false; el.focus(); return false; };
    const valid = () => {
      $$('[aria-invalid]', form).forEach(el => el.removeAttribute('aria-invalid')); err.hidden = true;
      const f = form.elements, phone = normPhone(f.phone.value);
      if (f.name.value.trim().length < 2) return bad(f.name, 'Isi nama lengkap dulu, ya.');
      if (!/^08\d{7,12}$/.test(phone)) return bad(f.phone, 'Nomor WhatsApp belum benar. Contoh: 081234567890.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.value.trim())) return bad(f.email, 'Email belum benar. Contoh: nama@email.com.');
      const { i, it } = pick();
      if (it.custom && !(+f['amt' + i].value >= it.min)) return bad(f['amt' + i], `Nominal minimal ${rp(it.min)}.`);
      return true;
    };

    let busy = false;
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (busy || !valid()) return;
      if (!S.checkout || !S.checkout.createOrder) { err.textContent = 'Checkout belum siap. Muat ulang halaman, ya.'; err.hidden = false; return; }
      busy = true; btn.disabled = true; const label = btn.textContent; btn.textContent = 'Mengirim pesanan…';
      const f = form.elements;
      const customer = { name: f.name.value.trim(), phone: normPhone(f.phone.value), email: f.email.value.trim() };
      try {
        if (S.prefill && S.prefill.save) S.prefill.save({ customer }, { source: 'checkout_form' }).catch(() => {});
        const payload = { customer, items: itemPayload(), paymentMethod: payMethod() };
        if (disc && disc.code) payload.discountCode = disc.code;
        const order = await S.checkout.createOrder(payload);
        const target = order && typeof order.redirectUrl === 'string' ? order.redirectUrl.trim() : '';
        if (target) {
          if (window.self !== window.top) window.parent.postMessage(target, '*'); else window.location.assign(target);
          btn.textContent = 'Mengalihkan ke pembayaran…';
          return;
        }
        // pesanan sudah dibuat tapi tanpa tujuan: jangan kirim ulang, tampilkan tautan pesanan
        form.innerHTML = `<p class="lead" style="margin:0 auto;text-align:center">Pesanan kamu sudah masuk. Cara bayarnya kami kirim lewat WhatsApp${order && order.orderId ? ` (<b>${esc(order.orderId)}</b>)` : ''}.
          ${order && order.publicOrderUrl ? `<br><a class="btn sun" style="margin-top:14px" href="${esc(order.publicOrderUrl)}">Lihat pesanan &amp; cara bayar</a>` : ''}</p>`;
      } catch (e2) {
        err.textContent = (e2 && e2.message) || 'Pesanan gagal dibuat. Coba lagi, ya.'; err.hidden = false;
        busy = false; btn.disabled = false; btn.textContent = label;
      }
    });
  })();

  /* CTA melayang: muncul setelah hero, sembunyi di area harga & penutup */
  const sticky = $('#sticky'), hero = $('#top'), hide = [$('#harga'), $('#checkout'), $('#daftar')];
  const onScroll = () => {
    const past = hero.getBoundingClientRect().bottom < 0;
    const inHide = hide.some(s => { const r = s.getBoundingClientRect(); return r.top < innerHeight * .85 && r.bottom > 60; });
    sticky.classList.toggle('on', past && !inHide);
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
})();

/* ============ Klip "tanpa skill" (section #banding) ============
   Diporting dari ../Motion explainer cartoon/tanpa-skill/<klip>/index.html (aslinya GSAP + audio).
   Di sini: timeline mini ala GSAP, JS murni, tanpa audio. Tiap klip dirender di shadow DOM
   supaya CSS klip dan CSS halaman tidak saling bentrok. Main hanya saat terlihat di layar. */
const TSK_CORE = `*{box-sizing:border-box;margin:0;padding:0}
#stage{position:absolute;left:0;top:0;overflow:hidden;transform-origin:0 0;font-size:16px;line-height:normal;letter-spacing:normal;text-align:left;font-weight:400;-webkit-font-smoothing:antialiased}
.bg{position:absolute;inset:-4%}
.slide{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;visibility:hidden}
.row{display:flex;gap:40px;justify-content:center}
.col{display:flex;flex-direction:column;gap:28px}
.emo{font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif;line-height:1}
.dots{position:absolute;left:50%;transform:translateX(-50%);display:flex;gap:18px}
.dots i{width:14px;height:14px;border-radius:50%;background:rgba(255,255,255,.35);display:block}
.dots b{position:absolute;left:0;top:0;width:14px;height:14px;border-radius:50%;background:#fff;display:block}
.num{font-variant-numeric:tabular-nums}`;

const TSK_CLIPS = {
  jakarta: { w: 1920, h: 1080, dur: 10,
    css: `#stage{font-family:Montserrat,sans-serif;color:#fff}
.bg{background:radial-gradient(ellipse at 80% 20%,#1e40af 0%,transparent 55%),linear-gradient(160deg,#0b1224 0%,#0f1d44 60%,#12275e 100%)}
.slide{align-items:flex-start;text-align:left;padding:0 150px}
.kick{font-size:28px;font-weight:600;letter-spacing:.2em;color:#38bdf8;margin-bottom:22px}
h1{font-size:96px;font-weight:800;line-height:1.05}
.body{font-size:34px;line-height:1.55;color:#cbd5e1;margin-top:30px;max-width:980px}
ul{list-style:none;margin-top:36px}
li{font-size:32px;color:#e2e8f0;margin:14px 0}
li::before{content:"•";color:#38bdf8;margin-right:18px}
.hero{position:absolute;right:170px;top:50%;margin-top:-230px;width:460px;height:460px;border-radius:60px;background:linear-gradient(135deg,rgba(56,189,248,.25),rgba(59,130,246,.1));border:2px solid rgba(56,189,248,.4);box-shadow:0 0 80px rgba(56,189,248,.35);display:flex;align-items:center;justify-content:center;font-size:230px}
.stats{display:flex;gap:44px;margin-top:64px}
.stat{width:500px;padding:50px 46px;border-radius:26px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.15);border-top:5px solid #38bdf8}
.stat .v{font-size:110px;font-weight:800;color:#38bdf8;line-height:1}
.stat .v small{font-size:50px;margin-left:10px}
.stat p{font-size:30px;color:#cbd5e1;margin-top:20px}
.bars{margin-top:60px;width:1500px}
.bar{margin:34px 0}
.bar p{font-size:32px;margin-bottom:14px;color:#e2e8f0;display:flex;justify-content:space-between}
.track{height:54px;border-radius:14px;background:rgba(255,255,255,.08);overflow:hidden}
.fill{height:100%;border-radius:14px;transform-origin:0 50%}
.src{font-size:24px;color:#94a3b8;margin-top:30px}
.foot{position:absolute;left:150px;right:150px;bottom:54px;display:flex;justify-content:space-between;font-size:24px;color:#94a3b8;border-top:1px solid rgba(255,255,255,.12);padding-top:24px}
.prog{position:absolute;left:0;bottom:0;height:8px;width:100%;background:#38bdf8;transform-origin:0 50%}`,
    html: `<div class="bg"></div>
<section class="slide" id="s1">
  <div class="kick">01 — LATAR BELAKANG</div>
  <h1>Mengapa Jakarta<br>Tenggelam?</h1>
  <p class="body">Jakarta menghadapi ancaman serius akibat penurunan muka tanah yang terjadi setiap tahun.</p>
  <ul><li>Eksploitasi air tanah berlebihan</li><li>Beban bangunan yang terus bertambah</li><li>Kenaikan permukaan air laut</li></ul>
  <div class="hero emo">🌊</div>
</section>
<section class="slide" id="s2">
  <div class="kick">02 — DATA &amp; FAKTA</div>
  <h1>Fakta dalam Angka</h1>
  <div class="stats">
    <div class="stat"><div class="v num"><span id="n1">0</span><small>cm</small></div><p>Penurunan tanah per tahun</p></div>
    <div class="stat"><div class="v num"><span id="n2">0</span><small>mm</small></div><p>Kenaikan laut per tahun</p></div>
    <div class="stat"><div class="v num"><span id="n3">0</span><small>%</small></div><p>Wilayah di bawah muka laut</p></div>
  </div>
</section>
<section class="slide" id="s3">
  <div class="kick">03 — PERBANDINGAN</div>
  <h1>Tanah Turun vs Laut Naik</h1>
  <div class="bars">
    <div class="bar"><p><span>Penurunan muka tanah</span><span>250 mm/tahun</span></p><div class="track"><div class="fill" style="width:100%;background:linear-gradient(90deg,#f97316,#ef4444)"></div></div></div>
    <div class="bar"><p><span>Kenaikan muka laut</span><span>4 mm/tahun</span></p><div class="track"><div class="fill" style="width:4%;background:linear-gradient(90deg,#38bdf8,#3b82f6)"></div></div></div>
  </div>
  <p class="src">Sumber: Badan Geologi, NASA Sea Level</p>
</section>
<div class="foot"><span>Presentasi Edukasi Lingkungan</span><span class="num" id="pg">Slide 1 dari 12</span></div>
<div class="prog"></div>`,
    build(tl, T) {
      tl.to('.bg', { scale: 1.06, duration: 10, ease: 'none' }, 0);
      tl.fromTo('.prog', { scaleX: 0 }, { scaleX: 1, duration: 10, ease: 'none' }, 0);
      T.show('#s1', 0);
      T.rise('#s1 .kick, #s1 h1, #s1 .body', .1, .15);
      T.rise('#s1 li', .8, .15, 20);
      tl.from('#s1 .hero', { scale: .5, autoAlpha: 0, duration: .8, ease: 'back.out(1.7)' }, .4);
      tl.to('#s1 .hero', { y: -16, duration: 1.2, ease: 'sine.inOut', yoyo: true, repeat: 1 }, 1.2);
      T.hide('#s1', 3.1);
      T.show('#s2', 3.4); tl.set('#pg', { textContent: 'Slide 2 dari 12' }, 3.4);
      T.rise('#s2 .kick, #s2 h1', 3.45, .12);
      T.rise('#s2 .stat', 3.8, .15, 50);
      T.count('#n1', 25, 4.0); T.count('#n2', 4, 4.15, .8); T.count('#n3', 40, 4.3);
      T.hide('#s2', 6.6);
      T.show('#s3', 6.9); tl.set('#pg', { textContent: 'Slide 3 dari 12' }, 6.9);
      T.rise('#s3 .kick, #s3 h1', 6.95, .12);
      T.rise('#s3 .bar p, #s3 .src', 7.3, .15, 20);
      tl.from('#s3 .fill', { scaleX: 0, duration: 1.1, ease: 'power2.out', stagger: .25 }, 7.5);
    } },

  kopi: { w: 1920, h: 1080, dur: 10,
    css: `#stage{font-family:Poppins,sans-serif;color:#fff}
.bg{background:linear-gradient(135deg,#6f8df0 0%,#7a74d4 45%,#8b5fb8 100%)}
.pill{display:inline-flex;align-items:center;gap:14px;padding:14px 34px;border-radius:99px;background:rgba(255,255,255,.18);font-size:26px;font-weight:500;letter-spacing:.28em;margin-bottom:34px}
h1{font-size:112px;font-weight:900;letter-spacing:-.01em;line-height:1.05;text-shadow:0 0 18px rgba(255,160,255,.9),0 0 46px rgba(210,120,255,.75),0 0 90px rgba(200,110,255,.5)}
h1.sm{font-size:92px}
.sub{font-size:38px;opacity:.85;margin-top:28px}
.card{width:300px;height:330px;border-radius:30px;background:rgba(255,255,255,.16);border:2px solid rgba(255,255,255,.35);box-shadow:0 24px 50px rgba(60,30,120,.25);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px}
.card .emo{font-size:96px;margin-bottom:24px}
.card b{font-size:38px}.card span{font-size:26px;opacity:.85}
.check{display:flex;align-items:center;gap:26px;font-size:46px;font-weight:500;padding:22px 50px;border-radius:24px;background:rgba(255,255,255,.14);border:2px solid rgba(255,255,255,.3);min-width:640px}
.dots{bottom:70px}
.count{position:absolute;right:66px;bottom:58px;font-size:30px;opacity:.75;letter-spacing:.08em}`,
    html: `<div class="bg"></div>
<section class="slide" id="s1">
  <div class="pill"><span class="emo">☕</span>MINUMAN KEKINIAN</div>
  <h1>ES KOPI SUSU<br>GULA AREN</h1>
  <p class="sub">Minuman favorit anak muda Indonesia</p>
</section>
<section class="slide" id="s2">
  <div class="pill"><span class="emo">🧋</span>KOMPOSISI</div>
  <h1 class="sm">4 LAPISAN UTAMA</h1>
  <div class="row" style="margin-top:56px">
    <div class="card"><span class="emo">🍯</span><b>Gula aren</b><span>Pemanis alami</span></div>
    <div class="card"><span class="emo">🧊</span><b>Es batu</b><span>Biar segar</span></div>
    <div class="card"><span class="emo">🥛</span><b>Susu segar</b><span>Rasa creamy</span></div>
    <div class="card"><span class="emo">☕</span><b>Espresso</b><span>Kopi pekat</span></div>
  </div>
</section>
<section class="slide" id="s3">
  <div class="pill"><span class="emo">✨</span>KESIMPULAN</div>
  <h1 class="sm">SEDERHANA TAPI NAGIH</h1>
  <div class="col" style="margin-top:56px">
    <div class="check"><span class="emo">✅</span>Manis alami dari gula aren</div>
    <div class="check"><span class="emo">✅</span>Mudah dibuat di rumah</div>
    <div class="check"><span class="emo">✅</span>Disukai semua kalangan</div>
  </div>
</section>
<div class="dots" id="dots"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><b></b></div>
<div class="count num" id="count">3 / 9</div>`,
    build(tl, T) {
      tl.to('.bg', { scale: 1.05, duration: 10, ease: 'none' }, 0);
      tl.set('#dots b', { x: 64 }, 0);
      T.show('#s1', 0); T.rise('#s1 > *', .1, .18);
      T.hide('#s1', 3.0);
      T.show('#s2', 3.3);
      T.dots('#dots', 3, 3.3); tl.set('#count', { textContent: '4 / 9' }, 3.3);
      T.rise('#s2 .pill, #s2 h1', 3.35, .12);
      T.rise('#s2 .card', 3.8, .15, 60);
      T.hide('#s2', 6.5);
      T.show('#s3', 6.8);
      T.dots('#dots', 4, 6.8); tl.set('#count', { textContent: '5 / 9' }, 6.8);
      T.rise('#s3 .pill, #s3 h1', 6.85, .12);
      tl.from('#s3 .check', { x: -80, autoAlpha: 0, duration: .5, ease: 'power2.out', stagger: .2 }, 7.3);
    } },

  gurita: { w: 1080, h: 1920, dur: 9.6,
    css: `#stage{font-family:Poppins,sans-serif;color:#fff}
.bg{background:linear-gradient(180deg,#0b3b4f 0%,#0e5566 45%,#123a63 100%)}
.bub{position:absolute;border-radius:50%;border:3px solid rgba(255,255,255,.18)}
.bars{position:absolute;left:44px;right:44px;top:56px;display:flex;gap:12px}
.bars div{flex:1;height:8px;border-radius:4px;background:rgba(255,255,255,.3);overflow:hidden}
.bars span{display:block;height:100%;background:#fff;transform-origin:0 50%;transform:scaleX(0)}
.who{position:absolute;left:44px;top:92px;display:flex;align-items:center;gap:20px;font-size:32px;font-weight:600}
.who i{width:74px;height:74px;border-radius:50%;background:linear-gradient(135deg,#f472b6,#fb923c);font-style:normal;display:flex;align-items:center;justify-content:center;font-size:40px}
.octo{font-size:340px}
h1{font-size:112px;font-weight:900;line-height:1.02;margin-top:40px;background:linear-gradient(90deg,#5eead4,#a78bfa,#f472b6);-webkit-background-clip:text;background-clip:text;color:transparent}
.sub{font-size:48px;margin-top:34px;opacity:.9}
.tag{font-size:40px;font-weight:700;padding:14px 40px;border-radius:99px;background:#f472b6;margin-bottom:60px}
.fact{width:900px;display:flex;align-items:center;gap:40px;padding:44px 50px;border-radius:36px;background:rgba(255,255,255,.12);border:2px solid rgba(255,255,255,.22);margin:18px 0;text-align:left}
.fact .emo{font-size:110px}
.fact b{display:block;font-size:56px;font-weight:700}
.fact span{font-size:36px;opacity:.85}
.cta{font-size:84px;font-weight:900;line-height:1.1}
.icons{display:flex;gap:60px;margin-top:80px;font-size:120px}
.hand{font-size:150px;margin-top:70px}`,
    html: `<div class="bg">
  <div class="bub" style="width:90px;height:90px;left:120px;top:1500px"></div>
  <div class="bub" style="width:60px;height:60px;left:880px;top:1300px"></div>
  <div class="bub" style="width:130px;height:130px;left:760px;top:1700px"></div>
  <div class="bub" style="width:50px;height:50px;left:260px;top:1150px"></div>
</div>
<div class="bars"><div><span></span></div><div><span></span></div><div><span></span></div></div>
<div class="who"><i class="emo">🧠</i>Fakta Unik Harian</div>
<section class="slide" id="s1">
  <div class="octo emo">🐙</div>
  <h1>FAKTA UNIK<br>GURITA</h1>
  <p class="sub">Kamu pasti belum tahu! <span class="emo">🤯</span></p>
</section>
<section class="slide" id="s2">
  <div class="tag">3 FAKTA MENARIK</div>
  <div class="fact"><span class="emo">❤️</span><div><b>3 Jantung</b><span>Dua ke insang, satu ke tubuh</span></div></div>
  <div class="fact"><span class="emo">💙</span><div><b>Darah Biru</b><span>Mengandung tembaga</span></div></div>
  <div class="fact"><span class="emo">🦾</span><div><b>8 Lengan Pintar</b><span>Punya jutaan sel saraf</span></div></div>
</section>
<section class="slide" id="s3">
  <p class="cta">Follow untuk<br>fakta lainnya!</p>
  <div class="icons emo"><span>👍</span><span>💬</span><span>🔁</span></div>
  <div class="hand emo">👇</div>
</section>`,
    build(tl, T) {
      tl.to('.bars div:nth-child(1) span', { scaleX: 1, duration: 3.2, ease: 'none' }, 0);
      tl.to('.bars div:nth-child(2) span', { scaleX: 1, duration: 3.2, ease: 'none' }, 3.2);
      tl.to('.bars div:nth-child(3) span', { scaleX: 1, duration: 3.2, ease: 'none' }, 6.4);
      tl.to('.bub', { y: -900, duration: 9.6, ease: 'none', stagger: .3 }, 0);
      T.show('#s1', 0);
      T.pop('#s1 .octo', .1);
      tl.to('#s1 .octo', { rotation: 8, duration: .4, ease: 'sine.inOut', yoyo: true, repeat: 5 }, .6);
      T.rise('#s1 h1, #s1 .sub', .45, .25);
      T.hide('#s1', 2.9);
      T.show('#s2', 3.2);
      T.pop('#s2 .tag', 3.3);
      tl.from('#s2 .fact', { x: -300, autoAlpha: 0, duration: .55, ease: 'back.out(1.4)', stagger: .35 }, 3.6);
      T.hide('#s2', 6.1);
      T.show('#s3', 6.4);
      T.rise('#s3 .cta', 6.45);
      T.pop('#s3 .icons span', 6.9, .15);
      tl.from('#s3 .hand', { autoAlpha: 0, duration: .3 }, 7.3);
      tl.to('#s3 .hand', { y: 30, duration: .35, ease: 'sine.inOut', yoyo: true, repeat: 5 }, 7.3);
    } }
};

// penanda perbandingan: silang coretan tangan digambar sesuai ukuran kotaknya (bukan diregangkan),
// lalu silang & stempel dimainkan sekali saat pasangan masuk layar
(() => {
  const drawX = sv => { const w = sv.clientWidth, h = sv.clientHeight; if (!w || !h) return;
    sv.setAttribute('viewBox', `0 0 ${w} ${h}`); const [a, b] = sv.querySelectorAll('path'), f = v => v.toFixed(1);
    a.setAttribute('d', `M${f(w * .02)} ${f(h * .03)} C ${f(w * .3)} ${f(h * .3)}, ${f(w * .62)} ${f(h * .66)}, ${f(w * .98)} ${f(h * .97)}`);
    b.setAttribute('d', `M${f(w * .97)} ${f(h * .02)} C ${f(w * .68)} ${f(h * .36)}, ${f(w * .36)} ${f(h * .62)}, ${f(w * .03)} ${f(h * .98)}`); };
  const xs = [...document.querySelectorAll('.vsxx')];
  xs.forEach(drawX);
  if ('ResizeObserver' in window) { const ro = new ResizeObserver(es => es.forEach(e => drawX(e.target))); xs.forEach(x => ro.observe(x)); }
  else addEventListener('resize', () => xs.forEach(drawX));
})();
(() => {
  const ps = [...document.querySelectorAll('.vsp')];
  if (!ps.length || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  ps.forEach(p => p.classList.add('anim'));
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('go'); io.unobserve(e.target); } }), { threshold: .45 });
  ps.forEach(p => io.observe(p));
})();

(() => {
  const hosts = [...document.querySelectorAll('.tsk[data-clip]')];
  if (!hosts.length || !document.body.attachShadow) return;

  /* ---- easing (nama sama dengan GSAP) ---- */
  const EASE = {
    none: t => t,
    'power1.out': t => 1 - (1 - t) ** 2,
    'power1.inOut': t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2,
    'power2.out': t => 1 - (1 - t) ** 3,
    'power2.inOut': t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2,
    'sine.inOut': t => -(Math.cos(Math.PI * t) - 1) / 2
  };
  const ease = n => {
    if (!n) return EASE['power1.out'];
    if (EASE[n]) return EASE[n];
    const m = /^back\.out(?:\(([\d.]+)\))?$/.exec(n);
    if (m) { const s = m[1] ? +m[1] : 1.70158; return t => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2; }
    return EASE.none;
  };
  const META = new Set(['duration', 'ease', 'stagger', 'repeat', 'yoyo', 'snap']);
  const TF = new Set(['x', 'y', 'xPercent', 'rotation', 'scale', 'scaleX', 'scaleY']);

  /* ---- timeline mini: to / from / fromTo / set, dirender ulang penuh di setiap waktu (seek) ---- */
  function timeline(root) {
    const tws = [];
    const els = s => typeof s === 'string' ? [...root.querySelectorAll(s)] : [s];
    const add = (kind, sel, from, to, at) => {
      const v = kind === 'from' ? from : to;
      const d = kind === 'set' ? 0 : (v.duration ?? .5);
      const e = ease(v.ease), st = v.stagger || 0, rep = v.repeat || 0, yoyo = !!v.yoyo;
      els(sel).forEach((el, i) => {
        for (const p in (kind === 'from' ? from : to)) {
          if (META.has(p)) continue;
          const props = p === 'scale' ? ['scaleX', 'scaleY'] : [p];
          props.forEach(q => tws.push({ el, p: q, kind, t0: at + i * st, d, e, rep, yoyo,
            a: kind === 'from' ? from[p] : kind === 'fromTo' ? from[p] : undefined,
            b: kind === 'from' ? undefined : to[p] }));
        }
      });
    };
    const api = {
      to: (s, v, at) => add('to', s, null, v, at),
      from: (s, v, at) => add('from', s, v, null, at),
      fromTo: (s, f, v, at) => add('fromTo', s, f, v, at),
      set: (s, v, at) => add('set', s, null, v, at)
    };

    // nilai dasar tiap elemen (dibaca dari CSS sebelum dianimasikan)
    const base = new Map();
    const readBase = el => {
      if (base.has(el)) return base.get(el);
      const cs = getComputedStyle(el), b = { x: 0, y: 0, xPercent: 0, rotation: 0, scaleX: 1, scaleY: 1, tf: false };
      const m = cs.transform && cs.transform !== 'none' && cs.transform.match(/matrix\(([^)]+)\)/);
      if (m) {
        const [a, bb, c, d, e, f] = m[1].split(',').map(Number);
        Object.assign(b, { x: e, y: f, scaleX: Math.hypot(a, bb), scaleY: Math.hypot(c, d), rotation: Math.atan2(bb, a) * 180 / Math.PI });
      }
      b.autoAlpha = b.opacity = parseFloat(cs.opacity);
      const tx = el.textContent.trim(), n = tx === '' ? NaN : Number(tx); b.textContent = isNaN(n) ? el.textContent : n;
      base.set(el, b); return b;
    };

    let groups;
    const compile = () => {
      const map = new Map();
      tws.forEach((t, i) => { t.i = i; const k = map.get(t.el) || new Map(); map.set(t.el, k); (k.get(t.p) || k.set(t.p, []).get(t.p)).push(t); });
      groups = [];
      map.forEach((props, el) => {
        const b = readBase(el);
        props.forEach((list, p) => {
          list.sort((u, w) => u.t0 - w.t0 || u.i - w.i);
          let prev = b[p];
          list.forEach(t => {
            if (t.a === undefined) t.a = prev;
            if (t.b === undefined) t.b = b[p];
            t.end = t.yoyo && t.rep % 2 ? t.a : t.b;
            prev = t.end;
          });
          groups.push({ el, p, list, b0: b[p] });
        });
      });
    };

    const valueAt = (g, t) => {
      let k = null;
      for (const tw of g.list) { if (tw.t0 <= t) k = tw; else break; }
      if (!k) { const f = g.list[0]; return f.kind === 'from' || f.kind === 'fromTo' ? f.a : g.b0; }
      const loc = t - k.t0, total = k.d * (k.rep + 1);
      if (!k.d || loc >= total) return k.end;
      const cyc = Math.floor(loc / k.d);
      let fr = (loc - cyc * k.d) / k.d;
      if (k.yoyo && cyc % 2) fr = 1 - fr;
      if (typeof k.b !== 'number' || typeof k.a !== 'number') return fr >= 1 ? k.b : k.a;
      const v = k.a + (k.b - k.a) * k.e(fr);
      return k.p === 'textContent' ? Math.round(v) : v;
    };

    const seek = t => {
      const st = new Map();
      groups.forEach(g => {
        const v = valueAt(g, t), el = g.el;
        if (TF.has(g.p)) { const s = st.get(el) || { ...readBase(el) }; s[g.p] = v; s.tf = true; st.set(el, s); }
        else if (g.p === 'autoAlpha') { el.style.opacity = v; el.style.visibility = v <= 0 ? 'hidden' : 'inherit'; }
        else if (g.p === 'opacity') el.style.opacity = v;
        else if (g.p === 'textContent') { const s = String(v); if (el.textContent !== s) el.textContent = s; }
      });
      st.forEach((s, el) => {
        el.style.transform = `translate(${s.xPercent}%,0) translate(${s.x}px,${s.y}px) rotate(${s.rotation}deg) scale(${s.scaleX},${s.scaleY})`;
      });
    };
    return { api, compile, seek };
  }

  /* pola bawaan template (sama dengan TS di core.js asli) */
  const helpers = tl => ({
    rise: (s, at, stagger = .12, y = 40) => tl.from(s, { y, autoAlpha: 0, duration: .6, ease: 'power2.out', stagger }, at),
    pop: (s, at, stagger = .12) => tl.from(s, { scale: .6, autoAlpha: 0, duration: .5, ease: 'back.out(2)', stagger }, at),
    show: (s, at) => tl.fromTo(s, { autoAlpha: 0 }, { autoAlpha: 1, duration: .5, ease: 'power1.inOut' }, at),
    hide: (s, at) => tl.to(s, { autoAlpha: 0, duration: .4, ease: 'power1.inOut' }, at),
    count: (s, to, at, dur = 1.2) => tl.fromTo(s, { textContent: 0 }, { textContent: to, duration: dur, ease: 'power1.out' }, at),
    dots: (s, idx, at) => tl.to(s + ' b', { x: idx * 32, duration: .35, ease: 'power2.out' }, at)
  });

  // font khas template (Poppins, Montserrat) baru dimuat saat section hampir terlihat
  let fontsIn = false;
  const loadFonts = () => {
    if (fontsIn) return; fontsIn = true;
    const l = document.createElement('link'); l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;800&family=Poppins:wght@400;500;700;900&display=swap';
    document.head.appendChild(l);
  };

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const byHost = new Map();
  hosts.forEach(host => {
    const c = TSK_CLIPS[host.dataset.clip]; if (!c) return;
    const sr = host.attachShadow({ mode: 'open' });
    sr.innerHTML = `<style>${TSK_CORE}\n${c.css}</style><div id="stage" style="width:${c.w}px;height:${c.h}px">${c.html}</div>`;
    const stage = sr.getElementById('stage');
    const tl = timeline(stage);
    c.build(tl.api, helpers(tl.api));
    tl.compile();
    const fit = () => { stage.style.transform = `scale(${host.clientWidth / c.w})`; };
    fit();
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(host); else addEventListener('resize', fit);
    const clip = { tl, dur: c.dur, on: false, t: 0, last: 0 };
    tl.seek(reduce ? c.dur * .45 : 0);
    byHost.set(host, clip);
  });
  const clips = [...byHost.values()];

  if (reduce) { loadFonts(); return; }
  let raf = 0;
  const loop = now => {
    raf = 0;
    clips.forEach(c => {
      if (!c.on) return;
      c.t = (c.t + Math.min(.25, (now - c.last) / 1000)) % c.dur; c.last = now;
      c.tl.seek(c.t);
    });
    if (clips.some(c => c.on)) raf = requestAnimationFrame(loop);
  };
  const io = new IntersectionObserver(es => es.forEach(e => {
    const c = byHost.get(e.target); if (!c) return;
    c.on = e.isIntersecting; c.last = performance.now();
    if (c.on && !raf) raf = requestAnimationFrame(loop);
  }), { threshold: .15 });
  byHost.forEach((c, h) => io.observe(h));
  const sec = document.getElementById('karya');
  if (sec) new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { loadFonts(); o.disconnect(); } }, { rootMargin: '800px 0px' }).observe(sec);
})();

/* ============ Pemutar video di tempat (galeri Shorts .sh & perbandingan .vsy) ============
   Sumber video per kotak (data-file = nama file di folder upload-scalev/):
   1. MEDIA_CDN[data-file] berisi link MP4 + JPG dari CDN Scalev  → <video> bawaan browser (bersih, tanpa logo).
      Scalev memblokir iframe & gambar YouTube (Content-Security-Policy), jadi di Scalev WAJIB pakai ini.
   2. Kalau link belum diisi → YouTube (data-yt), hanya jalan di luar Scalev.
   data-auto  : autoplay tanpa suara + loop sebagai pratinjau.
   tanpa auto : thumbnail saja.
   Klik kotak / tombol "Tonton" = video diputar besar dengan suara di pop-up (mfPop). Selama pop-up terbuka, pratinjau MP4 dijeda (pratinjau YouTube tetap jalan tanpa suara).
   Video autoplay dimuat sejak halaman dibuka & terus berjalan. */
const MEDIA_CDN = {
  // 'nama-file': ['link MP4 dari Scalev', 'link JPG dari Scalev'],
  // 28 Okt 2026: Shorts tanpa entri di sini (Hobbit, Tata Surya, … , Sriwijaya, Toba) memakai thumbnail YouTube dari data-yt
  //   (dulu poster base64 ±570 KB di string JS ini → halaman mepet batas 1 MB Scalev). Lihat ytPoster() di bawah.
  'short-01-venus':        ['', GAMBAR('01_di_venus_sehari_lebih_lama_dari_setahun_webp')],
  'short-02-laut-asin':    ['', GAMBAR('02_kenapa_air_laut_asin_padahal_air_sungai_tawar_webp')],
  'short-03-gerhana-400':  ['', GAMBAR('03_kebetulan_ajaib_di_balik_gerhana_matahari_total_webp')],
  'short-04-harga-9999':   ['', GAMBAR('04_kenapa_harga_selalu_rp9_999_webp')],
  'short-05-madu-abadi':   ['', GAMBAR('05_madu_hampir_tidak_pernah_basi_ini_rahasianya_webp')],
  'short-06-gurita':       ['', GAMBAR('06_gurita_punya_3_jantung_dan_darah_biru_webp')],
  'short-07-otak-20':      ['', GAMBAR('07_otakmu_menghabiskan_20_energi_tubuh_webp')],
  'short-08-komodo':       ['', GAMBAR('08_komodo_betina_bisa_punya_anak_tanpa_pejantan_webp')],
  'short-09-17000-pulau':  ['', GAMBAR('09_butuh_48_tahun_untuk_mengunjungi_semua_pulau_di_indonesia_webp')],
  'explainer-bulan':       ['', GAMBAR('thumb_kdbkcj_webp')],
  'explainer-everest':     ['', GAMBAR('thumb_vcjtqq_webp')],
  'explainer-matahari':    ['', GAMBAR('thumb_lzvcce_webp')],
  'explainer-dino':        ['', ''],
  'explainer-lapas':       ['', ''],
  'banding-jakarta-tenggelam': ['', ''],
  'banding-kopi-gula-aren':    ['', '']
};
(() => {
  const ytId = s => { const m = String(s).match(/(?:shorts\/|[?&]v=|youtu\.be\/|embed\/)([\w-]{11})/); return m ? m[1] : /^[\w-]{11}$/.test(s) ? s : ''; };
  const YT = 'https://www.youtube.com';
  const ORIGIN = /^https?:/.test(location.protocol) ? '&origin=' + encodeURIComponent(location.origin) : '';
  const CLEAN = 4;     // YouTube: detik bermain sebelum judul/logo hilang (perintah ke pemutar memunculkannya lagi, jadi dikirim saat masih tertutup)
  const players = [];

  const setSound = (p, on) => { p.sound = on; };

  /* ---------- MP4 dari CDN (video bawaan browser) ---------- */
  const mp4 = {
    load(p, withSound) {
      const v = document.createElement('video');
      v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto';
      if (p.poster) v.poster = p.poster;
      if (p.auto && !withSound) { v.muted = true; v.setAttribute('muted', ''); v.loop = true; v.autoplay = true; }
      else { v.controls = true; v.loop = p.auto; }
      v.src = p.src;
      v.addEventListener('playing', () => { v.classList.add('on'); p.box.classList.add('playing'); }, { once: true });
      p.stage.appendChild(v); p.v = v;
      v.play().catch(() => { if (!v.muted) { v.muted = true; v.play().catch(() => {}); setSound(p, false); } });
    },
    play: p => p.v && p.v.play().catch(() => {}),
    pause: p => p.v && p.v.pause(),
    mute: (p, m) => { if (!p.v) return; p.v.muted = m; if (!m) { p.v.volume = 1; p.v.play().catch(() => {}); } },
    unload(p) { if (!p.v) return; p.v.pause(); p.v.removeAttribute('src'); p.v.load(); p.v.remove(); p.v = null; p.box.classList.remove('playing'); },
    loaded: p => !!p.v
  };

  /* ---------- YouTube (cadangan di luar Scalev) ---------- */
  const post = (p, o) => { const w = p.f && p.f.contentWindow; if (w) w.postMessage(JSON.stringify(o), YT); };
  const cmd = (p, func, args = []) => post(p, { event: 'command', func, args });
  const show = (p, on) => { if (!p.f) return; p.f.classList.toggle('on', on); p.box.classList.toggle('playing', on); };
  // tutup thumbnail cadangan (8 dtk) hanya dibuka kalau video benar-benar berjalan
  const cover = p => { if (!p.auto) return; show(p, false); p.wait = { from: null }; clearTimeout(p.to); p.to = setTimeout(() => { if (p.state === 1) reveal(p); }, 8000); };
  const reveal = p => { if (!p.wait) return; p.wait = null; clearTimeout(p.to); show(p, true); };
  const noCC = p => { cmd(p, 'setOption', ['captions', 'track', {}]); cmd(p, 'unloadModule', ['captions']); cmd(p, 'unloadModule', ['cc']); };
  const yt = {
    load(p, withSound) {
      const f = document.createElement('iframe');
      const q = p.auto ? `autoplay=1&mute=${withSound ? 0 : 1}&loop=1&playlist=${p.id}&controls=0&disablekb=1&fs=0` : 'autoplay=1&controls=1';
      p.started = !withSound; p.t0 = Date.now();
      // kalau browser menolak autoplay bersuara, putar tanpa suara (tombol suara tetap bisa menyalakan)
      if (withSound) setTimeout(() => { if (!p.started) { cmd(p, 'mute'); cmd(p, 'playVideo'); setSound(p, false); p.started = true; } }, 4500);
      f.src = `${YT}/embed/${p.id}?${q}&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3&cc_load_policy=0&enablejsapi=1${ORIGIN}`;
      f.title = p.box.getAttribute('aria-label') || 'Video YouTube';
      f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = !p.auto;
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      if (p.auto) f.tabIndex = -1;
      p.f = f; p.stage.appendChild(f);
      if (p.auto) cover(p);
      else { f.addEventListener('load', () => setTimeout(() => show(p, true), 600), { once: true }); p.box.classList.add('playing'); }
      f.addEventListener('load', () => {
        let n = 0; const hi = () => { if (p.heard || n++ > 20) return; post(p, { event: 'listening', id: p.i, channel: 'widget' }); setTimeout(hi, 300); };
        hi();
      }, { once: true });
    },
    play: p => cmd(p, 'playVideo'),
    pause: p => cmd(p, 'pauseVideo'),
    mute: (p, m) => { if (m) cmd(p, 'mute'); else { cmd(p, 'unMute'); cmd(p, 'setVolume', [100]); cmd(p, 'playVideo'); } },
    unload(p) { clearTimeout(p.to); p.wait = null; p.state = null; p.heard = false; p.cc2 = false; if (p.f) { p.f.remove(); p.f = null; } p.box.classList.remove('playing'); },
    loaded: p => !!p.f
  };
  addEventListener('message', e => {
    if (e.origin !== YT || typeof e.data !== 'string') return;
    const p = players.find(q => q.f && q.f.contentWindow === e.source); if (!p) return;
    let d; try { d = JSON.parse(e.data); } catch (_) { return; }
    if (!p.heard) { p.heard = true; noCC(p); }
    if (!p.started && ((d.info && d.info.playerState === 1) || (d.info && d.info.currentTime > .3))) p.started = true;
    const info = d.info || {};
    if (typeof info.duration === 'number' && info.duration > 0) p.dur = info.duration;
    if (!p.auto) return;
    const st = d.event === 'onStateChange' ? d.info : info.playerState;
    if (typeof st === 'number') p.state = st;
    // pemutar pindah ke video lain (mis. saran di layar akhir) → kembalikan ke video kotak ini
    const vid = info.videoData && info.videoData.video_id;
    if (vid && vid !== p.id) { cover(p); cmd(p, 'loadVideoById', [{ videoId: p.id, startSeconds: 0 }]); if (!p.sound) cmd(p, 'mute'); return; }
    if (st === 0) { cover(p); cmd(p, 'seekTo', [0, true]); cmd(p, 'playVideo'); return; }   // selesai → ulang dari awal, layar akhir tertutup
    if (st === 2) { if (!p.wait) cover(p); return; }
    const t = info.currentTime; if (typeof t !== 'number') return;
    if (p.wait) {
      if (p.wait.from === null) p.wait.from = t;
      if (t < p.wait.from) p.wait.from = t;
      if (!p.cc2 && t - p.wait.from >= 1) { p.cc2 = true; noCC(p); p.wait.from = t; }
      if (t - p.wait.from >= CLEAN) reveal(p);
    } else if (p.dur && t > p.dur - .6) { cover(p); cmd(p, 'seekTo', [0, true]); }
  });

  /* ---------- YouTube diblokir halaman (CSP Scalev) & MP4 belum ada: ketuk tidak membuka apa-apa ---------- */
  const link = { load() {}, play() {}, pause() {}, mute() {}, unload() {}, loaded: () => true };
  const toLink = p => {
    if (p.k !== yt) return;
    p.k = link; clearTimeout(p.to); p.wait = null;
    if (p.f) { p.f.remove(); p.f = null; }
    p.box.classList.remove('playing'); p.box.classList.add('ext');
    if (p.snd) { p.snd.remove(); p.snd = null; }
    if (!p.stage.querySelector('.pl, .pbtn')) { const pl = document.createElement('button'); pl.type = 'button'; pl.className = 'pl'; pl.setAttribute('aria-label', 'Tonton di YouTube: ' + (p.box.getAttribute('aria-label') || 'video')); p.stage.appendChild(pl); }
  };
  let ytBlocked = false;
  const blockYT = () => { if (ytBlocked) return; ytBlocked = true; window.mfYtBlok = true; players.forEach(toLink); };
  document.addEventListener('securitypolicyviolation', e => { if (/youtube\.com/.test(e.blockedURI || '') || (e.effectiveDirective || e.violatedDirective || '').startsWith('frame-src') && /youtube/.test(e.blockedURI || '')) blockYT(); });
  // cek sejak awal (sebelum ada yang diklik): iframe kecil ke YouTube, kalau diblokir langsung ketahuan
  { const t = document.createElement('iframe'); t.hidden = true; t.src = 'https://www.youtube.com/favicon.ico'; document.body.appendChild(t); setTimeout(() => t.remove(), 4000); }

  // pop-up terbuka → pratinjau MP4 dijeda, ditutup → jalan lagi. Pratinjau YouTube dibiarkan jalan tanpa suara
  // (kalau dijeda lalu diputar lagi, tombol & judul YouTube muncul di kotaknya).
  document.addEventListener('mfpop:buka', () => players.forEach(p => { if (p.k === mp4 && p.k.loaded(p)) { p.k.pause(p); p.held = true; } }));
  document.addEventListener('mfpop:tutup', () => players.forEach(p => { if (p.held) { p.held = false; if (p.auto) p.k.play(p); } }));

  /* 26 Okt 2026: <img data-mc="kunci"> (slide Custom gaya, kartu Bikin Shorts & Reels, salinan thumbnail carousel) memakai poster MEDIA_CDN yang sudah ada → tanpa gambar dobel */
  /* 28 Okt 2026: poster Shorts tanpa base64 → thumbnail custom YouTube. Gambar 16:9 YouTube berisi thumbnail 9:16 di tengah,
     dipotong object-fit:cover jadi pas 9:16 (tampilan sama dengan poster lama). Ukuran: 'hq' = 480×360 (isi 202×360, ±15 KB),
     'sd' = 640×480 (isi 270×480, ±60 KB), otomatis = desktop maxresdefault (isi 405×720) / HP sddefault. Gagal/abu-abu 120 px → hqdefault. */
  const ytPoster = (id, uk) => `https://i.ytimg.com/vi/${id}/${uk === 'hq' ? 'hqdefault' : uk === 'sd' || matchMedia('(max-width:640px)').matches ? 'sddefault' : 'maxresdefault'}.jpg`;
  const ytCadangan = (img, id) => {
    const hq = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
    img.addEventListener('load', () => { if (img.naturalWidth && img.naturalWidth <= 120 && !img.src.includes('hqdefault')) img.src = hq; });
    img.addEventListener('error', () => { if (!img.src.includes('hqdefault')) img.src = hq; });
  };
  const ytDari = {};
  document.querySelectorAll('.sh[data-file][data-yt]').forEach(b => { ytDari[b.dataset.file] = ytId(b.dataset.yt); });
  document.querySelectorAll('img[data-mc]').forEach(im => { ['srcset', 'sizes', 'width', 'height'].forEach(a => im.removeAttribute(a)); const m = MEDIA_CDN[im.dataset.mc], id = ytDari[im.dataset.mc];
    if (m && m[1]) im.src = m[1];
    else if (id) { ytCadangan(im, id); im.src = ytPoster(id, im.closest('.cgy') ? 'hq' : 'sd'); } });

  /* Shorts per kategori (24 Okt 2026): chip .shkat menyembunyikan kotak lain; kotak tersembunyi tidak dimuat/diputar */
  (() => {
    const bar = document.querySelector('.shkat'); if (!bar) return;
    const items = [...document.querySelectorAll('.shorts .sh[data-kat]')];
    const hp = matchMedia('(max-width:640px)');
    const hitung = () => bar.querySelectorAll('button[data-kat]').forEach(b => { const k = b.dataset.kat;
      b.querySelector('i').textContent = items.filter(it => (k === 'semua' || it.dataset.kat === k) && !it.classList.contains(hp.matches ? 'sh-dt' : 'sh-hp')).length; });
    hitung(); hp.addEventListener('change', hitung);
    // 26 Okt 2026: tanpa chip "Semua" — galeri langsung per kategori supaya section tidak kepanjangan
    const pilih = (k, anim) => { let j = 0;
      items.forEach(it => { const on = k === 'semua' || it.dataset.kat === k; it.hidden = !on; it.classList.remove('kin');
        if (on && anim) { void it.offsetWidth; it.style.animationDelay = (j++ % 7) * 35 + 'ms'; it.classList.add('kin'); } }); };
    const grid = document.querySelector('.shorts');
    const aktif = () => (bar.querySelector('button[aria-pressed="true"]') || bar.querySelector('button[data-kat]')).dataset.kat;
    // 26 Okt 2026: kunci tinggi grid = kategori tertinggi (diukur sekali per lebar layar) supaya pindah tab tidak menggeser halaman
    const ukur = () => { if (!grid) return; grid.style.minHeight = ''; let maks = 0;
      bar.querySelectorAll('button[data-kat]').forEach(b => { pilih(b.dataset.kat, false); maks = Math.max(maks, grid.offsetHeight); });
      pilih(aktif(), false); grid.style.minHeight = maks + 'px'; };
    pilih(aktif(), false); ukur();
    let tu; addEventListener('resize', () => { clearTimeout(tu); tu = setTimeout(ukur, 150); });
    hp.addEventListener('change', ukur);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(ukur);
    const pelan = matchMedia('(prefers-reduced-motion: reduce)');
    let tg;
    bar.addEventListener('click', e => {
      const b = e.target.closest('button[data-kat]'); if (!b || b.getAttribute('aria-pressed') === 'true') return;
      bar.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
      const k = b.dataset.kat; clearTimeout(tg);
      if (pelan.matches || !grid) { pilih(k, false); return; }
      items.forEach(it => it.classList.remove('kin')); void grid.offsetWidth;
      grid.classList.add('keluar');   // kartu lama memudar dulu, lalu kategori baru masuk bergiliran
      tg = setTimeout(() => { grid.classList.remove('keluar'); pilih(k, true); }, 190);
    });
  })();

  /* EXTAB-JS:mulai */
  /* 8 Nov 2026: tab gaya explainer 16:9 (#karya) — sama dengan tab Shorts: grid lain disembunyikan (tidak dimuat), tinggi dikunci, animasi masuk */
  (() => {
    const bar = document.querySelector('.exkat'), gal = document.querySelector('.exgal'); if (!bar || !gal) return;
    const grids = [...gal.querySelectorAll('.lands[data-gaya]')], tombol = [...bar.querySelectorAll('button[data-gaya]:not(:disabled)')];
    const pilih = (g, anim) => grids.forEach(gr => { const on = gr.dataset.gaya === g; gr.hidden = !on;
      gr.querySelectorAll('.land').forEach((l, j) => { l.classList.remove('kin');
        if (on && anim) { void l.offsetWidth; l.style.animationDelay = j * 45 + 'ms'; l.classList.add('kin'); } }); });
    const aktif = () => (bar.querySelector('button[aria-pressed="true"]') || tombol[0]).dataset.gaya;
    const ukur = () => { gal.style.minHeight = ''; let maks = 0;
      tombol.forEach(b => { pilih(b.dataset.gaya, false); maks = Math.max(maks, gal.offsetHeight); });
      pilih(aktif(), false); gal.style.minHeight = maks + 'px'; };
    pilih(aktif(), false); ukur();
    let tu; addEventListener('resize', () => { clearTimeout(tu); tu = setTimeout(ukur, 150); });
    matchMedia('(max-width:640px)').addEventListener('change', ukur);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(ukur);
    gal.addEventListener('animationend', e => e.target.classList.remove('kin'));   // supaya efek hover kartu tetap jalan
    const pelan = matchMedia('(prefers-reduced-motion: reduce)');
    let tg;
    bar.addEventListener('click', e => {
      const b = e.target.closest('button[data-gaya]'); if (!b || b.disabled || b.getAttribute('aria-pressed') === 'true') return;
      bar.querySelectorAll('button[data-gaya]').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
      const g = b.dataset.gaya; clearTimeout(tg);
      if (pelan.matches) { pilih(g, false); return; }
      gal.classList.add('keluar');
      tg = setTimeout(() => { gal.classList.remove('keluar'); pilih(g, true); }, 190);
    });
  })();
  /* EXTAB-JS:selesai */
  /* data-auto="d": autoplay hanya di desktop */
  if (matchMedia('(max-width:640px)').matches) document.querySelectorAll('[data-auto="d"]').forEach(e => e.removeAttribute('data-auto'));
  document.querySelectorAll('.sh[data-file], .vsy[data-file]').forEach(box => {
    const [src, poster] = MEDIA_CDN[box.dataset.file] || [];
    const id = ytId((box.dataset.yt || '').trim());
    if (!src && !id) return;
    const stage = box.classList.contains('sh') ? box.querySelector('.viz') : box;
    const tall = box.classList.contains('sh') || parseFloat(box.style.getPropertyValue('--r')) > 100;
    const p = { i: players.length + 1, box, stage, id, src, auto: box.hasAttribute('data-auto'), awal: box.hasAttribute('data-awal'), sound: false, vis: false, wait: null };
    p.k = src ? mp4 : yt;
    p.poster = poster || (!id ? '' : box.classList.contains('sh') ? ytPoster(id) : `https://i.ytimg.com/vi/${id}/${tall ? 'oar2' : 'maxresdefault'}.jpg`);
    players.push(p);
    stage.classList.add('ytb'); box.classList.add('yt');
    stage.innerHTML = (p.poster ? `<img src="${p.poster}" alt="" loading="lazy">` : '')
      ;
    const img = stage.querySelector('img');
    if (img && !poster && id) img.addEventListener('load', () => { if (img.naturalWidth && img.naturalWidth <= 120 && !img.src.includes('hqdefault')) img.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`; });   // maxres tidak ada → gambar abu-abu 120×90
    if (img && !poster && id) img.addEventListener('error', () => {
      if (img.src.includes('hqdefault')) { img.remove(); return; }         // gambar YouTube juga diblokir → kotak polos + tombol play
      img.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
    });
    if (ytBlocked) p.k = src ? mp4 : link;

    if (p.k === link) { p.box.classList.add('ext'); }
    const pl = document.createElement('button'); pl.type = 'button'; pl.className = 'snd pbtn';
    pl.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg><span>Tonton</span>';
    pl.setAttribute('aria-label', 'Tonton: ' + (box.getAttribute('aria-label') || 'video'));
    stage.appendChild(pl);
    box.addEventListener('click', () => {
      if (p.k === link) return;
      mfPop({ yt: id, mp4: src, judul: box.getAttribute('aria-label'), tegak: tall });
    });
  });

  if (!players.length) return;
  // RINGAN (21 Okt 2026): pemutar autoplay HANYA dimuat saat kotaknya mendekati layar, satu per satu (jeda 600 ms),
  // dan DILEPAS (iframe dihapus, kembali ke thumbnail) begitu di-scroll jauh. Dulu semua dimuat sejak awal & terus jalan
  // → di HP memori penuh dan Safari memuat ulang halaman sendiri.
  const queue = []; let qT = 0;
  const pump = () => { qT = 0; const p = queue.shift(); if (!p) return; if ((p.vis || p.awal) && !p.k.loaded(p)) p.k.load(p, false); if (queue.length) qT = setTimeout(pump, 600); };
  const enqueue = p => { if (queue.includes(p)) return; queue.push(p); if (!qT) qT = setTimeout(pump, 0); };
  const io = new IntersectionObserver(es => es.forEach(e => {
    const p = players.find(q => q.box === e.target); if (!p) return;
    p.vis = e.isIntersecting;
    if (p.auto) { if (p.vis) { if (!p.k.loaded(p)) enqueue(p); } else if (p.k.loaded(p) && !p.awal) p.k.unload(p); return; }   // data-awal: tetap jalan walau di luar layar
    if (p.k.loaded(p)) (p.vis && p.sound ? p.k.play : p.k.pause)(p);   // video yang diputar manual dijeda saat di-scroll lewat
  }), { rootMargin: '60px 0px' });
  players.forEach(p => io.observe(p.box));
  // data-awal (24 Okt 2026): Dinosaurus, Tata Surya, Borobudur dimuat LEBIH AWAL — saat kotaknya masih ±1,6 layar di bawah
  // (pengunjung baru scroll sampai tengah halaman), jadi begitu section "Buktinya" terlihat videonya sudah berputar. Setelah dimuat tidak dilepas.
  const ioAwal = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return;
    const p = players.find(q => q.box === e.target); if (p && !p.k.loaded(p)) { p.vis = true; enqueue(p); } ioAwal.unobserve(e.target); }), { rootMargin: '100% 0px 160% 0px' });
  players.filter(p => p.auto && p.awal).forEach(p => ioAwal.observe(p.box));
})();

/* penutup "Giliranmu": topik diketik bergantian, berhenti di luar layar / tab tersembunyi */
(() => {
  const box = document.getElementById('mfFcd'), t = document.getElementById('mfFcdT'), ai = document.getElementById('mfFcdA');
  if (!box || !t) return;
  const T = [
    { t: 'Sriwijaya yang terlupa', id: 'R06dXbwjzA0', n: 'sriwijaya.mp4', d: '0:45', j: 'Sriwijaya yang terlupa' },
    { t: 'Pompeii hilang sehari', id: 'Iv6EqIl3KwM', n: 'pompeii.mp4', d: '0:46', j: 'Pompeii hilang sehari' },
    { t: 'misteri Mary Celeste', id: 'D8zCNyo2JnQ', n: 'mary-celeste.mp4', d: '0:40', j: 'Misteri Mary Celeste' },
    { t: 'jalan Anyer–Panarukan', id: '9e3i08uS0uU', n: 'anyer-panarukan.mp4', d: '0:43', j: 'Jalan 1.000 km setahun' },
    { t: 'Toba dulu gunung api', id: 'wqy43rLTpkw', n: 'toba.mp4', d: '0:38', j: 'Toba dulu gunung api' }
  ];
  const img = document.getElementById('mfFcdI'), nm = document.getElementById('mfFcdN'), du = document.getElementById('mfFcdD'), vb = document.getElementById('mfFcdV');
  const poster = id => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  let k = 0, n = T[0].t.length, fase = 'tahan', jalan = false, tm = 0, siap = false;
  const isi = v => { img.src = poster(v.id); nm.textContent = v.n; du.textContent = `9:16 · ${v.d}`; vb.setAttribute('aria-label', `Putar contoh video: ${v.j}`); };
  vb.addEventListener('click', () => { const v = T[k]; if (window.mfPop) mfPop({ yt: v.id, judul: v.j, tegak: true }); });
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const step = () => {
    tm = 0; if (!jalan) return;
    let d = 60;
    if (fase === 'tahan') { fase = 'hapus'; d = 3400; }
    else if (fase === 'hapus') { ai.classList.add('wait'); if (n > 0) { n--; t.textContent = T[k].t.slice(0, n); d = 26; } else { k = (k + 1) % T.length; isi(T[k]); fase = 'ketik'; d = 300; } }
    else { const w = T[k].t; if (n < w.length) { n++; t.textContent = w.slice(0, n); d = 55 + Math.random() * 40; } else { ai.classList.remove('wait'); fase = 'tahan'; d = 400; } }
    tm = setTimeout(step, d);
  };
  let vis = false;
  const set = () => { if (vis && !siap) { siap = true; T.forEach(v => { const im = new Image(); im.src = poster(v.id); }); }
    jalan = vis && !document.hidden; box.classList.toggle('off', !jalan); if (jalan && !tm) tm = setTimeout(step, 600); if (!jalan && tm) { clearTimeout(tm); tm = 0; } };
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { vis = e.isIntersecting; set(); }).observe(box);
  document.addEventListener('visibilitychange', set);
})();

/* visual kode #paham: animasi CSS hanya jalan saat terlihat */
(() => { const v = document.getElementById('mfSkv'); if (!v) return;
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => v.classList.toggle('on', e.isIntersecting)).observe(v); else v.classList.add('on'); })();
}
if (document.querySelector('.hal-tautan')) halamanTautan()
if (document.querySelector('#coForm')) { siapkanToko(); halamanKelas() }
