import { useCallback, useEffect, useMemo, useState, type ComponentType } from 'react';
import type { AgeZone, SimulatorKind } from '@mathquest/shared';
import { ttsService } from '../../services/tts';
import { useZone } from '../../theme/ZoneProvider';
import {
  CountingBlocksSim,
  FractionBarPizzaSim,
  GeometryMeasurerSim,
  NumberLineIntegerSim,
  PlaceValueArithmeticSim,
  RatioSocialBarSim,
} from './sims-1-6';
import {
  AlgebraBalanceSim,
  CalculusTangentAreaSim,
  DataChartProbabilitySim,
  FunctionParabolaPlotterSim,
  Pythagoras3DNetSim,
  UnitCircleTrigSim,
} from './sims-7-12';
import { SimButton, type SimulatorParams, type SimulatorProps } from './simUtils';

interface SimulatorEntry {
  title: string;
  prompts: Record<AgeZone, string>;
  Component: ComponentType<SimulatorProps>;
}

const SIMULATOR_REGISTRY: Record<SimulatorKind, SimulatorEntry> = {
  'counting-blocks': {
    title: 'Balok Hitung Konkret',
    prompts: {
      cilik: 'Ayo sentuh balok atau tekan tombol + dan − untuk menghitung bersama!',
      petualang: 'Ubah jumlah balok dan amati pengelompokan puluhan atau polanya.',
      master: 'Amati representasi konkret pola dan operasi bilangan.',
    },
    Component: CountingBlocksSim,
  },
  'place-value': {
    title: 'Papan Nilai Tempat & Operasi',
    prompts: {
      cilik: 'Ayo coba simpan, pinjam, atau bagi benda ke dalam wadah yang sama!',
      petualang: 'Eksplorasi nilai tempat, perkalian kisi, dan pembagian adil.',
      master: 'Verifikasi struktur nilai tempat dan algoritma aritmetika dasar.',
    },
    Component: PlaceValueArithmeticSim,
  },
  'fraction-bar': {
    title: 'Pita Pecahan, Desimal & Persen',
    prompts: {
      cilik: 'Ketuk irisan pita untuk melihat besar bagian pecahan!',
      petualang: 'Bandingkan pita pecahan, desimal, dan persentase diskon secara visual.',
      master: 'Analisis kesetaraan rasional, desimal, dan proporsi persentase.',
    },
    Component: FractionBarPizzaSim,
  },
  'geometry-measurer': {
    title: 'Alat Ukur Geometri & Waktu',
    prompts: {
      cilik: 'Geser ukuran atau pilih uang dan jam untuk melihat hasilnya!',
      petualang: 'Ubah satuan, zona waktu, sudut segitiga, atau dimensi bangun datar.',
      master: 'Uji hubungan konversi satuan, sudut poligon, dan pengukuran bidang.',
    },
    Component: GeometryMeasurerSim,
  },
  'number-line': {
    title: 'Garis Bilangan & Faktor',
    prompts: {
      cilik: 'Geser penanda ke kiri atau kanan di sepanjang garis bilangan!',
      petualang: 'Amati lompatan bilangan bulat, pohon faktor prima, serta FPB dan KPK.',
      master: 'Telusuri struktur bilangan bulat, faktorisasi prima, dan perpangkatan.',
    },
    Component: NumberLineIntegerSim,
  },
  'ratio-bar': {
    title: 'Pita Rasio & Aritmetika Sosial',
    prompts: {
      cilik: 'Ayo bandingkan panjang dua pita atau gerakkan jarak tempuh!',
      petualang: 'Sederhanakan rasio, atur kecepatan, atau hitung untung dan diskon.',
      master: 'Eksplorasi proporsi, laju perubahan konstan, dan aritmetika finansial.',
    },
    Component: RatioSocialBarSim,
  },
  'algebra-balance': {
    title: 'Timbangan Aljabar',
    prompts: {
      cilik: 'Jaga timbangan tetap seimbang dengan mengubah sisi kiri dan kanan!',
      petualang: 'Operasikan kedua sisi timbangan aljabar hingga menemukan nilai x yang seimbang.',
      master: 'Manipulasi ekuivalensi aljabar dan sistem linear dengan model timbangan.',
    },
    Component: AlgebraBalanceSim,
  },
  'pythagoras-net': {
    title: 'Pythagoras & Jaring-Jaring 3D',
    prompts: {
      cilik: 'Geser lipatan jaring-jaring untuk membentuk kotak atau lihat segitiganya!',
      petualang: 'Ubah sisi Pythagoras, faktor skala, atau lipat jaring-jaring bangun ruang.',
      master: 'Amati invarian Pythagoras, sudut garis sejajar, dan transformasi bidang.',
    },
    Component: Pythagoras3DNetSim,
  },
  'data-probability': {
    title: 'Grafik Data & Roda Peluang',
    prompts: {
      cilik: 'Putar roda peluang atau ubah tinggi batang grafiknya!',
      petualang: 'Bandingkan mean-median-modus, pencacahan, dan frekuensi putaran roda peluang.',
      master: 'Uji distribusi statistika, kombinatorika, dan konvergensi peluang empiris.',
    },
    Component: DataChartProbabilitySim,
  },
  'function-parabola': {
    title: 'Plotter Fungsi & Parabola',
    prompts: {
      cilik: 'Geser tombol untuk melihat bentuk garis lengkung berubah!',
      petualang: 'Atur gradien garis atau koefisien parabola untuk melihat titik puncak.',
      master: 'Analisis pengaruh koefisien terhadap kurva kuadrat, eksponen, dan logaritma.',
    },
    Component: FunctionParabolaPlotterSim,
  },
  'unit-circle': {
    title: 'Lingkaran Satuan & Vektor',
    prompts: {
      cilik: 'Putar sudutnya untuk melihat bayangan garis naik dan turun!',
      petualang: 'Ubah sudut θ pada lingkaran satuan dan amati proyeksi sin serta cos.',
      master: 'Amati korespondensi lingkaran satuan, gelombang sinus, vektor, dan determinan.',
    },
    Component: UnitCircleTrigSim,
  },
  'calculus-tangent-area': {
    title: 'Plotter Sekan-Singgung & Luas Riemann',
    prompts: {
      cilik: 'Geser pengatur untuk melihat garis singgung atau kotak luas di bawah kurva!',
      petualang: 'Perkecil selisih h agar garis sekan mendekati garis singgung, atau tambah pias luas.',
      master: 'Verifikasi limit gradien sekan menuju turunan dan jumlah Riemann menuju integral tentu.',
    },
    Component: CalculusTangentAreaSim,
  },
};

