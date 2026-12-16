# Dokumen Desain: MathQuest ID — Aplikasi Pembelajaran Matematika *From Zero to Hero* (Usia 5–20 Tahun)

**Tanggal:** 16 Desember 2026  
**Ukuran Pekerjaan:** Proyek Penuh (*Full Project*)  
**Status:** Siap Ditinjau (Menunggu Persetujuan Pengguna)

> **Catatan Konvensi Dokumen:**  
> Setiap bagian menandai secara eksplisit mana yang merupakan **Keputusan Pengguna** dan mana yang merupakan **Usulan Perancang** *(dapat dikoreksi oleh pengguna sebelum tahap perencanaan teknis)*.

---

## 1. Ringkasan & Tujuan (*Intent & The Why*)

- **Nama Kerja Proyek** *(Usulan Perancang)*: **MathQuest ID**
- **Latar Belakang & Masalah Utama** *(Keputusan Pengguna)*: Masih banyak siswa di Indonesia yang kesulitan memahami matematika dan malas mencoba mempelajarinya karena adanya stigma bahwa matematika itu sulit dan menakutkan.
- **Tujuan Inti (*The Why*)** *(Keputusan Pengguna)*: Mematahkan stigma tersebut dengan mengubah pembelajaran matematika menjadi pengalaman yang menyenangkan seperti bermain game (memiliki XP, naik level, progres nyata, tantangan seru), sembari tetap menyajikan **materi yang sangat detail dan lengkap** dari nol hingga mahir (*from zero to hero*) untuk rentang usia **5 hingga 20 tahun**.
- **Definisi Sukses:**
  1. Siswa yang tadinya enggan menyentuh matematika mau mencoba sesi pertama karena masuk lewat pengalaman visual dan permainan yang ramah, tidak mengintimidasi.
  2. Siswa usia 5 tahun yang belum lancar membaca tetap bisa belajar mandiri (visual besar + suara pemandu), sementara siswa SMA hingga mahasiswa awal (15–20 tahun) merasa materinya berbobot, tampilannya dewasa/modern, dan tidak kekanak-kanakan.
  3. Siswa paham *mengapa* suatu konsep bekerja (intuisi visual & langkah detail), bukan sekadar menghafal rumus.

---

## 2. Goals, Non-Goals, & Anti-Goals

### Goals
1. **Satu Aplikasi Android (`.apk`) dengan 3 Zona Pengalaman Adaptif** di atas satu mesin pembelajaran terpadu untuk usia 5–20 tahun *(Keputusan Pengguna)*.
2. **Kurikulum *From Zero to Hero* yang Sangat Detail & Lengkap** dari pengenalan angka (PAUD/TK) hingga Kalkulus dan Aljabar Linear Awal (SMA/UTBK/awal kuliah), disusun sebagai **Peta Dunia / Skill Tree** tanpa label kelas yang bikin malu, dilengkapi **Tes Penempatan Opsional** *(Usulan Perancang)*.
3. **Model Hybrid (Peta Belajar + RPG Ringan + Arena Mini-Game)** *(Keputusan Pengguna)*: inti berupa peta belajar terstruktur 4-tahap, dibungkus sistem XP, level, pangkat, avatar berevolusi, koin, *streak*, *Boss Battle*, dan mode Arena Mini-Game tersendiri.
4. **Offline-First dengan Startup Gate Online yang Terkendali Developer** *(Keputusan Pengguna)*:
   - Seluruh materi belajar, generator soal, dan mini-game V1 berjalan **100% offline** di perangkat siswa.
   - **Wajib online di awal** untuk login akun & cek versi; jika gagal atau versi tidak didukung, aplikasi menampilkan pesan alasan singkat lalu **auto-close** secara native.
   - Perilaku default adalah **Opsi 1** (wajib online saat aktivasi/login pertama, setelah itu dapat dipakai offline; cek ulang otomatis saat ada internet), namun developer dapat mengubah kebijakan dari server ke **Opsi 2** (wajib online setiap kali aplikasi dibuka) kapan saja tanpa merilis `.apk` baru.
5. **Siap Berkembang ke V2 Online** *(Keputusan Pengguna)*: struktur data lokal memakai pola *local-first* dengan identitas unik dan log aktivitas terstruktur agar sinkronisasi akun cloud, *leaderboard*, dan mode duel V2 dapat ditambahkan tanpa merombak mesin belajar maupun konten.

### Non-Goals (V1)
- Tidak ada duel *real-time* PvP multiplayer online di V1 *(ditunda ke V2)*.
- Tidak ada *global leaderboard*, sistem pertemanan, atau chat sosial di V1 *(ditunda ke V2)*.
- Tidak ada rilis iOS native atau Google Play billing/langganan berbayar di V1.
- Tidak bergantung pada API AI/LLM online saat runtime (semua soal, *hint*, dan diagnosis kesalahan dihasilkan secara lokal & deterministik di perangkat).

