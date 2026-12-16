import type { WorldDef } from '@mathquest/shared';

/** All 12 sequential Skill Tree worlds from PAUD/SD Awal to SMA Akhir/Kuliah Awal. */
export const WORLDS: readonly WorldDef[] = [
  {
    id: 'w1',
    order: 1,
    title: 'Dunia 1 — Pulau Angka & Hitung Dasar',
    subtitle: 'Pulau Angka & Hitung Dasar',
    gradeRange: 'PAUD–SD Kelas 1',
    ageRange: '5–7 tahun',
    defaultZone: 'cilik',
    description:
      'Mengenal angka 0–100, membandingkan banyak benda, pola sederhana, serta penjumlahan dan pengurangan konkret hingga 20 dengan blok visual.',
    chapterIds: ['w1-c1', 'w1-c2'],
  },
  {
    id: 'w2',
    order: 2,
    title: 'Dunia 2 — Lembah Nilai Tempat & Operasi Dasar',
    subtitle: 'Lembah Nilai Tempat & Operasi Dasar',
    gradeRange: 'SD Kelas 2–3',
    ageRange: '7–9 tahun',
    defaultZone: 'cilik',
    description:
      'Memahami satuan hingga ribuan, penjumlahan dan pengurangan bersusun, perkalian sebagai penjumlahan berulang, serta pembagian adil.',
    chapterIds: ['w2-c1', 'w2-c2'],
  },
  {
    id: 'w3',
    order: 3,
    title: 'Dunia 3 — Kepulauan Pecahan, Desimal, & Persen',
    subtitle: 'Kepulauan Pecahan, Desimal, & Persen',
    gradeRange: 'SD Kelas 4–6',
    ageRange: '9–11 tahun',
    defaultZone: 'petualang',
    description:
      'Konsep bagian dari keseluruhan, pecahan senilai, operasi pecahan beda penyebut, bilangan desimal, persen, dan diskon sederhana.',
    chapterIds: ['w3-c1', 'w3-c2'],
  },
  {
    id: 'w4',
    order: 4,
    title: 'Dunia 4 — Negeri Ukur, Waktu, & Geometri Datar',
    subtitle: 'Negeri Ukur, Waktu, & Geometri Datar',
    gradeRange: 'SD Kelas 3–6',
    ageRange: '8–12 tahun',
    defaultZone: 'petualang',
    description:
      'Satuan panjang, berat, waktu (WIB/WITA/WIT), uang Rupiah, sudut, keliling, dan luas bangun datar hingga pengenalan lingkaran.',
    chapterIds: ['w4-c1', 'w4-c2'],
  },
  {
    id: 'w5',
    order: 5,
    title: 'Dunia 5 — Benteng Bilangan Bulat, FPB/KPK, & Pangkat',
    subtitle: 'Benteng Bilangan Bulat, FPB/KPK, & Pangkat',
    gradeRange: 'SD Kelas 6–SMP Kelas 7',
    ageRange: '11–13 tahun',
    defaultZone: 'petualang',
    description:
      'Bilangan negatif pada garis bilangan, operasi bilangan bulat, bilangan prima, FPB dan KPK kontekstual, pangkat, akar, dan pola bilangan.',
    chapterIds: ['w5-c1', 'w5-c2'],
  },
  {
    id: 'w6',
    order: 6,
    title: 'Dunia 6 — Gerbang Rasio, Proporsi, & Aritmetika Sosial',
    subtitle: 'Gerbang Rasio, Proporsi, & Aritmetika Sosial',
    gradeRange: 'SMP Kelas 7',
    ageRange: '12–14 tahun',
    defaultZone: 'petualang',
    description:
      'Rasio, perbandingan senilai dan berbalik nilai, skala peta, kecepatan-jarak-waktu, pajak, bunga tunggal, dan diskon bertingkat.',
    chapterIds: ['w6-c1', 'w6-c2'],
  },
  {
    id: 'w7',
    order: 7,
    title: 'Dunia 7 — Menara Aljabar Pertama',
    subtitle: 'Menara Aljabar Pertama',
    gradeRange: 'SMP Kelas 7–8',
    ageRange: '12–15 tahun',
    defaultZone: 'petualang',
    description:
      'Dari kotak misteri ke variabel aljabar, menyederhanakan suku sejenis, sifat distributif, persamaan dan pertidaksamaan linear, serta SPLDV.',
    chapterIds: ['w7-c1', 'w7-c2'],
  },
  {
    id: 'w8',
    order: 8,
    title: 'Dunia 8 — Arena Geometri Lanjut, Pythagoras, & Bangun Ruang',
    subtitle: 'Arena Geometri Lanjut, Pythagoras, & Bangun Ruang',
    gradeRange: 'SMP Kelas 8–9',
    ageRange: '13–15 tahun',
    defaultZone: 'petualang',
    description:
      'Garis dan sudut sejajar, Teorema Pythagoras, kesebangunan dan kekongruenan, luas permukaan dan volume bangun ruang, serta transformasi geometri.',
    chapterIds: ['w8-c1', 'w8-c2'],
  },
  {
    id: 'w9',
    order: 9,
    title: 'Dunia 9 — Observatory Data, Statistika, & Peluang',
    subtitle: 'Observatory Data, Statistika, & Peluang',
    gradeRange: 'SMP Kelas 8–SMA Kelas 12',
    ageRange: '13–17 tahun',
    defaultZone: 'petualang',
    description:
      'Membaca tabel dan grafik, mean-median-modus, penyebaran data, kaidah pencacahan, permutasi dan kombinasi, serta peluang kejadian.',
    chapterIds: ['w9-c1', 'w9-c2'],
  },
  {
    id: 'w10',
    order: 10,
    title: 'Dunia 10 — Puncak Fungsi, Kuadrat, Eksponen, & Logaritma',
    subtitle: 'Puncak Fungsi, Kuadrat, Eksponen, & Logaritma',
    gradeRange: 'SMA Kelas 10–11',
    ageRange: '15–18 tahun',
    defaultZone: 'master',
    description:
      'Relasi dan fungsi, gradien garis lurus, persamaan kuadrat dan parabola, hukum eksponen dan logaritma, serta barisan dan deret.',
    chapterIds: ['w10-c1', 'w10-c2'],
  },
  {
    id: 'w11',
    order: 11,
    title: 'Dunia 11 — Laboratorium Trigonometri & Vektor',
    subtitle: 'Laboratorium Trigonometri & Vektor',
    gradeRange: 'SMA Kelas 10–11',
    ageRange: '16–18 tahun',
    defaultZone: 'master',
    description:
      'Trigonometri segitiga siku-siku, lingkaran satuan dan sudut istimewa, aturan sinus dan cosinus, vektor 2D/3D, serta matriks 2×2.',
    chapterIds: ['w11-c1', 'w11-c2'],
  },
  {
    id: 'w12',
    order: 12,
    title: 'Dunia 12 — Cakrawala Kalkulus & Aljabar Linear Awal',
    subtitle: 'Cakrawala Kalkulus & Aljabar Linear Awal',
    gradeRange: 'SMA Kelas 11–12 / UTBK / Kuliah Awal',
    ageRange: '17–20 tahun',
    defaultZone: 'master',
    description:
      'Konsep limit aljabar, turunan sebagai garis singgung dan optimasi, integral tentu dan tak tentu, serta SPL matriks dan ruang vektor pengantar.',
    chapterIds: ['w12-c1', 'w12-c2'],
  },
];
