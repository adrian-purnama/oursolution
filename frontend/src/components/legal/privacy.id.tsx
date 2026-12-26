import { LegalLink, OutsideLink } from '#/components/legal/LegalPage'
import type { LegalText } from '#/components/legal/LegalPage'
import { FAIVELO_PRIVACY } from '#/components/legal/links'
import { BRAND_NAME } from '#/lib/config'

export const PRIVACY_ID: LegalText = {
  intro: (
    <>
      <p>
        Kebijakan ini menjelaskan data pribadi apa yang dikumpulkan {BRAND_NAME}{' '}
        saat Anda memakai website kami, membeli produk kami, atau memakai
        layanan yang kami hosting, dan apa yang kami lakukan dengannya.
        Kebijakan ini berjalan bersama{' '}
        <LegalLink to="/terms">syarat layanan</LegalLink> kami.
      </p>
      <p>
        <strong>Singkatnya:</strong> Anda membayar kami untuk layanan, bukan
        dengan data Anda. Kami tidak menjual data Anda, menampilkan iklan, atau
        memakai konten Anda untuk melatih AI.
      </p>
    </>
  ),
  sections: [
    {
      id: 'what-we-collect',
      title: 'Data yang kami kumpulkan',
      body: (
        <ul>
          <li>
            <strong>Data akun:</strong> alamat email Anda dan kata sandi yang
            disimpan dalam bentuk hash. Jika Anda masuk dengan Google, kami
            menerima alamat email dan profil dasar Anda dari Google.
          </li>
          <li>
            <strong>Data kontak:</strong> nama dan nomor telepon saat Anda
            membuat website, dan alamat Anda saat membeli domain.
          </li>
          <li>
            <strong>Pesanan dan tagihan:</strong> produk yang Anda beli,
            invoice, jumlah, dan status pembayaran. Data kartu dan rekening
            diisi di penyedia pembayaran kami; kami tidak pernah melihat nomor
            kartu lengkap Anda. Jika Anda menyimpan kartu untuk perpanjangan
            otomatis, kami menyimpan referensi dari penyedia pembayaran,
            sebagian nomor kartu, dan tanggal kedaluwarsanya.
          </li>
          <li>
            <strong>Domain dan email:</strong> domain yang Anda beli, catatan
            DNS-nya, alamat kotak surat Anda, dan penyimpanan yang dipakai.
          </li>
          <li>
            <strong>Dukungan:</strong> tiket dan pesan yang Anda kirim kepada
            kami, serta berkas yang Anda lampirkan.
          </li>
          <li>
            <strong>Layanan hosting:</strong> pengaturan yang Anda isi untuk
            sebuah layanan, dan data yang Anda atau pengguna Anda simpan di
            dalamnya selama kami meng-hosting-nya.
          </li>
          <li>
            <strong>Data teknis:</strong> log seperti alamat IP, browser, dan
            waktu permintaan, serta pengecekan uptime layanan yang kami hosting
            untuk Anda.
          </li>
        </ul>
      ),
    },
    {
      id: 'how-we-use-it',
      title: 'Cara dan alasan kami memakainya',
      body: (
        <>
          <ul>
            <li>
              <strong>Untuk memberi yang Anda beli:</strong> menjalankan akun
              Anda, mengirimkan, men-deploy, memantau, dan mendukung layanan
              Anda, mendaftarkan domain, serta mengirim invoice dan pengingat.
            </li>
            <li>
              <strong>Untuk menjaga keamanan:</strong> mencegah spam,
              penyalahgunaan, dan penipuan, serta menemukan dan memperbaiki
              masalah. Ini kepentingan yang sah bagi kami dan Anda.
            </li>
            <li>
              <strong>Karena diwajibkan hukum:</strong> misalnya untuk pajak dan
              akuntansi.
            </li>
            <li>
              <strong>Karena Anda setuju:</strong> saat kami meminta persetujuan
              Anda. Anda bisa menariknya kapan saja.
            </li>
          </ul>
          <p>
            Kami dapat memakai angka total yang tidak menunjuk ke siapa pun,
            seperti jumlah website yang kami hosting, untuk memperbaiki layanan
            kami.
          </p>
        </>
      ),
    },
    {
      id: 'email-content',
      title: 'Kotak surat Anda',
      body: (
        <>
          <p>
            <strong>Siapa yang menyimpannya.</strong> Jika Anda memakai email
            dari kami, penyedia kami Faivelo menyimpan pesan, kontak, dan
            kalender Anda. Menurut Faivelo, data itu disimpan terenkripsi di Uni
            Eropa, dan email keluar melewati perusahaan di Amerika Serikat.
            Rinciannya ada di{' '}
            <OutsideLink href={FAIVELO_PRIVACY}>
              kebijakan privasi mereka
            </OutsideLink>
            .
          </p>
          <p>
            <strong>Kami tidak melihat-lihat email Anda.</strong> Kami hanya
            mengakses kotak surat jika Anda memintanya, untuk memeriksa laporan
            penyalahgunaan, atau jika diwajibkan hukum, dan hanya sejauh yang
            diperlukan.
          </p>
          <p>
            <strong>Pemeriksaan otomatis.</strong> Pesan diperiksa oleh mesin
            untuk spam, virus, dan penipuan. Pesan yang mencurigakan, atau pesan
            pertama dari orang baru, dapat diperiksa oleh model AI. Menurut
            Faivelo, ini tetap di Uni Eropa dan tidak pernah melatih AI. Webmail
            mereka juga punya bantuan AI opsional, yang hanya bekerja saat Anda
            memakainya.
          </p>
          <p>
            <strong>Akun Anda di sana.</strong> Faivelo menerima domain Anda,
            alamat kotak surat Anda, dan alamat kontak yang kami buatkan, bukan
            alamat email Anda sendiri.
          </p>
        </>
      ),
    },
    {
      id: 'your-customers',
      title: 'Data pelanggan Anda sendiri',
      body: (
        <>
          <p>
            Website, aplikasi, atau kotak surat Anda dapat berisi data orang
            lain, seperti pesanan, reservasi, atau daftar newsletter. Anda yang
            menentukan apa yang terjadi dengannya. Kami hanya memprosesnya untuk
            Anda, untuk menjalankan layanan.
          </p>
          <p>
            Menerima email dari salah satu pelanggan kami? Mereka yang
            memutuskan menghubungi Anda, bukan kami. Minta mereka berhenti, dan{' '}
            <LegalLink to="/contact">beri tahu kami</LegalLink> jika mereka
            tidak berhenti.{' '}
            <LegalLink to="/sending-rules">Aturan pengiriman</LegalLink> kami
            menjelaskan apa yang boleh mereka lakukan.
          </p>
        </>
      ),
    },
    {
      id: 'who-we-share-with',
      title: 'Dengan siapa kami membagikannya',
      body: (
        <>
          <p>
            Kami tidak menjual data pribadi Anda. Kami hanya membagikan yang
            diperlukan kepada penyedia yang membantu kami menjalankan{' '}
            {BRAND_NAME}:
          </p>
          <ul>
            <li>Penyedia pembayaran kami, untuk memproses pembayaran.</li>
            <li>
              Registrar dan pengelola domain, yang memerlukan nama, alamat,
              nomor telepon, dan email pemilik untuk setiap domain.
            </li>
            <li>
              Faivelo, untuk menjalankan kotak surat di domain Anda sendiri.
            </li>
            <li>
              Penyedia email kami sendiri, untuk mengirim kode, invoice, dan
              notifikasi.
            </li>
            <li>
              Penyedia jaringan, DNS, dan hosting yang membawa lalu lintas ke
              layanan yang kami hosting.
            </li>
            <li>
              Google, ketika Anda memilih masuk dengan Google, dan untuk memuat
              font di website kami.
            </li>
            <li>
              Penyedia AI yang merangkum tiket dukungan saat kami menutupnya.
              Penyedia ini menerima pesan di dalam tiket, jadi jangan menulis
              kata sandi di sana.
            </li>
          </ul>
          <p>
            Jika Anda menghubungkan layanan sendiri, seperti Telegram, layanan
            itu menerima apa yang Anda pilih untuk dikirim ke sana, dan
            kebijakan privasinya sendiri berlaku.
          </p>
          <p>
            Jika usaha kami digabung atau dijual, data Anda dapat ikut
            berpindah. Kebijakan ini tetap berlaku, dan kami memberi tahu Anda.
          </p>
        </>
      ),
    },
    {
      id: 'other-countries',
      title: 'Data di negara lain',
      body: (
        <p>
          Sebagian penyedia ini bekerja di luar Indonesia, misalnya di Uni Eropa
          dan Amerika Serikat. Data Anda dapat disimpan atau diproses di sana.
          Kami hanya membagikan yang diperlukan layanan, dan mengikuti ketentuan
          hukum tentang pengiriman data ke luar negeri.
        </p>
      ),
    },
    {
      id: 'cookies',
      title: 'Cookie dan penyimpanan lokal',
      body: (
        <p>
          Kami memakai penyimpanan browser Anda dan sebuah cookie agar Anda
          tetap masuk dan untuk mengingat preferensi kecil, seperti bahasa atau
          pemberitahuan yang Anda tutup. Kami tidak memakai cookie iklan atau
          pelacakan.
        </p>
      ),
    },
    {
      id: 'google',
      title: 'Data dari Google',
      body: (
        <p>
          Jika Anda masuk dengan Google, kami membaca alamat email dan profil
          dasar Anda, hanya untuk membuat akun dan memasukkan Anda. Kami tidak
          melihat kata sandi Google, Gmail, atau berkas Anda. Anda bisa memutus
          sambungan kapan saja di pengaturan akun Google Anda.
        </p>
      ),
    },
    {
      id: 'retention',
      title: 'Berapa lama kami menyimpannya',
      body: (
        <ul>
          <li>
            <strong>Data akun:</strong> selama akun Anda aktif.
          </li>
          <li>
            <strong>Catatan tagihan:</strong> selama diwajibkan oleh hukum pajak
            dan akuntansi.
          </li>
          <li>
            <strong>Layanan yang berakhir:</strong> datanya disimpan beberapa
            waktu agar Anda bisa memperpanjang. Kami dapat menghapusnya setelah
            memberi tahu Anda.
          </li>
          <li>
            <strong>Email:</strong> selama email Anda aktif, dan beberapa waktu
            saat dijeda. Menghapus kotak surat juga menghapus pesannya. Pesan
            itu bisa tetap ada di cadangan Faivelo selama beberapa minggu
            setelahnya.
          </li>
          <li>
            <strong>Tiket dukungan:</strong> disimpan agar kami bisa merujuknya
            kembali.
          </li>
        </ul>
      ),
    },
    {
      id: 'security',
      title: 'Keamanan',
      body: (
        <>
          <p>
            Kata sandi akun di-hash, lalu lintas dienkripsi saat dikirim, dan
            akses ke sistem kami dibatasi hanya untuk orang yang membutuhkannya.
            Kami tidak menyimpan kata sandi kotak surat Anda; Faivelo
            menyimpannya terenkripsi.
          </p>
          <p>
            Tidak ada sistem yang sepenuhnya aman. Jika terjadi pelanggaran yang
            menyangkut data Anda, kami memberi tahu Anda dan pihak berwenang
            sesuai ketentuan hukum. Menemukan celah keamanan? Mohon{' '}
            <LegalLink to="/contact">beri tahu kami</LegalLink> sebelum
            mengumumkannya.
          </p>
        </>
      ),
    },
    {
      id: 'your-rights',
      title: 'Hak Anda',
      body: (
        <>
          <p>
            Berdasarkan Undang-Undang Pelindungan Data Pribadi (UU No. 27 Tahun
            2022) dan hukum lain yang berlaku bagi Anda, seperti GDPR di Eropa,
            Anda dapat meminta kami untuk:
          </p>
          <ul>
            <li>menunjukkan data pribadi Anda, atau memberikan salinannya;</li>
            <li>memperbaiki atau menghapusnya;</li>
            <li>menghentikan atau membatasi pemakaiannya;</li>
            <li>berhenti memakainya untuk hal yang sebelumnya Anda setujui.</li>
          </ul>
          <p>
            <LegalLink to="/contact">Hubungi kami</LegalLink> untuk mengajukan
            permintaan. Kami memastikan dulu bahwa itu benar Anda. Sebagian
            data, seperti catatan tagihan, mungkin wajib kami simpan. Anda juga
            dapat mengadu ke otoritas pelindungan data di tempat Anda tinggal.
            Layanan kami tidak ditujukan untuk anak-anak.
          </p>
        </>
      ),
    },
    {
      id: 'legal-requests',
      title: 'Permintaan dari pihak berwenang',
      body: (
        <p>
          Kami memberikan data kepada pihak berwenang hanya jika diwajibkan
          hukum. Kami memeriksa setiap permintaan, tidak memberi lebih dari yang
          diminta, dan memberi tahu Anda dulu jika diizinkan. Kami juga dapat
          membagikan data jika diperlukan untuk melindungi hak dan keselamatan
          pengguna kami, orang lain, atau {BRAND_NAME}.
        </p>
      ),
    },
    {
      id: 'changes',
      title: 'Perubahan pada kebijakan ini',
      body: (
        <p>
          Jika kami mengubah kebijakan ini dengan cara yang berarti, kami
          memperbarui tanggal di atas dan, untuk perubahan penting, memberi tahu
          Anda lewat email atau di dashboard sebelum berlaku.
        </p>
      ),
    },
  ],
}