export interface SimulatorHostProps {
  kind: SimulatorKind;
  params?: SimulatorParams;
  zone?: AgeZone;
  onComplete: () => void;
}

function serializeParams(params: SimulatorParams): string {
  const sortedEntries = Object.entries(params).sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify(sortedEntries);
}

/**
 * Shared Stage 1 (`Explore`) host wrapping all 12 parameterized SVG simulators.
 * Tracks learner interaction before enabling `"Lanjut ke Materi"` and adapts UI & TTS per zone.
 */
export function SimulatorHost({ kind, params = {}, zone, onComplete }: SimulatorHostProps) {
  const zoneCtx = useZone();
  const effectiveZone: AgeZone = zone ?? zoneCtx.zone;
  const isCilik = effectiveZone === 'cilik';
  const buttonMinClass = isCilik ? 'min-h-[56px] min-w-[56px]' : 'min-h-[44px] min-w-[44px]';

  const entry = SIMULATOR_REGISTRY[kind];
  const serializedParams = useMemo(() => serializeParams(params), [params]);
  const simKey = `${kind}:${serializedParams}`;

  const [hasInteracted, setHasInteracted] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setHasInteracted(false);
    setFeedback(null);
  }, [simKey]);

  const promptText = entry.prompts[effectiveZone];

  useEffect(() => {
    if (effectiveZone === 'cilik') {
      void ttsService.speak(promptText, effectiveZone);
    }
  }, [effectiveZone, promptText]);

  const handleInteract = useCallback((detail?: string) => {
    setHasInteracted(true);
    setFeedback(detail ?? 'Eksplorasi berhasil dicatat.');
  }, []);

  const completionText =
    effectiveZone === 'cilik'
      ? 'Hebat! Kamu sudah mencoba simulasinya. Yuk lanjut belajar!'
      : effectiveZone === 'petualang'
        ? 'Mantap! Pola visual sudah terlihat. Kamu siap masuk ke materi.'
        : 'Eksplorasi selesai. Lanjutkan ke ringkasan konsep dan formalisasi.';

  const SimComponent = entry.Component;

  return (
    <section
      data-testid="simulator-host"
      data-simulator-kind={kind}
      data-zone={effectiveZone}
      className="flex flex-col gap-4 rounded-mq-card border border-mq-border bg-mq-surface p-4 text-mq-text shadow-sm"
    >
      <header
        data-testid="explore-goal-banner"
        className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-mq-border bg-mq-surface-2/70 p-3"
      >
        <div className="flex-1">
          <p className="text-xs font-bold uppercase tracking-wider text-mq-primary">
            Tahap Explore • {entry.title}
          </p>
          <p className="mt-1 text-sm font-medium text-mq-text">{promptText}</p>
        </div>
        <SimButton
          buttonMinClass={buttonMinClass}
          ariaLabel="Dengarkan petunjuk"
          onClick={() => {
            void ttsService.speak(promptText, effectiveZone, { force: true });
          }}
        >
          Dengarkan
        </SimButton>
      </header>

      <div className="rounded-xl border border-mq-border bg-mq-surface p-3">
        <SimComponent
          key={simKey}
          params={params}
          zone={effectiveZone}
          buttonMinClass={buttonMinClass}
          onInteract={handleInteract}
        />
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-mq-border pt-3">
        <p className="text-xs font-medium text-mq-muted" aria-live="polite">
          {hasInteracted
            ? `${completionText}${feedback ? ` (${feedback})` : ''}`
            : 'Coba ubah atau ketuk komponen di atas untuk membuka tombol lanjut.'}
        </p>
        <button
          type="button"
          disabled={!hasInteracted}
          onClick={onComplete}
          className={`inline-flex items-center justify-center rounded-xl bg-mq-primary px-5 py-2.5 text-sm font-bold text-mq-primary-fg shadow-sm transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 ${buttonMinClass}`}
        >
          Lanjut ke Materi
        </button>
      </footer>
    </section>
  );
}

export * from './sims-1-6';
export * from './sims-7-12';