### Anti-Goals (Hal yang Membuat Produk Gagal Meski Secara Teknis Berjalan)
- Terasa seperti LKS digital atau bank soal ujian yang kaku dan penuh teks rapat.
- Tampilan kekanak-kanakan (kartun berlebih/warna mencolok kekanak-kanakan) bagi pengguna usia 15–20 tahun.
- Terlalu bergantung pada kemampuan membaca teks kecil untuk anak usia 5–8 tahun.
- Umpan balik hanya berupa "Benar!" atau "Salah!" tanpa bantuan bertahap (*hint*) dan penjelasan mengapa jawaban itu keliru.
- Materi menjadi dangkal demi mengejar unsur game—konsep harus tetap dijelaskan sangat detail, mulai dari intuisi hingga pembuktian/langkah pengerjaan.
- Aplikasi langsung tertutup tiba-tiba (*silent crash*) saat gagal di Startup Gate tanpa memberi tahu pengguna alasannya (misal: "Koneksi internet dibutuhkan", "Akun tidak valid", atau "Versi aplikasi sudah usang, silakan perbarui").

---

## 3. Batasan & Lingkungan Pengembangan (*Constraints*)

- **Lingkungan Pengembangan Terdeteksi (`f:\math`):**
  - OS: Windows
  - Node.js `v24.12.0`, `npm`, `npx`, Python 3.14, Git
  - Android Studio OpenJDK `25.0.4.1` (`C:\Program Files\Android\Android Studio\jbr\bin\java.exe`)
  - Android SDK (`C:\Users\Karina\AppData\Local\Android\Sdk`) dengan `platforms/android-37.0`, `build-tools/36.0.0`, `platform-tools`, dan `emulator`.
  - Flutter/Dart tidak terpasang pada mesin pengembangan.
- **Target Perangkat & Distribusi V1:**
  - Android 8.0+ (API Level 26+) agar kompatibel dengan HP kelas menengah-bawah yang umum dipakai siswa.
  - **Jalur Distribusi V1** *(Usulan Perancang — diserahkan pengguna)*: V1 difokuskan untuk **distribusi file `.apk` Android langsung** (*signed release `.apk`* via tautan unduhan/sekolah dengan `updateUrl` mengarah ke `.apk`). Namun karena desain akun tidak mewajibkan pengumpulan email/data pribadi untuk anak usia 5–12 tahun dan bebas iklan/pelacak pihak ketiga, aplikasi tetap siap dikemas menjadi `.aab` yang patuh **Google Play Families Policy** jika kelak dirilis ke Play Store.
  - Ukuran `.apk` dijaga ramping *(Usulan Perancang: target awal < 40 MB)* dengan menggunakan grafik vektor SVG/Canvas prosedural dan *Text-to-Speech* (TTS) native Android bahasa Indonesia (`id-ID`) alih-alih membundel ratusan file audio MP3 atau video berat.
- **Bahasa & Konteks Lokal:** Bahasa Indonesia yang alami, ramah, dengan contoh soal dekat keseharian di Indonesia (uang Rupiah, warung, jarak kota, waktu WIB/WITA/WIT) serta menyesuaikan gaya bahasa tiap zona usia.

---

## 4. Pendekatan Arsitektur (*Approaches*)

Untuk server gerbang V1 (autentikasi, cek versi, saklar `Opsi 1 ↔ Opsi 2`), seluruh pendekatan berikut dipasangkan dengan **satu server ringan V1 (TypeScript + Hono)** yang mudah diperluas untuk fitur V2. Untuk membangun aplikasi **`.apk` Android**-nya, berikut tiga pendekatan yang dipertimbangkan:

