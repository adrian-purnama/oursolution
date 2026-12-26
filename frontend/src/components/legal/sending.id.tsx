import { LegalLink, OutsideLink } from '#/components/legal/LegalPage'
import type { LegalText } from '#/components/legal/LegalPage'
import { FAIVELO_SENDING } from '#/components/legal/links'
import { BRAND_NAME } from '#/lib/config'

export const SENDING_ID: LegalText = {
  intro: (
    <>
      <p>
        Aturan ini berlaku untuk semua orang yang mengirim email dari domainnya
        sendiri lewat {BRAND_NAME}. Aturan ini adalah bagian dari{' '}
        <LegalLink to="/terms">syarat layanan</LegalLink> kami.
      </p>
      <p>
        <strong>Mengapa ada aturan:</strong> banyak pelanggan memakai server
        email yang sama. Jika satu orang mengirim spam, email semua orang bisa
        masuk ke folder spam.
      </p>
    </>
  ),
  sections: [
    {
      id: 'who-you-can-email',
      title: 'Siapa yang boleh Anda kirimi email',
      body: (
        <>
          <p>
            <strong>Email biasa tidak masalah.</strong> Balas pelanggan, kirim
            penawaran harga dan invoice, dan tulis ke orang yang bekerja dengan
            Anda atau yang menghubungi Anda.
          </p>
          <p>
            <strong>Newsletter dan promosi perlu persetujuan dulu.</strong>{' '}
            Kirim hanya ke orang yang memintanya, seperti pelanggan newsletter,
            anggota, atau pembeli yang mendaftar. Untuk setiap alamat, Anda
            harus bisa menjelaskan bagaimana dan kapan orang itu setuju.
          </p>
        </>
      ),
    },
    {
      id: 'no-cold-email',
      title: 'Tidak boleh email ke orang asing',
      body: (
        <>
          <p>
            Jangan menulis ke orang yang tidak mengenal Anda dan tidak meminta
            kabar dari Anda. Ini termasuk penawaran, ajakan kerja sama, dan
            perkenalan yang dikirim ke sebuah daftar.
          </p>
          <p>
            Ini berlaku untuk webmail, aplikasi email, dan setiap alat yang Anda
            hubungkan. Ini juga berlaku meskipun hukum membolehkan email seperti
            itu.
          </p>
        </>
      ),
    },
    {
      id: 'lists',
      title: 'Daftar alamat Anda',
      body: (
        <ul>
          <li>
            Jangan pernah memakai daftar yang dibeli, disewa, diberi orang lain,
            atau dikumpulkan dari website dan media sosial.
          </li>
          <li>Hapus alamat yang tidak aktif atau gagal terkirim.</li>
          <li>
            Hapus semua orang yang meminta berhenti, dan jangan tambahkan lagi
            kecuali mereka memintanya.
          </li>
        </ul>
      ),
    },
    {
      id: 'every-newsletter',
      title: 'Yang harus ada di setiap newsletter',
      body: (
        <ul>
          <li>Nama asli atau nama usaha Anda sebagai pengirim.</li>
          <li>Subjek yang jujur tentang isinya.</li>
          <li>
            Cara berhenti berlangganan yang mudah dan langsung berlaku. Jangan
            pernah menyembunyikan atau menghapusnya.
          </li>
          <li>Alamat usaha Anda, yang diwajibkan hukum di banyak negara.</li>
        </ul>
      ),
    },
    {
      id: 'never-send',
      title: 'Yang tidak pernah boleh dikirim',
      body: (
        <ul>
          <li>Phishing, virus, penipuan, atau pesan menyesatkan.</li>
          <li>
            Email yang berpura-pura berasal dari orang, merek, atau domain lain.
          </li>
          <li>
            Apa pun yang ilegal, atau yang merugikan atau mengeksploitasi orang
            lain, terutama anak-anak.
          </li>
        </ul>
      ),
    },
    {
      id: 'limits',
      title: 'Batas dan pemeriksaan otomatis',
      body: (
        <>
          <p>
            Penyedia email kami, Faivelo, memantau berapa banyak pesan yang
            gagal terkirim dan dilaporkan sebagai spam. Jika terlalu banyak,
            pengiriman dari domain Anda bisa otomatis diperlambat atau dijeda.
            Biasanya Anda tetap bisa masuk dan menerima email.
          </p>
          <p>
            Jika kata sandi kotak surat tampaknya dicuri, kotak surat itu bisa
            langsung dikunci.
          </p>
          <p>
            Jangan mencoba mengakali batas dengan kotak surat, domain, atau akun
            lain. Batas persisnya bisa berubah; batas itu ada di{' '}
            <OutsideLink href={FAIVELO_SENDING}>
              kebijakan pengiriman Faivelo
            </OutsideLink>
            , yang juga berlaku untuk Anda.
          </p>
        </>
      ),
    },
    {
      id: 'the-law',
      title: 'Anda mematuhi hukum',
      body: (
        <p>
          Anda adalah pengirimnya, jadi Anda bertanggung jawab mematuhi hukum
          email dan privasi di tempat Anda dan pembaca Anda tinggal, seperti
          Undang-Undang Pelindungan Data Pribadi di Indonesia, GDPR di Eropa,
          dan CAN-SPAM di Amerika Serikat. Aturan ini bukan nasihat hukum.
        </p>
      ),
    },
    {
      id: 'breaking-the-rules',
      title: 'Jika aturan dilanggar',
      body: (
        <>
          <p>
            Tergantung seberapa serius, kami atau Faivelo dapat memperlambat,
            menjeda, atau menutup email Anda. Untuk penyalahgunaan serius, ini
            dilakukan langsung tanpa peringatan, dan uang yang sudah dibayar
            tidak dikembalikan, sejauh diizinkan hukum.
          </p>
          <p>
            Merasa ini keliru? <LegalLink to="/contact">Hubungi kami</LegalLink>{' '}
            dan seseorang akan memeriksanya.
          </p>
        </>
      ),
    },
    {
      id: 'report',
      title: 'Laporkan email yang tidak diinginkan',
      body: (
        <p>
          Apakah salah satu pelanggan kami mengirimi Anda email yang tidak Anda
          minta? Beri tahu kami lewat{' '}
          <LegalLink to="/contact">halaman kontak</LegalLink>, dengan alamat
          pengirim dan pesannya jika ada. Kami memeriksa setiap laporan.
        </p>
      ),
    },
  ],
}
