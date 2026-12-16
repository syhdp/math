import { pick, randInt, shuffle } from '../prng.js';
import {
  formatFraction,
  formatRawFraction,
  formatRupiah,
  gcd,
  lcm,
  makeQuestion,
  simplifyFraction,
  type TopicGenerator,
} from './types.js';

const SNACK_ITEMS = ['onde-onde', 'kue klepon', 'lemper', 'pisang goreng', 'martabak mini'] as const;
const FRUIT_ITEMS = ['jeruk Garut', 'mangga arumanis', 'apel Malang', 'salak pondoh'] as const;
const NAMES = ['Budi', 'Siti', 'Andi', 'Rina', 'Dina', 'Bagas', 'Lani', 'Tono'] as const;

export const GENERATORS_WORLDS_1_TO_6: Record<string, TopicGenerator> = {
  // ======================== DUNIA 1 ========================
  'w1-c1-t1': (ctx) => {
    const max = ctx.difficulty === 1 ? 10 : ctx.difficulty === 2 ? 15 : 20;
    const count = randInt(ctx.rng, 3, max);
    const item = pick(ctx.rng, SNACK_ITEMS);
    const name = pick(ctx.rng, NAMES);
    return makeQuestion(ctx, {
      prompt: `${name} menata ${count} buah ${item} di atas piring. Jika dihitung satu per satu dari 1, angka berapa yang disebut paling akhir?`,
      promptKatex: `$1, 2, 3, \\dots, \\text{?}$ (${count} benda)`,
      correctAnswer: `${count}`,
      distractors: [
        { value: `${count - 1}`, feedback: 'Jangan berhenti sebelum benda terakhir ikut terhitung.' },
        { value: `${count + 1}`, feedback: 'Hati-hati menghitung satu benda dua kali.' },
        { value: `${Math.max(1, count - 2)}`, feedback: 'Periksa kembali hitunganmu satu per satu.' },
      ],
      fallbackChoices: ['1', '2', '10', '20'],
      hints: [
        'Tunjuk setiap benda tepat satu kali sambil membilang urut.',
        `Mulai dari 1 sampai semua ${count} ${item} habis ditunjuk.`,
        `Karena ada ${count} ${item}, angka terakhir yang disebut adalah ${count}.`,
      ],
      explanation: `Membilang satu per satu dari 1 sampai ${count} menghasilkan angka terakhir ${count}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w1-c1-t2': (ctx) => {
    const max = ctx.difficulty === 1 ? 20 : ctx.difficulty === 2 ? 50 : 100;
    const a = randInt(ctx.rng, 4, max - 3);
    let b = randInt(ctx.rng, 4, max);
    if (b === a) b = a + 3;
    const larger = Math.max(a, b);
    const smaller = Math.min(a, b);
    const askLarger = ctx.difficulty !== 2 || ctx.rng() > 0.5;
    const ans = askLarger ? larger : smaller;
    const fruit = pick(ctx.rng, FRUIT_ITEMS);
    return makeQuestion(ctx, {
      prompt: `Keranjang A berisi ${a} buah ${fruit} dan keranjang B berisi ${b} buah ${fruit}. Bilangan mana yang lebih ${askLarger ? 'banyak' : 'sedikit'}?`,
      promptKatex: `$${a} \\;\\square\\; ${b}$`,
      correctAnswer: `${ans}`,
      distractors: [
        {
          value: `${askLarger ? smaller : larger}`,
          feedback: `Bandingkan nilai puluhannya terlebih dahulu: ${larger} lebih banyak daripada ${smaller}.`,
        },
        { value: `${a + b}`, feedback: 'Soal menanyakan mana yang lebih besar/kecil, bukan jumlah keduanya.' },
        { value: `${larger - smaller}`, feedback: 'Itu selisih keduanya, bukan bilangan yang ditanyakan.' },
      ],
      fallbackChoices: ['10', '25', '50', '99'],
      hints: [
        'Lihat angka puluhan di depan terlebih dahulu, baru lihat angka satuannya.',
        `Bandingkan ${a} dan ${b} pada urutan membilang.`,
        `Karena ${larger} > ${smaller}, bilangan yang lebih ${askLarger ? 'banyak' : 'sedikit'} adalah ${ans}.`,
      ],
      explanation: `Antara ${a} dan ${b}, nilai yang lebih ${askLarger ? 'besar' : 'kecil'} adalah ${ans}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w1-c1-t3': (ctx) => {
    const step = ctx.difficulty === 1 ? 2 : ctx.difficulty === 2 ? pick(ctx.rng, [3, 5]) : pick(ctx.rng, [4, 5, 10]);
    const start = randInt(ctx.rng, 1, 10);
    const seq = [start, start + step, start + 2 * step, start + 3 * step];
    const next = start + 4 * step;
    return makeQuestion(ctx, {
      prompt: `Lanjutkan pola lompatan angka berikut: ${seq.join(', ')}, ...`,
      promptKatex: `$${seq.join(', ')}, \\text{?}$`,
      correctAnswer: `${next}`,
      distractors: [
        { value: `${seq[3] + 1}`, feedback: `Pola ini tidak meloncat +1, melainkan meloncat +${step} setiap langkah.` },
        { value: `${next + step}`, feedback: 'Kamu melompat dua kali dari angka terakhir.' },
        { value: `${next - 1}`, feedback: `Periksa penjumlahan ${seq[3]} + ${step}.` },
      ],
      fallbackChoices: [`${seq[3] + 2}`, `${next + 2}`, `${start}`],
      hints: [
        'Cari selisih antara dua angka yang bersebelahan.',
        `Dari ${seq[0]} ke ${seq[1]} bertambah ${step}.`,
        `Tambahkan ${step} ke angka terakhir: ${seq[3]} + ${step} = ${next}.`,
      ],
      explanation: `Setiap langkah bertambah ${step}, sehingga angka berikutnya adalah ${seq[3]} + ${step} = ${next}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w1-c2-t1': (ctx) => {
    const a = randInt(ctx.rng, 2, ctx.difficulty === 1 ? 6 : 12);
    const b = randInt(ctx.rng, 2, 20 - a);
    const ans = a + b;
    const name = pick(ctx.rng, NAMES);
    return makeQuestion(ctx, {
      prompt: `${name} punya ${a} kelereng lalu diberi ${b} kelereng lagi oleh kakaknya. Berapa kelereng ${name} sekarang?`,
      promptKatex: `$${a} + ${b} = \\text{?}$`,
      correctAnswer: `${ans}`,
      distractors: [
        { value: `${Math.abs(a - b)}`, feedback: 'Kelerengnya bertambah karena diberi, jadi harus dijumlahkan, bukan dikurangi.' },
        { value: `${ans - 1}`, feedback: 'Cek ulang hitungan maju dari angka terbesar.' },
        { value: `${ans + 1}`, feedback: 'Kelebihan satu langkah saat menghitung maju.' },
      ],
      fallbackChoices: [`${ans + 2}`, '10', '15', '20'],
      hints: [
        'Simpan angka yang lebih besar di kepala lalu hitung maju.',
        `Mulai dari ${Math.max(a, b)} lalu maju sebanyak ${Math.min(a, b)} langkah.`,
        `${a} + ${b} = ${ans}.`,
      ],
      explanation: `Menggabungkan ${a} kelereng dan ${b} kelereng menghasilkan ${a} + ${b} = ${ans} kelereng.`,
      isWordProblem: true,
    });
  },

  'w1-c2-t2': (ctx) => {
    const total = randInt(ctx.rng, ctx.difficulty === 1 ? 6 : 11, ctx.difficulty === 1 ? 12 : 20);
    const taken = randInt(ctx.rng, 2, total - 1);
    const ans = total - taken;
    const item = pick(ctx.rng, SNACK_ITEMS);
    return makeQuestion(ctx, {
      prompt: `Di meja warung ada ${total} buah ${item}, lalu dimakan ${taken} buah. Berapa sisa ${item} di meja?`,
      promptKatex: `$${total} - ${taken} = \\text{?}$`,
      correctAnswer: `${ans}`,
      distractors: [
        { value: `${total + taken}`, feedback: 'Karena dimakan, jumlahnya berkurang, bukan bertambah.' },
        { value: `${ans + 1}`, feedback: 'Periksa kembali hitungan mundur sebanyak yang dimakan.' },
        { value: `${Math.max(0, ans - 1)}`, feedback: 'Mundurnya kelebihan satu langkah.' },
      ],
      fallbackChoices: ['1', '2', '10', '18'],
      hints: [
        'Dimakan berarti diambil sehingga jumlahnya berkurang.',
        `Mulai dari ${total} dan hitung mundur ${taken} langkah.`,
        `${total} - ${taken} = ${ans}.`,
      ],
      explanation: `Mengambil ${taken} dari ${total} menyisakan ${total} - ${taken} = ${ans}.`,
      isWordProblem: true,
    });
  },

  'w1-c2-t3': (ctx) => {
    const start = randInt(ctx.rng, 5, 12);
    const added = randInt(ctx.rng, 2, 6);
    const given = randInt(ctx.rng, 1, Math.min(5, start + added - 1));
    const ans = start + added - given;
    const name = pick(ctx.rng, NAMES);
    return makeQuestion(ctx, {
      prompt: `${name} membawa ${start} pensil warna. Ibu membelikan ${added} pensil lagi, lalu ${given} pensil dipinjam teman. Berapa pensil ${name} sekarang?`,
      promptKatex: `$${start} + ${added} - ${given} = \\text{?}$`,
      correctAnswer: `${ans}`,
      distractors: [
        { value: `${start + added + given}`, feedback: 'Pensil yang dipinjam teman membuat jumlah berkurang, bukan bertambah.' },
        { value: `${Math.max(0, start - added + given)}`, feedback: 'Perhatikan tanda operasi: dibelikan (+) lalu dipinjam (-).' },
        { value: `${start + added}`, feedback: 'Kamu lupa mengurangi pensil yang dipinjam teman.' },
      ],
      fallbackChoices: [`${ans + 2}`, `${Math.max(1, ans - 1)}`, '19'],
      hints: [
        'Kerjakan berurutan dari kiri: tambah dulu karena dibelikan, lalu kurangi karena dipinjam.',
        `Setelah dibelikan: ${start} + ${added} = ${start + added}.`,
        `Kurangi yang dipinjam: ${start + added} - ${given} = ${ans}.`,
      ],
      explanation: `Mula-mula ${start} + ${added} = ${start + added}, lalu dikurangi ${given} menjadi ${ans} pensil.`,
      isWordProblem: true,
    });
  },

  // ======================== DUNIA 2 ========================
  'w2-c1-t1': (ctx) => {
    const digits = shuffle(ctx.rng, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const thousands = ctx.difficulty === 1 ? 0 : digits[0];
    const hundreds = digits[1];
    const tens = digits[2];
    const ones = digits[3];
    const num = thousands * 1000 + hundreds * 100 + tens * 10 + ones;
    const placeType = ctx.difficulty === 1 ? 'ratusan' : ctx.difficulty === 2 ? 'puluhan' : pick(ctx.rng, ['ratusan', 'ribuan'] as const);
    const targetDigit =
      placeType === 'ribuan' ? thousands : placeType === 'ratusan' ? hundreds : tens;
    const ans =
      placeType === 'ribuan' ? thousands * 1000 : placeType === 'ratusan' ? hundreds * 100 : tens * 10;
    const formatted = num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return makeQuestion(ctx, {
      prompt: `Harga sebuah mainan edukasi adalah Rp${formatted}. Berapakah nilai angka ${targetDigit} pada bilangan ${formatted}?`,
      promptKatex: `$${formatted}$`,
      correctAnswer: `${ans}`,
      distractors: [
        { value: `${targetDigit}`, feedback: `${targetDigit} hanya angka penyusunnya; perhatikan posisinya sebagai ${placeType}.` },
        { value: `${targetDigit * 10}`, feedback: 'Periksa kembali urutan satuan, puluhan, ratusan, ribuan dari kanan.' },
        { value: `${targetDigit * 100}`, feedback: 'Posisi ratusan adalah digit ke-3 dari kanan.' },
        { value: `${targetDigit * 1000}`, feedback: 'Posisi ribuan adalah digit ke-4 dari kanan.' },
      ],
      fallbackChoices: [`${hundreds * 100}`, `${tens * 10}`, `${ones}`],
      hints: [
        'Urutkan nilai tempat dari kanan: satuan, puluhan, ratusan, ribuan.',
        `Angka ${targetDigit} menempati posisi ${placeType}.`,
        `Nilai angka ${targetDigit} pada posisi ${placeType} adalah ${ans}.`,
      ],
      explanation: `Pada bilangan ${formatted}, angka ${targetDigit} menempati posisi ${placeType} sehingga bernilai ${ans}.`,
      isWordProblem: true,
    });
  },

  'w2-c1-t2': (ctx) => {
    const a1 = ctx.difficulty === 1 ? randInt(ctx.rng, 1, 4) : randInt(ctx.rng, 12, 54);
    const a0 = randInt(ctx.rng, 5, 9);
    const b1 = ctx.difficulty === 1 ? randInt(ctx.rng, 1, 4) : randInt(ctx.rng, 11, 39);
    const b0 = randInt(ctx.rng, 10 - a0, 9); // guaranteed carry
    const top = a1 * 10 + a0;
    const bottom = b1 * 10 + b0;
    const ans = top + bottom;
    const wrongNoCarry = (a1 + b1) * 100 + (a0 + b0);
    const wrongForgotCarry = (a1 + b1) * 10 + ((a0 + b0) % 10);
    return makeQuestion(ctx, {
      prompt: `Warung Bu Sari menjual ${top} kue di pagi hari dan ${bottom} kue di sore hari. Berapa jumlah kue yang terjual seluruhnya?`,
      promptKatex: `$${top} + ${bottom} = \\text{?}$`,
      correctAnswer: `${ans}`,
      distractors: [
        { value: `${wrongForgotCarry}`, feedback: `Kamu lupa menambahkan simpanan 1 puluhan dari ${a0} + ${b0} = ${a0 + b0}.` },
        { value: `${wrongNoCarry}`, feedback: 'Jangan menuliskan hasil satuan dua digit langsung tanpa menyimpan puluhannya.' },
        { value: `${ans + 10}`, feedback: 'Periksa kembali penjumlahan kolom puluhannya.' },
      ],
      fallbackChoices: [`${ans - 2}`, `${ans + 2}`, `${Math.abs(top - bottom)}`],
      hints: [
        'Jumlahkan satuan terlebih dahulu, lalu simpan puluhannya ke kolom kiri.',
        `Satuan: ${a0} + ${b0} = ${a0 + b0}, tulis ${(a0 + b0) % 10} dan simpan 1.`,
        `Puluhan: ${a1} + ${b1} + 1 = ${a1 + b1 + 1}, sehingga hasilnya ${ans}.`,
      ],
      explanation: `Penjumlahan bersusun ${top} + ${bottom} menghasilkan ${ans}.`,
      isWordProblem: true,
    });
  },

  'w2-c1-t3': (ctx) => {
    const a1 = ctx.difficulty === 1 ? randInt(ctx.rng, 4, 8) : randInt(ctx.rng, 5, 19);
    const a0 = randInt(ctx.rng, 1, 6);
    const b1 = randInt(ctx.rng, 1, a1 - 2);
    const b0 = randInt(ctx.rng, a0 + 1, 9); // guaranteed borrow
    const top = a1 * 10 + a0;
    const bottom = b1 * 10 + b0;
    const ans = top - bottom;
    const wrongFlip = (a1 - b1) * 10 + (b0 - a0);
    const wrongForgotBorrow = (a1 - b1) * 10 + (10 + a0 - b0);
    return makeQuestion(ctx, {
      prompt: `Pak Joko punya ${top} butir telur lalu terjual ${bottom} butir. Berapa sisa telur Pak Joko?`,
      promptKatex: `$${top} - ${bottom} = \\text{?}$`,
      correctAnswer: `${ans}`,
      distractors: [
        { value: `${wrongFlip}`, feedback: `Jangan membalik pengurangan satuan menjadi ${b0} - ${a0}; pinjam 1 puluhan dari kiri!` },
        { value: `${wrongForgotBorrow}`, feedback: 'Kamu sudah meminjam 1 puluhan untuk satuan, tetapi lupa mengurangi kolom puluhan di kirinya.' },
        { value: `${top + bottom}`, feedback: 'Telur terjual berarti berkurang, bukan bertambah.' },
      ],
      fallbackChoices: [`${ans + 1}`, `${Math.max(1, ans - 1)}`, `${ans + 20}`],
      hints: [
        `Satuan ${a0} lebih kecil dari ${b0}, jadi pinjam 1 puluhan dari kiri.`,
        `Satuan menjadi ${10 + a0} - ${b0} = ${10 + a0 - b0}, dan puluhannya berkurang 1.`,
        `${top} - ${bottom} = ${ans}.`,
      ],
      explanation: `Dengan meminjam 1 puluhan, ${top} - ${bottom} = ${ans}.`,
      isWordProblem: true,
    });
  },

  'w2-c2-t1': (ctx) => {
    const groups = randInt(ctx.rng, 2, ctx.difficulty === 1 ? 4 : 6);
    const perGroup = randInt(ctx.rng, 2, ctx.difficulty === 3 ? 8 : 5);
    const ans = groups * perGroup;
    return makeQuestion(ctx, {
      prompt: `Ada ${groups} kotak pensil dan setiap kotak berisi ${perGroup} pensil. Berapa jumlah semua pensil?`,
      promptKatex: `$${groups} \\times ${perGroup} = \\text{?}$`,
      correctAnswer: `${ans}`,
      distractors: [
        { value: `${groups + perGroup}`, feedback: `${groups} × ${perGroup} bukan ${groups} + ${perGroup}, melainkan menjumlahkan ${perGroup} sebanyak ${groups} kali.` },
        { value: `${ans + perGroup}`, feedback: 'Kamu menambahkan satu kelompok terlalu banyak.' },
        { value: `${Math.max(1, ans - perGroup)}`, feedback: 'Kurang satu kelompok dalam penjumlahan berulang.' },
      ],
      fallbackChoices: [`${ans + 2}`, `${ans + 4}`, '12', '24'],
      hints: [
        'Ubah perkalian menjadi penjumlahan berulang.',
        `Jumlahkan ${perGroup} sebanyak ${groups} kali.`,
        `${groups} × ${perGroup} = ${ans}.`,
      ],
      explanation: `Penjumlahan berulang ${Array(groups).fill(perGroup).join(' + ')} = ${ans}.`,
      isWordProblem: true,
    });
  },

  'w2-c2-t2': (ctx) => {
    const min = ctx.difficulty === 1 ? 2 : ctx.difficulty === 2 ? 4 : 6;
    const max = ctx.difficulty === 1 ? 5 : ctx.difficulty === 2 ? 8 : 10;
    const a = randInt(ctx.rng, min, max);
    const b = randInt(ctx.rng, min, max);
    const ans = a * b;
    return makeQuestion(ctx, {
      prompt: `Hitung hasil perkalian ${a} × ${b}.`,
      promptKatex: `$${a} \\times ${b} = \\text{?}$`,
      correctAnswer: `${ans}`,
      distractors: [
        { value: `${a + b}`, feedback: 'Itu penjumlahan, bukan perkalian.' },
        { value: `${ans + a}`, feedback: `Hasil itu adalah ${a} × ${b + 1}.` },
        { value: `${Math.max(1, ans - b)}`, feedback: `Hasil itu adalah ${a - 1} × ${b}.` },
      ],
      fallbackChoices: [`${ans + 1}`, `${ans - 1}`, `${ans + 2}`],
      hints: [
        `Ingat sifat pertukaran: ${a} × ${b} = ${b} × ${a}.`,
        `Gunakan kelipatan ${b} sebanyak ${a} kali.`,
        `${a} × ${b} = ${ans}.`,
      ],
      explanation: `Dari tabel perkalian dasar, ${a} × ${b} = ${ans}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w2-c2-t3': (ctx) => {
    const divisor = randInt(ctx.rng, 2, ctx.difficulty === 1 ? 4 : 7);
    const quotient = randInt(ctx.rng, 2, ctx.difficulty === 3 ? 9 : 6);
    const remainder = ctx.difficulty === 1 ? 0 : randInt(ctx.rng, 0, divisor - 1);
    const dividend = divisor * quotient + remainder;
    if (remainder === 0) {
      return makeQuestion(ctx, {
        prompt: `Ibu membagikan ${dividend} permen sama rata kepada ${divisor} anak. Berapa permen yang diterima setiap anak?`,
        promptKatex: `$${dividend} \\div ${divisor} = \\text{?}$`,
        correctAnswer: `${quotient}`,
        distractors: [
          { value: `${dividend - divisor}`, feedback: 'Membagi sama rata bukan sekadar mengurangi satu kali.' },
          { value: `${quotient + 1}`, feedback: `${divisor} × ${quotient + 1} = ${divisor * (quotient + 1)} melebihi ${dividend}.` },
          { value: `${Math.max(1, quotient - 1)}`, feedback: `Masih tersisa jika tiap anak hanya dapat ${quotient - 1}.` },
        ],
        fallbackChoices: [`${quotient + 2}`, `${divisor}`, '10'],
        hints: [
          'Pembagian adalah kebalikan dari perkalian.',
          `Cari bilangan yang jika dikali ${divisor} hasilnya ${dividend}.`,
          `Karena ${divisor} × ${quotient} = ${dividend}, tiap anak mendapat ${quotient} permen.`,
        ],
        explanation: `${dividend} ÷ ${divisor} = ${quotient} karena ${divisor} × ${quotient} = ${dividend}.`,
        isWordProblem: true,
      });
    }
    return makeQuestion(ctx, {
      prompt: `${dividend} kue lemper dibagi rata ke dalam ${divisor} kotak. Berapa sisa kue yang tidak masuk kotak?`,
      promptKatex: `$${dividend} \\div ${divisor} = ${quotient} \\text{ sisa ?}$`,
      correctAnswer: `${remainder}`,
      distractors: [
        { value: `${quotient}`, feedback: `${quotient} adalah jumlah kue per kotak, bukan sisa pembagiannya.` },
        { value: `${divisor}`, feedback: 'Sisa pembagian harus selalu lebih kecil dari pembaginya.' },
        { value: `${remainder + 1}`, feedback: `Cek kembali ${dividend} - (${divisor} × ${quotient}).` },
      ],
      fallbackChoices: ['0', '1', `${divisor + 1}`],
      hints: [
        `Cari kelipatan ${divisor} terbesar yang tidak melebihi ${dividend}.`,
        `${divisor} × ${quotient} = ${divisor * quotient}.`,
        `Sisanya adalah ${dividend} - ${divisor * quotient} = ${remainder}.`,
      ],
      explanation: `${dividend} = ${divisor} × ${quotient} + ${remainder}, sehingga sisanya ${remainder}.`,
      isWordProblem: true,
    });
  },

  // ======================== DUNIA 3 ========================
  'w3-c1-t1': (ctx) => {
    const basePairs: ReadonlyArray<[number, number]> = [
      [1, 2],
      [1, 3],
      [2, 3],
      [1, 4],
      [3, 4],
      [2, 5],
    ];
    const [n, d] = pick(ctx.rng, basePairs);
    const k = randInt(ctx.rng, 2, ctx.difficulty + 2);
    const eqNum = n * k;
    const eqDen = d * k;
    return makeQuestion(ctx, {
      prompt: `Manakah pecahan yang senilai dengan ${n}/${d}?`,
      promptKatex: `$\\frac{${n}}{${d}} = \\frac{?}{?}$`,
      correctAnswer: `${eqNum}/${eqDen}`,
      distractors: [
        { value: `${n + k}/${d + k}`, feedback: 'Pecahan senilai diperoleh dengan mengali/membagi pembilang dan penyebut, bukan menambahkannya.' },
        { value: `${eqNum}/${d}`, feedback: 'Kamu hanya mengalikan pembilang, penyebut juga harus dikali bilangan yang sama.' },
        { value: `${n}/${eqDen}`, feedback: 'Kamu hanya mengalikan penyebut, pembilang juga harus dikali bilangan yang sama.' },
      ],
      fallbackChoices: [`${d}/${n}`, `${n + 1}/${d + 2}`, `${eqDen}/${eqNum}`],
      hints: [
        'Kalikan pembilang dan penyebut dengan pengali yang sama.',
        `Coba kalikan pembilang dan penyebut ${n}/${d} dengan ${k}.`,
        `(${n} × ${k}) / (${d} × ${k}) = ${eqNum}/${eqDen}.`,
      ],
      explanation: `Dengan mengalikan pembilang dan penyebut dengan ${k}, ${n}/${d} senilai dengan ${eqNum}/${eqDen}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w3-c1-t2': (ctx) => {
    const basePairs: ReadonlyArray<[number, number]> = [
      [1, 2],
      [2, 3],
      [3, 4],
      [3, 5],
      [4, 5],
      [5, 6],
    ];
    const [sn, sd] = pick(ctx.rng, basePairs);
    const k = randInt(ctx.rng, 2, ctx.difficulty + 2);
    const bigNum = sn * k;
    const bigDen = sd * k;
    return makeQuestion(ctx, {
      prompt: `Tentukan bentuk paling sederhana dari pecahan ${bigNum}/${bigDen}.`,
      promptKatex: `$\\frac{${bigNum}}{${bigDen}} = \\text{?}$`,
      correctAnswer: `${sn}/${sd}`,
      distractors: [
        { value: `${sn}/${bigDen}`, feedback: 'Penyebut belum ikut dibagi dengan FPB-nya.' },
        { value: `${bigNum}/${sd}`, feedback: 'Pembilang belum ikut dibagi dengan FPB-nya.' },
        { value: `${sd}/${sn}`, feedback: 'Posisi pembilang dan penyebut tertukar.' },
      ],
      fallbackChoices: ['1/3', '1/4', '2/5', '5/8'],
      hints: [
        `Cari FPB dari ${bigNum} dan ${bigDen}.`,
        `Bagi pembilang dan penyebut dengan ${k}.`,
        `${bigNum}÷${k} / ${bigDen}÷${k} = ${sn}/${sd}.`,
      ],
      explanation: `FPB(${bigNum}, ${bigDen}) = ${k}, sehingga bentuk paling sederhana adalah ${sn}/${sd}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w3-c1-t3': (ctx) => {
    const denOptions = ctx.difficulty === 1 ? [2, 3, 4] : ctx.difficulty === 2 ? [3, 4, 5, 6] : [4, 5, 6, 8];
    const d1 = pick(ctx.rng, denOptions);
    let d2 = pick(ctx.rng, denOptions);
    if (d2 === d1) d2 = d1 + 1;
    const n1 = randInt(ctx.rng, 1, d1 - 1);
    const n2 = randInt(ctx.rng, 1, d2 - 1);
    const commonDen = lcm(d1, d2);
    const sumNum = n1 * (commonDen / d1) + n2 * (commonDen / d2);
    const ans = formatFraction(sumNum, commonDen);
    const wrongDirectAdd = formatRawFraction(n1 + n2, d1 + d2);
    const wrongRawNum = formatRawFraction(n1 + n2, commonDen);
    return makeQuestion(ctx, {
      prompt: `Ibu memakai ${n1}/${d1} kg tepung untuk kue dan ${n2}/${d2} kg untuk gorengan. Berapa kg total tepung yang dipakai?`,
      promptKatex: `$\\frac{${n1}}{${d1}} + \\frac{${n2}}{${d2}} = \\text{?}$`,
      correctAnswer: ans,
      distractors: [
        {
          value: wrongDirectAdd,
          feedback: `Penyebut tidak boleh langsung dijumlahkan—samakan penyebutnya dulu menjadi ${commonDen}!`,
        },
        {
          value: wrongRawNum,
          feedback: 'Kamu sudah menyamakan penyebut, tetapi lupa menyesuaikan pembilangnya.',
        },
        {
          value: formatFraction(Math.abs(n1 * (commonDen / d1) - n2 * (commonDen / d2)) || 1, commonDen),
          feedback: 'Operasinya adalah penjumlahan, bukan pengurangan.',
        },
      ],
      fallbackChoices: ['1/2', '3/4', '5/6', '7/12'],
      hints: [
        `Samakan penyebut ${d1} dan ${d2} menggunakan KPK-nya.`,
        `KPK(${d1}, ${d2}) = ${commonDen}. Ubah menjadi ${n1 * (commonDen / d1)}/${commonDen} + ${n2 * (commonDen / d2)}/${commonDen}.`,
        `Jumlahkan pembilangnya menjadi ${sumNum}/${commonDen}${ans !== `${sumNum}/${commonDen}` ? ` = ${ans}` : ''}.`,
      ],
      explanation: `Dengan menyamakan penyebut menjadi ${commonDen}, diperoleh (${n1 * (commonDen / d1)} + ${n2 * (commonDen / d2)})/${commonDen} = ${ans}.`,
      isWordProblem: true,
    });
  },

  'w3-c2-t1': (ctx) => {
    const d1 = pick(ctx.rng, [2, 3, 4, 5]);
    const d2 = pick(ctx.rng, [3, 4, 5, 6]);
    const n1 = randInt(ctx.rng, 1, d1 - 1);
    const n2 = randInt(ctx.rng, 1, d2 - 1);
    const isDiv = ctx.difficulty === 3 && ctx.rng() > 0.4;
    if (!isDiv) {
      const ans = formatFraction(n1 * n2, d1 * d2);
      return makeQuestion(ctx, {
        prompt: `Hitung hasil perkalian pecahan ${n1}/${d1} × ${n2}/${d2}.`,
        promptKatex: `$\\frac{${n1}}{${d1}} \\times \\frac{${n2}}{${d2}} = \\text{?}$`,
        correctAnswer: ans,
        distractors: [
          { value: formatFraction(n1 * d2, d1 * n2), feedback: 'Jangan membalik pecahan kedua pada operasi perkalian (membalik hanya untuk pembagian).' },
          { value: formatFraction(n1 + n2, d1 * d2), feedback: 'Pembilang harus dikalikan, bukan dijumlahkan.' },
          { value: formatRawFraction(n1 * n2, d1 + d2), feedback: 'Penyebut juga harus dikalikan, bukan dijumlahkan.' },
        ],
        fallbackChoices: ['1/6', '1/8', '2/9', '3/10'],
        hints: [
          'Pada perkalian pecahan, kalikan pembilang dengan pembilang dan penyebut dengan penyebut.',
          `(${n1} × ${n2}) / (${d1} × ${d2}) = ${n1 * n2}/${d1 * d2}.`,
          `Sederhanakan hasilnya menjadi ${ans}.`,
        ],
        explanation: `${n1}/${d1} × ${n2}/${d2} = ${n1 * n2}/${d1 * d2} = ${ans}.`,
        isWordProblem: ctx.forceWordProblem,
      });
    }
    const ans = formatFraction(n1 * d2, d1 * n2);
    return makeQuestion(ctx, {
      prompt: `Hitung hasil pembagian pecahan ${n1}/${d1} ÷ ${n2}/${d2}.`,
      promptKatex: `$\\frac{${n1}}{${d1}} \\div \\frac{${n2}}{${d2}} = \\text{?}$`,
      correctAnswer: ans,
      distractors: [
        { value: formatFraction(n1 * n2, d1 * d2), feedback: 'Pada pembagian pecahan, balik pecahan kedua lalu kalikan.' },
        { value: formatFraction(d1 * n2, n1 * d2), feedback: 'Yang dibalik adalah pecahan pembagi (kedua), bukan pecahan pertama.' },
        { value: formatRawFraction(n1 + d2, d1 + n2), feedback: 'Ubah menjadi perkalian kebalikan, bukan penjumlahan.' },
      ],
      fallbackChoices: ['1/2', '2/3', '3/4', '4/5'],
      hints: [
        'Ubah tanda bagi (÷) menjadi kali (×) dengan membalik pecahan kedua.',
        `Hitung ${n1}/${d1} × ${d2}/${n2}.`,
        `Hasilnya ${n1 * d2}/${d1 * n2} = ${ans}.`,
      ],
      explanation: `${n1}/${d1} ÷ ${n2}/${d2} = ${n1}/${d1} × ${d2}/${n2} = ${ans}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w3-c2-t2': (ctx) => {
    const table: ReadonlyArray<[number, number, string]> = [
      [1, 2, '0.5'],
      [1, 4, '0.25'],
      [3, 4, '0.75'],
      [1, 5, '0.2'],
      [2, 5, '0.4'],
      [3, 5, '0.6'],
      [4, 5, '0.8'],
      [1, 8, '0.125'],
      [3, 8, '0.375'],
    ];
    const pool = ctx.difficulty === 1 ? table.slice(0, 5) : table;
    const [n, d, dec] = pick(ctx.rng, pool);
    return makeQuestion(ctx, {
      prompt: `Ubahlah pecahan ${n}/${d} ke dalam bentuk bilangan desimal.`,
      promptKatex: `$\\frac{${n}}{${d}} = \\text{?}$`,
      correctAnswer: dec,
      distractors: [
        { value: `${n}.${d}`, feedback: `Bentuk desimal bukan sekadar menuliskan pembilang dan penyebut dipisah koma, melainkan hasil bagi ${n} ÷ ${d}.` },
        { value: `${Number((n / d / 10).toFixed(4))}`, feedback: 'Periksa letak koma persepuluh atau perseratusnya.' },
        { value: `${Number((d / n).toFixed(2))}`, feedback: 'Terbalik membagi penyebut dengan pembilang.' },
      ],
      fallbackChoices: ['0.15', '0.3', '0.65', '0.9'],
      hints: [
        'Ubah penyebut menjadi 10, 100, atau 1.000, atau langsung bagi pembilang dengan penyebut.',
        `Hitung ${n} ÷ ${d}.`,
        `Hasil bagi ${n} ÷ ${d} adalah ${dec}.`,
      ],
      explanation: `${n}/${d} = ${n} ÷ ${d} = ${dec}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w3-c2-t3': (ctx) => {
    const baseThousands = randInt(ctx.rng, 4, ctx.difficulty === 1 ? 10 : 20) * 10000;
    const discountPct = pick(ctx.rng, ctx.difficulty === 1 ? [10, 20, 50] : [15, 20, 25, 30, 40]);
    const cut = (baseThousands * discountPct) / 100;
    const finalPrice = baseThousands - cut;
    const ans = formatRupiah(finalPrice);
    return makeQuestion(ctx, {
      prompt: `Sebuah tas sekolah seharga ${formatRupiah(baseThousands)} mendapat diskon ${discountPct}%. Berapakah harga yang harus dibayar?`,
      promptKatex: `$${baseThousands} - (${discountPct}\\% \\times ${baseThousands}) = \\text{?}$`,
      correctAnswer: ans,
      distractors: [
        { value: formatRupiah(cut), feedback: `${formatRupiah(cut)} adalah besar diskonnya, jangan lupa kurangkan dari harga awal.` },
        { value: formatRupiah(baseThousands + cut), feedback: 'Diskon mengurangi harga, bukan menambahkannya.' },
        { value: formatRupiah(baseThousands - discountPct * 1000), feedback: 'Persen adalah per seratus dari harga awal, bukan potongan ribuan tetap.' },
      ],
      fallbackChoices: [formatRupiah(baseThousands - 5000), formatRupiah(baseThousands / 2), formatRupiah(baseThousands - 15000)],
      hints: [
        'Hitung besar diskon dahulu: persen diskon × harga awal.',
        `Besar diskon = ${discountPct}% × ${formatRupiah(baseThousands)} = ${formatRupiah(cut)}.`,
        `Kurangkan dari harga awal: ${formatRupiah(baseThousands)} - ${formatRupiah(cut)} = ${ans}.`,
      ],
      explanation: `Potongan ${discountPct}% bernilai ${formatRupiah(cut)}, sehingga harga bayarnya ${ans}.`,
      isWordProblem: true,
    });
  },

  // ======================== DUNIA 4 ========================
  'w4-c1-t1': (ctx) => {
    const km = randInt(ctx.rng, 1, ctx.difficulty === 1 ? 5 : 12);
    const extraM = ctx.difficulty === 1 ? 0 : randInt(ctx.rng, 1, 9) * 50;
    const ans = km * 1000 + extraM;
    return makeQuestion(ctx, {
      prompt: `Jarak rumah ke sekolah adalah ${km} km${extraM > 0 ? ` lebih ${extraM} m` : ''}. Berapa meter total jarak tersebut?`,
      promptKatex: `$${km}\\text{ km}${extraM > 0 ? ` + ${extraM}\\text{ m}` : ''} = \\text{? m}$`,
      correctAnswer: `${ans}`,
      distractors: [
        { value: `${km * 100 + extraM}`, feedback: '1 km sama dengan 1.000 m, bukan 100 m (100 cm = 1 m).' },
        { value: `${km * 10 + extraM}`, feedback: 'Dari km ke m turun 3 tangga (dikali 1.000).' },
        { value: `${km + extraM}`, feedback: 'Samakan satuan km ke meter terlebih dahulu sebelum menjumlah.' },
      ],
      fallbackChoices: [`${ans + 500}`, `${ans + 1000}`, `${km * 10000}`],
      hints: [
        'Ingat patokan konversi: 1 km = 1.000 m.',
        `${km} km = ${km * 1000} m.`,
        `Total jarak = ${km * 1000}${extraM > 0 ? ` + ${extraM}` : ''} = ${ans} m.`,
      ],
      explanation: `Karena 1 km = 1.000 m, maka ${km} km${extraM > 0 ? ` + ${extraM} m` : ''} = ${ans} m.`,
      isWordProblem: true,
    });
  },

  'w4-c1-t2': (ctx) => {
    const startH = randInt(ctx.rng, 6, 14);
    const startM = pick(ctx.rng, [0, 15, 30, 45]);
    const durH = randInt(ctx.rng, 1, 3);
    const durM = ctx.difficulty === 1 ? 0 : pick(ctx.rng, [15, 30, 45]);
    const destZone = ctx.difficulty === 3 ? 'WIT' : 'WITA';
    const zoneOffset = destZone === 'WIT' ? 2 : 1;

    const totalStartMin = startH * 60 + startM;
    const arriveWibMin = totalStartMin + durH * 60 + durM;
    const arriveDestMin = arriveWibMin + zoneOffset * 60;
    const fmt = (m: number) => {
      const hh = Math.floor(m / 60) % 24;
      const mm = m % 60;
      return `${String(hh).padStart(2, '0')}.${String(mm).padStart(2, '0')} ${destZone}`;
    };
    const ans = fmt(arriveDestMin);
    const wrongNoZone = fmt(arriveWibMin);
    const wrongMinusZone = fmt(arriveWibMin - zoneOffset * 60);
    const wrongBase100 = `${String(Math.floor(arriveDestMin / 60) + 1).padStart(2, '0')}.${String(arriveDestMin % 60).padStart(2, '0')} ${destZone}`;
    return makeQuestion(ctx, {
      prompt: `Pesawat berangkat dari Jakarta pukul ${String(startH).padStart(2, '0')}.${String(startM).padStart(2, '0')} WIB dengan lama penerbangan ${durH} jam${durM > 0 ? ` ${durM} menit` : ''}. Pukul berapa pesawat tiba dalam waktu ${destZone}?`,
      correctAnswer: ans,
      distractors: [
        { value: wrongNoZone, feedback: `Kamu lupa mengubah zona waktu dari WIB ke ${destZone} (+${zoneOffset} jam).` },
        { value: wrongMinusZone, feedback: `${destZone} lebih cepat ${zoneOffset} jam dari WIB, jadi harus ditambah, bukan dikurangi.` },
        { value: wrongBase100, feedback: 'Periksa kembali penjumlahan menitnya: 60 menit = 1 jam.' },
      ],
      fallbackChoices: [fmt(arriveDestMin + 30), fmt(arriveDestMin - 30)],
      hints: [
        `Tambahkan durasi perjalanan ke waktu berangkat WIB (1 jam = 60 menit).`,
        `Setelah tiba dalam WIB, tambahkan ${zoneOffset} jam untuk mengubah ke ${destZone}.`,
        `Waktu tiba dalam ${destZone} adalah ${ans}.`,
      ],
      explanation: `Tiba dalam WIB pukul ${String(Math.floor(arriveWibMin / 60) % 24).padStart(2, '0')}.${String(arriveWibMin % 60).padStart(2, '0')}, lalu +${zoneOffset} jam menjadi ${ans}.`,
      isWordProblem: true,
    });
  },

  'w4-c1-t3': (ctx) => {
    const qty = randInt(ctx.rng, 2, 4);
    const unitPrice = randInt(ctx.rng, 4, 12) * 1000 + (ctx.difficulty === 1 ? 0 : 500);
    const drink = pick(ctx.rng, [2000, 3000, 4000, 5000]);
    const total = qty * unitPrice + drink;
    const paid = total <= 20000 ? 20000 : total <= 50000 ? 50000 : 100000;
    const change = paid - total;
    const ans = formatRupiah(change);
    return makeQuestion(ctx, {
      prompt: `Rani membeli ${qty} porsi soto seharga ${formatRupiah(unitPrice)} per porsi dan es teh ${formatRupiah(drink)}. Jika membayar dengan uang ${formatRupiah(paid)}, berapa kembaliannya?`,
      correctAnswer: ans,
      distractors: [
        { value: formatRupiah(paid - (unitPrice + drink)), feedback: `Harga soto harus dikalikan ${qty} porsi terlebih dahulu.` },
        { value: formatRupiah(total), feedback: `${formatRupiah(total)} adalah total belanja, bukan uang kembaliannya.` },
        { value: formatRupiah(change + 1000), feedback: 'Periksa kembali pengurangan angka ribuannya.' },
      ],
      fallbackChoices: [formatRupiah(Math.max(500, change - 2000)), formatRupiah(change + 5000)],
      hints: [
        `Hitung total belanja: (${qty} × ${formatRupiah(unitPrice)}) + ${formatRupiah(drink)}.`,
        `Total belanja = ${formatRupiah(total)}.`,
        `Kembalian = ${formatRupiah(paid)} - ${formatRupiah(total)} = ${ans}.`,
      ],
      explanation: `Total belanja ${formatRupiah(total)}, sehingga kembalian dari ${formatRupiah(paid)} adalah ${ans}.`,
      isWordProblem: true,
    });
  },

  'w4-c2-t1': (ctx) => {
    const a = randInt(ctx.rng, 30, 75);
    const b = randInt(ctx.rng, 30, 85);
    const c = 180 - a - b;
    return makeQuestion(ctx, {
      prompt: `Sebuah segitiga memiliki dua sudut sebesar ${a}° dan ${b}°. Berapa derajat besar sudut ketiganya?`,
      promptKatex: `$${a}^\\circ + ${b}^\\circ + x = 180^\\circ$`,
      correctAnswer: `${c}`,
      distractors: [
        { value: `${360 - a - b}`, feedback: 'Jumlah sudut dalam segitiga adalah 180°, bukan 360° (360° untuk segiempat).' },
        { value: `${a + b}`, feedback: 'Itu baru jumlah dua sudut; kurangkan hasilnya dari 180°.' },
        { value: `${Math.abs(90 - a)}`, feedback: 'Sudut segitiga tidak hanya berjumlah 90°.' },
      ],
      fallbackChoices: [`${c + 10}`, `${Math.max(10, c - 10)}`, '90'],
      hints: [
        'Ingat jumlah ketiga sudut dalam segitiga selalu 180°.',
        `Jumlahkan dua sudut yang diketahui: ${a}° + ${b}° = ${a + b}°.`,
        `Sudut ketiga = 180° - ${a + b}° = ${c}°.`,
      ],
      explanation: `180° - (${a}° + ${b}°) = ${c}°.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w4-c2-t2': (ctx) => {
    const a = randInt(ctx.rng, 4, 14) * 2;
    const t = randInt(ctx.rng, 3, 12);
    const isTriangle = ctx.difficulty >= 2;
    if (!isTriangle) {
      const area = a * t;
      const perim = 2 * (a + t);
      return makeQuestion(ctx, {
        prompt: `Sebuah taman persegi panjang memiliki panjang ${a} m dan lebar ${t} m. Berapa m² luas taman tersebut?`,
        promptKatex: `$L = ${a} \\times ${t}$`,
        correctAnswer: `${area}`,
        distractors: [
          { value: `${perim}`, feedback: `${perim} m adalah keliling taman, sedangkan yang ditanyakan adalah luas (panjang × lebar).` },
          { value: `${area / 2}`, feedback: 'Membagi 2 hanya berlaku untuk luas segitiga, bukan persegi panjang.' },
          { value: `${a + t}`, feedback: 'Luas diperoleh dengan mengalikan panjang dan lebar.' },
        ],
        fallbackChoices: [`${area + 4}`, `${area + 10}`],
        hints: [
          'Luas persegi panjang = panjang × lebar.',
          `Kalikan ${a} m dengan ${t} m.`,
          `Luas taman = ${a} × ${t} = ${area} m².`,
        ],
        explanation: `Luas persegi panjang adalah ${a} × ${t} = ${area} m².`,
        isWordProblem: true,
      });
    }
    const area = (a * t) / 2;
    return makeQuestion(ctx, {
      prompt: `Kebun berbentuk segitiga memiliki alas ${a} m dan tinggi ${t} m. Berapa m² luas kebun tersebut?`,
      promptKatex: `$L = \\frac{1}{2} \\times ${a} \\times ${t}$`,
      correctAnswer: `${area}`,
      distractors: [
        { value: `${a * t}`, feedback: 'Jangan lupa membagi 2 pada rumus luas segitiga (L = 1/2 × alas × tinggi).' },
        { value: `${a + t}`, feedback: 'Luas segitiga bukan alas + tinggi.' },
        { value: `${area + t}`, feedback: 'Periksa kembali perkalian setengah alas dengan tinggi.' },
      ],
      fallbackChoices: [`${area + 6}`, `${Math.max(3, area - 4)}`],
      hints: [
        'Gunakan rumus luas segitiga: L = 1/2 × alas × tinggi.',
        `Hitung setengah dari ${a}, yaitu ${a / 2}, lalu kalikan ${t}.`,
        `Luas kebun = ${a / 2} × ${t} = ${area} m².`,
      ],
      explanation: `L = 1/2 × ${a} × ${t} = ${area} m².`,
      isWordProblem: true,
    });
  },

  'w4-c2-t3': (ctx) => {
    const rDiv7 = pick(ctx.rng, [1, 2, 3]);
    const r = rDiv7 * 7;
    const askCircumference = ctx.difficulty !== 3;
    if (askCircumference) {
      const k = 2 * 22 * rDiv7;
      const areaVal = 22 * rDiv7 * r;
      return makeQuestion(ctx, {
        prompt: `Hitung keliling roda sepeda berjari-jari ${r} cm (gunakan $\\pi = 22/7$).`,
        promptKatex: `$K = 2 \\times \\frac{22}{7} \\times ${r}$`,
        correctAnswer: `${k}`,
        distractors: [
          { value: `${areaVal}`, feedback: 'Itu rumus luas lingkaran (πr²), sedangkan soal menanyakan keliling (2πr).' },
          { value: `${22 * rDiv7}`, feedback: 'Kamu lupa mengalikan 2 (atau memakai diameter 2r).' },
          { value: `${k + 14}`, feedback: 'Periksa kembali perkalian dengan 22.' },
        ],
        fallbackChoices: [`${k + 22}`, `${Math.max(10, k - 22)}`],
        hints: [
          'Rumus keliling lingkaran adalah K = 2 × π × r.',
          `Substitusi r = ${r} dan π = 22/7, coret ${r} dengan 7 menjadi ${rDiv7}.`,
          `K = 2 × 22 × ${rDiv7} = ${k} cm.`,
        ],
        explanation: `K = 2 × (22/7) × ${r} = ${k} cm.`,
        isWordProblem: true,
      });
    }
    const area = 22 * rDiv7 * r;
    const kVal = 2 * 22 * rDiv7;
    return makeQuestion(ctx, {
      prompt: `Hitung luas meja bundar berjari-jari ${r} cm (gunakan $\\pi = 22/7$).`,
      promptKatex: `$L = \\frac{22}{7} \\times ${r}^2$`,
      correctAnswer: `${area}`,
      distractors: [
        { value: `${kVal}`, feedback: 'Itu rumus keliling lingkaran (2πr), bukan luas (πr²).' },
        { value: `${22 * rDiv7 * 2}`, feedback: 'r² artinya r × r, bukan r × 2.' },
        { value: `${area / 2}`, feedback: 'Ini satu lingkaran penuh, tidak perlu dibagi 2.' },
      ],
      fallbackChoices: [`${area + 154}`, `${Math.max(50, area - 154)}`],
      hints: [
        'Rumus luas lingkaran adalah L = π × r × r.',
        `Coret satu r = ${r} dengan penyebut 7 menjadi ${rDiv7}.`,
        `L = 22 × ${rDiv7} × ${r} = ${area} cm².`,
      ],
      explanation: `L = (22/7) × ${r} × ${r} = ${area} cm².`,
      isWordProblem: true,
    });
  },

  // ======================== DUNIA 5 ========================
  'w5-c1-t1': (ctx) => {
    const low = -randInt(ctx.rng, 2, ctx.difficulty === 1 ? 6 : 15);
    const high = randInt(ctx.rng, 5, ctx.difficulty === 3 ? 30 : 20);
    const diff = high - low;
    return makeQuestion(ctx, {
      prompt: `Suhu puncak gunung di pagi hari adalah ${low}°C, lalu siang hari naik menjadi ${high}°C. Berapa °C selisih kenaikan suhunya?`,
      promptKatex: `$${high} - (${low}) = \\text{?}$`,
      correctAnswer: `${diff}`,
      distractors: [
        { value: `${high + low}`, feedback: `Dari ${low}°C ke 0°C sudah naik ${Math.abs(low)}°, lalu ditambah ${high}° lagi ke atas.` },
        { value: `${low - high}`, feedback: 'Selisih kenaikan bernilai positif.' },
        { value: `${Math.abs(low)}`, feedback: 'Itu baru kenaikan sampai 0°C, belum sampai suhu siang.' },
      ],
      fallbackChoices: [`${diff + 2}`, `${Math.max(1, diff - 2)}`],
      hints: [
        'Gunakan garis bilangan dari bilangan negatif menuju bilangan positif melewati 0.',
        `Dari ${low} ke 0 berjarak ${Math.abs(low)}, lalu dari 0 ke ${high} berjarak ${high}.`,
        `Total selisih = ${Math.abs(low)} + ${high} = ${diff}°C.`,
      ],
      explanation: `Selisih antara ${high} dan ${low} adalah ${high} - (${low}) = ${diff}°C.`,
      isWordProblem: true,
    });
  },

  'w5-c1-t2': (ctx) => {
    const a = -randInt(ctx.rng, 3, ctx.difficulty === 1 ? 10 : 20);
    const b = randInt(ctx.rng, 4, ctx.difficulty === 3 ? 25 : 15);
    const ans = a - -b; // a + b
    return makeQuestion(ctx, {
      prompt: `Hitung hasil dari ${a} - (-${b}).`,
      promptKatex: `$${a} - (-${b}) = \\text{?}$`,
      correctAnswer: `${ans}`,
      distractors: [
        { value: `${a - b}`, feedback: 'Tanda kurang bertemu bilangan negatif (- (-b)) berubah menjadi tambah (+ b)!' },
        { value: `${-(a + b)}`, feedback: 'Periksa kembali tanda hasil akhirnya.' },
        { value: `${Math.abs(a) + b}`, feedback: `Bilangan awal adalah ${a} (negatif), bukan +${Math.abs(a)}.` },
      ],
      fallbackChoices: [`${ans + 2}`, `${ans - 2}`],
      hints: [
        'Mengurangi bilangan negatif sama dengan menambah bilangan positifnya.',
        `Ubah ${a} - (-${b}) menjadi ${a} + ${b}.`,
        `${a} + ${b} = ${ans}.`,
      ],
      explanation: `${a} - (-${b}) = ${a} + ${b} = ${ans}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w5-c1-t3': (ctx) => {
    const a = randInt(ctx.rng, 4, 15);
    const b = -randInt(ctx.rng, 2, 6);
    const c = randInt(ctx.rng, 2, 5);
    const ans = a + b * c;
    return makeQuestion(ctx, {
      prompt: `Hitung hasil operasi campuran: ${a} + (${b}) × ${c}.`,
      promptKatex: `$${a} + (${b}) \\times ${c} = \\text{?}$`,
      correctAnswer: `${ans}`,
      distractors: [
        { value: `${(a + b) * c}`, feedback: 'Kerjakan perkalian terlebih dahulu sebelum penjumlahan (aturan Kabataku).' },
        { value: `${a + Math.abs(b) * c}`, feedback: 'Perkalian bilangan negatif dengan positif menghasilkan negatif.' },
        { value: `${ans + 4}`, feedback: 'Periksa kembali tanda pada hasil perkaliannya.' },
      ],
      fallbackChoices: [`${ans - 2}`, `${-ans}`],
      hints: [
        'Dahulukan operasi perkalian dibanding penjumlahan.',
        `Hitung (${b}) × ${c} = ${b * c}.`,
        `Tambahkan ke ${a}: ${a} + (${b * c}) = ${ans}.`,
      ],
      explanation: `(${b}) × ${c} = ${b * c}, lalu ${a} + (${b * c}) = ${ans}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w5-c2-t1': (ctx) => {
    const factorizations: ReadonlyArray<[number, string, string]> = [
      [12, '2^2 × 3', '2 × 6'],
      [18, '2 × 3^2', '2 × 9'],
      [20, '2^2 × 5', '4 × 5'],
      [24, '2^3 × 3', '3 × 8'],
      [36, '2^2 × 3^2', '6 × 6'],
      [45, '3^2 × 5', '5 × 9'],
      [50, '2 × 5^2', '2 × 25'],
      [60, '2^2 × 3 × 5', '4 × 15'],
    ];
    const pool = ctx.difficulty === 1 ? factorizations.slice(0, 4) : factorizations;
    const [num, ans, nonPrimeForm] = pick(ctx.rng, pool);
    return makeQuestion(ctx, {
      prompt: `Manakah faktorisasi prima yang tepat untuk bilangan ${num}?`,
      promptKatex: `$${num} = \\text{?}$`,
      correctAnswer: ans,
      distractors: [
        { value: nonPrimeForm, feedback: 'Semua faktor harus berupa bilangan prima (4, 6, 8, 9, 15, 25 bukan bilangan prima).' },
        { value: `1 × ${ans}`, feedback: 'Angka 1 bukan bilangan prima sehingga tidak ditulis dalam faktorisasi prima.' },
        { value: '2 × 3 × 5', feedback: `Kalikan kembali faktor-faktornya; 2 × 3 × 5 = 30, bukan ${num}.` },
      ],
      fallbackChoices: ['2^3 × 5', '3 × 7', '2 × 11'],
      hints: [
        'Bagi bilangan secara berulang dengan bilangan prima terkecil (2, 3, 5, 7, ...).',
        `Pastikan semua bilangan pokok di jawaban hanya terdiri dari bilangan prima.`,
        `Faktorisasi prima dari ${num} adalah ${ans}.`,
      ],
      explanation: `Menguraikan ${num} ke faktor-faktor prima menghasilkan ${ans}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w5-c2-t2': (ctx) => {
    const pairs: ReadonlyArray<[number, number]> = [
      [6, 8],
      [8, 12],
      [12, 18],
      [10, 15],
      [12, 20],
      [15, 20],
    ];
    const [a, b] = pick(ctx.rng, pairs);
    const askKpk = ctx.difficulty !== 2 || ctx.rng() > 0.4;
    const fpb = gcd(a, b);
    const kpk = lcm(a, b);
    if (askKpk) {
      return makeQuestion(ctx, {
        prompt: `Bus rute A tiba di halte setiap ${a} menit dan Bus rute B setiap ${b} menit. Jika pukul 07.00 keduanya bertemu, berapa menit lagi mereka bertemu bersamaan?`,
        promptKatex: `$\\text{KPK}(${a}, ${b}) = \\text{?}$`,
        correctAnswer: `${kpk}`,
        distractors: [
          { value: `${fpb}`, feedback: `${fpb} adalah FPB (untuk membagi paket sama rata), sedangkan jadwal berulang memakai KPK.` },
          { value: `${a * b}`, feedback: `${a * b} memang kelipatan persekutuan, tetapi belum yang terkecil.` },
          { value: `${a + b}`, feedback: 'Jadwal bertemu kembali dicari dengan KPK, bukan menjumlahkan waktunya.' },
        ],
        fallbackChoices: [`${kpk + a}`, `${kpk * 2}`],
        hints: [
          'Soal jadwal berulang bersamaan diselesaikan dengan KPK.',
          `Cari kelipatan persekutuan terkecil dari ${a} dan ${b}.`,
          `KPK(${a}, ${b}) = ${kpk} menit.`,
        ],
        explanation: `KPK(${a}, ${b}) = ${kpk}, sehingga kedua bus bertemu lagi setelah ${kpk} menit.`,
        isWordProblem: true,
      });
    }
    return makeQuestion(ctx, {
      prompt: `Panitia menyiapkan ${a} buku tulis dan ${b} pensil untuk dibagikan ke dalam bingkisan sama rata tanpa sisa. Berapa jumlah bingkisan terbanyak?`,
      promptKatex: `$\\text{FPB}(${a}, ${b}) = \\text{?}$`,
      correctAnswer: `${fpb}`,
      distractors: [
        { value: `${kpk}`, feedback: `${kpk} adalah KPK, sedangkan membagi barang menjadi paket terbanyak memakai FPB.` },
        { value: `${Math.min(a, b)}`, feedback: `${Math.min(a, b)} tidak habis membagi kedua bilangan.` },
        { value: `${fpb + 1}`, feedback: `Periksa pembagi terbesar yang habis membagi ${a} dan ${b}.` },
      ],
      fallbackChoices: ['1', `${fpb * 2}`],
      hints: [
        'Membagi dua kelompok barang sama banyak tanpa sisa menggunakan FPB.',
        `Cari faktor pembagi terbesar yang sama dari ${a} dan ${b}.`,
        `FPB(${a}, ${b}) = ${fpb} bingkisan.`,
      ],
      explanation: `FPB(${a}, ${b}) = ${fpb}, jadi bingkisan terbanyak adalah ${fpb}.`,
      isWordProblem: true,
    });
  },

  'w5-c2-t3': (ctx) => {
    const base = randInt(ctx.rng, 3, ctx.difficulty === 1 ? 8 : 12);
    const askRoot = ctx.difficulty >= 2 && ctx.rng() > 0.5;
    if (!askRoot) {
      const sq = base * base;
      return makeQuestion(ctx, {
        prompt: `Hitung nilai dari ${base}² + 10.`,
        promptKatex: `$${base}^2 + 10 = \\text{?}$`,
        correctAnswer: `${sq + 10}`,
        distractors: [
          { value: `${base * 2 + 10}`, feedback: `${base}² berarti ${base} × ${base}, bukan ${base} × 2!` },
          { value: `${sq}`, feedback: 'Jangan lupa menambahkan 10 setelah mengkuadratkan.' },
          { value: `${(base + 1) * (base + 1) + 10}`, feedback: `Periksa perkalian ${base} × ${base}.` },
        ],
        fallbackChoices: [`${sq + 20}`, `${sq - 10}`],
        hints: [
          'Kuadrat berarti bilangan dikalikan dengan dirinya sendiri.',
          `Hitung ${base} × ${base} = ${sq}.`,
          `Tambahkan 10: ${sq} + 10 = ${sq + 10}.`,
        ],
        explanation: `${base}² + 10 = ${sq} + 10 = ${sq + 10}.`,
        isWordProblem: ctx.forceWordProblem,
      });
    }
    const area = base * base;
    return makeQuestion(ctx, {
      prompt: `Sebuah lantai kamar mandi berbentuk persegi memiliki luas ${area} m². Berapa meter panjang sisinya?`,
      promptKatex: `$\\sqrt{${area}} = \\text{?}$`,
      correctAnswer: `${base}`,
      distractors: [
        { value: `${area / 2}`, feedback: 'Akar kuadrat mencari sisi yang jika dikalikan dirinya sendiri menghasilkan luas, bukan dibagi 2.' },
        { value: `${area / 4}`, feedback: 'Membagi 4 berlaku untuk keliling persegi, bukan luas.' },
        { value: `${base + 2}`, feedback: `Cek apakah (${base + 2})² sama dengan ${area}.` },
      ],
      fallbackChoices: [`${base + 1}`, `${Math.max(1, base - 1)}`],
      hints: [
        'Luas persegi adalah sisi × sisi.',
        `Cari bilangan yang jika dikalikan dirinya sendiri hasilnya ${area}.`,
        `Karena ${base} × ${base} = ${area}, panjang sisinya ${base} m.`,
      ],
      explanation: `√${area} = ${base} m.`,
      isWordProblem: true,
    });
  },

  // ======================== DUNIA 6 ========================
  'w6-c1-t1': (ctx) => {
    const a0 = randInt(ctx.rng, 1, 5);
    let b0 = randInt(ctx.rng, 2, 7);
    while (gcd(a0, b0) !== 1 || a0 === b0) {
      b0 = b0 + 1;
    }
    const k = randInt(ctx.rng, 2, ctx.difficulty + 3);
    const a = a0 * k;
    const b = b0 * k;
    const ans = `${a0} : ${b0}`;
    return makeQuestion(ctx, {
      prompt: `Campuran es sirop menggunakan ${a} ml sirup dan ${b} ml air. Berapa rasio paling sederhana sirup terhadap air?`,
      promptKatex: `$${a} : ${b} = \\text{?}$`,
      correctAnswer: ans,
      distractors: [
        { value: `${b0} : ${a0}`, feedback: 'Perhatikan urutan yang diminta: sirup dahulu, baru air.' },
        { value: `${a} : ${b}`, feedback: `Rasio ini masih bisa disederhanakan dengan membagi kedua angka dengan ${k}.` },
        { value: `${a0} : ${a0 + b0}`, feedback: 'Ini membandingkan sirup terhadap total campuran, bukan terhadap air.' },
      ],
      fallbackChoices: ['1 : 2', '2 : 3', '3 : 5'],
      hints: [
        `Cari FPB dari ${a} dan ${b}.`,
        `Bagi kedua bilangan dengan ${k}.`,
        `(${a}÷${k}) : (${b}÷${k}) = ${ans}.`,
      ],
      explanation: `Membagi ${a} : ${b} dengan FPB-nya (${k}) menghasilkan ${ans}.`,
      isWordProblem: true,
    });
  },

  'w6-c1-t2': (ctx) => {
    if (ctx.difficulty === 1) {
      const n1 = randInt(ctx.rng, 2, 5);
      const pricePer = randInt(ctx.rng, 3, 8) * 1000;
      const n2 = n1 + randInt(ctx.rng, 2, 4);
      const ans = formatRupiah(n2 * pricePer);
      return makeQuestion(ctx, {
        prompt: `Harga ${n1} buah buku tulis adalah ${formatRupiah(n1 * pricePer)}. Berapa harga ${n2} buku tulis yang sama?`,
        correctAnswer: ans,
        distractors: [
          { value: formatRupiah(pricePer), feedback: 'Itu harga untuk 1 buku tulis, kalikan dengan jumlah buku yang ditanyakan.' },
          { value: formatRupiah((n2 - 1) * pricePer), feedback: `Periksa perkalian untuk ${n2} buku.` },
          { value: formatRupiah(n1 * pricePer + n2 * 1000), feedback: 'Gunakan perbandingan senilai dengan mencari harga satuan terlebih dahulu.' },
        ],
        fallbackChoices: [formatRupiah((n2 + 1) * pricePer), formatRupiah(n2 * pricePer + 5000)],
        hints: [
          'Cari harga 1 buku tulis terlebih dahulu.',
          `Harga 1 buku = ${formatRupiah(n1 * pricePer)} ÷ ${n1} = ${formatRupiah(pricePer)}.`,
          `Harga ${n2} buku = ${n2} × ${formatRupiah(pricePer)} = ${ans}.`,
        ],
        explanation: `Harga satuan ${formatRupiah(pricePer)}, sehingga ${n2} buku berharga ${ans}.`,
        isWordProblem: true,
      });
    }
    const scaleDen = pick(ctx.rng, [200000, 500000, 1000000]);
    const mapCm = randInt(ctx.rng, 3, 12);
    const realKm = (mapCm * scaleDen) / 100000;
    return makeQuestion(ctx, {
      prompt: `Skala peta provinsi adalah 1 : ${scaleDen.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}. Jika jarak dua kota pada peta ${mapCm} cm, berapa km jarak sebenarnya?`,
      promptKatex: `$\\text{Jarak Sebenarnya} = ${mapCm}\\text{ cm} \\times ${scaleDen}$`,
      correctAnswer: `${realKm}`,
      distractors: [
        { value: `${realKm * 10}`, feedback: '1 km = 100.000 cm (5 nol), bukan 10.000 cm.' },
        { value: `${Math.max(1, Math.round(realKm / 10))}`, feedback: 'Periksa jumlah nol saat mengubah cm ke km (dibagi 100.000).' },
        { value: `${mapCm}`, feedback: 'Kalikan jarak peta dengan faktor skalanya lalu konversi ke km.' },
      ],
      fallbackChoices: [`${realKm + 5}`, `${realKm * 2}`],
      hints: [
        'Jarak sebenarnya (cm) = jarak peta × penyebut skala.',
        `Ubah sentimeter ke kilometer dengan membagi 100.000.`,
        `(${mapCm} × ${scaleDen}) ÷ 100.000 = ${realKm} km.`,
      ],
      explanation: `Jarak asli = (${mapCm} × ${scaleDen}) / 100.000 = ${realKm} km.`,
      isWordProblem: true,
    });
  },

  'w6-c1-t3': (ctx) => {
    const v = pick(ctx.rng, [40, 50, 60, 75, 80, 90]);
    const t = randInt(ctx.rng, 2, ctx.difficulty === 1 ? 4 : 6);
    const s = v * t;
    return makeQuestion(ctx, {
      prompt: `Kereta api menempuh jarak antar kota sejauh ${s} km dengan kecepatan rata-rata ${v} km/jam. Berapa jam waktu tempuhnya?`,
      promptKatex: `$t = \\frac{${s}}{${v}}$`,
      correctAnswer: `${t}`,
      distractors: [
        { value: `${s * v}`, feedback: 'Waktu tempuh adalah jarak dibagi kecepatan (t = s/v), bukan dikali.' },
        { value: `${t + 1}`, feedback: `Cek pembagian ${s} ÷ ${v}.` },
        { value: `${Math.max(1, t - 1)}`, feedback: `Jika hanya ${t - 1} jam, jaraknya baru ${v * (t - 1)} km.` },
      ],
      fallbackChoices: [`${t + 2}`, `${v}`],
      hints: [
        'Ingat hubungan jarak, kecepatan, dan waktu: s = v × t.',
        `Mencari waktu memakai t = jarak ÷ kecepatan = ${s} ÷ ${v}.`,
        `${s} ÷ ${v} = ${t} jam.`,
      ],
      explanation: `t = s / v = ${s} / ${v} = ${t} jam.`,
      isWordProblem: true,
    });
  },

  'w6-c2-t1': (ctx) => {
    const buy = randInt(ctx.rng, 2, 5) * 20000;
    const pct = pick(ctx.rng, [10, 15, 20, 25, 30]);
    const profit = (buy * pct) / 100;
    const sell = buy + profit;
    return makeQuestion(ctx, {
      prompt: `Pedagang membeli stok baju seharga ${formatRupiah(buy)} dan menjualnya habis seharga ${formatRupiah(sell)}. Berapa persen keuntungannya?`,
      promptKatex: `$\\%U = \\frac{${sell} - ${buy}}{${buy}} \\times 100\\%$`,
      correctAnswer: `${pct}%`,
      distractors: [
        { value: `${Math.round((profit / sell) * 100)}%`, feedback: 'Persentase untung dihitung terhadap harga beli (modal), bukan terhadap harga jual.' },
        { value: `${pct + 5}%`, feedback: 'Periksa kembali perbandingan untung terhadap harga beli.' },
        { value: `${Math.max(5, pct - 5)}%`, feedback: `Hitung (${formatRupiah(profit)} / ${formatRupiah(buy)}) × 100%.` },
      ],
      fallbackChoices: ['50%', '40%'],
      hints: [
        'Hitung nominal untung = harga jual - harga beli.',
        `Untung = ${formatRupiah(profit)}. Bandingkan dengan harga beli ${formatRupiah(buy)}.`,
        `(${profit} / ${buy}) × 100% = ${pct}%.`,
      ],
      explanation: `Untung ${formatRupiah(profit)} dari modal ${formatRupiah(buy)} berarti ${pct}%.`,
      isWordProblem: true,
    });
  },

  'w6-c2-t2': (ctx) => {
    const price = pick(ctx.rng, [100000, 200000, 300000, 400000]);
    const d1 = pick(ctx.rng, [10, 20, 30]);
    const d2 = pick(ctx.rng, [10, 20]);
    const after1 = (price * (100 - d1)) / 100;
    const after2 = (after1 * (100 - d2)) / 100;
    const wrongSumPct = (price * (100 - (d1 + d2))) / 100;
    return makeQuestion(ctx, {
      prompt: `Jaket seharga ${formatRupiah(price)} mendapat diskon bertingkat ${d1}% + ${d2}%. Berapa harga akhirnya?`,
      promptKatex: `$${price} \\times (1 - ${d1 / 100}) \\times (1 - ${d2 / 100})$`,
      correctAnswer: formatRupiah(after2),
      distractors: [
        { value: formatRupiah(wrongSumPct), feedback: `Diskon ${d1}% + ${d2}% tidak sama dengan diskon langsung ${d1 + d2}%—hitung bertahap!` },
        { value: formatRupiah(after1), feedback: `Kamu baru menerapkan diskon pertama ${d1}%, belum diskon kedua ${d2}%.` },
        { value: formatRupiah(price - after2), feedback: 'Itu besar total potongannya, bukan harga bayar akhirnya.' },
      ],
      fallbackChoices: [formatRupiah(after2 + 10000), formatRupiah(price / 2)],
      hints: [
        `Hitung harga setelah diskon pertama ${d1}% dahulu.`,
        `Setelah diskon ${d1}%: ${formatRupiah(after1)}.`,
        `Potong lagi ${d2}% dari ${formatRupiah(after1)}: ${formatRupiah(after2)}.`,
      ],
      explanation: `Setelah diskon ${d1}% menjadi ${formatRupiah(after1)}, lalu dipotong ${d2}% menjadi ${formatRupiah(after2)}.`,
      isWordProblem: true,
    });
  },

  'w6-c2-t3': (ctx) => {
    const principal = pick(ctx.rng, [1200000, 2400000, 3600000]);
    const rate = pick(ctx.rng, [5, 6, 8, 10]);
    const months = pick(ctx.rng, [4, 6, 8, 9]);
    const interest = (principal * rate * months) / (100 * 12);
    const wrongFullYear = (principal * rate) / 100;
    return makeQuestion(ctx, {
      prompt: `Siti menabung ${formatRupiah(principal)} di bank dengan bunga tunggal ${rate}% per tahun. Berapa rupiah bunga yang diperoleh setelah ${months} bulan?`,
      promptKatex: `$B = ${principal} \\times ${rate}\\% \\times \\frac{${months}}{12}$`,
      correctAnswer: formatRupiah(interest),
      distractors: [
        { value: formatRupiah(wrongFullYear), feedback: `Itu bunga untuk 1 tahun (12 bulan); jangan lupa dikali ${months}/12.` },
        { value: formatRupiah(interest * months), feedback: 'Suku bunga sudah tahunan, jadi waktu bulan harus dibagi 12.' },
        { value: formatRupiah(principal + interest), feedback: 'Soal menanyakan besar bunganya saja, bukan saldo total.' },
      ],
      fallbackChoices: [formatRupiah(interest + 12000), formatRupiah(interest / 2)],
      hints: [
        'Bunga tunggal = Modal × Persen bunga/tahun × (bulan / 12).',
        `Bunga setahun = ${rate}% × ${formatRupiah(principal)} = ${formatRupiah(wrongFullYear)}.`,
        `Untuk ${months} bulan: ${formatRupiah(wrongFullYear)} × (${months}/12) = ${formatRupiah(interest)}.`,
      ],
      explanation: `B = ${formatRupiah(principal)} × ${rate}% × (${months}/12) = ${formatRupiah(interest)}.`,
      isWordProblem: true,
    });
  },
};