| Pendekatan | Gambaran | Kelebihan | Kompromi | Status |
|---|---|---|---|---|
| **1. Web-Hybrid Native: React + TypeScript + Vite + Capacitor → `.apk` Android** | Antarmuka 3 zona, peta belajar, rumus KaTeX, visual interaktif SVG/Canvas, dan mini-game dibangun dengan React + TS lalu dikompilasi menjadi `.apk` native via Capacitor; memakai plugin native untuk TTS `id-ID`, penyimpanan *offline-first*, dan `App.exitApp()`. | Rendering rumus matematis tingkat lanjut (pecahan bertingkat, akar, matriks, limit, integral) super tajam & cepat; 3 tema zona + manipulatif interaktif paling efisien dibuat; langsung memanfaatkan Node v24 + Android SDK lokal; 95% kode siap jalan juga di web di masa depan. | Berjalan di dalam Android WebView modern sehingga animasi mini-game 2D harus dioptimasi (CSS transform/Canvas ringan) agar mulus di HP menengah-bawah. | **Dipilih Pengguna** |
| **2. Android Native Murni (Kotlin + Jetpack Compose + Room)** | Seluruh UI 3 zona, Canvas game, database Room SQLite, TTS, dan `finishAffinity()` ditulis murni dalam Kotlin. | Performa native maksimal dan ukuran `.apk` paling kecil tanpa lapisan WebView. | Rendering rumus LaTeX kompleks di Compose rumit (sering tetap butuh WebView kecil); membangun 3 tema & manipulatif interaktif memakan waktu jauh lebih lama; kode terkunci khusus Android. | Tidak dipilih |
| **3. Cross-Platform Native (React Native / Expo → `.apk`)** | UI & logika memakai TypeScript di React Native, dikompilasi lokal menjadi `.apk` dengan Android SDK. | Komponen UI terasa native dan memudahkan ekspansi ke iOS nanti. | Rumus matematika LaTeX & grafik interaktif kurang leluasa dibanding web/KaTeX; rantai build Metro + Gradle + JDK di Windows lebih rentan konflik versi. | Tidak dipilih |

*(Catatan: Flutter/Dart disisihkan karena belum terpasang di mesin pengembangan dan tidak dibutuhkan saat toolchain Node + Android SDK sudah siap.)*

---

## 5. Desain Produk & Arsitektur Sistem

### 5.1 Startup Gate, Autentikasi, Cek Versi, & Saklar Developer (`Opsi 1 ↔ Opsi 2`)

Bagian ini mengatur gerbang awal sebelum pengguna dapat masuk ke aplikasi belajar, memenuhi kebutuhan bahwa aplikasi **tetap wajib online di awal untuk login & cek versi (auto-close jika gagal)**, dengan mode default **Opsi 1** yang dapat diubah developer ke **Opsi 2** kapan saja.

#### A. Kebijakan Remote (`GET /api/policy`)
Server menyediakan kebijakan aplikasi terbaru:
```json
{
  "minSupportedVersionCode": 1,
  "latestVersionCode": 1,
  "latestVersionName": "1.0.0",
  "requireOnlineEveryLaunch": false,
  "maintenanceMode": false,
  "policyMessage": "",
  "updateUrl": "https://example.com/mathquest-latest.apk"
}
```
- `requireOnlineEveryLaunch = false` (**Opsi 1 — Default**): Wajib online pada aktivasi/login pertama kali; setelah berhasil, aplikasi bisa dibuka dan dimainkan penuh secara offline.
- `requireOnlineEveryLaunch = true` (**Opsi 2 — Mode Ketat Developer**): Setiap kali aplikasi diluncurkan (*cold start*), wajib terhubung ke internet untuk memvalidasi sesi login dan versi terbaru.
- Developer mengubah nilai `requireOnlineEveryLaunch`, `minSupportedVersionCode`, atau `maintenanceMode` kapan saja lewat endpoint admin `PATCH /api/admin/policy` (dilindungi `ADMIN_API_KEY` di server), tanpa perlu kompilasi ulang APK.

#### B. Alur Startup Gate saat Aplikasi Dibuka
Saat `.apk` dijalankan, layar pertama adalah **Gerbang Aktivasi / Startup Gate** (berjalan sebelum peta belajar dimuat):

```
[App Launch]
   │
   ├─► Baca local state: hasValidLocalSession & cachedPolicy.requireOnlineEveryLaunch
   │
   ├─► JALUR WAJIB ONLINE:
   │   (hasValidLocalSession == false) ATAU (cachedPolicy.requireOnlineEveryLaunch == true)
   │     ├─ Cek internet & panggil GET /api/policy (timeout 8 detik)
   │     │    ├─ Gagal / Offline / Timeout ──► Layar Blokir ("Butuh koneksi internet untuk verifikasi awal/kebijakan terbaru") ──► Auto-Close
   │     │    └─ Berhasil: perbarui cachedPolicy lokal
   │     │         ├─ Jika maintenanceMode == true ──► Layar Blokir (tampilkan policyMessage) ──► Auto-Close
   │     │         ├─ Jika appVersionCode < minSupportedVersionCode ──► Layar Blokir ("Versi aplikasi usang, wajib update ke vX.Y.Z" + tombol unduh jika ada) ──► Auto-Close
   │     │         └─ Versi lolos:
   │     │              ├─ Jika punya token lokal ──► POST /api/auth/verify
   │     │              │    ├─ Token valid & akun aktif ──► Masuk ke Aplikasi
   │     │              │    └─ Token ditolak / diblokir / offline error ──► Layar Blokir ("Sesi berakhir / akun tidak valid") ──► Auto-Close
   │     │              └─ Jika belum pernah login ──► Tampilkan Form Login / Daftar
   │     │                   ├─ Login / Daftar sukses ──► Simpan sesi lokal & masuk ke Aplikasi
   │     │                   └─ Menolak / melewati batas percobaan gagal (5x) / membatalkan ──► Layar Blokir ──► Auto-Close
   │
   └─► JALUR OFFLINE-READY (Opsi 1):
       (hasValidLocalSession == true) DAN (cachedPolicy.requireOnlineEveryLaunch == false)
         ├─ Cek apakah perangkat saat ini online (non-blocking maksimal 3 detik di startup):
         │    ├─ Perangkat Offline ──► Langsung masuk ke Aplikasi (100% Offline Mode)
         │    └─ Perangkat Online ──► Sinkronisasi GET /api/policy + POST /api/auth/verify
         │         ├─ Perbarui cachedPolicy lokal (jika developer baru menyalakan Opsi 2, tersimpan untuk launch berikutnya atau langsung dicek)
         │         ├─ Jika versi usang / maintenance / akun dicabut ──► Layar Blokir dengan alasan ──► Auto-Close
         │         └─ Jika valid ──► Masuk ke Aplikasi
```

