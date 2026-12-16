import { pick, randInt } from '../prng.js';
import {
  formatFraction,
  formatRupiah,
  gcd,
  makeQuestion,
  type TopicGenerator,
} from './types.js';

function formatSignedTerm(coeff: number, variable = ''): string {
  if (coeff === 0) return '';
  const abs = Math.abs(coeff);
  const mag = variable ? (abs === 1 ? variable : `${abs}${variable}`) : `${abs}`;
  return coeff < 0 ? `- ${mag}` : `+ ${mag}`;
}

export const GENERATORS_WORLDS_7_TO_12: Record<string, TopicGenerator> = {
  // ======================== DUNIA 7 ========================
  'w7-c1-t1': (ctx) => {
    const a = randInt(ctx.rng, 2, ctx.difficulty === 1 ? 5 : 8);
    const b = randInt(ctx.rng, 2, 12);
    const x = randInt(ctx.rng, 2, ctx.difficulty === 3 ? 9 : 6);
    const ans = a * x + b;
    return makeQuestion(ctx, {
      prompt: ctx.forceWordProblem
        ? `Tarif dasar ojek daring adalah Rp${b}.000 ditambah Rp${a}.000 per km ($${a}x + ${b}$ dalam ribuan rupiah). Jika penumpang menempuh jarak $x = ${x}$ km, berapa ribu rupiah ongkosnya?`
        : `Jika nilai $x = ${x}$, berapakah nilai bentuk aljabar $${a}x + ${b}$?`,
      promptKatex: `$${a}x + ${b}, \\quad x = ${x}$`,
      correctAnswer: `${ans}`,
      distractors: [
        { value: `${Number(`${a}${x}`) + b}`, feedback: `$${a}x$ berarti $${a} \\times x$, bukan menempelkan angka menjadi ${a}${x}.` },
        { value: `${a + x + b}`, feedback: 'Koefisien harus dikalikan dengan $x$, bukan dijumlahkan.' },
        { value: `${a * (x + b)}`, feedback: 'Kalikan $a$ dengan $x$ terlebih dahulu sebelum menambah konstanta.' },
      ],
      fallbackChoices: [`${ans + 2}`, `${ans - 2}`],
      hints: [
        'Substitusi berarti mengganti huruf $x$ dengan nilai angkanya.',
        `Hitung ${a} × ${x} + ${b}.`,
        `${a * x} + ${b} = ${ans}.`,
      ],
      explanation: `Substitusi x = ${x} menghasilkan ${a}(${x}) + ${b} = ${a * x} + ${b} = ${ans}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w7-c1-t2': (ctx) => {
    const a = randInt(ctx.rng, 4, 9);
    const b = randInt(ctx.rng, 1, a - 1);
    const c = randInt(ctx.rng, 2, 8);
    const coeff = a - b;
    const xTerm = coeff === 1 ? 'x' : `${coeff}x`;
    const ans = `${xTerm} + ${c}`;
    const wrongNoFlip = `${xTerm} - ${c}`;
    const wrongAddX = `${a + b}x + ${c}`;
    const wrongCombine = `${coeff + c}x`;
    return makeQuestion(ctx, {
      prompt: `Sederhanakan bentuk aljabar $${a}x - (${b}x - ${c})$.`,
      promptKatex: `$${a}x - (${b}x - ${c}) = \\text{?}$`,
      correctAnswer: ans,
      distractors: [
        {
          value: wrongNoFlip,
          feedback: 'Tanda minus di luar kurung membalik tanda semua suku di dalam kurung: $-(-c)$ menjadi $+c$.',
        },
        { value: wrongAddX, feedback: 'Perhatikan tanda kurang di depan kurung pada suku $x$.' },
        { value: wrongCombine, feedback: 'Suku bervariabel $x$ dan konstanta tidak bisa digabung menjadi satu suku.' },
      ],
      fallbackChoices: [`${coeff}x + ${c + 1}`, `${a}x - ${c}`],
      hints: [
        'Buka tanda kurung dengan mengalikan $-1$ ke setiap suku di dalam kurung.',
        `Diperoleh ${a}x - ${b}x + ${c}.`,
        `Gabungkan suku sejenis: (${a} - ${b})x + ${c} = ${ans}.`,
      ],
      explanation: `${a}x - (${b}x - ${c}) = ${a}x - ${b}x + ${c} = ${ans}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w7-c1-t3': (ctx) => {
    const k = randInt(ctx.rng, 2, ctx.difficulty === 1 ? 4 : 6);
    const a = randInt(ctx.rng, 2, 5);
    const b = randInt(ctx.rng, 2, 7);
    const ans = `${k * a}x - ${k * b}`;
    const wrongSecond = `${k * a}x - ${b}`;
    const wrongPlus = `${k * a}x + ${k * b}`;
    const wrongAdd = `${k + a}x - ${k + b}`;
    return makeQuestion(ctx, {
      prompt: `Jabarkan bentuk perkalian aljabar $${k}(${a}x - ${b})$.`,
      promptKatex: `$${k}(${a}x - ${b}) = \\text{?}$`,
      correctAnswer: ans,
      distractors: [
        { value: wrongSecond, feedback: `Pengali ${k} harus dikalikan juga ke konstanta -${b}, tidak hanya ke suku depan.` },
        { value: wrongPlus, feedback: 'Bilangan positif dikali negatif hasilnya tetap negatif.' },
        { value: wrongAdd, feedback: 'Gunakan sifat distributif perkalian, bukan penjumlahan.' },
      ],
      fallbackChoices: [`${k * a}x - ${k * b + 2}`, `${a}x - ${k * b}`],
      hints: [
        'Kalikan faktor di luar kurung dengan setiap suku di dalam kurung.',
        `(${k} × ${a}x) - (${k} × ${b}).`,
        `Hasilnya adalah ${ans}.`,
      ],
      explanation: `${k}(${a}x - ${b}) = ${k * a}x - ${k * b}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w7-c2-t1': (ctx) => {
    const a = randInt(ctx.rng, 2, ctx.difficulty === 1 ? 5 : 8);
    const xSol = randInt(ctx.rng, 2, ctx.difficulty === 3 ? 12 : 8);
    const b = randInt(ctx.rng, 3, 15);
    const rhs = a * xSol + b;
    return makeQuestion(ctx, {
      prompt: `Tentukan nilai $x$ yang memenuhi persamaan $${a}x + ${b} = ${rhs}$.`,
      promptKatex: `$${a}x + ${b} = ${rhs}$`,
      correctAnswer: `${xSol}`,
      distractors: [
        { value: `${Math.round((rhs + b) / a)}`, feedback: `Saat memindahkan +${b} ke ruas kanan, tandanya berubah menjadi -${b}.` },
        { value: `${rhs - b}`, feedback: `Kamu sudah mengurangi ${b}, tetapi lupa membagi kedua ruas dengan ${a}.` },
        { value: `${xSol + 1}`, feedback: `Cek dengan substitusi: ${a}(${xSol + 1}) + ${b} ≠ ${rhs}.` },
      ],
      fallbackChoices: [`${xSol + 2}`, `${Math.max(1, xSol - 1)}`],
      hints: [
        `Kurangi kedua ruas dengan ${b} agar suku $x$ berdiri sendiri.`,
        `Diperoleh ${a}x = ${rhs - b}.`,
        `Bagi kedua ruas dengan ${a}: x = ${rhs - b} ÷ ${a} = ${xSol}.`,
      ],
      explanation: `${a}x = ${rhs} - ${b} = ${rhs - b}, sehingga x = ${xSol}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w7-c2-t2': (ctx) => {
    const a = randInt(ctx.rng, 2, 5);
    const bound = randInt(ctx.rng, -5, 4);
    const b = randInt(ctx.rng, 2, 9);
    // -a*x + b < rhs  =>  -a*x < rhs - b  =>  x > bound  where rhs - b = -a * bound
    const rhs = b - a * bound;
    const ans = `x > ${bound}`;
    const wrongNoFlip = `x < ${bound}`;
    const wrongSign = `x > ${-bound}`;
    const wrongLeq = `x >= ${bound}`;
    return makeQuestion(ctx, {
      prompt: `Tentukan penyelesaian pertidaksamaan $-${a}x + ${b} < ${rhs}$.`,
      promptKatex: `$-${a}x + ${b} < ${rhs}$`,
      correctAnswer: ans,
      distractors: [
        {
          value: wrongNoFlip,
          feedback: `Saat membagi kedua ruas dengan bilangan negatif (-${a}), tanda < wajib berbalik menjadi >!`,
        },
        { value: wrongSign, feedback: 'Periksa kembali tanda hasil bagi dengan bilangan negatif.' },
        { value: wrongLeq, feedback: 'Tanda pertidaksamaan awal tidak memakai sama dengan (<).' },
      ],
      fallbackChoices: [`x < ${-bound}`, `x > ${bound + 1}`],
      hints: [
        `Kurangi kedua ruas dengan ${b}: -${a}x < ${rhs - b}.`,
        `Bagi kedua ruas dengan -${a} dan ingat aturan membalik tanda pertidaksamaan.`,
        `Diperoleh ${ans}.`,
      ],
      explanation: `-${a}x < ${rhs - b} dibagi -${a} membalik tanda menjadi ${ans}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w7-c2-t3': (ctx) => {
    const xPrice = randInt(ctx.rng, 4, 9) * 1000;
    const yPrice = randInt(ctx.rng, 2, 6) * 1000;
    const total1 = 2 * xPrice + yPrice;
    const total2 = xPrice + yPrice;
    return makeQuestion(ctx, {
      prompt: `Di kantin sekolah, 2 porsi mi ayam dan 1 gelas es jeruk berharga ${formatRupiah(total1)}, sedangkan 1 porsi mi ayam dan 1 gelas es jeruk berharga ${formatRupiah(total2)}. Berapa harga 1 porsi mi ayam?`,
      promptKatex: `$2x + y = ${total1}, \\quad x + y = ${total2}$`,
      correctAnswer: formatRupiah(xPrice),
      distractors: [
        { value: formatRupiah(yPrice), feedback: `${formatRupiah(yPrice)} adalah harga 1 es jeruk ($y$), bukan mi ayam ($x$).` },
        { value: formatRupiah(total1 - total2 + 1000), feedback: 'Periksa pengurangan kedua persamaan.' },
        { value: formatRupiah(Math.round(total2 / 2)), feedback: 'Harga mi ayam dan es jeruk tidak selalu sama rata.' },
      ],
      fallbackChoices: [formatRupiah(xPrice + 1000), formatRupiah(xPrice - 1000)],
      hints: [
        'Misalkan harga mi ayam = x dan es jeruk = y, lalu eliminasi y.',
        `Kurangkan persamaan pertama dengan kedua: (2x + y) - (x + y) = ${total1} - ${total2}.`,
        `x = ${formatRupiah(xPrice)}.`,
      ],
      explanation: `Eliminasi y menghasilkan x = ${formatRupiah(total1)} - ${formatRupiah(total2)} = ${formatRupiah(xPrice)}.`,
      isWordProblem: true,
    });
  },

  // ======================== DUNIA 8 ========================
  'w8-c1-t1': (ctx) => {
    const angle = randInt(ctx.rng, 35, 135);
    const supp = 180 - angle;
    return makeQuestion(ctx, {
      prompt: `Dua garis sejajar dipotong garis melintang. Jika besar salah satu sudut dalam sepihak adalah ${angle}°, berapakah besar sudut pasangannya?`,
      promptKatex: `$${angle}^\\circ + \\angle x = 180^\\circ$`,
      correctAnswer: `${supp}`,
      distractors: [
        { value: `${angle}`, feedback: 'Sudut dalam sepihak tidak sama besar (kecuali 90°), melainkan berjumlah 180°.' },
        { value: `${360 - angle}`, feedback: 'Jumlah sudut dalam sepihak adalah 180°, bukan 360°.' },
        { value: `${Math.abs(90 - angle)}`, feedback: 'Sudut berpelurus berjumlah 180°, bukan 90°.' },
      ],
      fallbackChoices: [`${supp + 15}`, `${Math.max(10, supp - 15)}`],
      hints: [
        'Dua sudut dalam sepihak pada garis sejajar saling berpelurus.',
        'Jumlah kedua sudut adalah 180°.',
        `180° - ${angle}° = ${supp}°.`,
      ],
      explanation: `Sudut dalam sepihak berjumlah 180°, sehingga pasangannya 180° - ${angle}° = ${supp}°.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w8-c1-t2': (ctx) => {
    const triples: ReadonlyArray<[number, number, number]> = [
      [3, 4, 5],
      [5, 12, 13],
      [8, 15, 17],
      [7, 24, 25],
    ];
    const [ba, bb, bc] = pick(ctx.rng, triples.slice(0, ctx.difficulty === 1 ? 2 : 4));
    const k = ctx.difficulty === 1 ? 1 : randInt(ctx.rng, 1, 3);
    const a = ba * k;
    const b = bb * k;
    const c = bc * k;
    const findLeg = ctx.difficulty === 3;
    if (!findLeg) {
      return makeQuestion(ctx, {
        prompt: `Sebuah tangga bersandar pada dinding setinggi ${b} m dengan kaki tangga berjarak ${a} m dari dinding. Berapa meter panjang tangga tersebut?`,
        promptKatex: `$c = \\sqrt{${a}^2 + ${b}^2}$`,
        correctAnswer: `${c}`,
        distractors: [
          { value: `${a + b}`, feedback: 'Jangan langsung menjumlahkan sisi siku-siku; gunakan $c^2 = a^2 + b^2$.' },
          { value: `${c * c}`, feedback: `Itu nilai $c^2$, jangan lupa menarik akar kuadratnya.` },
          { value: `${c + 1}`, feedback: `Periksa akar kuadrat dari ${a * a + b * b}.` },
        ],
        fallbackChoices: [`${c + 2}`, `${Math.max(2, c - 1)}`],
        hints: [
          'Tangga membentuk sisi miring segitiga siku-siku.',
          `Hitung $c^2 = ${a}^2 + ${b}^2 = ${a * a} + ${b * b} = ${c * c}$.`,
          `Tarik akar kuadrat: $c = \\sqrt{${c * c}} = ${c}$ m.`,
        ],
        explanation: `c = √(${a}² + ${b}²) = √${c * c} = ${c} m.`,
        isWordProblem: true,
      });
    }
    return makeQuestion(ctx, {
      prompt: `Segitiga siku-siku memiliki sisi miring ${c} cm dan salah satu sisi tegaknya ${a} cm. Berapa cm panjang sisi tegak lainnya?`,
      promptKatex: `$b = \\sqrt{${c}^2 - ${a}^2}$`,
      correctAnswer: `${b}`,
      distractors: [
        { value: `${c - a}`, feedback: 'Pythagoras bekerja pada kuadrat panjang sisi, bukan pengurangan langsung.' },
        { value: `${Math.round(Math.sqrt(c * c + a * a))}`, feedback: 'Karena yang dicari sisi tegak (bukan sisi miring), kurangkan $c^2 - a^2$.' },
        { value: `${b * b}`, feedback: 'Jangan lupa menarik akar kuadrat di langkah akhir.' },
      ],
      fallbackChoices: [`${b + 2}`, `${Math.max(2, b - 2)}`],
      hints: [
        'Untuk mencari sisi siku-siku, kurangkan kuadrat sisi miring dengan kuadrat sisi siku-siku lainnya.',
        `$b^2 = ${c}^2 - ${a}^2 = ${c * c} - ${a * a} = ${b * b}$.`,
        `$b = \\sqrt{${b * b}} = ${b}$ cm.`,
      ],
      explanation: `b = √(${c}² - ${a}²) = √${b * b} = ${b} cm.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w8-c1-t3': (ctx) => {
    const poleH = randInt(ctx.rng, 2, 4);
    const poleShadow = randInt(ctx.rng, 2, 5);
    const k = randInt(ctx.rng, 3, 6);
    const towerShadow = poleShadow * k;
    const towerH = poleH * k;
    return makeQuestion(ctx, {
      prompt: `Tongkat setinggi ${poleH} m memiliki panjang bayangan ${poleShadow} m. Pada saat sama, bayangan menara masjid panjangnya ${towerShadow} m. Berapa meter tinggi menara?`,
      promptKatex: `$\\frac{t}{${towerShadow}} = \\frac{${poleH}}{${poleShadow}}$`,
      correctAnswer: `${towerH}`,
      distractors: [
        { value: `${poleH + (towerShadow - poleShadow)}`, feedback: 'Kesebangunan menggunakan perkalian skala (rasio), bukan selisih panjang.' },
        { value: `${Math.round((poleShadow * towerShadow) / poleH)}`, feedback: 'Periksa posisi tinggi dan bayangan pada perbandingan.' },
        { value: `${towerH + poleH}`, feedback: `Faktor skalanya adalah ${towerShadow} ÷ ${poleShadow} = ${k}.` },
      ],
      fallbackChoices: [`${towerH + 2}`, `${Math.max(2, towerH - 2)}`],
      hints: [
        'Segitiga bayangan tongkat dan menara sebangun sehingga perbandingan tinggi dan bayangannya sama.',
        `Cari faktor skala: ${towerShadow} ÷ ${poleShadow} = ${k}.`,
        `Tinggi menara = ${k} × ${poleH} = ${towerH} m.`,
      ],
      explanation: `t = (${poleH} / ${poleShadow}) × ${towerShadow} = ${towerH} m.`,
      isWordProblem: true,
    });
  },

  'w8-c2-t1': (ctx) => {
    const p = randInt(ctx.rng, 4, 10);
    const l = randInt(ctx.rng, 3, 7);
    const t = randInt(ctx.rng, 2, 6);
    if (ctx.difficulty <= 2) {
      const vol = p * l * t;
      return makeQuestion(ctx, {
        prompt: `Akuarium berbentuk balok berukuran panjang ${p} dm, lebar ${l} dm, dan tinggi ${t} dm. Berapa liter volume penuh akuarium tersebut?`,
        promptKatex: `$V = ${p} \\times ${l} \\times ${t}$`,
        correctAnswer: `${vol}`,
        distractors: [
          { value: `${2 * (p * l + p * t + l * t)}`, feedback: 'Itu rumus luas permukaan balok, sedangkan soal menanyakan volume (isi).' },
          { value: `${p + l + t}`, feedback: 'Volume adalah hasil kali panjang, lebar, dan tinggi.' },
          { value: `${p * l}`, feedback: 'Kamu baru menghitung luas alasnya, belum dikalikan tinggi.' },
        ],
        fallbackChoices: [`${vol + 12}`, `${Math.max(6, vol - 10)}`],
        hints: [
          '1 dm³ sama dengan 1 liter.',
          `Volume balok = panjang × lebar × tinggi.`,
          `V = ${p} × ${l} × ${t} = ${vol} liter.`,
        ],
        explanation: `V = ${p} × ${l} × ${t} = ${vol} dm³ = ${vol} liter.`,
        isWordProblem: true,
      });
    }
    const surf = 2 * (p * l + p * t + l * t);
    return makeQuestion(ctx, {
      prompt: `Sebuah kotak kado berbentuk balok berukuran ${p} cm × ${l} cm × ${t} cm akan dibungkus kertas kado. Berapa cm² luas permukaannya?`,
      promptKatex: `$LP = 2(${p}\\cdot${l} + ${p}\\cdot${t} + ${l}\\cdot${t})$`,
      correctAnswer: `${surf}`,
      distractors: [
        { value: `${p * l + p * t + l * t}`, feedback: 'Balok punya 6 sisi (masing-masing berpasangan), jangan lupa mengalikan dengan 2.' },
        { value: `${p * l * t}`, feedback: 'Itu rumus volume balok, bukan luas permukaan.' },
        { value: `${surf + 2 * p}`, feedback: 'Periksa kembali penjumlahan ketiga pasang luas sisi.' },
      ],
      fallbackChoices: [`${surf + 10}`, `${Math.max(12, surf - 8)}`],
      hints: [
        'Hitung luas tiga pasang sisi: depan-belakang, kiri-kanan, dan atas-bawah.',
        `${p * l} + ${p * t} + ${l * t} = ${p * l + p * t + l * t}.`,
        `Kalikan 2: 2 × ${p * l + p * t + l * t} = ${surf} cm².`,
      ],
      explanation: `LP = 2(${p * l} + ${p * t} + ${l * t}) = ${surf} cm².`,
      isWordProblem: true,
    });
  },

  'w8-c2-t2': (ctx) => {
    const rDiv7 = pick(ctx.rng, [1, 2]);
    const r = rDiv7 * 7;
    const hBase = randInt(ctx.rng, 2, 5);
    const h = hBase * 3; // divisible by 3 for clean cone volume
    const cylVol = 22 * rDiv7 * r * h;
    if (ctx.difficulty === 1) {
      return makeQuestion(ctx, {
        prompt: `Sebuah kaleng susu berbentuk tabung memiliki jari-jari ${r} cm dan tinggi ${h} cm ($\\pi = 22/7$). Berapa cm³ volumenya?`,
        promptKatex: `$V = \\frac{22}{7} \\times ${r}^2 \\times ${h}$`,
        correctAnswer: `${cylVol}`,
        distractors: [
          { value: `${2 * 22 * rDiv7 * h}`, feedback: 'Itu luas selimut tabung ($2\\pi r t$), bukan volume ($\\pi r^2 t$).' },
          { value: `${Math.round(cylVol / 3)}`, feedback: 'Membagi 3 hanya berlaku untuk kerucut, bukan tabung.' },
          { value: `${22 * rDiv7 * r}`, feedback: 'Jangan lupa mengalikan luas alas dengan tingginya.' },
        ],
        fallbackChoices: [`${cylVol + 154}`, `${Math.max(100, cylVol - 154)}`],
        hints: [
          'Volume tabung = luas alas lingkaran × tinggi = π × r × r × t.',
          `Luas alas = 22 × ${rDiv7} × ${r} = ${22 * rDiv7 * r} cm².`,
          `Volume = ${22 * rDiv7 * r} × ${h} = ${cylVol} cm³.`,
        ],
        explanation: `V = (22/7) × ${r}² × ${h} = ${cylVol} cm³.`,
        isWordProblem: true,
      });
    }
    const coneVol = 22 * rDiv7 * r * hBase; // 1/3 * cylVol
    return makeQuestion(ctx, {
      prompt: `Tumpeng nasi kuning berbentuk kerucut memiliki jari-jari alas ${r} cm dan tinggi ${h} cm ($\\pi = 22/7$). Berapa cm³ volumenya?`,
      promptKatex: `$V = \\frac{1}{3} \\times \\frac{22}{7} \\times ${r}^2 \\times ${h}$`,
      correctAnswer: `${coneVol}`,
      distractors: [
        { value: `${cylVol}`, feedback: 'Jangan lupa faktor $1/3$ pada rumus volume kerucut!' },
        { value: `${2 * 22 * rDiv7 * hBase}`, feedback: 'Rumus kerucut memakai $r^2$, bukan $2r$.' },
        { value: `${coneVol * 2}`, feedback: 'Volume kerucut adalah sepertiga volume tabung, bukan setengahnya.' },
      ],
      fallbackChoices: [`${coneVol + 154}`, `${Math.max(50, coneVol - 154)}`],
      hints: [
        'Volume kerucut = 1/3 × π × r² × t.',
        `Hitung luas alas: (22/7) × ${r}² = ${22 * rDiv7 * r}.`,
        `Kalikan 1/3 × ${h} = ${hBase}: ${22 * rDiv7 * r} × ${hBase} = ${coneVol} cm³.`,
      ],
      explanation: `V = 1/3 × (22/7) × ${r}² × ${h} = ${coneVol} cm³.`,
      isWordProblem: true,
    });
  },

  'w8-c2-t3': (ctx) => {
    const x = randInt(ctx.rng, -6, 7);
    const y = randInt(ctx.rng, -6, 7);
    if (ctx.difficulty === 1) {
      const dx = randInt(ctx.rng, -4, 6) || 2;
      const dy = randInt(ctx.rng, -4, 6) || -3;
      const ans = `(${x + dx}, ${y + dy})`;
      return makeQuestion(ctx, {
        prompt: `Titik $A(${x}, ${y})$ ditranslasikan oleh $T(${dx}, ${dy})$. Tentukan koordinat bayangan $A'$.`,
        promptKatex: `$A(${x}, ${y}) \\xrightarrow{T(${dx}, ${dy})} A'$`,
        correctAnswer: ans,
        distractors: [
          { value: `(${x - dx}, ${y - dy})`, feedback: 'Translasi menjumlahkan komponen geser, bukan mengurangkannya.' },
          { value: `(${x + dy}, ${y + dx})`, feedback: 'Komponen pertama digeser ke x dan komponen kedua ke y.' },
          { value: `(${y + dy}, ${x + dx})`, feedback: 'Urutan koordinat tetap (x, y).' },
        ],
        fallbackChoices: [`(${x + dx + 1}, ${y + dy})`, `(${x + dx}, ${y + dy - 1})`],
        hints: [
          'Translasi T(a, b) memetakan (x, y) ke (x + a, y + b).',
          `x' = ${x} + (${dx}) = ${x + dx} dan y' = ${y} + (${dy}) = ${y + dy}.`,
          `Bayangannya adalah ${ans}.`,
        ],
        explanation: `A' = (${x} + ${dx}, ${y} + ${dy}) = ${ans}.`,
        isWordProblem: ctx.forceWordProblem,
      });
    }
    const reflectX = ctx.difficulty === 2;
    const ans = reflectX ? `(${x}, ${-y})` : `(${-x}, ${y})`;
    const axis = reflectX ? 'sumbu-x' : 'sumbu-y';
    return makeQuestion(ctx, {
      prompt: `Titik $P(${x}, ${y})$ dicerminkan terhadap ${axis}. Di manakah koordinat bayangan $P'$?`,
      correctAnswer: ans,
      distractors: [
        {
          value: reflectX ? `(${-x}, ${y})` : `(${x}, ${-y})`,
          feedback: `Pencerminan terhadap ${axis} membalik tanda ${reflectX ? 'koordinat y' : 'koordinat x'}, bukan sebaliknya.`,
        },
        { value: `(${-x}, ${-y})`, feedback: 'Membalik kedua tanda adalah pencerminan terhadap titik asal (0, 0).' },
        { value: `(${y}, ${x})`, feedback: 'Menukar (x, y) menjadi (y, x) adalah pencerminan terhadap garis y = x.' },
      ],
      fallbackChoices: [`(${x + 1}, ${-y})`, `(${-x}, ${y + 1})`],
      hints: [
        reflectX
          ? 'Pencerminan terhadap sumbu-x mempertahankan x dan membalik tanda y.'
          : 'Pencerminan terhadap sumbu-y membalik tanda x dan mempertahankan y.',
        `Ganti tanda pada komponen ${reflectX ? 'y' : 'x'}.`,
        `Bayangannya adalah ${ans}.`,
      ],
      explanation: `Refleksi terhadap ${axis} menghasilkan ${ans}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  // ======================== DUNIA 9 ========================
  'w9-c1-t1': (ctx) => {
    const total = pick(ctx.rng, [120, 180, 240, 360]);
    const deg = pick(ctx.rng, [60, 90, 120, 150]);
    const ans = (deg * total) / 360;
    return makeQuestion(ctx, {
      prompt: `Dari ${total} siswa yang disurvei kegiatan ekstrakurikulernya, sektor Pramuka pada diagram lingkaran memiliki sudut pusat ${deg}°. Berapa banyak siswa yang memilih Pramuka?`,
      promptKatex: `$\\frac{${deg}^\\circ}{360^\\circ} \\times ${total} = \\text{?}$`,
      correctAnswer: `${ans}`,
      distractors: [
        { value: `${Math.round((deg * total) / 100)}`, feedback: 'Sudut diagram lingkaran dibandingkan dengan 360°, bukan 100%!' },
        { value: `${deg}`, feedback: `${deg}° adalah besar sudutnya, kalikan bagiannya dengan total ${total} siswa.` },
        { value: `${Math.round((deg * total) / 180)}`, feedback: 'Satu lingkaran penuh adalah 360°, bukan 180°.' },
      ],
      fallbackChoices: [`${ans + 10}`, `${Math.max(5, ans - 10)}`],
      hints: [
        'Bandingkan sudut sektor terhadap satu putaran penuh 360°.',
        `Porsi Pramuka = ${deg} / 360.`,
        `Jumlah siswa = (${deg} / 360) × ${total} = ${ans} siswa.`,
      ],
      explanation: `(${deg}° / 360°) × ${total} = ${ans} siswa.`,
      isWordProblem: true,
    });
  },

  'w9-c1-t2': (ctx) => {
    const base = randInt(ctx.rng, 5, 8);
    // Unsorted list of 5 numbers with guaranteed distinct mean and median
    const vals = [base - 2, base + 4, base - 1, base + 4, base + 5]; // sorted: b-2, b-1, b+4, b+4, b+5 -> sum = 5b + 10 -> mean = b + 2, median = b + 4, mode = b + 4
    const mean = base + 2;
    const median = base + 4;
    const askMean = ctx.difficulty !== 2;
    const ans = askMean ? mean : median;
    return makeQuestion(ctx, {
      prompt: `Nilai kuis 5 siswa adalah ${vals.join(', ')}. Tentukan ${askMean ? 'rata-rata (mean)' : 'median'} data tersebut.`,
      correctAnswer: `${ans}`,
      distractors: [
        {
          value: `${askMean ? median : vals[2]}`,
          feedback: askMean
            ? 'Itu median/modus; rata-rata diperoleh dari jumlah semua nilai dibagi banyaknya data.'
            : 'Untuk mencari median, urutkan data dari terkecil ke terbesar terlebih dahulu sebelum mengambil nilai tengah!',
        },
        { value: `${ans + 1}`, feedback: 'Periksa kembali penjumlahan dan pengurutannya.' },
        { value: `${Math.max(1, ans - 1)}`, feedback: 'Periksa kembali perhitunganmu.' },
      ],
      fallbackChoices: [`${base}`, `${base + 5}`],
      hints: [
        askMean
          ? 'Jumlahkan seluruh 5 nilai, lalu bagi dengan 5.'
          : 'Urutkan kelima data dari yang paling kecil ke paling besar.',
        askMean
          ? `Jumlah = ${vals.reduce((s, v) => s + v, 0)}.`
          : `Data terurut: ${[...vals].sort((a, b) => a - b).join(', ')}.`,
        askMean ? `Mean = ${vals.reduce((s, v) => s + v, 0)} ÷ 5 = ${mean}.` : `Nilai tengah (urutan ke-3) adalah ${median}.`,
      ],
      explanation: askMean
        ? `Jumlah semua nilai adalah ${vals.reduce((s, v) => s + v, 0)}, dibagi 5 menjadi ${mean}.`
        : `Setelah diurutkan menjadi ${[...vals].sort((a, b) => a - b).join(', ')}, nilai tengahnya adalah ${median}.`,
      isWordProblem: true,
    });
  },

  'w9-c1-t3': (ctx) => {
    const m = randInt(ctx.rng, 5, 10);
    const d = randInt(ctx.rng, 1, 3);
    const data = [m - 2 * d, m - d, m, m + d, m + 2 * d];
    const variance = 2 * d * d; // ((-2d)^2 + (-d)^2 + 0 + d^2 + (2d)^2) / 5 = 10d^2 / 5 = 2d^2
    const range = 4 * d;
    return makeQuestion(ctx, {
      prompt: `Hitung varians populasi ($s^2$) dari data berikut: ${data.join(', ')}.`,
      promptKatex: `$s^2 = \\frac{\\sum (x_i - \\bar{x})^2}{n}$`,
      correctAnswer: `${variance}`,
      distractors: [
        { value: `${range}`, feedback: `${range} adalah jangkauan ($x_{\\max} - x_{\\min}$), bukan varians.` },
        { value: `${m}`, feedback: `${m} adalah rata-ratanya ($\\bar{x}$), lanjutkan menghitung rata-rata kuadrat simpangannya.` },
        { value: `${variance * 5}`, feedback: 'Jangan lupa membagi jumlah kuadrat selisih dengan banyaknya data (5).' },
      ],
      fallbackChoices: [`${variance + 2}`, `${variance + 4}`],
      hints: [
        'Cari rata-rata (mean) terlebih dahulu.',
        `Mean = ${m}. Hitung kuadrat selisih tiap data terhadap ${m}: ${4 * d * d}, ${d * d}, 0, ${d * d}, ${4 * d * d}.`,
        `Varians = (${10 * d * d}) ÷ 5 = ${variance}.`,
      ],
      explanation: `Dengan mean ${m}, jumlah kuadrat simpangan adalah ${10 * d * d}, dibagi 5 menghasilkan varians ${variance}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w9-c2-t1': (ctx) => {
    const mains = randInt(ctx.rng, 3, 6);
    const drinks = randInt(ctx.rng, 2, 5);
    const desserts = ctx.difficulty === 1 ? 1 : randInt(ctx.rng, 2, 4);
    const ans = mains * drinks * desserts;
    const sumWrong = mains + drinks + (ctx.difficulty === 1 ? 0 : desserts);
    return makeQuestion(ctx, {
      prompt:
        ctx.difficulty === 1
          ? `Warung makan menyediakan ${mains} pilihan lauk dan ${drinks} pilihan minuman. Berapa banyak pasangan 1 lauk dan 1 minuman yang dapat dipilih?`
          : `Warung makan menyediakan ${mains} lauk, ${drinks} minuman, dan ${desserts} pencuci mulut. Berapa banyak paket berisi 1 lauk, 1 minuman, dan 1 pencuci mulut?`,
      correctAnswer: `${ans}`,
      distractors: [
        { value: `${sumWrong}`, feedback: 'Karena dipilih bersamaan (DAN), gunakan aturan perkalian, bukan penjumlahan.' },
        { value: `${ans + mains}`, feedback: 'Periksa kembali perkalian banyak pilihannya.' },
        { value: `${Math.max(2, ans - drinks)}`, feedback: 'Kalikan seluruh banyaknya pilihan di setiap tahap.' },
      ],
      fallbackChoices: [`${ans + 2}`, `${ans * 2}`],
      hints: [
        'Gunakan aturan perkalian karena setiap kategori dipilih satu per satu.',
        ctx.difficulty === 1 ? `Kalikan ${mains} × ${drinks}.` : `Kalikan ${mains} × ${drinks} × ${desserts}.`,
        `Total kombinasi paket = ${ans}.`,
      ],
      explanation: `Dengan aturan perkalian, banyaknya pilihan adalah ${ans}.`,
      isWordProblem: true,
    });
  },

  'w9-c2-t2': (ctx) => {
    const n = randInt(ctx.rng, 5, ctx.difficulty === 1 ? 6 : 8);
    const perm = n * (n - 1);
    const comb = perm / 2;
    const isComb = ctx.difficulty >= 2;
    if (isComb) {
      return makeQuestion(ctx, {
        prompt: `Dari ${n} calon pengurus OSIS, akan dipilih 2 orang sebagai tim kebersihan (tanpa jabatan berbeda). Ada berapa cara memilih tim tersebut?`,
        promptKatex: `$C(${n}, 2) = \\frac{${n}!}{2!(${n}-2)!}$`,
        correctAnswer: `${comb}`,
        distractors: [
          { value: `${perm}`, feedback: `${perm} adalah Permutasi (urutan penting); karena tanpa jabatan berbeda, bagi 2 dengan Kombinasi.` },
          { value: `${n * 2}`, feedback: 'Gunakan rumus kombinasi C(n, 2) = n(n - 1) / 2.' },
          { value: `${comb + n}`, feedback: 'Periksa kembali hasil pembagian faktorialnya.' },
        ],
        fallbackChoices: [`${comb + 3}`, `${Math.max(3, comb - 2)}`],
        hints: [
          'Karena urutan anggota tim tidak dibedakan, gunakan Kombinasi.',
          `C(${n}, 2) = (${n} × ${n - 1}) ÷ 2.`,
          `(${perm}) ÷ 2 = ${comb} cara.`,
        ],
        explanation: `C(${n}, 2) = (${n} × ${n - 1}) / 2 = ${comb} cara.`,
        isWordProblem: true,
      });
    }
    return makeQuestion(ctx, {
      prompt: `Dari ${n} kandidat, akan dipilih 1 Ketua dan 1 Wakil Ketua kelas. Ada berapa susunan yang mungkin?`,
      promptKatex: `$P(${n}, 2) = \\frac{${n}!}{(${n}-2)!}$`,
      correctAnswer: `${perm}`,
      distractors: [
        { value: `${comb}`, feedback: 'Jabatan Ketua dan Wakil membedakan urutan, jadi gunakan Permutasi, bukan Kombinasi.' },
        { value: `${n + (n - 1)}`, feedback: 'Kalikan pilihan posisi Ketua dan Wakil, bukan dijumlahkan.' },
        { value: `${n * n}`, feedback: 'Orang yang sudah menjadi Ketua tidak boleh merangkap sebagai Wakil.' },
      ],
      fallbackChoices: [`${perm + 4}`, `${Math.max(4, perm - 4)}`],
      hints: [
        'Urutan jabatan Ketua dan Wakil berbeda, sehingga gunakan Permutasi.',
        `Ada ${n} pilihan Ketua dan ${n - 1} pilihan Wakil.`,
        `${n} × ${n - 1} = ${perm} susunan.`,
      ],
      explanation: `P(${n}, 2) = ${n} × ${n - 1} = ${perm}.`,
      isWordProblem: true,
    });
  },

  'w9-c2-t3': (ctx) => {
    const red = randInt(ctx.rng, 2, 5);
    const blue = randInt(ctx.rng, 2, 6);
    const green = randInt(ctx.rng, 1, 4);
    const total = red + blue + green;
    const askComplement = ctx.difficulty === 3;
    const fav = askComplement ? total - red : red;
    const ans = formatFraction(fav, total);
    return makeQuestion(ctx, {
      prompt: askComplement
        ? `Sebuah kantong berisi ${red} kelereng merah, ${blue} biru, dan ${green} hijau. Jika diambil 1 kelereng acak, berapa peluang terambil BUKAN warna merah?`
        : `Sebuah kantong berisi ${red} kelereng merah, ${blue} biru, dan ${green} hijau. Jika diambil 1 kelereng acak, berapa peluang terambil warna merah?`,
      correctAnswer: ans,
      distractors: [
        {
          value: formatFraction(askComplement ? red : total - red, total),
          feedback: askComplement
            ? 'Yang ditanyakan peluang BUKAN merah (komplemen = 1 - P(merah)).'
            : 'Itu peluang BUKAN merah, bukan peluang merah.',
        },
        { value: `${fav}/${blue + green}`, feedback: 'Penyebut peluang harus jumlah seluruh kelereng di kantong.' },
        { value: `${fav}`, feedback: 'Peluang selalu berupa perbandingan terhadap total ruang sampel (bernilai 0 sampai 1).' },
      ],
      fallbackChoices: ['1/2', '1/3', '3/4'],
      hints: [
        `Hitung total ruang sampel: ${red} + ${blue} + ${green} = ${total}.`,
        askComplement ? `Banyak kejadian bukan merah = ${total} - ${red} = ${fav}.` : `Banyak kejadian merah = ${red}.`,
        `Peluang = ${fav}/${total}${ans !== `${fav}/${total}` ? ` = ${ans}` : ''}.`,
      ],
      explanation: `Total kelereng ${total}, kejadian diinginkan ${fav}, sehingga peluangnya ${ans}.`,
      isWordProblem: true,
    });
  },

  // ======================== DUNIA 10 ========================
  'w10-c1-t1': (ctx) => {
    const m = randInt(ctx.rng, 2, 4);
    const c = randInt(ctx.rng, 1, 6);
    const k = randInt(ctx.rng, 1, 5);
    const x0 = randInt(ctx.rng, 2, 7);
    const gx = x0 + k;
    const fgx = m * gx + c;
    const wrongOrder = m * x0 + c + k;
    return makeQuestion(ctx, {
      prompt: `Diketahui $f(x) = ${m}x + ${c}$ dan $g(x) = x + ${k}$. Hitung nilai $(f \\circ g)(${x0})$.`,
      promptKatex: `$(f \\circ g)(${x0}) = f(g(${x0}))$`,
      correctAnswer: `${fgx}`,
      distractors: [
        {
          value: `${wrongOrder === fgx ? fgx + 2 : wrongOrder}`,
          feedback: '$(f \\circ g)(x)$ artinya $f(g(x))$—hitung $g(x)$ dahulu baru masukkan ke $f$, bukan $g(f(x))$!',
        },
        { value: `${gx}`, feedback: `Itu baru nilai $g(${x0})$, lanjutkan memasukkan ke fungsi $f$.` },
        { value: `${fgx + m}`, feedback: 'Periksa kembali substitusi ke fungsi $f$.' },
      ],
      fallbackChoices: [`${fgx - 2}`, `${fgx + 4}`],
      hints: [
        '$(f \\circ g)(x)$ berarti $f(g(x))$.',
        `Hitung fungsi dalam dahulu: $g(${x0}) = ${x0} + ${k} = ${gx}$.`,
        `Masukkan ke $f$: $f(${gx}) = ${m}(${gx}) + ${c} = ${fgx}$.`,
      ],
      explanation: `g(${x0}) = ${gx}, lalu f(${gx}) = ${m}(${gx}) + ${c} = ${fgx}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w10-c1-t2': (ctx) => {
    const x1 = randInt(ctx.rng, 1, 4);
    const dx = randInt(ctx.rng, 2, 5);
    const m = ctx.forceWordProblem
      ? randInt(ctx.rng, 1, 5)
      : randInt(ctx.rng, -3, 4) || 2;
    const y1 = randInt(ctx.rng, 1, 6);
    const x2 = x1 + dx;
    const y2 = y1 + m * dx;
    return makeQuestion(ctx, {
      prompt: ctx.forceWordProblem
        ? `Dalam grafik jarak-waktu perjalanan kereta, posisi kereta pada jam ke-${x1} adalah ${y1} km dan pada jam ke-${x2} adalah ${y2} km. Berapa gradien ($m$, kecepatan dalam km/jam) garis lurus grafik tersebut?`
        : `Tentukan gradien ($m$) garis lurus yang melalui titik $(${x1}, ${y1})$ dan $(${x2}, ${y2})$.`,
      promptKatex: `$m = \\frac{y_2 - y_1}{x_2 - x_1}$`,
      correctAnswer: `${m}`,
      distractors: [
        { value: `${-m}`, feedback: 'Perhatikan tanda pengurangan $y_2 - y_1$ dan $x_2 - x_1$ secara konsisten.' },
        { value: formatFraction(dx, m * dx), feedback: 'Rumus gradien adalah $\\Delta y / \\Delta x$, bukan terbalik $\\Delta x / \\Delta y$!' },
        { value: `${m * dx}`, feedback: 'Jangan lupa membagi perubahan y dengan perubahan x.' },
      ],
      fallbackChoices: [`${m + 1}`, `${m - 2}`],
      hints: [
        'Gunakan rumus gradien $m = (y_2 - y_1) / (x_2 - x_1)$.',
        `Hitung $\\Delta y = ${y2} - ${y1} = ${y2 - y1}$ dan $\\Delta x = ${x2} - ${x1} = ${dx}$.`,
        `$m = ${y2 - y1} / ${dx} = ${m}.`,
      ],
      explanation: `m = (${y2} - ${y1}) / (${x2} - ${x1}) = ${y2 - y1} / ${dx} = ${m}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w10-c1-t3': (ctx) => {
    const h = randInt(ctx.rng, 1, 5);
    const k = randInt(ctx.rng, -6, 4);
    // f(x) = (x - h)^2 + k = x^2 - 2h x + (h^2 + k)
    const b = -2 * h;
    const c = h * h + k;
    const askVertexY = ctx.difficulty >= 2;
    const ans = askVertexY ? `${k}` : `${h}`;
    return makeQuestion(ctx, {
      prompt: askVertexY
        ? `Tentukan nilai minimum (ordinat titik puncak $y_p$) fungsi kuadrat $f(x) = x^2 ${formatSignedTerm(b, 'x')} ${formatSignedTerm(c)}$.`
        : `Tentukan sumbu simetri ($x_p$) grafik parabola $f(x) = x^2 ${formatSignedTerm(b, 'x')} ${formatSignedTerm(c)}$.`,
      promptKatex: `$f(x) = x^2 ${formatSignedTerm(b, 'x')} ${formatSignedTerm(c)}$`,
      correctAnswer: ans,
      distractors: [
        {
          value: askVertexY ? `${h}` : `${-h}`,
          feedback: askVertexY
            ? `${h} adalah sumbu simetrinya ($x_p$); substitusikan ke $f(x)$ untuk mendapat $y_p$.`
            : 'Perhatikan tanda minus pada rumus $x_p = -b / (2a)$.',
        },
        { value: `${c}`, feedback: `${c} adalah titik potong sumbu-y (saat $x = 0$), bukan titik puncak.` },
        { value: `${b}`, feedback: 'Jangan lupa membagi $-b$ dengan $2a$.' },
      ],
      fallbackChoices: [`${k + 2}`, `${h + 3}`],
      hints: [
        'Sumbu simetri parabola $ax^2 + bx + c$ adalah $x_p = -b / (2a)$.',
        `Diperoleh $x_p = -(${b}) / 2 = ${h}$.`,
        askVertexY ? `Substitusi $x = ${h}$ ke $f(x)$ menghasilkan $y_p = ${k}$.` : `Jadi sumbu simetrinya $x_p = ${h}$.`,
      ],
      explanation: `Sumbu simetri x_p = ${h}, dan f(${h}) = ${k}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w10-c2-t1': (ctx) => {
    const base = pick(ctx.rng, [2, 3, 5]);
    const shift = randInt(ctx.rng, 1, 4);
    const xSol = randInt(ctx.rng, 2, 5);
    const rhsExp = xSol + shift;
    const rhsVal = base ** rhsExp;
    return makeQuestion(ctx, {
      prompt: `Tentukan nilai $x$ yang memenuhi persamaan eksponen $${base}^{x + ${shift}} = ${rhsVal}$.`,
      promptKatex: `$${base}^{x + ${shift}} = ${rhsVal}$`,
      correctAnswer: `${xSol}`,
      distractors: [
        { value: `${rhsExp}`, feedback: `${rhsExp} adalah nilai $(x + ${shift})$, kurangkan ${shift} untuk mendapat $x$.` },
        { value: `${rhsExp + shift}`, feedback: `Pindahkan +${shift} menjadi -${shift}, bukan ditambah lagi.` },
        { value: `${Math.max(1, Math.round(rhsVal / base) - shift)}`, feedback: 'Gunakan sifat pangkat, bukan membagi bilangan pokoknya.' },
      ],
      fallbackChoices: [`${xSol + 1}`, `${Math.max(1, xSol - 1)}`],
      hints: [
        `Ubah ${rhsVal} menjadi bilangan berpangkat dengan basis ${base}.`,
        `${rhsVal} = ${base}^${rhsExp}, sehingga $x + ${shift} = ${rhsExp}$.`,
        `x = ${rhsExp} - ${shift} = ${xSol}.`,
      ],
      explanation: `${base}^(x + ${shift}) = ${base}^${rhsExp} => x = ${xSol}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w10-c2-t2': (ctx) => {
    const base = pick(ctx.rng, [2, 3, 5]);
    const exp = randInt(ctx.rng, 2, 4);
    const target = base ** exp;
    const mult = randInt(ctx.rng, 2, 4);
    const arg1 = target * mult;
    const arg2 = mult;
    // ^base log(arg1) - ^base log(arg2) = ^base log(target) = exp
    return makeQuestion(ctx, {
      prompt: `Hitung nilai dari $^${base}\\log ${arg1} - {}^${base}\\log ${arg2}$.`,
      promptKatex: `$^${base}\\log ${arg1} - {}^${base}\\log ${arg2}$`,
      correctAnswer: `${exp}`,
      distractors: [
        { value: `${target}`, feedback: `${target} adalah hasil bagi ${arg1} ÷ ${arg2}; hitung $^${base}\\log ${target}$.` },
        { value: `${exp + 1}`, feedback: `Cek kembali ${base}^pangkat = ${target}.` },
        { value: `${Math.max(1, exp - 1)}`, feedback: 'Gunakan sifat pengurangan logaritma menjadi pembagian.' },
      ],
      fallbackChoices: [`${exp + 2}`, `${base}`],
      hints: [
        'Pengurangan dua logaritma berpokok sama menjadi logaritma hasil bagi.',
        `$^${base}\\log(${arg1} / ${arg2}) = {}^${base}\\log ${target}$.`,
        `Karena $${base}^${exp} = ${target}$, nilainya adalah ${exp}.`,
      ],
      explanation: `^${base}log(${arg1}/${arg2}) = ^${base}log(${target}) = ${exp}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w10-c2-t3': (ctx) => {
    const a1 = randInt(ctx.rng, 6, 15);
    const diff = randInt(ctx.rng, 2, 6);
    const n = randInt(ctx.rng, 5, 10);
    const un = a1 + (n - 1) * diff;
    const wrongN = a1 + n * diff;
    return makeQuestion(ctx, {
      prompt: `Kursi di gedung pertunjukan disusun ${a1} kursi pada baris pertama, dan setiap baris di belakangnya selalu bertambah ${diff} kursi. Berapa kursi pada baris ke-${n}?`,
      promptKatex: `$U_${n} = ${a1} + (${n} - 1)\\cdot ${diff}$`,
      correctAnswer: `${un}`,
      distractors: [
        { value: `${wrongN}`, feedback: 'Rumus suku ke-$n$ memakai $(n - 1)b$, bukan $nb$!' },
        { value: `${a1 + (n - 2) * diff}`, feedback: 'Periksa kembali nilai $(n - 1)$.' },
        { value: `${a1 * n}`, feedback: 'Ini barisan aritmetika (selisih tetap), bukan perkalian langsung.' },
      ],
      fallbackChoices: [`${un + diff}`, `${un - 2}`],
      hints: [
        'Gunakan rumus suku ke-n barisan aritmetika: U_n = a + (n - 1)b.',
        `Substitusi a = ${a1}, b = ${diff}, n = ${n}.`,
        `U_${n} = ${a1} + ${n - 1} × ${diff} = ${un} kursi.`,
      ],
      explanation: `U_${n} = ${a1} + (${n} - 1)(${diff}) = ${un}.`,
      isWordProblem: true,
    });
  },

  // ======================== DUNIA 11 ========================
  'w11-c1-t1': (ctx) => {
    const triples: ReadonlyArray<[number, number, number]> = [
      [3, 4, 5],
      [5, 12, 13],
      [8, 15, 17],
    ];
    const [opp, adj, hyp] = pick(ctx.rng, triples);
    const askMode = ctx.difficulty === 1 ? 'sin' : ctx.difficulty === 2 ? 'cos' : 'tan';
    const ans =
      askMode === 'sin'
        ? formatFraction(opp, hyp)
        : askMode === 'cos'
          ? formatFraction(adj, hyp)
          : formatFraction(opp, adj);
    return makeQuestion(ctx, {
      prompt: `Pada segitiga siku-siku dengan sudut lancip $\\theta$, panjang sisi di depan $\\theta$ adalah ${opp} cm, sisi sampingnya ${adj} cm, dan sisi miringnya ${hyp} cm. Berapa nilai $\\${askMode}\\theta$?`,
      promptKatex: `$\\${askMode}\\theta = \\text{?}$`,
      correctAnswer: ans,
      distractors: [
        {
          value: askMode === 'sin' ? formatFraction(adj, hyp) : formatFraction(opp, hyp),
          feedback: 'Ingat Sin = Depan/Miring, Cos = Samping/Miring, Tan = Depan/Samping.',
        },
        {
          value: askMode === 'tan' ? formatFraction(adj, opp) : formatFraction(hyp, opp),
          feedback: 'Perbandingan pembilang dan penyebutnya terbalik.',
        },
        {
          value: askMode === 'cos' ? formatFraction(opp, adj) : formatFraction(adj, opp),
          feedback: 'Pastikan sisi miring dipakai untuk sin dan cos.',
        },
      ],
      fallbackChoices: ['1/2', '3/4', '4/5', '5/12'],
      hints: [
        'Ingat singkatan SinDeMi, CosSaMi, TanDeSa.',
        `Depan = ${opp}, Samping = ${adj}, Miring = ${hyp}.`,
        `Jadi $\\${askMode}\\theta = ${ans}$.`,
      ],
      explanation: `Berdasarkan definisi perbandingan trigonometri, nilai yang tepat adalah ${ans}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w11-c1-t2': (ctx) => {
    const items: ReadonlyArray<{
      expr: string;
      ans: string;
      wrongSign: string;
      wrongSwap: string;
      quadrantHint: string;
    }> = [
      {
        expr: '\\cos 120^\\circ',
        ans: '-1/2',
        wrongSign: '1/2',
        wrongSwap: '-1',
        quadrantHint: '120° berada di Kuadran II, di mana cos bernilai negatif.',
      },
      {
        expr: '\\sin 150^\\circ',
        ans: '1/2',
        wrongSign: '-1/2',
        wrongSwap: '0',
        quadrantHint: '150° berada di Kuadran II, di mana sin bernilai positif.',
      },
      {
        expr: '\\tan 135^\\circ',
        ans: '-1',
        wrongSign: '1',
        wrongSwap: '0',
        quadrantHint: '135° berada di Kuadran II, di mana tan bernilai negatif.',
      },
      {
        expr: '\\cos 180^\\circ',
        ans: '-1',
        wrongSign: '1',
        wrongSwap: '0',
        quadrantHint: 'Pada lingkaran satuan di 180°, koordinatnya (-1, 0) sehingga cos 180° = -1.',
      },
    ];
    const item = pick(ctx.rng, items);
    return makeQuestion(ctx, {
      prompt: `Tentukan nilai eksak dari $${item.expr}$.`,
      promptKatex: `$${item.expr} = \\text{?}$`,
      correctAnswer: item.ans,
      distractors: [
        { value: item.wrongSign, feedback: item.quadrantHint },
        { value: item.wrongSwap, feedback: 'Periksa kembali nilai sudut istimewa pada lingkaran satuan.' },
        { value: '2', feedback: 'Nilai sin dan cos tidak pernah melebihi 1 atau kurang dari -1.' },
      ],
      fallbackChoices: ['-1/2', '1/2', '1', '-1'],
      hints: [
        'Tentukan kuadran sudutnya terlebih dahulu (Kuadran II: hanya sin positif).',
        'Cari sudut relasi terhadap 180°.',
        item.quadrantHint,
      ],
      explanation: `${item.quadrantHint} Nilai eksaknya adalah ${item.ans}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w11-c1-t3': (ctx) => {
    // Triangles with 60 deg angle and exact integer opposite side c: (3,8,7), (5,8,7), (7,15,13)
    const cases: ReadonlyArray<[number, number, number]> = [
      [3, 8, 7],
      [5, 8, 7],
      [7, 15, 13],
    ];
    const [ba, bb, bc] = pick(ctx.rng, cases);
    const k = ctx.difficulty === 1 ? 1 : randInt(ctx.rng, 1, 2);
    const a = ba * k;
    const b = bb * k;
    const c = bc * k;
    return makeQuestion(ctx, {
      prompt: `Dua kapal berlayar dari pelabuhan yang sama membentuk sudut $60^\\circ$ sejauh ${a} km dan ${b} km. Berapa km jarak antara kedua kapal?`,
      promptKatex: `$c = \\sqrt{${a}^2 + ${b}^2 - 2(${a})(${b})\\cos 60^\\circ}$`,
      correctAnswer: `${c}`,
      distractors: [
        { value: `${Math.round(Math.sqrt(a * a + b * b + a * b))}`, feedback: 'Pada aturan cosinus, suku terakhir bertanda minus ($-2ab\\cos C$), bukan plus.' },
        { value: `${c * c}`, feedback: 'Jangan lupa menarik akar kuadrat dari $c^2$.' },
        { value: `${a + b}`, feedback: 'Gunakan aturan cosinus karena sudutnya $60^\\circ$, bukan $180^\\circ$.' },
      ],
      fallbackChoices: [`${c + 2}`, `${Math.max(2, c - 2)}`],
      hints: [
        'Gunakan Aturan Cosinus: $c^2 = a^2 + b^2 - 2ab\\cos 60^\\circ$.',
        `Substitusi $\\cos 60^\\circ = 1/2$, sehingga $c^2 = ${a * a} + ${b * b} - ${a * b} = ${c * c}$.`,
        `Jaraknya adalah $\\sqrt{${c * c}} = ${c}$ km.`,
      ],
      explanation: `c² = ${a}² + ${b}² - ${a}·${b} = ${c * c}, sehingga c = ${c} km.`,
      isWordProblem: true,
    });
  },

  'w11-c2-t1': (ctx) => {
    if (ctx.difficulty === 1) {
      const [ux, uy, len] = pick(ctx.rng, [
        [3, 4, 5],
        [6, 8, 10],
        [5, 12, 13],
      ]);
      return makeQuestion(ctx, {
        prompt: `Tentukan panjang (magnitudo) vektor $\\vec{u} = (${ux}, ${uy})$.`,
        promptKatex: `$|\\vec{u}| = \\sqrt{${ux}^2 + ${uy}^2}$`,
        correctAnswer: `${len}`,
        distractors: [
          { value: `${ux + uy}`, feedback: 'Panjang vektor dihitung dengan Pythagoras $\\sqrt{x^2 + y^2}$, bukan $x + y$.' },
          { value: `${len * len}`, feedback: 'Jangan lupa menarik akar kuadrat.' },
          { value: `${Math.abs(uy - ux)}`, feedback: 'Periksa kembali rumus panjang vektor.' },
        ],
        fallbackChoices: [`${len + 2}`, `${Math.max(2, len - 1)}`],
        hints: [
          'Panjang vektor $(x, y)$ sama dengan $\\sqrt{x^2 + y^2}$.',
          `Hitung ${ux}² + ${uy}² = ${len * len}.`,
          `Akar kuadratnya adalah ${len}.`,
        ],
        explanation: `|u| = √(${ux}² + ${uy}²) = √${len * len} = ${len}.`,
        isWordProblem: ctx.forceWordProblem,
      });
    }
    const u1 = randInt(ctx.rng, 1, 5);
    const u2 = randInt(ctx.rng, -3, 5);
    const v1 = randInt(ctx.rng, 1, 5);
    const v2 = randInt(ctx.rng, 1, 5);
    const dot = u1 * v1 + u2 * v2;
    return makeQuestion(ctx, {
      prompt: ctx.forceWordProblem
        ? `Sebuah gaya $\\vec{u} = (${u1}, ${u2})$ N mendorong troli dengan perpindahan $\\vec{v} = (${v1}, ${v2})$ m. Hitung usaha (dot product $\\vec{u} \\cdot \\vec{v}$) dalam Joule.`
        : `Diketahui vektor $\\vec{u} = (${u1}, ${u2})$ dan $\\vec{v} = (${v1}, ${v2})$. Hitung hasil kali titik (dot product) $\\vec{u} \\cdot \\vec{v}$.`,
      promptKatex: `$\\vec{u} \\cdot \\vec{v} = (${u1})(${v1}) + (${u2})(${v2})$`,
      correctAnswer: `${dot}`,
      distractors: [
        { value: `(${u1 * v1}, ${u2 * v2})`, feedback: 'Dot product menghasilkan satu bilangan skalar (dijumlahkan), bukan vektor.' },
        { value: `${u1 * v2 + u2 * v1}`, feedback: 'Kalikan komponen x dengan x dan komponen y dengan y, jangan menyilang.' },
        { value: `${dot + 2}`, feedback: 'Periksa kembali perkalian dan penjumlahan tiap komponen.' },
      ],
      fallbackChoices: [`${dot - 2}`, `${dot + 4}`],
      hints: [
        'Dot product = u_x·v_x + u_y·v_y.',
        `Hitung (${u1} × ${v1}) + (${u2} × ${v2}).`,
        `${u1 * v1} + (${u2 * v2}) = ${dot}.`,
      ],
      explanation: `u · v = ${u1 * v1} + (${u2 * v2}) = ${dot}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w11-c2-t2': (ctx) => {
    const a = randInt(ctx.rng, 1, 5);
    const b = randInt(ctx.rng, 1, 5);
    const c = randInt(ctx.rng, 1, 4);
    const d = randInt(ctx.rng, 1, 4);
    const e = randInt(ctx.rng, 1, 5);
    const f = randInt(ctx.rng, 1, 4);
    const g = randInt(ctx.rng, 1, 5);
    const h = randInt(ctx.rng, 1, 4);
    // Top-left entry of A*B = a*e + b*g
    const ans = a * e + b * g;
    return makeQuestion(ctx, {
      prompt: `Tentukan elemen baris-1 kolom-1 dari hasil perkalian matriks $A \\times B$ dengan $A = \\begin{pmatrix} ${a} & ${b} \\\\ ${c} & ${d} \\end{pmatrix}$ dan $B = \\begin{pmatrix} ${e} & ${f} \\\\ ${g} & ${h} \\end{pmatrix}$.`,
      promptKatex: `$\\begin{pmatrix} ${a} & ${b} \\\\ ${c} & ${d} \\end{pmatrix}\\begin{pmatrix} ${e} & ${f} \\\\ ${g} & ${h} \\end{pmatrix}$`,
      correctAnswer: `${ans}`,
      distractors: [
        { value: `${a * e}`, feedback: 'Perkalian matriks bukan elemen-demi-elemen; kalikan baris-1 matriks A dengan kolom-1 matriks B.' },
        { value: `${a * e + b * f}`, feedback: 'Kamu mengalikan baris-1 dengan baris-1, seharusnya baris-1 dengan kolom-1!' },
        { value: `${a + e}`, feedback: 'Operasinya perkalian matriks, bukan penjumlahan.' },
      ],
      fallbackChoices: [`${ans + 3}`, `${Math.max(1, ans - 2)}`],
      hints: [
        'Elemen (1,1) diperoleh dari baris-1 matriks kiri dikali kolom-1 matriks kanan.',
        `Baris-1 A = (${a}, ${b}) dan Kolom-1 B = (${e}, ${g}).`,
        `(${a} × ${e}) + (${b} × ${g}) = ${a * e} + ${b * g} = ${ans}.`,
      ],
      explanation: `Elemen baris-1 kolom-1 = ${a}(${e}) + ${b}(${g}) = ${ans}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w11-c2-t3': (ctx) => {
    const a = randInt(ctx.rng, 2, 7);
    const d = randInt(ctx.rng, 2, 7);
    const b = randInt(ctx.rng, 1, 5);
    const c = randInt(ctx.rng, 1, 5);
    const det = a * d - b * c;
    return makeQuestion(ctx, {
      prompt: `Hitung determinan matriks $M = \\begin{pmatrix} ${a} & ${b} \\\\ ${c} & ${d} \\end{pmatrix}$.`,
      promptKatex: `$\\det(M) = (${a})(${d}) - (${b})(${c})$`,
      correctAnswer: `${det}`,
      distractors: [
        { value: `${a * d + b * c}`, feedback: 'Rumus determinan adalah $ad - bc$ (dikurangi), bukan ditambah.' },
        { value: `${b * c - a * d}`, feedback: 'Urutannya diagonal utama ($ad$) dikurangi diagonal samping ($bc$).' },
        { value: `${a * b - c * d}`, feedback: 'Kalikan secara diagonal ($a\\cdot d$ dan $b\\cdot c$), bukan mendatar.' },
      ],
      fallbackChoices: [`${det + 2}`, `${det - 2}`],
      hints: [
        'Rumus determinan matriks 2×2 adalah ad - bc.',
        `Diagonal utama: ${a} × ${d} = ${a * d}; diagonal samping: ${b} × ${c} = ${b * c}.`,
        `Determinan = ${a * d} - ${b * c} = ${det}.`,
      ],
      explanation: `det(M) = (${a} × ${d}) - (${b} × ${c}) = ${det}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  // ======================== DUNIA 12 ========================
  'w12-c1-t1': (ctx) => {
    const c = randInt(ctx.rng, 1, ctx.difficulty === 1 ? 4 : 7);
    const ans = 2 * c;
    return makeQuestion(ctx, {
      prompt: `Hitung nilai limit berikut: $\\lim_{x \\to ${c}} \\frac{x^2 - ${c * c}}{x - ${c}}$.`,
      promptKatex: `$\\lim_{x \\to ${c}} \\frac{x^2 - ${c * c}}{x - ${c}}$`,
      correctAnswer: `${ans}`,
      distractors: [
        { value: '0', feedback: 'Substitusi langsung memberi bentuk tak tentu nol per nol ($\\frac{0}{0}$)—faktorkan pembilang terlebih dahulu sebelum substitusi!' },
        { value: `${c}`, feedback: `Setelah difaktorkan menjadi $(x + ${c})$, substitusi $x = ${c}$ menghasilkan ${c} + ${c} = ${ans}.` },
        { value: `${c * c}`, feedback: 'Jangan langsung mengambil konstantanya tanpa memfaktorkan.' },
      ],
      fallbackChoices: [`${ans + 2}`, `${Math.max(1, ans - 2)}`],
      hints: [
        `Substitusi $x = ${c}$ menghasilkan bentuk tak tentu nol per nol, jadi faktorkan pembilang dengan selisih kuadrat.`,
        `$x^2 - ${c * c} = (x - ${c})(x + ${c})$, lalu coret $(x - ${c})$.`,
        `Substitusi $x = ${c}$ ke $(x + ${c})$ menghasilkan ${ans}.`,
      ],
      explanation: `Faktorkan pembilang menjadi (x - ${c})(x + ${c}), coret (x - ${c}), lalu substitusi x = ${c} => ${ans}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w12-c1-t2': (ctx) => {
    const a = randInt(ctx.rng, 1, 4);
    const b = randInt(ctx.rng, 2, 6);
    const c = randInt(ctx.rng, 1, 9);
    const x0 = randInt(ctx.rng, 1, 4);
    // f(x) = a x^2 + b x + c => f'(x) = 2a x + b
    const ans = 2 * a * x0 + b;
    return makeQuestion(ctx, {
      prompt: `Diketahui $f(x) = ${a === 1 ? '' : a}x^2 + ${b}x + ${c}$. Berapakah nilai turunan pertama $f'(${x0})$?`,
      promptKatex: `$f(x) = ${a === 1 ? '' : a}x^2 + ${b}x + ${c}, \\quad f'(${x0}) = \\text{?}$`,
      correctAnswer: `${ans}`,
      distractors: [
        { value: `${ans + c}`, feedback: `Turunan konstanta (${c}) adalah 0, sehingga tidak ikut masuk ke $f'(x)$.` },
        { value: `${a * x0 + b}`, feedback: `Jangan lupa menurunkan pangkat 2 ke depan menjadi $2 \\cdot ${a}x = ${2 * a}x$.` },
        { value: `${a * x0 * x0 + b * x0 + c}`, feedback: `Itu nilai $f(${x0})$, bukan nilai turunannya $f'(${x0})$.` },
      ],
      fallbackChoices: [`${ans + 2}`, `${Math.max(1, ans - 2)}`],
      hints: [
        'Gunakan aturan pangkat: turunan $ax^n$ adalah $nax^{n-1}$, dan turunan konstanta adalah 0.',
        `$f'(x) = ${2 * a}x + ${b}.`,
        `Substitusi $x = ${x0}$: ${2 * a}(${x0}) + ${b} = ${ans}.`,
      ],
      explanation: `f'(x) = ${2 * a}x + ${b}, sehingga f'(${x0}) = ${ans}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w12-c1-t3': (ctx) => {
    const xOpt = randInt(ctx.rng, 3, 8);
    const evenHalf = xOpt * 2;
    const evenTotal = evenHalf * 2;
    const maxArea = xOpt * xOpt;
    return makeQuestion(ctx, {
      prompt: `Pak Budi memiliki kawat pagar sepanjang ${evenTotal} m untuk memagari kebun persegi panjang dengan luas $L(x) = x(${evenHalf} - x)$. Berapa m² luas maksimum kebun tersebut?`,
      promptKatex: `$L(x) = ${evenHalf}x - x^2$`,
      correctAnswer: `${maxArea}`,
      distractors: [
        { value: `${xOpt}`, feedback: `${xOpt} m adalah panjang sisi agar maksimum ($L'(x) = 0$); substitusikan ke $L(x)$ untuk luas maksimumnya!` },
        { value: `${evenTotal}`, feedback: 'Itu keliling total kawat pagar, bukan luas maksimumnya.' },
        { value: `${maxArea + xOpt}`, feedback: `Periksa nilai $L(${xOpt}) = ${xOpt}(${evenHalf} - ${xOpt})$.` },
      ],
      fallbackChoices: [`${maxArea - 4}`, `${maxArea + 4}`],
      hints: [
        'Nilai maksimum tercapai saat turunan pertama $L\'(x) = 0$.',
        `$L'(x) = ${evenHalf} - 2x = 0 \\implies x = ${xOpt}$ m.`,
        `Substitusi $x = ${xOpt}$: $L(${xOpt}) = ${xOpt} \\times ${xOpt} = ${maxArea}$ m².`,
      ],
      explanation: `L'(x) = ${evenHalf} - 2x = 0 memberi x = ${xOpt}, sehingga luas maksimum ${maxArea} m².`,
      isWordProblem: true,
    });
  },

  'w12-c2-t1': (ctx) => {
    const a = randInt(ctx.rng, 1, 4);
    const b = randInt(ctx.rng, 1, 5);
    const c2 = 3 * a;
    const c1 = 2 * b;
    const xTerm3 = a === 1 ? 'x^3' : `${a}x^3`;
    const xTerm2 = b === 1 ? 'x^2' : `${b}x^2`;
    const ans = `${xTerm3} + ${xTerm2} + C`;
    return makeQuestion(ctx, {
      prompt: `Tentukan hasil integral tak tentu $\\int (${c2}x^2 + ${c1}x)\\,dx$.`,
      promptKatex: `$\\int (${c2}x^2 + ${c1}x)\\,dx$`,
      correctAnswer: ans,
      distractors: [
        { value: `${xTerm3} + ${xTerm2}`, feedback: 'Jangan lupa menambahkan konstanta integrasi $+ C$ pada integral tak tentu!' },
        { value: `${c2 * 3}x^3 + ${c1 * 2}x^2 + C`, feedback: 'Koefisien harus DIBAGI pangkat baru $(n + 1)$, bukan dikali.' },
        { value: `${2 * c2}x + ${c1}`, feedback: 'Kamu menurunkan fungsinya, padahal yang diminta adalah anti-turunan (integral).' },
      ],
      fallbackChoices: [`${a + 1}x^3 + ${xTerm2} + C`, `${xTerm3} + ${b + 1}x^2 + C`],
      hints: [
        'Gunakan aturan integral $\\int kx^n\\,dx = \\frac{k}{n+1}x^{n+1} + C$.',
        `Integral ${c2}x² adalah (${c2}/3)x³ = ${xTerm3}, dan integral ${c1}x adalah (${c1}/2)x² = ${xTerm2}.`,
        `Tambahkan konstanta integrasi $+ C$: ${ans}.`,
      ],
      explanation: `∫(${c2}x² + ${c1}x) dx = ${ans}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w12-c2-t2': (ctx) => {
    const k = randInt(ctx.rng, 1, 4);
    const a = randInt(ctx.rng, 0, 2);
    const b = a + randInt(ctx.rng, 2, 4);
    // ∫_a^b 2k x dx = k(b^2 - a^2)
    const ans = k * (b * b - a * a);
    return makeQuestion(ctx, {
      prompt: ctx.forceWordProblem
        ? `Laju aliran air sungai (dalam m³/detik) mengikuti fungsi $v(t) = ${2 * k}t$. Hitung total volume air (dalam m³) yang mengalir dari $t = ${a}$ detik hingga $t = ${b}$ detik menggunakan $\\int_{${a}}^{${b}} ${2 * k}t\\,dt$.`
        : `Hitung nilai integral tentu $\\int_{${a}}^{${b}} ${2 * k}x\\,dx$.`,
      promptKatex: `$\\int_{${a}}^{${b}} ${2 * k}x\\,dx$`,
      correctAnswer: `${ans}`,
      distractors: [
        { value: `${-ans}`, feedback: 'Urutan batas integral tentu adalah $F(b) - F(a)$ (batas atas dikurangi batas bawah), bukan terbalik.' },
        { value: `${2 * k * (b - a)}`, feedback: 'Integralkan $2kx$ menjadi $kx^2$ terlebih dahulu sebelum memasukkan batas.' },
        { value: `${k * b * b + k * a * a}`, feedback: 'Gunakan pengurangan $F(b) - F(a)$, bukan penjumlahan.' },
      ],
      fallbackChoices: [`${ans + 2 * k}`, `${Math.max(1, ans - k)}`],
      hints: [
        `Cari anti-turunan dari ${2 * k}x, yaitu $F(x) = ${k === 1 ? '' : k}x^2$.`,
        `Hitung $F(${b}) = ${k * b * b}$ dan $F(${a}) = ${k * a * a}$.`,
        `Kurangkan: ${k * b * b} - ${k * a * a} = ${ans}.`,
      ],
      explanation: `[${k === 1 ? '' : k}x²] dari ${a} ke ${b} = ${k * b * b} - ${k * a * a} = ${ans}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },

  'w12-c2-t3': (ctx) => {
    const xSol = randInt(ctx.rng, 1, 5);
    const ySol = randInt(ctx.rng, 1, 5);
    const a = randInt(ctx.rng, 2, 4);
    const b = 1;
    const c = 1;
    const d = randInt(ctx.rng, 2, 4); // det = a*d - 1 >= 3 > 0 always!
    const det = a * d - b * c;
    const rhs1 = a * xSol + b * ySol;
    const rhs2 = c * xSol + d * ySol;
    const dx = rhs1 * d - b * rhs2;
    return makeQuestion(ctx, {
      prompt: `Diketahui sistem persamaan linear $${a}x + y = ${rhs1}$ dan $x + ${d}y = ${rhs2}$. Dengan aturan Cramer ($x = D_x / D$), tentukan nilai $x$.`,
      promptKatex: `$\\begin{pmatrix} ${a} & 1 \\\\ 1 & ${d} \\end{pmatrix}\\begin{pmatrix} x \\\\ y \\end{pmatrix} = \\begin{pmatrix} ${rhs1} \\\\ ${rhs2} \\end{pmatrix}$`,
      correctAnswer: `${xSol}`,
      distractors: [
        { value: `${ySol}`, feedback: `${ySol} adalah nilai $y$, sedangkan yang ditanyakan nilai $x$.` },
        { value: `${det}`, feedback: `${det} baru determinan utamanya ($D$); lanjutkan menghitung $D_x / D$.` },
        { value: `${dx}`, feedback: `${dx} adalah $D_x$; jangan lupa membagi dengan $D = ${det}$.` },
      ],
      fallbackChoices: [`${xSol + 1}`, `${Math.max(1, xSol - 1)}`],
      hints: [
        `Hitung determinan utama $D = (${a})(${d}) - (1)(1) = ${det}$.`,
        `Ganti kolom pertama dengan (${rhs1}, ${rhs2}) untuk mendapat $D_x = (${rhs1})(${d}) - (1)(${rhs2}) = ${dx}$.`,
        `$x = D_x / D = ${dx} / ${det} = ${xSol}.`,
      ],
      explanation: `D = ${det} dan Dx = ${dx}, sehingga x = ${dx} / ${det} = ${xSol}.`,
      isWordProblem: ctx.forceWordProblem,
    });
  },
};
