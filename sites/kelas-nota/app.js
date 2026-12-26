// Kelas Nota: cart, filter, phone menu, account link.
// Classes this script builds, listed so publishing keeps their styles:
// brs brs-gbr brs-judul brs-harga brs-hapus buka-menu lupa
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rupiah = (n) => 'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID');
const simpan = { baca: (k) => { try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : []; } catch { return []; } }, tulis: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } } };
const KERANJANG = 'kelasnota-keranjang', TERAKHIR = 'kelasnota-terakhir';
const isi = () => simpan.baca(KERANJANG);
const jumlahkan = (daftar) => daftar.reduce((a, b) => a + (Number(b.harga) || 0), 0);

$$('[data-rupiah]').forEach((e) => { e.textContent = rupiah(e.dataset.rupiah); });
const contoh = $('.nota-jumlah');
if (contoh) contoh.textContent = rupiah($$('.nota-contoh [data-rupiah]').reduce((a, e) => a + Number(e.dataset.rupiah), 0));

/* Phone menu */
const burger = $('.burger'), menu = $('#menu-utama');
const tutupMenu = () => { document.body.classList.remove('buka-menu'); burger?.setAttribute('aria-expanded', 'false'); for (const e of ['#isi', '.kaki']) $(e)?.removeAttribute('inert'); };
burger?.addEventListener('click', () => {
  if (burger.getAttribute('aria-expanded') === 'true') return tutupMenu();
  document.body.classList.add('buka-menu'); burger.setAttribute('aria-expanded', 'true');
  for (const e of ['#isi', '.kaki']) $(e)?.setAttribute('inert', '');
});
menu?.addEventListener('click', (e) => { if (e.target.closest('a')) tutupMenu(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('buka-menu')) { tutupMenu(); burger.focus(); } });
matchMedia('(min-width: 800px)').addEventListener('change', tutupMenu);
$$('.tautan a').forEach((a) => { if (a.getAttribute('href') === location.pathname) a.setAttribute('aria-current', 'page'); });

const kabar = $('.kabar'); let jam;
const bilang = (t) => { if (!kabar) return; kabar.textContent = t; kabar.hidden = false; clearTimeout(jam); jam = setTimeout(() => { kabar.hidden = true; }, 3200); };

/* Show or hide a password. The Google button only says so until its plugin is installed. */
$$('.lihat').forEach((b) => b.addEventListener('click', () => {
  const i = b.parentElement.querySelector('input'), buka = i.type === 'password';
  i.type = buka ? 'text' : 'password'; b.setAttribute('aria-pressed', String(buka)); b.setAttribute('aria-label', buka ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
}));
$$('.google').forEach((b) => b.addEventListener('click', () => bilang('Google belum aktif. Pakai email dulu, ya.')));

/* Category filter, also from the address: /semua-kelas?kategori=produk */
const tombol = $$('.pilih');
const saring = (k) => { let ada = 0; $$('.kisi-semua .kartu').forEach((e) => { e.hidden = !!k && e.dataset.kategori !== k; if (!e.hidden) ada++; }); tombol.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.saring === k))); $('.kosong-saring').hidden = ada > 0; };
tombol.forEach((b) => b.addEventListener('click', () => { saring(b.dataset.saring); history.replaceState(null, '', b.dataset.saring ? '?kategori=' + b.dataset.saring : location.pathname); }));
if (tombol.length) { const k = new URLSearchParams(location.search).get('kategori') || ''; saring(tombol.some((b) => b.dataset.saring === k) ? k : ''); }

/* Account link, and the buyer's data filled in when signed in */
fetch('/_instatic/members/me', { headers: { accept: 'application/json' } }).then((r) => (r.ok ? r.json() : null)).then((d) => {
  const m = d?.member; if (!m) return;
  const a = $('.nav-akun'); if (a) { a.setAttribute('aria-label', 'Akun saya'); a.title = 'Akun saya'; a.href = '/akun'; if (location.pathname === '/akun') a.setAttribute('aria-current', 'page'); }
  if ($('.ajakan-masuk')) $('.ajakan-masuk').hidden = true;
}).catch(() => {});

/* Instatic answers in English; say it in Indonesian */
const KATA = { 'Check the highlighted field and try again.': 'Periksa isian yang ditandai, lalu coba lagi.', 'The email or password is not right.': 'Email atau kata sandinya salah.', 'Sign-up is closed.': 'Pendaftaran sedang ditutup.', 'You need an invitation to create an account.': 'Akun hanya bisa dibuat lewat undangan.', 'This link has expired or was already used.': 'Tautan ini sudah kedaluwarsa atau pernah dipakai.', 'Choose a longer password.': 'Pakai kata sandi yang lebih panjang.', 'That email address is already in use.': 'Email itu sudah dipakai.', 'Sign in again to make this change.': 'Masuk lagi untuk mengubah ini.', 'Sign in first.': 'Masuk dulu.', 'Too many attempts. Try again later.': 'Terlalu banyak percobaan. Coba lagi nanti.', 'This site cannot send email right now.': 'Situs ini belum bisa mengirim email.', 'This is not available on this site.': 'Fitur ini belum aktif di situs ini.', 'This request did not come from this site.': 'Permintaan ditolak. Muat ulang halaman ini.', 'This link is incomplete. Open the link from your email again.': 'Tautannya tidak lengkap. Buka lagi dari emailmu.', 'Something went wrong. Try again.': 'Ada yang salah. Coba lagi.', 'Could not reach the site. Try again.': 'Situs tidak bisa dihubungi. Coba lagi.', 'Sending...': 'Mengirim…', 'This form is missing its published form link.': 'Formulir ini belum aktif.' };
$$('.pesan').forEach((p) => new MutationObserver(() => { const t = KATA[p.textContent.trim()]; if (t) p.textContent = t; }).observe(p, { childList: true, characterData: true, subtree: true }));
