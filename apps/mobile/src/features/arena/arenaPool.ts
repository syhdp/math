import { TOPICS } from '@mathquest/curriculum';
import { generateQuestion, mulberry32 } from '@mathquest/math-engine';
import {
  awardSessionRewards,
  type ActivityEvent,
  type AgeZone,
  type GeneratedQuestion,
  type TopicDef,
  type TopicProgress,
} from '@mathquest/shared';
import { localStore } from '../../storage/localStore';
import { useAppStore } from '../../store/useAppStore';

export type ArenaMode = 'speed-rush' | 'math-match' | 'error-hunter' | 'visual-puzzle';

export interface ArenaSummary {
  mode: ArenaMode;
  correctCount: number;
  totalCount: number;
  maxCombo?: number;
  earnedXp: number;
  earnedCoins: number;
  durationSeconds?: number;
}

export interface MatchPair {
  id: string;
  topicId: string;
  prompt: string;
  answer: string;
}

export interface ErrorHunterChallenge {
  id: string;
  topicId: string;
  title: string;
  problemPrompt: string;
  steps: string[];
  buggyStepIndex: number;
  explanation: string;
}

const ARENA_ELIGIBLE_STATUSES = new Set<TopicProgress['status']>([
  'mastered',
  'in_progress',
  'placed_out',
]);

const W1_STARTER_TOPICS: readonly TopicDef[] = TOPICS.filter((t) => t.worldId === 'w1');

const FALLBACK_MATCH_PAIRS: readonly Omit<MatchPair, 'id'>[] = [
  { topicId: 'w1-c2-t1', prompt: '$3 + 5 = \\text{?}$', answer: '8' },
  { topicId: 'w1-c2-t2', prompt: '$14 - 5 = \\text{?}$', answer: '9' },
  { topicId: 'w2-c2-t1', prompt: '$4 \\times 3 = \\text{?}$', answer: '12' },
  { topicId: 'w3-c1-t1', prompt: '$\\frac{1}{2} + \\frac{1}{2} = \\text{?}$', answer: '1' },
];

