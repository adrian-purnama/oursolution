import { LegalLink, OutsideLink } from '#/components/legal/LegalPage'
import type { LegalText } from '#/components/legal/LegalPage'
import { FAIVELO_SENDING, FAIVELO_TERMS } from '#/components/legal/links'
import { BRAND_NAME } from '#/lib/config'

export const TERMS_ID: LegalText = {
  intro: (
    <>
      <p>
        Syarat ini adalah perjanjian antara Anda dan {BRAND_NAME}. Syarat ini
        berlaku saat Anda membuat akun, membeli produk kami, atau memakai
        layanan yang kami hosting.{' '}
        <LegalLink to="/sending-rules">Aturan pengiriman</LegalLink> adalah
        bagian dari syarat ini, dan{' '}
        <LegalLink to="/privacy">kebijakan privasi</LegalLink> menjelaskan cara
        kami menangani data pribadi.
      </p>
      <p>
        Jika Anda memakai layanan kami untuk perusahaan atau organisasi, Anda
        menyatakan berhak menyetujui syarat ini atas namanya, dan
        &ldquo;Anda&rdquo; mencakup organisasi tersebut.
      </p>
    </>
  ),
  sections: [
    {
      id: 'services',
      title: 'Layanan kami',
      body: (
        <>
          <p>
            {BRAND_NAME} menawarkan software khusus, aplikasi bisnis hosting,
            website, nama domain, email di domain Anda sendiri, produk sekali
            beli, dan chatbot answr.id. Setiap halaman produk menjelaskan apa
            yang termasuk.
          </p>
          <p>
            Software khusus juga dapat memiliki perjanjian tertulis sendiri.
            Jika isinya berbeda dari syarat ini, perjanjian itu yang
            didahulukan.
          </p>
          <p>
            Kami dapat menambah, mengubah, atau menghapus fitur. Fitur yang
            ditandai sebagai uji coba dapat berubah atau dihentikan kapan saja.
          </p>
        </>
      ),
    },
    {
      id: 'your-account',
      title: 'Akun Anda',
      body: (
        <ul>
          <li>
            Anda harus berusia minimal 18 tahun, atau sudah dewasa menurut hukum
            di tempat Anda tinggal. Jika lebih muda, orang tua atau wali harus
            menyetujuinya untuk Anda. Email di domain sendiri hanya untuk orang
            dewasa.
          </li>
          <li>
            Berikan data yang benar, dan pastikan alamat email Anda tetap
            terbaru.
          </li>
          <li>
            Jaga kata sandi Anda. Anda bertanggung jawab atas yang terjadi di
            akun Anda dan di setiap kotak surat yang Anda buat, juga jika kotak
            surat itu Anda berikan kepada orang lain.
          </li>
          <li>
            Segera beri tahu kami jika Anda menduga orang lain masuk ke akun
            Anda. Kami tidak bertanggung jawab atas kerugian karena kata sandi
            tidak dijaga.
          </li>
          <li>
            Kami dapat meminta Anda memastikan identitas sebelum menyalakan
            layanan yang mudah disalahgunakan.
          </li>
        </ul>
      ),
    },
    {
      id: 'payment',
      title: 'Harga dan pembayaran',
      body: (
        <ul>
          <li>
            Harga ditampilkan sebelum Anda membayar, dalam rupiah atau dolar AS.
            Harga dolar ditagih dalam rupiah, jadi kurs bank Anda menentukan
            jumlah akhir di tagihan Anda.
          </li>
          <li>
            Langganan, domain, dan email dibayar di muka untuk periode tertentu.
            Anda memperpanjangnya dengan membayar periode berikutnya. Langganan
            hanya diperpanjang otomatis jika Anda menyalakan perpanjangan
            otomatis, dan Anda bisa mematikannya sebelum tagihan berikutnya.
          </li>
          <li>
            Invoice harus dibayar sebelum kedaluwarsa. Produk menjadi milik Anda
            setelah pembayarannya terkonfirmasi.
          </li>
          <li>
            Pembayaran bersifat final kecuali hukum menentukan lain atau kami
            menyetujui pengembalian dana secara tertulis. Jika Anda membayar
            domain yang ternyata tidak dapat kami daftarkan, kami mengembalikan
            uangnya, termasuk email yang dibeli untuk domain itu.
          </li>
          <li>
            Kami dapat mengubah harga. Harga baru berlaku mulai periode Anda
            berikutnya, dan kami memberi tahu Anda minimal 30 hari sebelumnya.
          </li>
          <li>
            Batas seperti penyimpanan ditampilkan pada produknya. Kami dapat
            memperlambat atau menghentikan pemakaian yang jauh melebihi batas.
          </li>
        </ul>
      ),
    },
    {
      id: 'expiry',
      title: 'Ketika langganan berakhir',
      body: (
        <p>
          Ketika langganan berakhir, layanan hosting dimatikan dan alamatnya
          tidak lagi bisa diakses. Data Anda disimpan beberapa waktu agar Anda
          bisa memperpanjang dan menyalakannya kembali. Jika tetap tidak
          dibayar, kami dapat menghapus datanya setelah memberi tahu Anda.
        </p>
      ),
    },
    {
      id: 'domains',
      title: 'Nama domain',
      body: (
        <ul>
          <li>
            Kami mendaftarkan domain lewat registrar, dengan data pemilik yang
            Anda berikan. Data itu harus asli dan benar, dan kami teruskan
            karena setiap pendaftaran domain mewajibkannya.
          </li>
          <li>
            Anda menyatakan berhak memakai nama tersebut, dan nama itu tidak
            menyamar sebagai orang, merek, atau organisasi lain. Kami dapat
            menolak atau menghapus nama seperti itu.
          </li>
          <li>
            Anda mengizinkan kami membuat dan mengubah catatan DNS yang
            diperlukan website dan email Anda. Kami tidak bertanggung jawab atas
            perubahan di luar layanan kami, atau masalah di registrar.
          </li>
          <li>
            Domain harus diperpanjang sebelum kedaluwarsa. Jika tidak dibayar
            tepat waktu, domain bisa hilang dan didaftarkan orang lain. Website
            Anda lalu kembali ke alamat gratisnya, dan email di domain itu
            berhenti.
          </li>
        </ul>
      ),
    },
    {
      id: 'email',
      title: 'Email di domain Anda sendiri',
      body: (
        <>
          <p>
            <strong>Siapa yang menjalankannya.</strong> Kotak surat dijalankan
            oleh penyedia email kami, Faivelo. Dengan memesan email, Anda juga
            menyetujui{' '}
            <OutsideLink href={FAIVELO_TERMS}>syarat layanan</OutsideLink> dan{' '}
            <OutsideLink href={FAIVELO_SENDING}>
              kebijakan pengiriman
            </OutsideLink>{' '}
            mereka, sejauh menyangkut pemakaian kotak surat. Anda membeli dan
            membayar kepada kami, dan kami membantu Anda jika ada masalah.
          </p>
          <p>
            <strong>Hanya kirim ke orang yang memintanya.</strong> Newsletter
            dan promosi hanya boleh dikirim ke orang yang setuju menerimanya,
            dan Anda harus bisa menunjukkan bagaimana dan kapan mereka setuju.
            Daftar alamat yang dibeli, disewa, atau dikumpulkan sendiri tidak
            diperbolehkan. Begitu juga email penawaran ke orang yang tidak
            mengenal Anda, meskipun hukum membolehkannya.
          </p>
          <p>
            <strong>Anda adalah pengirimnya.</strong> Anda bertanggung jawab
            atas isi yang Anda kirim, izin dari para penerima, dan kepatuhan
            pada hukum. Segera berhenti jika seseorang memintanya. Alat yang
            membantu Anda dalam hal ini bukan nasihat hukum. Rinciannya ada di{' '}
            <LegalLink to="/sending-rules">aturan pengiriman</LegalLink>.
          </p>
          <p>
            <strong>Batas.</strong> Pengiriman dibatasi, diperiksa, dan disaring
            otomatis untuk melindungi email semua orang. Pesan dapat ditahan,
            diperlambat, atau dihentikan jika terlalu banyak yang gagal terkirim
            atau dilaporkan sebagai spam.
          </p>
          <p>
            <strong>Tidak ada jaminan masuk kotak masuk.</strong> Penyedia email
            penerima yang menentukan apakah pesan Anda masuk ke kotak masuk atau
            spam. Kami tidak dapat menjanjikan setiap pesan sampai, atau sampai
            tepat waktu.
          </p>
          <p>
            <strong>Jika tidak dibayar.</strong> Email dijeda saat periodenya
            atau domainnya berakhir. Selama dijeda, Anda tidak bisa mengirim,
            dan pesan baru mungkin tidak sampai kepada Anda. Pesan Anda disimpan
            beberapa waktu, dan kami dapat menghapusnya setelah memberi tahu
            Anda.
          </p>
        </>
      ),
    },
    {
      id: 'acceptable-use',
      title: 'Penggunaan yang diperbolehkan',
      body: (
        <>
          <p>Anda setuju untuk tidak memakai layanan kami untuk:</p>
          <ul>
            <li>
              melanggar hukum, atau menyimpan atau membagikan konten yang
              ilegal, memfitnah, atau membahayakan atau mengeksploitasi anak;
            </li>
            <li>mengirim spam, malware, phishing, atau konten menyesatkan;</li>
            <li>menyamar sebagai orang, merek, atau organisasi lain;</li>
            <li>
              menyerang, memindai, membebani, atau masuk ke sistem apa pun tanpa
              izin, termasuk sistem kami;
            </li>
            <li>
              mengakali batas atau pemeriksaan keamanan, misalnya dengan
              berganti-ganti akun, domain, atau kotak surat;
            </li>
            <li>
              menambang kripto, atau menjalankan proxy atau tunnel untuk orang
              lain;
            </li>
            <li>
              memakai karya, nama, atau data pribadi orang lain tanpa hak;
            </li>
            <li>menjual ulang layanan kami tanpa izin tertulis dari kami.</li>
          </ul>
          <p>
            Kami dapat melihat seberapa besar pemakaian suatu layanan dan ke
            mana lalu lintasnya, untuk menjaga server kami tetap sehat.
          </p>
        </>
      ),
    },
    {
      id: 'your-content',
      title: 'Konten Anda',
      body: (
        <>
          <p>
            Data, pesan, dan berkas Anda tetap milik Anda. Anda mengizinkan kami
            menyimpan, menyalin, mengirim, dan menampilkannya hanya sebatas yang
            diperlukan untuk menjalankan layanan bagi Anda. Kami tidak
            memakainya untuk iklan atau melatih AI.
          </p>
          <p>
            Anda bertanggung jawab memastikan Anda berhak memakai konten itu,
            dan menyimpan salinan sendiri dari hal-hal penting. Kami
            meng-hosting data Anda; kami bukan arsip Anda.
          </p>
          <p>
            Jika Anda mengirimi kami ide untuk produk kami, kami boleh
            memakainya dengan bebas tanpa membayar Anda.
          </p>
        </>
      ),
    },
    {
      id: 'data-protection',
      title: 'Data pribadi pelanggan Anda',
      body: (
        <p>
          Website, aplikasi, atau kotak surat Anda dapat berisi data pribadi
          orang lain, seperti pelanggan Anda. Anda yang menentukan mengapa dan
          bagaimana data itu dipakai, dan kami memprosesnya untuk Anda, hanya
          untuk menjalankan layanan. Anda menyatakan berhak memberikannya kepada
          kami, dan sudah memberi tahu orang-orang tersebut sesuai ketentuan
          hukum. Cara kami melindunginya ada di{' '}
          <LegalLink to="/privacy">kebijakan privasi</LegalLink>.
        </p>
      ),
    },
    {
      id: 'intellectual-property',
      title: 'Karya kami dan karya orang lain',
      body: (
        <>
          <p>
            Software, desain, template, nama, dan logo kami adalah milik kami
            atau pihak yang memberi kami lisensi. Anda boleh memakainya sebagai
            bagian dari layanan selama Anda memilikinya. Anda tidak boleh
            menyalin, menjual ulang, atau membongkarnya, kecuali diizinkan oleh
            hukum atau perjanjian tertulis.
          </p>
          <p>
            Sebagian yang kami hosting adalah software open source buatan pihak
            lain, dengan lisensinya sendiri. Kami menagih biaya menjalankannya,
            dan pembuatnya tidak memberi dukungan resmi kepada kami.
          </p>
          <p>
            Jika sesuatu yang kami hosting memakai karya Anda tanpa izin, beri
            tahu kami lewat <LegalLink to="/contact">halaman kontak</LegalLink>:
            karya yang mana, di mana Anda menemukannya, dan cara menghubungi
            Anda. Kami dapat menghapusnya, dan menutup akun orang yang terus
            melakukannya.
          </p>
        </>
      ),
    },
    {
      id: 'third-parties',
      title: 'Layanan dari perusahaan lain',
      body: (
        <p>
          Kami bekerja dengan perusahaan lain untuk pembayaran, domain, email,
          jaringan, dan hosting. Jika Anda menghubungkan layanan Anda sendiri,
          seperti Google atau Telegram, syarat perusahaan itu berlaku untuk
          layanan tersebut. Kami tidak bertanggung jawab atas tindakan atau
          gangguan di perusahaan-perusahaan itu.
        </p>
      ),
    },
    {
      id: 'availability',
      title: 'Ketersediaan dan jaminan',
      body: (
        <>
          <p>
            Kami berupaya menjaga layanan tetap berjalan dan memantaunya
            sepanjang waktu, tetapi kami tidak dapat menjanjikan layanan tidak
            akan pernah terganggu. Pemeliharaan, pembaruan, dan masalah di luar
            kendali kami dapat menyebabkan downtime.
          </p>
          <p>
            Sejauh diizinkan hukum, layanan kami diberikan &ldquo;apa
            adanya&rdquo;. Kami tidak menjanjikan layanan bebas dari kesalahan,
            cocok untuk setiap tujuan, atau datanya tidak akan pernah hilang.
          </p>
        </>
      ),
    },
    {
      id: 'liability',
      title: 'Tanggung jawab',
      body: (
        <>
          <p>
            Sejauh diizinkan hukum, {BRAND_NAME} tidak bertanggung jawab atas
            kerugian tidak langsung, seperti hilangnya keuntungan, pelanggan,
            data, atau reputasi. Ini termasuk kerugian karena email terlambat,
            masuk spam, atau tidak sampai, dan karena layanan yang kami hentikan
            akibat penyalahgunaan.
          </p>
          <p>
            Tanggung jawab total kami atas suatu klaim dibatasi pada jumlah yang
            Anda bayarkan kepada kami untuk layanan terkait dalam tiga bulan
            sebelum klaim. Batas ini tidak berlaku jika hukum tidak
            mengizinkannya.
          </p>
        </>
      ),
    },
    {
      id: 'claims',
      title: 'Klaim akibat tindakan Anda',
      body: (
        <>
          <p>
            Jika seseorang mengajukan klaim kepada kami karena tindakan Anda,
            Anda menanggung kerugian dan biaya wajar yang timbul. Ini
            menyangkut:
          </p>
          <ul>
            <li>konten yang Anda simpan, terbitkan, atau kirim;</li>
            <li>email ke orang yang tidak setuju menerimanya;</li>
            <li>nama domain yang tidak berhak Anda pakai;</li>
            <li>pelanggaran syarat ini, hukum, atau hak orang lain.</li>
          </ul>
        </>
      ),
    },
    {
      id: 'ending',
      title: 'Penghentian dan penutupan',
      body: (
        <>
          <p>
            Anda dapat berhenti memakai layanan kami kapan saja. Hubungi kami
            jika Anda ingin akun Anda ditutup.
          </p>
          <p>
            Kami dapat segera menjeda atau menutup layanan jika disalahgunakan,
            melanggar syarat ini secara serius, membahayakan orang lain atau
            sistem kami, atau jika diwajibkan hukum. Untuk masalah yang lebih
            kecil, kami memberi tahu Anda dulu dan memberi waktu untuk
            memperbaikinya. Kami menjelaskan alasannya jika memungkinkan.
          </p>
          <p>
            Jika kami menutup layanan karena penyalahgunaan, uang yang sudah
            Anda bayar tidak dikembalikan, sejauh diizinkan hukum. Dalam kasus
            lain, kami berusaha memberi Anda waktu untuk menyalin data Anda
            dulu.
          </p>
          <p>
            Bagian yang seharusnya tetap berlaku, seperti pembayaran, tanggung
            jawab, dan klaim, tetap berlaku setelahnya.
          </p>
        </>
      ),
    },
    {
      id: 'law',
      title: 'Hukum dan perselisihan',
      body: (
        <>
          <p>
            Syarat ini tunduk pada hukum Republik Indonesia. Hak yang diberikan
            hukum perlindungan konsumen di negara Anda tetap menjadi hak Anda.
          </p>
          <p>
            Jika ada perselisihan, hubungi kami dulu. Kita berdua akan berusaha
            menyelesaikannya secara langsung dan dengan itikad baik sebelum ke
            pengadilan.
          </p>
          <p>
            Anda tidak boleh memakai layanan kami jika dilarang oleh sanksi
            dagang atau aturan ekspor yang berlaku bagi Anda, kami, atau
            penyedia kami.
          </p>
        </>
      ),
    },
    {
      id: 'changes',
      title: 'Perubahan dan aturan lain',
      body: (
        <>
          <p>
            Kami dapat memperbarui syarat ini dan mengubah tanggal di atas.
            Untuk perubahan penting, kami memberi tahu Anda minimal 14 hari
            sebelumnya, lewat email atau di dashboard Anda. Jika Anda tetap
            memakai layanan kami setelah itu, Anda menerima syarat yang baru.
          </p>
          <ul>
            <li>
              Jika satu bagian ternyata tidak sah, bagian lainnya tetap berlaku.
            </li>
            <li>
              Jika kami pernah tidak menindak suatu pelanggaran, kami tetap
              boleh menindaknya nanti.
            </li>
            <li>
              Anda tidak boleh mengalihkan perjanjian ini ke orang lain tanpa
              izin kami. Kami boleh, jika usaha kami digabung atau dijual.
            </li>
            <li>
              Tidak ada pihak yang bertanggung jawab atas keterlambatan karena
              kejadian di luar kendalinya, seperti bencana atau gangguan
              jaringan besar.
            </li>
          </ul>
        </>
      ),
    },
  ],
}