#### C. Mekanisme Auto-Close yang Ramah Pengguna *(Usulan Perancang)*
- Sebelum menutup aplikasi, aplikasi **tidak** langsung mematikan proses mendadak agar tidak disangka *force close / crash*.
- Ditampilkan layar penuh khusus berisi:
  1. Ikon status jelas (Offline / Versi Usang / Maintenance / Verifikasi Gagal).
  2. Pesan bahasa Indonesia yang spesifik dan mudah dimengerti siswa/orang tua.
  3. Tombol **"Tutup Aplikasi Sekarang"** dan hitung mundur otomatis **3 detik** (atau khusus kasus versi usang, memberi opsi 1 ketukan menyalin/membuka tautan update sebelum menutup, lalu otomatis menutup dalam 5 detik jika tidak disentuh).
  4. Eksekusi penutupan native menggunakan Capacitor `App.exitApp()` (memetakan ke `finishAffinity()` di Android).

#### D. Metode Akun, Kontrol Akses, & Hosting Server V1 *(Usulan Perancang — diserahkan pengguna)*
- **Pendaftaran Terbuka yang Ramah Anak:** Pendaftaran mandiri terbuka untuk siapa saja yang menginstal `.apk` memakai `username + password + nama panggilan` (email bersifat opsional agar ramah anak usia 5–12 tahun dan mudah patuh kebijakan Play Store kelak). Tersedia juga opsi kebijakan `requireInviteCode: false` (default terbuka) yang bisa dinyalakan developer jika suatu saat ingin membatasi pendaftaran hanya lewat kode undangan sekolah/kelas.
- **Sesi & Batas Perangkat:** 1 akun bebas login di beberapa perangkat pada V1 (tanpa kunci 1 HP); pada mode default **Opsi 1**, token sesi berlaku panjang (**30 hari** dengan perpanjangan otomatis saat perangkat online), namun tetap mendukung pencabutan instan lewat kolom `is_active` dan `token_version` di server.
- **Autentikasi & Teknologi Server V1:** Menggunakan **TypeScript + Hono + WebCrypto (`PBKDF2`) + Cloudflare D1 SQL** sejak hari pertama (tanpa ketergantungan Google Play Services).
  - *Pengujian internal/lokal:* berjalan 100% di komputer pengembang via `wrangler dev` (D1 SQLite lokal; `.apk` mengarah ke `VITE_API_BASE_URL` dengan izin *cleartext HTTP* khusus build debug).
  - *Produksi:* kode yang sama persis langsung siap di-deploy ke **Cloudflare Workers + D1 (HTTPS)** tanpa penulisan ulang runtime.
- **Endpoint V1:**
  - `GET /api/policy` — cek versi minimum, status maintenance, `requireInviteCode`, dan saklar `requireOnlineEveryLaunch`.
  - `POST /api/auth/register` — registrasi siswa baru (mengembalikan token + kode pemulihan akun satu kali untuk lupa kata sandi tanpa butuh layanan email SMTP berbayar di V1).
  - `POST /api/auth/login` — login & mendapatkan token + profil awal.
  - `POST /api/auth/verify` — verifikasi token (`token_version` & `is_active`) masih valid dan tidak diblokir.
  - `POST /api/auth/reset-password` — atur ulang kata sandi menggunakan kode pemulihan (atau reset via admin).
  - `PATCH /api/admin/policy` — endpoint khusus developer (header `X-Admin-Key`) untuk mengubah `requireOnlineEveryLaunch` (`false ↔ true`), `minSupportedVersionCode`, `maintenanceMode`, `requireInviteCode`, dan `policyMessage` kapan saja.
  - `PATCH /api/admin/users/:id` — endpoint khusus developer/admin (header `X-Admin-Key`) untuk memblokir/mengaktifkan akun (`is_active`), menaikkan `token_version` (paksa logout), atau mengatur ulang kata sandi siswa.