function createEventId(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `arena-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Select topics eligible for Mode Arena from unlocked (`in_progress`), `mastered`,
 * and `placed_out` progress records, falling back to Dunia 1 (`w1`) starter topics
 * for brand-new learners.
 */
export function selectArenaTopics(progressMap: Record<string, TopicProgress>): TopicDef[] {
  const eligible = TOPICS.filter((topic) => {
    const record = progressMap[topic.id];
    return record !== undefined && ARENA_ELIGIBLE_STATUSES.has(record.status);
  });

  if (eligible.length > 0) {
    return eligible;
  }

  return [...W1_STARTER_TOPICS];
}

/** Map adaptive zone to default Arena question difficulty (`1 | 2 | 3`). */
export function getArenaDifficultyForZone(zone: AgeZone): 1 | 2 | 3 {
  if (zone === 'cilik') return 1;
  if (zone === 'petualang') return 2;
  return 3;
}

/** Deterministically shuffle an array using the supplied PRNG without mutating the input. */
export function deterministicShuffle<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function formatMatchPrompt(question: GeneratedQuestion): string {
  if (
    question.promptKatex &&
    question.promptKatex.includes('\\text{?}') &&
    !question.promptKatex.includes('\\square')
  ) {
    return question.promptKatex;
  }
  return question.prompt;
}

/**
 * Deterministically builds 4 unique expression/question-to-answer pairs for *Cocokkan Pasangan*.
 */
export function generateMatchPairs(topics: readonly TopicDef[], seed: number): MatchPair[] {
  const pool = topics.length > 0 ? topics : W1_STARTER_TOPICS;
  const rng = mulberry32(seed || 1);
  const shuffledTopics = deterministicShuffle(pool, rng);

  const pairs: MatchPair[] = [];
  const seenAnswers = new Set<string>();
  const difficulties: readonly (1 | 2 | 3)[] = [1, 2, 3];

  for (let attempt = 0; attempt < 36 && pairs.length < 4; attempt += 1) {
    const topic = shuffledTopics[attempt % shuffledTopics.length];
    const diff = difficulties[Math.floor(attempt / shuffledTopics.length) % difficulties.length];
    const qSeed = Math.max(1, Math.abs(Math.floor(rng() * 100_000)) + attempt + 1);
    const question = generateQuestion(topic.id, diff, qSeed);
    const answerKey = question.correctAnswer.trim().toLowerCase();

    if (!answerKey || seenAnswers.has(answerKey)) {
      continue;
    }

    seenAnswers.add(answerKey);
    pairs.push({
      id: `pair-${pairs.length + 1}`,
      topicId: topic.id,
      prompt: formatMatchPrompt(question),
      answer: question.correctAnswer,
    });
  }

  for (const fallback of FALLBACK_MATCH_PAIRS) {
    if (pairs.length >= 4) break;
    const answerKey = fallback.answer.trim().toLowerCase();
    if (seenAnswers.has(answerKey)) continue;
    seenAnswers.add(answerKey);
    pairs.push({
      id: `pair-${pairs.length + 1}`,
      ...fallback,
    });
  }

  return pairs;
}

function randBetween(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function parseWorldOrder(worldId: string): number {
  const parsed = Number(worldId.replace(/^w/, ''));
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
}

/**
 * Generates a 3–5 step worked Indonesian math solution containing exactly one buggy step
 * tailored to the learner's active topic pool (Dunia 1–12).
 */
export function generateErrorHunterChallenge(
  topics: readonly TopicDef[],
  seed: number,
): ErrorHunterChallenge {
  const pool = topics.length > 0 ? topics : W1_STARTER_TOPICS;
  const rng = mulberry32(seed || 1);
  const topic = pool[Math.floor(rng() * pool.length)] ?? W1_STARTER_TOPICS[0];
  const worldOrder = parseWorldOrder(topic.worldId);
  const variant = Math.floor(rng() * 2);

  if (worldOrder <= 2) {
    if (variant === 0) {
      const aTens = randBetween(rng, 2, 5);
      const aOnes = randBetween(rng, 6, 9);
      const bTens = randBetween(rng, 1, 3);
      const bOnes = randBetween(rng, 5, 9);
      const a = aTens * 10 + aOnes;
      const b = bTens * 10 + bOnes;
      const onesSum = aOnes + bOnes;
      const tensSum = (aTens + bTens) * 10;
      const wrongTotal = tensSum + (onesSum % 10);
      const correctTotal = a + b;

      return {
        id: `eh-${topic.id}-${seed}`,
        topicId: topic.id,
        title: 'Penjumlahan Bersusun',
        problemPrompt: `Hitung hasil dari $${a} + ${b}$!`,
        steps: [
          `Pisahkan puluhan dan satuan: ${a} = ${aTens * 10} + ${aOnes} dan ${b} = ${bTens * 10} + ${bOnes}.`,
          `Jumlahkan satuannya: ${aOnes} + ${bOnes} = ${onesSum}.`,
          `Jumlahkan puluhannya: ${aTens * 10} + ${bTens * 10} = ${tensSum}.`,
          `Gabungkan hasilnya: ${tensSum} + ${onesSum % 10} = ${wrongTotal}.`,
        ],
        buggyStepIndex: 3,
        explanation: `Pada langkah ke-4, angka puluhan dari ${onesSum} (yaitu 10) lupa ditambahkan. Seharusnya ${tensSum} + ${onesSum} = ${correctTotal}.`,
      };
    }

    const groups = randBetween(rng, 3, 6);
    const perGroup = randBetween(rng, 4, 8);
    const wrongStepVal = groups * (perGroup - 1);
    const correctVal = groups * perGroup;

    return {
      id: `eh-${topic.id}-${seed}`,
      topicId: topic.id,
      title: 'Perkalian sebagai Penjumlahan Berulang',
      problemPrompt: `Hitung nilai dari $${groups} \\times ${perGroup}$!`,
      steps: [
        `Ubah perkalian menjadi penjumlahan berulang sebanyak ${groups} kali.`,
        `Tulis penjumlahannya: ${Array.from({ length: groups }, () => perGroup).join(' + ')}.`,
        `Hitung jumlahnya menjadi ${wrongStepVal}.`,
        `Jadi, hasil akhirnya adalah ${wrongStepVal}.`,
      ],
      buggyStepIndex: 2,
      explanation: `Pada langkah ke-3, penjumlahan ${perGroup} sebanyak ${groups} kali bernilai ${correctVal}, bukan ${wrongStepVal}.`,
    };
  }

  if (worldOrder <= 6) {
    if (variant === 0) {
      const n1 = randBetween(rng, 1, 2);
      const d1 = randBetween(rng, 3, 5);
      const n2 = 1;
      const d2 = d1 + 1;
      const wrongNum = n1 + n2;
      const wrongDen = d1 + d2;

      return {
        id: `eh-${topic.id}-${seed}`,
        topicId: topic.id,
        title: 'Penjumlahan Pecahan Beda Penyebut',
        problemPrompt: `Tentukan hasil $\\frac{${n1}}{${d1}} + \\frac{${n2}}{${d2}}$!`,
        steps: [
          `Perhatikan kedua pecahan: $\\frac{${n1}}{${d1}}$ dan $\\frac{${n2}}{${d2}}$.`,
          `Jumlahkan pembilang dan penyebutnya langsung: $\\frac{${n1} + ${n2}}{${d1} + ${d2}} = \\frac{${wrongNum}}{${wrongDen}}$.`,
          `Periksa apakah pecahan $\\frac{${wrongNum}}{${wrongDen}}$ sudah paling sederhana.`,
          `Tuliskan hasil akhirnya sebagai $\\frac{${wrongNum}}{${wrongDen}}$.`,
        ],
        buggyStepIndex: 1,
        explanation: `Pada langkah ke-2, pecahan beda penyebut tidak boleh langsung dijumlahkan penyebutnya. Samakan penyebutnya terlebih dahulu menjadi ${d1 * d2}.`,
      };
    }

    const base = randBetween(rng, 2, 5) * 10;
    const mult = randBetween(rng, 2, 4);
    const addend = randBetween(rng, 3, 9);
    const wrongFirst = addend + base;
    const correctAns = addend + base * mult;

    return {
      id: `eh-${topic.id}-${seed}`,
      topicId: topic.id,
      title: 'Urutan Operasi Hitung',
      problemPrompt: `Tentukan nilai dari $${addend} + ${base} \\times ${mult}$!`,
      steps: [
        `Identifikasi operasi penjumlahan dan perkalian pada soal $${addend} + ${base} \\times ${mult}$.`,
        `Kerjakan dari kiri terlebih dahulu: ${addend} + ${base} = ${wrongFirst}.`,
        `Kalikan hasil sementara dengan ${mult}: $${wrongFirst} \\times ${mult} = ${wrongFirst * mult}$.`,
        `Simpulkan hasilnya sama dengan ${wrongFirst * mult}.`,
      ],
      buggyStepIndex: 1,
      explanation: `Pada langkah ke-2, perkalian harus didahulukan daripada penjumlahan. Seharusnya ${base} × ${mult} = ${base * mult}, lalu ${addend} + ${base * mult} = ${correctAns}.`,
    };
  }

  if (worldOrder <= 8) {
    if (variant === 0) {
      const a = randBetween(rng, 2, 5);
      const xVal = randBetween(rng, 2, 7);
      const b = randBetween(rng, 3, 9);
      const c = a * xVal + b;
      const wrongRhs = c + b;

      return {
        id: `eh-${topic.id}-${seed}`,
        topicId: topic.id,
        title: 'Persamaan Linear Satu Variabel',
        problemPrompt: `Carilah nilai $x$ yang memenuhi $${a}x + ${b} = ${c}$!`,
        steps: [
          `Tuliskan persamaan awal: $${a}x + ${b} = ${c}$.`,
          `Pindahkan $+${b}$ ke ruas kanan sehingga menjadi $${a}x = ${c} + ${b} = ${wrongRhs}$.`,
          `Bagi kedua ruas dengan $${a}$ untuk mendapatkan $x = \\frac{${wrongRhs}}{${a}}$.`,
          `Peroleh nilai akhir $x = ${(wrongRhs / a).toFixed(1)}$.`,
        ],
        buggyStepIndex: 1,
        explanation: `Pada langkah ke-2, memindahkan +${b} (mengurangkan ${b} di kedua ruas) seharusnya menghasilkan ${a}x = ${c} - ${b} = ${c - b}, sehingga x = ${xVal}.`,
      };
    }

    const k = randBetween(rng, 2, 5);
    const m = randBetween(rng, 3, 7);

    return {
      id: `eh-${topic.id}-${seed}`,
      topicId: topic.id,
      title: 'Sifat Distributif Aljabar',
      problemPrompt: `Jabarkan bentuk aljabar $${k}(x + ${m})$!`,
      steps: [
        `Identifikasi faktor pengali di luar kurung, yaitu $${k}$.`,
        `Kalikan $${k}$ dengan suku pertama: $${k} \\cdot x = ${k}x$.`,
        `Gabungkan dengan suku kedua tanpa dikalikan menjadi $${k}x + ${m}$.`,
      ],
      buggyStepIndex: 2,
      explanation: `Pada langkah ke-3, suku kedua (${m}) juga wajib dikalikan dengan ${k}, sehingga bentuk yang benar adalah ${k}x + ${k * m}.`,
    };
  }

  if (variant === 0) {
    const a = randBetween(rng, 2, 6);
    return {
      id: `eh-${topic.id}-${seed}`,
      topicId: topic.id,
      title: 'Penjabaran Kuadrat Binomial',
      problemPrompt: `Jabarkan bentuk $(x + ${a})^2$!`,
      steps: [
        `Tulis $(x + ${a})^2$ sebagai perkalian $(x + ${a})(x + ${a})$.`,
        `Kuadratkan masing-masing suku secara terpisah menjadi $x^2 + ${a * a}$.`,
        `Susun suku dalam urutan pangkat menurun: $x^2 + ${a * a}$.`,
      ],
      buggyStepIndex: 1,
      explanation: `Pada langkah ke-2, suku tengah $2 \\cdot x \\cdot ${a} = ${2 * a}x$ terlewat. Hasil yang benar adalah $x^2 + ${2 * a}x + ${a * a}$.`,
    };
  }

  const coef = randBetween(rng, 2, 5);
  const power = randBetween(rng, 3, 5);
  return {
    id: `eh-${topic.id}-${seed}`,
    topicId: topic.id,
    title: 'Turunan Fungsi Polinomial',
    problemPrompt: `Tentukan turunan pertama $f'(x)$ dari $f(x) = ${coef}x^{${power}}$!`,
    steps: [
      `Gunakan aturan pangkat turunan: $\\frac{d}{dx}(ax^n) = a \\cdot n \\cdot x^{n-1}$.`,
      `Kalikan koefisien dengan pangkatnya: $${coef} \\times ${power} = ${coef * power}$.`,
      `Tuliskan hasilnya sebagai $f'(x) = ${coef * power}x^{${power}}$.`,
      `Sederhanakan penulisan menjadi $f'(x) = ${coef * power}x^{${power}}$.`,
    ],
    buggyStepIndex: 2,
    explanation: `Pada langkah ke-3, pangkat variabel $x$ harus berkurang 1 menjadi ${power - 1}. Jawaban yang benar adalah $f'(x) = ${coef * power}x^{${power - 1}}$.`,
  };
}

/**
 * Persists Arena XP and Coin rewards onto the active `UserProfile` via `awardSessionRewards`
 * and appends an unsynced `arena_complete` `ActivityEvent` to local storage.
 */
export async function recordArenaRewards(mode: ArenaMode, summary: ArenaSummary): Promise<void> {
  const { profile, createOrUpdateProfile } = useAppStore.getState();
  if (!profile) {
    return;
  }

  const nowIso = new Date().toISOString();
  const updatedProfile = awardSessionRewards(
    profile,
    summary.earnedXp,
    summary.earnedCoins,
    nowIso,
  );

  const event: ActivityEvent = {
    eventId: createEventId(),
    userId: profile.userId,
    type: 'arena_complete',
    xpEarned: summary.earnedXp,
    coinsEarned: summary.earnedCoins,
    payload: {
      mode,
      correctCount: summary.correctCount,
      totalCount: summary.totalCount,
      maxCombo: summary.maxCombo,
      durationSeconds: summary.durationSeconds,
    },
    timestamp: nowIso,
    synced: false,
  };

  await createOrUpdateProfile(updatedProfile);
  await localStore.appendActivityEvent(event);
}