---

### 5.2 Tiga Zona Pengalaman Adaptif (Usia 5–20 Tahun)

Saat onboarding pertama setelah login, siswa memilih usia/rentang usia (dan bisa mengganti zona kapan saja di menu Pengaturan tanpa kehilangan progres XP maupun materi):

| Aspek | Zona Cilik (5–8 Tahun) | Zona Petualang (9–14 Tahun) | Zona Master (15–20 Tahun) |
|---|---|---|---|
| **Nuansa Visual** | Hangat, cerah, sudut sangat membulat, ilustrasi ramah ukuran besar | Penuh warna energetik, gaya peta RPG fantasi / petualangan | Mode gelap/kontras modern *sleek* (gaya strategi/sci-fi, nol elemen kekanak-kanakan) |
| **Navigasi & Tipografi** | Ikon sangat besar, tombol minimal 56×56 dp, teks singkat maksimal 1–2 kalimat per layar | Peta pulau per bab, kartu misi, teks ringkas terstruktur | Peta *Skill Tree* / node pengetahuan bersih, kepadatan informasi efisien & nyaman dibaca |
| **Bantuan Suara (TTS)** | **Aktif otomatis** membacakan instruksi & soal dalam Bahasa Indonesia (`id-ID`) + tombol speaker besar untuk ulangi | Opsional (tombol dengarkan tersedia pada kartu penjelasan) | Mati secara default (fokus baca cepat & notasi matematis), tetap bisa dinyalakan di pengaturan |
| **Cara Menjawab & Interaksi** | Ketuk objek besar, seret-lepas (*drag & drop*) benda (apel, kelereng, balok satuan-puluhan), pilihan gambar | Pad angka khusus di layar, geser garis bilangan, potong/warnai pecahan, pilihan ganda dinamis | Keypad matematika ilmiah (pecahan, pangkat, akar, $\pi$, simbol), slider grafik fungsi real-time, input langkah aljabar |
| **Gaya Bahasa Mentor** | Hangat & penuh semangat ("Wah hebat! Yuk hitung berapa apel yang tersisa!") | Akrab & memicu tantangan ("Sip! Satu langkah lagi untuk mengalahkan Penjaga Pecahan!") | Jelas, setara teman belajar cerdas ("Perhatikan tanda gradiennya: saat koefisien $x^2$ negatif, kurva terbuka ke bawah.") |

---

### 5.3 Peta Kurikulum *From Zero to Hero* (12 Dunia / Skill Tree)

Agar siswa SMP/SMA yang fondasinya masih lemah tidak merasa malu melihat tulisan "Materi Kelas 3 SD", seluruh materi disusun sebagai **12 Dunia Berurutan** dalam satu Peta Perjalanan (*Skill Tree*), sambil tetap menyediakan info pemetaan jenjang di detail bab bagi orang tua/siswa yang mencari topik sekolah tertentu:

1. **Dunia 1 — Pulau Angka & Hitung Dasar** *(Setara PAUD–SD Awal | ~5–7 th)*
   Mengenal angka 0–100, membandingkan banyak benda, pola sederhana, penjumlahan & pengurangan konkret hingga 20 dengan blok visual.
2. **Dunia 2 — Lembah Nilai Tempat & Operasi Dasar** *(Setara SD Awal–Menengah | ~7–9 th)*
   Satuan-puluhan-ratusan-ribuan, penjumlahan/pengurangan bersusun (menyimpan & meminjam secara visual), perkalian sebagai penjumlahan berulang, pembagian adil, dan hafalan perkalian seru.
3. **Dunia 3 — Kepulauan Pecahan, Desimal, & Persen** *(Setara SD Menengah–Atas | ~9–11 th)*
   Konsep bagian dari keseluruhan (pizza/batang pecahan interaktif), pecahan senilai, menyederhanakan, operasi pecahan beda penyebut, desimal, persen, dan diskon/untung-rugi sederhana.
4. **Dunia 4 — Negeri Ukur, Waktu, & Geometri Datar** *(Setara SD | ~7–12 th)*
   Satuan panjang/berat/waktu/uang Rupiah, sudut, keliling dan luas persegi, persegi panjang, segitiga, jajargenjang, trapesium, serta pengenalan lingkaran.
5. **Dunia 5 — Benteng Bilangan Bulat, FPB/KPK, & Pangkat** *(Setara SD Atas–SMP Awal | ~11–13 th)*
   Bilangan negatif di garis bilangan & termometer, operasi bilangan bulat, bilangan prima, faktorisasi, FPB & KPK kontekstual, pangkat & akar sederhana, dan pola bilangan.
6. **Dunia 6 — Gerbang Rasio, Proporsi, & Aritmetika Sosial** *(Setara SMP Awal | ~12–14 th)*
   Rasio, perbandingan senilai & berbalik nilai, skala peta, kecepatan-jarak-waktu, pajak, bunga tunggal, dan diskon bertingkat.
7. **Dunia 7 — Menara Aljabar Pertama** *(Setara SMP | ~12–15 th)*
   Dari "kotak misteri" ke variabel ($x, y$), menyederhanakan suku sejenis, sifat distributif visual (model luas), persamaan & pertidaksamaan linear satu variabel, dan sistem persamaan linear 2 variabel (SPLDV).
8. **Dunia 8 — Arena Geometri Lanjut, Pythagoras, & Bangun Ruang** *(Setara SMP | ~13–15 th)*
   Garis & sudut sejajar, pembuktian visual Teorema Pythagoras, kesebangunan & kekongruenan, luas permukaan & volume (kubus, balok, prisma, tabung, kerucut, bola), dan transformasi geometri.
9. **Dunia 9 — Observatory Data, Statistika, & Peluang** *(Setara SMP–SMA | ~13–17 th)*
   Membaca grafik/diagram, mean-median-modus, jangkauan & simpangan baku, kaidah pencacahan, permutasi & kombinasi, serta peluang kejadian.
10. **Dunia 10 — Puncak Fungsi, Kuadrat, Eksponen, & Logaritma** *(Setara SMA | ~15–18 th)*
    Relasi & fungsi, gradien & garis lurus, pemfaktoran & rumus ABC persamaan kuadrat, grafik parabola interaktif, hukum eksponen & logaritma, serta barisan & deret (aritmetika & geometri).
11. **Dunia 11 — Laboratorium Trigonometri & Vektor** *(Setara SMA | ~16–18 th)*
    Segitiga siku-siku ($\sin, \cos, \tan$), lingkaran satuan interaktif, grafik gelombang trigonometri, identitas & aturan sinus-cosinus, vektor 2D/3D, dan pengenalan matriks (operasi & determinan).
12. **Dunia 12 — Cakrawala Kalkulus & Aljabar Linear Awal** *(Setara SMA Akhir / UTBK / Kuliah Awal | ~17–20 th)*
    Konsep limit secara grafis & aljabar, definisi turunan sebagai laju perubahan (garis singgung interaktif), aturan turunan & optimasi nyata, konsep integral tentu sebagai luas di bawah kurva + integral tak tentu, serta sistem persamaan linear dengan matriks & ruang vektor pengantar.

*(Usulan Perancang — diserahkan pengguna: **Cakupan Rilis V1** — V1 langsung memuat **seluruh 12 Dunia agar usia 5–20 tahun terlayani penuh sejak hari pertama**, dengan **2 Bab inti mendalam per Dunia** [total **24 Bab, ~72–96 Topik lengkap + 24 Boss Battle**] yang ditopang oleh **12 Mesin Simulasi Interaktif Terparameter** [satu mesin reusable per kelompok konsep: Counting/Blocks, Place Value/Long Arithmetic, Fraction Bar/Pizza, Geometry Measurer, Number Line/Integers, Ratio/Social Bar, Algebra Balance, Pythagoras/3D Net, Data/Chart & Probability, Function/Parabola Plotter, Unit Circle/Trig Wave, serta Calculus Tangent/Area Plotter]. Bab pendalaman lanjutan menuju ~180–220 topik ditambahkan secara modular lewat data kurikulum & template generator soal pada pembaruan berikutnya tanpa mengubah kode mesin.)*

#### Aturan Terbukanya Peta Dunia & Tes Penempatan Adaptif (*Diagnostic Placement Test*) *(Usulan Perancang — diserahkan pengguna)*
- **Jalur Terbuka Cerdas (*Guided Free-Browse*):** Di dalam setiap Bab, tahap `Explore → Learn → Practice → Boss Battle` berjalan berurutan agar pemahaman konsep matang. Namun antar-Dunia **tidak dikunci mati secara berurutan**: siswa boleh langsung membuka Dunia mana saja sesuai kebutuhannya (misalnya siswa usia 17 tahun langsung membuka Dunia 10–12 untuk persiapan ujian), disertai lencana pengingat lembut *"Disarankan kuasai [Topik Prasyarat] terlebih dahulu"* jika prasyaratnya belum tuntas.
- **Tes Penempatan Opsional & Efeknya pada Progres:**
  - Ditawarkan setelah pemilihan zona usia (anak usia 5–7 tahun boleh langsung menekan **"Mulai dari Awal (Dunia 1)"** tanpa tes).
  - Untuk usia 8–20 tahun, tes adaptif 8–12 soal menentukan di Dunia mana siswa paling pas mulai berpetualang.
  - Saat Tes Penempatan menempatkan siswa di Dunia $N$, seluruh topik pada Dunia $1 \dots N-1$ (kecuali prasyarat yang terdeteksi lemah) otomatis ditandai berstatus `placed_out` (terbuka & dianggap dikuasai) serta langsung masuk ke kolam soal **Arena Mini-Game**, sedangkan celah prasyarat yang ditemukan ditandai khusus di peta sebagai **"Misi Tambal Fondasi"**.

---

### 5.4 Mesin Pembelajaran 4-Tahap & *Procedural Math Engine*

Setiap topik menggunakan satu pola pembelajaran yang dalam namun tidak membosankan:

1. **Tahap 1 — Intuisi Visual (*Explore*):**  
   Siswa menyentuh langsung simulasi interaktif 30–60 detik sebelum melihat rumus. Contoh: menggeser keping timbangan untuk memahami keseimbangan persamaan $2x + 3 = 7$, memotong batang untuk memahami $\frac{1}{2} + \frac{1}{4}$, atau menggeser titik pada kurva untuk melihat garis singgung turunan.
2. **Tahap 2 — Penjelasan Detail Langkah demi Langkah (*Learn*):**  
   Kartu konsep terstruktur dan ringkas per layar (bukan dinding teks panjang): definisi intuitif → rumus tajam (KaTeX) → 1–2 contoh soal kontekstual Indonesia dengan penjabaran tiap baris → bagian **"Jebakan Umum (Hati-hati!)"** yang menjelaskan kesalahan yang paling sering dilakukan siswa.
3. **Tahap 3 — Latihan Adaptif (*Practice*):**  
   Soal dihasilkan oleh **Procedural Math Engine** lokal dengan angka dan variasi acak tervalidasi (tidak habis diulang-ulang dan bekerja 100% offline).
   - **Bantuan Bertahap (*3-Level Hint*):**
     - *Hint 1:* Arahan konsep / langkah pertama.
     - *Hint 2:* Substitusi angka atau ilustrasi visual khusus soal tersebut.
     - *Hint 3:* Pembahasan penuh langkah demi langkah.
   - **Deteksi Kesalahan Umum (*Distractor Diagnosis*):** Pilihan salah atau jawaban keliru yang sering muncul (misal: $\frac{1}{2} + \frac{1}{3} = \frac{2}{5}$ atau $-(x - 3) = -x - 3$) memicu umpan balik spesifik yang menjelaskan *kenapa* langkah itu keliru.
   - Tingkat kesulitan menyesuaikan performa (*adaptive streak*): kalau lancar, soal naik ke level menantang; kalau kesulitan, turun dulu ke soal penguatan dengan visual bantu.
4. **Tahap 4 — *Boss Battle* (Ujian Penguasaan Bab):**  
   Di akhir bab, siswa menghadapi "Penjaga Bab" (berbagai tipe soal bab tersebut + 1 soal aplikasi cerita). Siswa dan Boss memiliki bar HP; menjawab benar mengurangi HP Boss, menjawab salah mengurangi HP pemain (jika kalah, tidak ada hukuman blokir waktu—langsung ditunjukkan topik mana yang perlu diulang dan bisa langsung coba lagi).

---

### 5.5 Gamifikasi RPG Ringan & Mode Arena Mini-Game

#### Elemen RPG & Progres
- **XP & Level (1–100+):** Didapat dari menyelesaikan tahap, latihan akurasi tinggi, *Boss Battle*, dan Mini-Game.
- **Pangkat / Gelar (*Rank*):** Berevolusi seiring level (mis. *Perintis Angka → Penjelajah Pola → Kesatria Aljabar → Arsitek Geometri → Grandmaster Kalkulus*).
- **Avatar Berevolusi & Koin Belajar:** Setiap naik tier level, avatar mendapat aura/perlengkapan baru; koin yang didapat dari belajar dipakai membeli aksesori avatar atau *Streak Freeze* di Toko Lokal. **Tidak ada mekanik *pay-to-win*.**
- **Sistem Nyawa Ramah Belajar (*Anti-Frustrasi*):** Pada mode belajar & latihan reguler, siswa **tidak pernah** kehabisan nyawa sampai dikunci keluar (agar siswa tidak takut mencoba/salah). Mekanik nyawa/HP hanya berlaku di dalam sesi *Boss Battle* dan mode Arena tertentu untuk menjaga keseruan game.
- **Misi Harian & *Streak*:** Target harian singkat (misal: "Selesaikan 1 topik atau 5 menit latihan") dan pengingat ulasan konsep lama (*spaced repetition* ringan).

#### Mode Arena Mini-Game (4 Mode Cepat)
Dapat dibuka kapan saja dari tab **Arena** sebagai jeda menyenangkan atau pemanasan. Soal di Arena **otomatis mengambil dari topik-topik yang sudah dibuka/dikuasai siswa** sehingga relevan untuk usia 5 tahun maupun 20 tahun:
1. **Kilat Hitung (*Speed Rush*):** Jawab soal cepat beruntun selama 60 detik untuk membangun *combo multiplier* (dari penjumlahan 1-digit sampai turunan/integral dasar di Zona Master).
2. **Cocokkan Pasangan (*Math Match*):** Pasangkan kartu soal dengan nilai/grafik/bentuk ekuivalennya sebelum papan penuh (misal: $\frac{1}{2} \leftrightarrow 50\% \leftrightarrow 0{,}5$, atau grafik parabola $\leftrightarrow$ persamaannya).
3. **Detektif Salah Hitung (*Error Hunter*):** Ditampilkan sebuah pengerjaan langkah demi langkah (3–5 baris); ketuk baris di mana kesalahan logika/hitung terjadi. Sangat efektif melatih ketelitian dan mematahkan kebiasaan asal menebak.
4. **Teka-Teki Visual (*Visual Puzzle*):** Menyeimbangkan timbangan aljabar, menyusun balok pecahan, atau menebak koefisien kurva agar melewati titik target.

---

### 5.6 Penyimpanan *Local-First* & Jalur Upgrade ke V2 Online

Seluruh state di perangkat disimpan secara terstruktur (Capacitor Preferences / SQLite / IndexedDB) dengan skema yang siap disinkronkan ke cloud di V2. *(Usulan Perancang untuk perangkat dipakai bergantian)*: seluruh tabel progres lokal **dipisahkan per `userId`** sehingga beberapa siswa/adik-kakak bisa berganti akun di satu HP tanpa saling menimpa progres, disertai menu **Keluar / Ganti Akun** yang terhubung kembali ke Startup Gate. Karena sinkronisasi cloud baru hadir di V2, progres belajar V1 tersimpan secara lokal di perangkat masing-masing (login di perangkat baru pada V1 akan mulai dari XP lokal baru hingga V2 menambahkan `POST /api/sync`).

- `user_profile`: `userId`, `displayName`, `age`, `activeZone` (`cilik` | `petualang` | `master`), `avatarConfig`, `totalXp`, `level`, `coins`, `currentStreak`, `streakFreezes`, `updatedAt`.
- `auth_session`: `token`, `userId`, `username`, `activatedAt`, `lastVerifiedAt`.
- `cached_policy`: salinan lokal kebijakan server terakhir (`minSupportedVersionCode`, `requireOnlineEveryLaunch`, `latestVersionCode`, `checkedAt`).
- `topic_progress`: daftar progres per `(userId, topicId)` (`userId`, `topicId`, `status`, `exploreDone`, `learnDone`, `masteryScore` 0–100, `bestStars`, `nextReviewAt`, `updatedAt`).
- `activity_events` *(Append-Only Event Log)*: setiap sesi selesai, XP didapat, dan *Boss Battle* dicatat sebagai event ber-`eventId` (UUID), `userId`, `timestamp`, dan `synced: boolean`.

**Dampak untuk V2:** Saat V2 menambahkan akun cloud, *leaderboard* mingguan, dan duel online, aplikasi cukup mengirim `activity_events` yang `synced === false` ke endpoint baru `POST /api/sync` dan membaca peringkat dari `GET /api/leaderboard`—tanpa mengubah format data belajar, mesin soal, maupun UI inti.

---

## 6. Yang Diserahkan kepada Builder (*What's Left to the Builder*)

Hal-hal berikut sengaja diserahkan kepada perencana/pembangun teknis saat implementasi karena tidak mengubah perilaku inti produk:
1. Pemilihan library UI/state pendukung di ekosistem React + TypeScript (misal: Zustand untuk state management, Tailwind CSS untuk styling, Lucide/SVG ikon, serta library animasi ringan yang mulus di WebView Android).
2. Organisasi struktur repositori monorepo (misal: `apps/mobile` untuk React+Vite+Capacitor, `apps/server` untuk Hono API, `packages/math-engine`, dan `packages/curriculum`), termasuk konfigurasi `capacitor.config.ts` dan penyesuaian versi Gradle/AGP terhadap Android SDK 37 & OpenJDK 25 di mesin lokal.
3. Palet warna eksak, tipografi, dan aset ilustrasi SVG/Canvas prosedural masing-masing dari 3 zona (memenuhi standar keterbacaan kontras teks).
4. Algoritma detail penjadwalan *spaced repetition* (`nextReviewAt`), formula eksak kurva XP per level, dan *seed/template* generator soal tiap bab dalam implementasi bertahap.
