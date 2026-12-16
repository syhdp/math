import { useState } from 'react';
import {
  SimButton,
  SimSlider,
  boolParam,
  clamp,
  formatRupiah,
  gcd,
  lcm,
  numParam,
  strParam,
  type SimulatorProps,
} from './simUtils';

/* -------------------------------------------------------------------------- */
/* 1. World 1: CountingBlocksSim                                              */
/* -------------------------------------------------------------------------- */

/** Interactive concrete counting, comparison, pattern, and +/- block simulator. */
export function CountingBlocksSim({ params, buttonMinClass, onInteract }: SimulatorProps) {
  const mode = strParam(params, 'mode', 'count');
  const maxCount = clamp(numParam(params, 'maxCount', 20), 5, 100);
  const groupByTen = boolParam(params, 'groupByTen', true);

  const [count, setCount] = useState(() => clamp(numParam(params, 'initialCount', 7), 0, maxCount));
  const [left, setLeft] = useState(() => clamp(numParam(params, 'leftCount', 6), 0, maxCount));
  const [right, setRight] = useState(() => clamp(numParam(params, 'rightCount', 5), 0, maxCount));
  const [step, setStep] = useState(() => clamp(numParam(params, 'step', 2), 1, 10));
  const [length, setLength] = useState(() => clamp(numParam(params, 'length', 5), 3, 7));
  const [storyOp, setStoryOp] = useState<'add' | 'sub'>('add');

  if (mode === 'pattern') {
    const start = numParam(params, 'start', 2);
    const terms = Array.from({ length }, (_, idx) => start + idx * step);
    const maxTerm = Math.max(...terms, 1);

    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 150" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Diagram pola menara balok">
          {terms.map((val, idx) => {
            const h = Math.max(14, Math.round((val / maxTerm) * 95));
            const x = 22 + idx * 42;
            return (
              <g key={idx}>
                <rect x={x} y={118 - h} width={28} height={h} rx={5} className="fill-mq-primary/85" />
                <text x={x + 14} y={112 - h} textAnchor="middle" className="fill-mq-text text-[11px] font-bold">
                  {val}
                </text>
                <text x={x + 14} y={136} textAnchor="middle" className="fill-mq-muted text-[10px]">
                  ke-{idx + 1}
                </text>
              </g>
            );
          })}
        </svg>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold text-mq-text">
            Pola (+{step}): {terms.join(', ')}
          </span>
          <div className="flex flex-wrap gap-2">
            <SimButton
              buttonMinClass={buttonMinClass}
              onClick={() => {
                setStep((s) => Math.max(1, s - 1));
                onInteract('Selisih pola dikurangi');
              }}
            >
              -1 Beda
            </SimButton>
            <SimButton
              buttonMinClass={buttonMinClass}
              onClick={() => {
                setStep((s) => Math.min(10, s + 1));
                onInteract('Selisih pola ditambah');
              }}
            >
              +1 Beda
            </SimButton>
            <SimButton
              buttonMinClass={buttonMinClass}
              onClick={() => {
                setLength((len) => (len >= 7 ? 4 : len + 1));
                onInteract('Panjang pola diubah');
              }}
            >
              Ubah Banyak Suku
            </SimButton>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'compare' || mode === 'add' || mode === 'subtract' || mode === 'story') {
    const isSub = mode === 'subtract' || (mode === 'story' && storyOp === 'sub');
    const result = isSub ? Math.max(0, left - right) : left + right;
    const cmpSymbol = left > right ? '>' : left < right ? '<' : '=';
    const renderDots = (n: number, startX: number, fillClass: string, crossLast = 0) =>
      Array.from({ length: Math.min(n, 25) }, (_, i) => {
        const col = i % 5;
        const row = Math.floor(i / 5);
        const cx = startX + col * 20;
        const cy = 30 + row * 20;
        const crossed = crossLast > 0 && i >= n - crossLast;
        return (
          <g key={i}>
            <rect
              x={cx}
              y={cy}
              width={15}
              height={15}
              rx={4}
              className={crossed ? 'fill-mq-muted/30 stroke-mq-muted' : fillClass}
            />
            {crossed && (
              <line x1={cx + 2} y1={cy + 2} x2={cx + 13} y2={cy + 13} stroke="#dc2626" strokeWidth={2} />
            )}
          </g>
        );
      });

    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 145" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Visualisasi balok hitung">
          <text x={65} y={18} textAnchor="middle" className="fill-mq-text text-[11px] font-bold">
            Kiri: {left}
          </text>
          {mode === 'subtract'
            ? renderDots(left, 18, 'fill-mq-primary', right)
            : renderDots(left, 18, 'fill-mq-primary')}
          <text x={160} y={76} textAnchor="middle" className="fill-mq-primary text-[22px] font-black">
            {mode === 'compare' ? cmpSymbol : isSub ? '−' : '+'}
          </text>
          <text x={250} y={18} textAnchor="middle" className="fill-mq-text text-[11px] font-bold">
            {mode === 'compare' ? `Kanan: ${right}` : isSub ? `Diambil: ${right}` : `Kanan: ${right}`}
          </text>
          {mode !== 'subtract' && renderDots(right, 200, 'fill-mq-accent')}
          {mode === 'subtract' && (
            <text x={250} y={78} textAnchor="middle" className="fill-mq-text text-[18px] font-bold">
              Sisa = {result}
            </text>
          )}
        </svg>

        {mode === 'story' && (
          <p className="rounded-lg bg-mq-surface-2 px-3 py-2 text-xs text-mq-text">
            Cerita: Di keranjang ada <strong>{left}</strong> apel, lalu{' '}
            {storyOp === 'add' ? 'ditambah' : 'diambil'} <strong>{right}</strong> apel. Total ={' '}
            <strong>{result}</strong> apel.
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-bold text-mq-text">
            {mode === 'compare'
              ? `${left} ${cmpSymbol} ${right}`
              : `${left} ${isSub ? '−' : '+'} ${right} = ${result}`}
          </span>
          <div className="flex flex-wrap gap-2">
            <SimButton
              buttonMinClass={buttonMinClass}
              onClick={() => {
                setLeft((v) => Math.max(0, v - 1));
                onInteract('Balok kiri dikurangi');
              }}
            >
              - Kiri
            </SimButton>
            <SimButton
              buttonMinClass={buttonMinClass}
              onClick={() => {
                setLeft((v) => Math.min(maxCount, v + 1));
                onInteract('Balok kiri ditambah');
              }}
            >
              + Kiri
            </SimButton>
            <SimButton
              buttonMinClass={buttonMinClass}
              onClick={() => {
                setRight((v) => Math.max(0, v - 1));
                onInteract('Balok kanan dikurangi');
              }}
            >
              - Kanan
            </SimButton>
            <SimButton
              buttonMinClass={buttonMinClass}
              onClick={() => {
                setRight((v) => Math.min(maxCount, v + 1));
                onInteract('Balok kanan ditambah');
              }}
            >
              + Kanan
            </SimButton>
            {mode === 'story' && (
              <SimButton
                buttonMinClass={buttonMinClass}
                active={storyOp === 'sub'}
                onClick={() => {
                  setStoryOp((op) => (op === 'add' ? 'sub' : 'add'));
                  onInteract('Operasi cerita diganti');
                }}
              >
                {storyOp === 'add' ? 'Ganti Kurang' : 'Ganti Tambah'}
              </SimButton>
            )}
          </div>
        </div>
      </div>
    );
  }

  const tens = groupByTen ? Math.floor(count / 10) : 0;
  const ones = groupByTen ? count % 10 : count;

  return (
    <div className="flex flex-col gap-3">
      <svg viewBox="0 0 320 140" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Balok hitung satuan dan puluhan">
        {Array.from({ length: tens }, (_, tIdx) => (
          <g key={`ten-${tIdx}`} transform={`translate(${16 + tIdx * 34}, 16)`}>
            <rect width={22} height={96} rx={5} className="fill-mq-primary" />
            <text x={11} y={110} textAnchor="middle" className="fill-mq-muted text-[10px] font-bold">
              10
            </text>
          </g>
        ))}
        {Array.from({ length: ones }, (_, oIdx) => {
          const baseX = 18 + tens * 36 + (oIdx % 5) * 24;
          const baseY = 20 + Math.floor(oIdx / 5) * 26;
          return (
            <rect
              key={`one-${oIdx}`}
              x={baseX}
              y={baseY}
              width={18}
              height={18}
              rx={4}
              className="cursor-pointer fill-mq-accent"
              onClick={() => {
                setCount((c) => Math.max(0, c - 1));
                onInteract('Balok diketuk');
              }}
            />
          );
        })}
      </svg>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm font-bold text-mq-text">
          Jumlah: <span className="text-lg text-mq-primary">{count}</span>
          {groupByTen && (
            <span className="ml-2 text-xs font-medium text-mq-muted">
              ({tens} puluhan + {ones} satuan)
            </span>
          )}
        </div>
        <div className="flex gap-2">
          <SimButton
            buttonMinClass={buttonMinClass}
            ariaLabel="Kurangi balok"
            disabled={count <= 0}
            onClick={() => {
              setCount((c) => Math.max(0, c - 1));
              onInteract('Balok dikurangi');
            }}
          >
            −
          </SimButton>
          <SimButton
            buttonMinClass={buttonMinClass}
            ariaLabel="Tambah balok"
            disabled={count >= maxCount}
            onClick={() => {
              setCount((c) => Math.min(maxCount, c + 1));
              onInteract('Balok ditambah');
            }}
          >
            +
          </SimButton>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. World 2: PlaceValueArithmeticSim                                        */
/* -------------------------------------------------------------------------- */

/** Interactive place-value blocks, carry/borrow, grouping, and fair sharing simulator. */
export function PlaceValueArithmeticSim({ params, buttonMinClass, onInteract }: SimulatorProps) {
  const mode = strParam(params, 'mode', 'place-value');
  const maxDigits = clamp(numParam(params, 'maxDigits', 4), 2, 4);

  const [value, setValue] = useState(() => clamp(numParam(params, 'value', 1345), 0, 9999));
  const [top, setTop] = useState(() => clamp(numParam(params, 'top', 47), 10, 99));
  const [bottom, setBottom] = useState(() => clamp(numParam(params, 'bottom', 38), 1, 99));
  const [carried, setCarried] = useState(false);
  const [borrowed, setBorrowed] = useState(false);
  const [groups, setGroups] = useState(() => clamp(numParam(params, 'groups', numParam(params, 'a', 4)), 1, 10));
  const [perGroup, setPerGroup] = useState(() => clamp(numParam(params, 'perGroup', numParam(params, 'b', 5)), 1, 10));
  const [dividend, setDividend] = useState(() => clamp(numParam(params, 'dividend', 24), 1, 48));
  const [divisor, setDivisor] = useState(() => clamp(numParam(params, 'divisor', 4), 1, 8));

  if (mode === 'add-carry' || mode === 'sub-borrow') {
    const isAdd = mode === 'add-carry';
    const topTens = Math.floor(top / 10);
    const topOnes = top % 10;
    const botTens = Math.floor(bottom / 10);
    const botOnes = bottom % 10;
    const sum = isAdd ? top + bottom : top - bottom;
    const onesSum = topOnes + botOnes;

    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 140" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Papan nilai tempat penjumlahan dan pengurangan">
          <text x={90} y={24} textAnchor="middle" className="fill-mq-muted text-[11px] font-bold">
            Puluhan
          </text>
          <text x={230} y={24} textAnchor="middle" className="fill-mq-muted text-[11px] font-bold">
            Satuan
          </text>
          <text x={90} y={56} textAnchor="middle" className="fill-mq-text text-[20px] font-black">
            {isAdd ? (carried ? `${topTens} (+1)` : topTens) : borrowed ? `${topTens - 1}` : topTens}
          </text>
          <text x={230} y={56} textAnchor="middle" className="fill-mq-text text-[20px] font-black">
            {isAdd ? topOnes : borrowed ? `${topOnes + 10}` : topOnes}
          </text>
          <text x={90} y={84} textAnchor="middle" className="fill-mq-primary text-[18px] font-bold">
            {isAdd ? '+' : '−'} {botTens}
          </text>
          <text x={230} y={84} textAnchor="middle" className="fill-mq-primary text-[18px] font-bold">
            {botOnes}
          </text>
          <line x1={40} y1={96} x2={280} y2={96} stroke="currentColor" strokeWidth={2} className="text-mq-border" />
          <text x={160} y={122} textAnchor="middle" className="fill-mq-accent text-[20px] font-black">
            Hasil: {sum}
          </text>
        </svg>

        <p className="text-xs text-mq-muted">
          {isAdd
            ? `Satuan: ${topOnes} + ${botOnes} = ${onesSum}${onesSum >= 10 ? ' (simpan 1 ke puluhan!)' : ''}`
            : `Satuan: ${borrowed ? topOnes + 10 : topOnes} − ${botOnes}${topOnes < botOnes && !borrowed ? ' (perlu pinjam 1 puluhan!)' : ''}`}
        </p>

        <div className="flex flex-wrap gap-2">
          <SimButton
            buttonMinClass={buttonMinClass}
            active={isAdd ? carried : borrowed}
            onClick={() => {
              if (isAdd) setCarried((c) => !c);
              else setBorrowed((b) => !b);
              onInteract(isAdd ? 'Simpan puluhan diaktifkan' : 'Pinjam puluhan diaktifkan');
            }}
          >
            {isAdd ? 'Simpan ke Puluhan' : 'Pinjam 1 Puluhan'}
          </SimButton>
          <SimButton
            buttonMinClass={buttonMinClass}
            onClick={() => {
              setTop((t) => Math.min(99, t + 1));
              onInteract('Bilangan atas ditambah 1');
            }}
          >
            +1 Atas
          </SimButton>
          <SimButton
            buttonMinClass={buttonMinClass}
            onClick={() => {
              setBottom((b) => Math.max(1, b - 1));
              onInteract('Bilangan bawah dikurangi 1');
            }}
          >
            -1 Bawah
          </SimButton>
        </div>
      </div>
    );
  }

  if (mode === 'multiply-groups' || mode === 'times-table') {
    const product = groups * perGroup;
    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 145" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Kisi perkalian kelompok">
          {Array.from({ length: groups }, (_, r) =>
            Array.from({ length: perGroup }, (_, c) => (
              <circle
                key={`${r}-${c}`}
                cx={24 + c * 26}
                cy={20 + r * 12}
                r={4.5}
                className="fill-mq-primary"
              />
            )),
          )}
        </svg>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-bold text-mq-text">
            {groups} × {perGroup} = <span className="text-mq-primary">{product}</span>
          </span>
          <div className="flex flex-wrap gap-2">
            <SimButton
              buttonMinClass={buttonMinClass}
              onClick={() => {
                setGroups((g) => Math.max(1, g - 1));
                onInteract('Kelompok dikurangi');
              }}
            >
              - Kelompok
            </SimButton>
            <SimButton
              buttonMinClass={buttonMinClass}
              onClick={() => {
                setGroups((g) => Math.min(10, g + 1));
                onInteract('Kelompok ditambah');
              }}
            >
              + Kelompok
            </SimButton>
            <SimButton
              buttonMinClass={buttonMinClass}
              onClick={() => {
                setPerGroup((p) => (p >= 10 ? 1 : p + 1));
                onInteract('Isi kelompok diubah');
              }}
            >
              +1 Isi
            </SimButton>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'divide-share') {
    const quotient = Math.floor(dividend / divisor);
    const remainder = dividend % divisor;
    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 135" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Pembagian adil ke wadah">
          {Array.from({ length: divisor }, (_, dIdx) => {
            const x = 14 + dIdx * (292 / divisor);
            const w = Math.max(26, 270 / divisor);
            return (
              <g key={dIdx}>
                <rect x={x} y={24} width={w} height={74} rx={8} className="fill-mq-surface stroke-mq-primary" strokeWidth={2} />
                <text x={x + w / 2} y={66} textAnchor="middle" className="fill-mq-primary text-[16px] font-black">
                  {quotient}
                </text>
              </g>
            );
          })}
          <text x={160} y={120} textAnchor="middle" className="fill-mq-text text-[12px] font-bold">
            {dividend} ÷ {divisor} = {quotient} per wadah (Sisa: {remainder})
          </text>
        </svg>
        <div className="flex flex-wrap gap-2">
          <SimButton
            buttonMinClass={buttonMinClass}
            onClick={() => {
              setDividend((d) => (d >= 48 ? 6 : d + 1));
              onInteract('Jumlah benda ditambah');
            }}
          >
            +1 Benda
          </SimButton>
          <SimButton
            buttonMinClass={buttonMinClass}
            onClick={() => {
              setDivisor((d) => (d >= 8 ? 2 : d + 1));
              onInteract('Jumlah wadah diubah');
            }}
          >
            Ubah Wadah ({divisor})
          </SimButton>
        </div>
      </div>
    );
  }

  const places = [
    { label: 'Ribuan', place: 1000 },
    { label: 'Ratusan', place: 100 },
    { label: 'Puluhan', place: 10 },
    { label: 'Satuan', place: 1 },
  ].slice(4 - maxDigits);

  return (
    <div className="flex flex-col gap-3">
      <svg viewBox="0 0 320 130" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Matriks nilai tempat">
        {places.map((p, idx) => {
          const digit = Math.floor(value / p.place) % 10;
          const colW = 300 / places.length;
          const x = 10 + idx * colW;
          return (
            <g key={p.label}>
              <rect x={x + 4} y={12} width={colW - 8} height={106} rx={10} className="fill-mq-surface stroke-mq-border" />
              <text x={x + colW / 2} y={32} textAnchor="middle" className="fill-mq-muted text-[11px] font-bold">
                {p.label}
              </text>
              <text x={x + colW / 2} y={76} textAnchor="middle" className="fill-mq-primary text-[28px] font-black">
                {digit}
              </text>
              <text x={x + colW / 2} y={102} textAnchor="middle" className="fill-mq-text text-[11px]">
                {digit * p.place}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-bold text-mq-text">Nilai total: {value.toLocaleString('id-ID')}</span>
        <div className="flex flex-wrap gap-2">
          {places.map((p) => (
            <SimButton
              key={p.label}
              buttonMinClass={buttonMinClass}
              onClick={() => {
                setValue((v) => clamp(v + p.place, 0, 9999));
                onInteract(`Tambah 1 ${p.label}`);
              }}
            >
              +{p.place}
            </SimButton>
          ))}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. World 3: FractionBarPizzaSim                                            */
/* -------------------------------------------------------------------------- */

/** Interactive fraction bar, clickable pizza slices, decimal grid, and percent discount simulator. */
export function FractionBarPizzaSim({ params, zone, buttonMinClass, onInteract }: SimulatorProps) {
  const mode = strParam(params, 'mode', 'equivalent');
  const [numA, setNumA] = useState(() => clamp(numParam(params, 'numA', 1), 0, 12));
  const [denA, setDenA] = useState(() => clamp(numParam(params, 'denA', 2), 1, 12));
  const [numB, setNumB] = useState(() => clamp(numParam(params, 'numB', 2), 0, 12));
  const [denB, setDenB] = useState(() => clamp(numParam(params, 'denB', 4), 1, 12));
  const [percent, setPercent] = useState(() => clamp(numParam(params, 'percent', 25), 0, 100));
  const baseAmount = numParam(params, 'baseAmount', 80000);

  if (mode === 'percent') {
    const discountAmt = Math.round((percent / 100) * baseAmount);
    const finalAmt = baseAmount - discountAmt;
    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 220 120" className="mx-auto w-56 rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Kisi seratus persen">
          {Array.from({ length: 100 }, (_, i) => {
            const row = Math.floor(i / 10);
            const col = i % 10;
            const filled = i < percent;
            return (
              <rect
                key={i}
                x={60 + col * 10}
                y={10 + row * 10}
                width={8}
                height={8}
                rx={1.5}
                className={filled ? 'fill-mq-primary' : 'fill-mq-surface stroke-mq-border'}
              />
            );
          })}
        </svg>
        <SimSlider
          id="sim-percent-slider"
          label="Persentase (%)"
          value={percent}
          min={0}
          max={100}
          step={5}
          unit="%"
          zone={zone}
          onChange={(next) => {
            setPercent(next);
            onInteract(`Persentase diubah ke ${next}%`);
          }}
        />
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-mq-text">
          <span>
            {percent}% dari {formatRupiah(baseAmount)} = <strong className="text-mq-primary">{formatRupiah(discountAmt)}</strong>
          </span>
          <span>Sisa bayar: {formatRupiah(finalAmt)}</span>
        </div>
      </div>
    );
  }

  const commonDen = lcm(denA, denB);
  const valA = numA / denA;
  const valB = numB / denB;
  const cmpText = Math.abs(valA - valB) < 1e-9 ? '=' : valA > valB ? '>' : '<';
  const canDoubleA = denA * 2 <= 12 && numA * 2 <= 12;

  return (
    <div className="flex flex-col gap-3">
      <svg viewBox="0 0 320 135" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Pita pecahan dan irisan pizza interaktif">
        <text x={14} y={22} className="fill-mq-text text-[12px] font-bold">
          Pecahan A: {numA}/{denA} ({valA.toFixed(2)})
        </text>
        {Array.from({ length: denA }, (_, i) => {
          const sliceW = 292 / denA;
          const active = i < numA;
          return (
            <rect
              key={`a-${i}`}
              data-testid={`fraction-slice-${i}`}
              x={14 + i * sliceW}
              y={30}
              width={Math.max(8, sliceW - 3)}
              height={32}
              rx={5}
              role="button"
              tabIndex={0}
              aria-label={`Irisan pecahan ke-${i + 1}`}
              className={`cursor-pointer ${active ? 'fill-mq-primary' : 'fill-mq-surface stroke-mq-border'}`}
              onClick={() => {
                setNumA((prev) => (i + 1 === prev ? i : i + 1));
                onInteract('Irisan pecahan disentuh');
              }}
            />
          );
        })}

        {mode !== 'decimal' && (
          <>
            <text x={14} y={84} className="fill-mq-text text-[12px] font-bold">
              Pecahan B: {numB}/{denB} ({valB.toFixed(2)})
            </text>
            {Array.from({ length: denB }, (_, i) => {
              const sliceW = 292 / denB;
              const active = i < numB;
              return (
                <rect
                  key={`b-${i}`}
                  x={14 + i * sliceW}
                  y={92}
                  width={Math.max(8, sliceW - 3)}
                  height={32}
                  rx={5}
                  className={active ? 'fill-mq-accent' : 'fill-mq-surface stroke-mq-border'}
                />
              );
            })}
          </>
        )}

        {mode === 'decimal' && (
          <text x={160} y={104} textAnchor="middle" className="fill-mq-primary text-[18px] font-black">
            {numA}/{denA} = {valA.toFixed(2).replace('.', ',')} = {Math.round(valA * 100)}%
          </text>
        )}
      </svg>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-mq-text">
        <span>
          {mode === 'add'
            ? `${numA}/${denA} + ${numB}/${denB} = ${numA * (commonDen / denA) + numB * (commonDen / denB)}/${commonDen}`
            : mode === 'multiply'
              ? `${numA}/${denA} × ${numB}/${denB} = ${numA * numB}/${denA * denB}`
              : `${numA}/${denA} ${cmpText} ${numB}/${denB}`}
        </span>
        <div className="flex flex-wrap gap-2">
          <SimButton
            buttonMinClass={buttonMinClass}
            onClick={() => {
              setNumA((n) => (n >= denA ? 1 : n + 1));
              onInteract('Pembilang A diubah');
            }}
          >
            +1 Bagian A
          </SimButton>
          {mode !== 'decimal' && (
            <SimButton
              buttonMinClass={buttonMinClass}
              disabled={!canDoubleA}
              onClick={() => {
                if (!canDoubleA) return;
                setNumA((n) => n * 2);
                setDenA((d) => d * 2);
                onInteract('Pecahan senilai dibuat');
              }}
            >
              Kali 2 (Senilai)
            </SimButton>
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. World 4: GeometryMeasurerSim                                            */
/* -------------------------------------------------------------------------- */

const LENGTH_FACTORS: Record<string, number> = {
  km: 1000,
  hm: 100,
  dam: 10,
  m: 1,
  dm: 0.1,
  cm: 0.01,
  mm: 0.001,
};

/** Interactive unit converter, analog clock, Rupiah cash tray, angle protractor, and shape area measurer. */
export function GeometryMeasurerSim({ params, zone, buttonMinClass, onInteract }: SimulatorProps) {
  const mode = strParam(params, 'mode', 'angles');

  const [value, setValue] = useState(() => numParam(params, 'value', 3));
  const [toUnit, setToUnit] = useState(() => strParam(params, 'toUnit', 'm'));
  const fromUnit = strParam(params, 'fromUnit', 'km');

  const [hour, setHour] = useState(() => clamp(numParam(params, 'hour', 9), 0, 23));
  const [minute, setMinute] = useState(() => clamp(numParam(params, 'minute', 30), 0, 59));
  const [zoneOffset, setZoneOffset] = useState(() => clamp(numParam(params, 'zoneOffset', 1), 0, 2));

  const [paid, setPaid] = useState(() => numParam(params, 'paid', 50000));
  const totalPrice = numParam(params, 'total', 33500);

  const [angleA, setAngleA] = useState(() => clamp(numParam(params, 'angleA', 50), 10, 140));
  const [angleB, setAngleB] = useState(() => clamp(numParam(params, 'angleB', 60), 10, 140));

  const [width, setWidth] = useState(() => clamp(numParam(params, 'width', 8), 2, 16));
  const [height, setHeight] = useState(() => clamp(numParam(params, 'height', 5), 2, 12));
  const [radius, setRadius] = useState(() => clamp(numParam(params, 'radius', 7), 1, 14));

  if (mode === 'unit-convert') {
    const converted = (value * (LENGTH_FACTORS[fromUnit] ?? 1)) / (LENGTH_FACTORS[toUnit] ?? 1);
    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 110" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Tangga konversi satuan">
          <rect x={16} y={44} width={288} height={24} rx={6} className="fill-mq-surface stroke-mq-border" />
          <rect x={16} y={44} width={clamp(value * 24, 24, 288)} height={24} rx={6} className="fill-mq-primary/80" />
          <text x={160} y={28} textAnchor="middle" className="fill-mq-text text-[14px] font-bold">
            {value} {fromUnit} = {converted.toLocaleString('id-ID')} {toUnit}
          </text>
          <text x={160} y={92} textAnchor="middle" className="fill-mq-muted text-[11px]">
            Setiap turun 1 tangga dikali 10
          </text>
        </svg>
        <SimSlider
          id="sim-unit-value"
          label={`Nilai (${fromUnit})`}
          value={value}
          min={1}
          max={12}
          zone={zone}
          onChange={(v) => {
            setValue(v);
            onInteract(`Nilai satuan diubah ke ${v}`);
          }}
        />
        <div className="flex flex-wrap gap-2">
          {['m', 'cm', 'mm'].map((u) => (
            <SimButton
              key={u}
              buttonMinClass={buttonMinClass}
              active={toUnit === u}
              onClick={() => {
                setToUnit(u);
                onInteract(`Satuan tujuan: ${u}`);
              }}
            >
              Ke {u}
            </SimButton>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'time-zone') {
    const displayHour = (hour + zoneOffset) % 24;
    const zoneLabel = zoneOffset === 0 ? 'WIB' : zoneOffset === 1 ? 'WITA' : 'WIT';
    const minAngle = (minute / 60) * 2 * Math.PI - Math.PI / 2;
    const hrAngle = (((displayHour % 12) + minute / 60) / 12) * 2 * Math.PI - Math.PI / 2;

    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 130" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Jam analog zona waktu Indonesia">
          <circle cx={90} cy={65} r={50} className="fill-mq-surface stroke-mq-primary" strokeWidth={3} />
          <line x1={90} y1={65} x2={90 + Math.cos(hrAngle) * 28} y2={65 + Math.sin(hrAngle) * 28} stroke="#0f172a" strokeWidth={4} strokeLinecap="round" />
          <line x1={90} y1={65} x2={90 + Math.cos(minAngle) * 40} y2={65 + Math.sin(minAngle) * 40} stroke="#4f46e5" strokeWidth={2.5} strokeLinecap="round" />
          <circle cx={90} cy={65} r={3.5} className="fill-mq-primary" />
          <text x={225} y={60} textAnchor="middle" className="fill-mq-primary text-[22px] font-black">
            {String(displayHour).padStart(2, '0')}:{String(minute).padStart(2, '0')}
          </text>
          <text x={225} y={84} textAnchor="middle" className="fill-mq-text text-[13px] font-bold">
            Zona: {zoneLabel}
          </text>
        </svg>
        <div className="flex flex-wrap gap-2">
          {[
            { label: 'WIB (+0)', off: 0 },
            { label: 'WITA (+1)', off: 1 },
            { label: 'WIT (+2)', off: 2 },
          ].map((z) => (
            <SimButton
              key={z.label}
              buttonMinClass={buttonMinClass}
              active={zoneOffset === z.off}
              onClick={() => {
                setZoneOffset(z.off);
                onInteract(`Zona waktu diubah ke ${z.label}`);
              }}
            >
              {z.label}
            </SimButton>
          ))}
          <SimButton
            buttonMinClass={buttonMinClass}
            onClick={() => {
              const totalMin = hour * 60 + minute + 15;
              setHour(Math.floor(totalMin / 60) % 24);
              setMinute(totalMin % 60);
              onInteract('Waktu ditambah 15 menit');
            }}
          >
            +15 Menit
          </SimButton>
        </div>
      </div>
    );
  }

  if (mode === 'rupiah') {
    const change = paid - totalPrice;
    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 120" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Simulasi transaksi uang Rupiah">
          <rect x={16} y={16} width={132} height={54} rx={8} className="fill-mq-primary/20 stroke-mq-primary" strokeWidth={2} />
          <text x={82} y={38} textAnchor="middle" className="fill-mq-muted text-[10px] font-bold">
            Dibayar
          </text>
          <text x={82} y={58} textAnchor="middle" className="fill-mq-text text-[14px] font-black">
            {formatRupiah(paid)}
          </text>
          <rect x={172} y={16} width={132} height={54} rx={8} className="fill-mq-accent/20 stroke-mq-accent" strokeWidth={2} />
          <text x={238} y={38} textAnchor="middle" className="fill-mq-muted text-[10px] font-bold">
            Total Belanja
          </text>
          <text x={238} y={58} textAnchor="middle" className="fill-mq-text text-[14px] font-black">
            {formatRupiah(totalPrice)}
          </text>
          <text x={160} y={102} textAnchor="middle" className="fill-mq-primary text-[15px] font-black">
            {change >= 0 ? `Kembalian: ${formatRupiah(change)}` : `Kurang: ${formatRupiah(Math.abs(change))}`}
          </text>
        </svg>
        <div className="flex flex-wrap gap-2">
          {[10000, 20000, 50000, 100000].map((bill) => (
            <SimButton
              key={bill}
              buttonMinClass={buttonMinClass}
              active={paid === bill}
              onClick={() => {
                setPaid(bill);
                onInteract(`Nominal bayar diubah ke ${formatRupiah(bill)}`);
              }}
            >
              {formatRupiah(bill)}
            </SimButton>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'area-basic') {
    const area = width * height;
    const perim = 2 * (width + height);
    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 130" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Kisi luas dan keliling bangun datar">
          <rect
            x={40}
            y={18}
            width={width * 12}
            height={height * 8}
            rx={4}
            className="fill-mq-primary/25 stroke-mq-primary"
            strokeWidth={2.5}
          />
          <text x={40 + width * 6} y={14} textAnchor="middle" className="fill-mq-text text-[11px] font-bold">
            p = {width} cm
          </text>
          <text x={28} y={18 + height * 4} textAnchor="middle" className="fill-mq-text text-[11px] font-bold">
            {height}
          </text>
          <text x={250} y={56} textAnchor="middle" className="fill-mq-text text-[12px] font-bold">
            Luas = {area} cm²
          </text>
          <text x={250} y={78} textAnchor="middle" className="fill-mq-muted text-[12px] font-semibold">
            Keliling = {perim} cm
          </text>
        </svg>
        <div className="grid grid-cols-2 gap-3">
          <SimSlider
            id="sim-area-width"
            label="Panjang / Lebar"
            value={width}
            min={2}
            max={14}
            unit=" cm"
            zone={zone}
            onChange={(v) => {
              setWidth(v);
              onInteract('Panjang diubah');
            }}
          />
          <SimSlider
            id="sim-area-height"
            label="Tinggi"
            value={height}
            min={2}
            max={11}
            unit=" cm"
            zone={zone}
            onChange={(v) => {
              setHeight(v);
              onInteract('Tinggi diubah');
            }}
          />
        </div>
      </div>
    );
  }

  if (mode === 'circle-trap') {
    const circ = ((2 * 22 * radius) / 7).toFixed(1);
    const area = ((22 * radius * radius) / 7).toFixed(1);
    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 130" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Lingkaran dengan jari-jari r">
          <circle cx={90} cy={65} r={clamp(radius * 4, 14, 52)} className="fill-mq-primary/20 stroke-mq-primary" strokeWidth={3} />
          <line x1={90} y1={65} x2={90 + clamp(radius * 4, 14, 52)} y2={65} stroke="#0f172a" strokeWidth={2} />
          <text x={90 + clamp(radius * 2, 7, 26)} y={58} textAnchor="middle" className="fill-mq-text text-[11px] font-bold">
            r={radius}
          </text>
          <text x={235} y={56} textAnchor="middle" className="fill-mq-text text-[13px] font-bold">
            Keliling ≈ {circ}
          </text>
          <text x={235} y={80} textAnchor="middle" className="fill-mq-primary text-[13px] font-bold">
            Luas ≈ {area}
          </text>
        </svg>
        <SimSlider
          id="sim-circle-r"
          label="Jari-jari (r)"
          value={radius}
          min={1}
          max={14}
          zone={zone}
          onChange={(r) => {
            setRadius(r);
            onInteract(`Jari-jari diubah ke ${r}`);
          }}
        />
      </div>
    );
  }

  const safeB = clamp(angleB, 10, 170 - angleA);
  const angleC = 180 - angleA - safeB;
  const kindLabel = angleA < 90 ? 'Lancip' : angleA === 90 ? 'Siku-siku' : 'Tumpul';

  return (
    <div className="flex flex-col gap-3">
      <svg viewBox="0 0 320 130" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Busur derajat dan sudut segitiga">
        <polygon points="50,110 260,110 145,25" className="fill-mq-primary/20 stroke-mq-primary" strokeWidth={2.5} />
        <text x={78} y={102} className="fill-mq-text text-[11px] font-bold">
          A={angleA}°
        </text>
        <text x={212} y={102} className="fill-mq-text text-[11px] font-bold">
          B={safeB}°
        </text>
        <text x={145} y={52} textAnchor="middle" className="fill-mq-primary text-[11px] font-bold">
          C={angleC}°
        </text>
        <text x={245} y={28} textAnchor="middle" className="fill-mq-muted text-[11px] font-semibold">
          ∠A: {kindLabel}
        </text>
      </svg>
      <div className="grid grid-cols-2 gap-3">
        <SimSlider
          id="sim-angle-a"
          label="Sudut A"
          value={angleA}
          min={10}
          max={140}
          unit="°"
          zone={zone}
          onChange={(val) => {
            setAngleA(val);
            onInteract(`Sudut A diubah ke ${val}°`);
          }}
        />
        <SimSlider
          id="sim-angle-b"
          label="Sudut B"
          value={safeB}
          min={10}
          max={170 - angleA}
          unit="°"
          zone={zone}
          onChange={(val) => {
            setAngleB(val);
            onInteract(`Sudut B diubah ke ${val}°`);
          }}
        />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. World 5: NumberLineIntegerSim                                           */
/* -------------------------------------------------------------------------- */

function primeFactors(n: number): number[] {
  const res: number[] = [];
  let rem = Math.max(2, Math.round(n));
  let d = 2;
  while (rem > 1 && d * d <= rem) {
    while (rem % d === 0) {
      res.push(d);
      rem /= d;
    }
    d += 1;
  }
  if (rem > 1) res.push(rem);
  return res;
}

/** Interactive integer number line, prime factor tree, FPB/KPK strip, and powers visualizer. */
export function NumberLineIntegerSim({ params, buttonMinClass, onInteract }: SimulatorProps) {
  const mode = strParam(params, 'mode', 'line');
  const [target, setTarget] = useState(() => clamp(numParam(params, 'target', 36), 4, 100));
  const [valA, setValA] = useState(() => clamp(numParam(params, 'a', 12), 2, 36));
  const [valB, setValB] = useState(() => clamp(numParam(params, 'b', 18), 2, 36));
  const [base, setBase] = useState(() => clamp(numParam(params, 'base', 5), 2, 9));
  const [exp, setExp] = useState(() => clamp(numParam(params, 'exp', 2), 1, 4));

  const min = numParam(params, 'min', -10);
  const max = numParam(params, 'max', 10);
  const hasStart = typeof params.start === 'number';
  const hasFactor = typeof params.factorA === 'number';
  const [cursor, setCursor] = useState(() =>
    hasStart
      ? numParam(params, 'start', 0) + numParam(params, 'delta', 0)
      : hasFactor
        ? numParam(params, 'factorA', -3) * numParam(params, 'factorB', -4)
        : numParam(params, 'markerA', -4),
  );

  if (mode === 'prime-factor') {
    const factors = primeFactors(target);
    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 120" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Pohon faktor prima">
          <circle cx={160} cy={28} r={18} className="fill-mq-primary" />
          <text x={160} y={33} textAnchor="middle" className="fill-mq-primary-fg text-[13px] font-black">
            {target}
          </text>
          {factors.map((f, idx) => {
            const x = 40 + idx * (240 / Math.max(1, factors.length - 1 || 1));
            return (
              <g key={idx}>
                <line x1={160} y1={46} x2={x} y2={82} stroke="#64748b" strokeWidth={2} />
                <circle cx={x} cy={90} r={15} className="fill-mq-accent" />
                <text x={x} y={95} textAnchor="middle" className="fill-white text-[12px] font-bold">
                  {f}
                </text>
              </g>
            );
          })}
        </svg>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-bold text-mq-text">
            {target} = {factors.join(' × ')}
          </span>
          <div className="flex gap-2">
            <SimButton
              buttonMinClass={buttonMinClass}
              onClick={() => {
                setTarget((t) => Math.max(4, t - 2));
                onInteract('Bilangan faktor dikurangi');
              }}
            >
              -2
            </SimButton>
            <SimButton
              buttonMinClass={buttonMinClass}
              onClick={() => {
                setTarget((t) => Math.min(100, t + 2));
                onInteract('Bilangan faktor ditambah');
              }}
            >
              +2
            </SimButton>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'fpb-kpk') {
    const fpb = gcd(valA, valB);
    const kpk = lcm(valA, valB);
    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 120" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Pita kelipatan FPB dan KPK">
          <text x={16} y={32} className="fill-mq-text text-[12px] font-bold">
            Kelipatan {valA}: {[1, 2, 3, 4].map((k) => valA * k).join(', ')}
          </text>
          <text x={16} y={62} className="fill-mq-text text-[12px] font-bold">
            Kelipatan {valB}: {[1, 2, 3, 4].map((k) => valB * k).join(', ')}
          </text>
          <rect x={16} y={78} width={288} height={30} rx={8} className="fill-mq-primary/15 stroke-mq-primary" />
          <text x={160} y={97} textAnchor="middle" className="fill-mq-primary text-[13px] font-black">
            FPB({valA}, {valB}) = {fpb} | KPK = {kpk}
          </text>
        </svg>
        <div className="flex flex-wrap gap-2">
          <SimButton
            buttonMinClass={buttonMinClass}
            onClick={() => {
              setValA((v) => (v >= 24 ? 4 : v + 2));
              onInteract('Bilangan A diubah');
            }}
          >
            Ubah A ({valA})
          </SimButton>
          <SimButton
            buttonMinClass={buttonMinClass}
            onClick={() => {
              setValB((v) => (v >= 24 ? 6 : v + 2));
              onInteract('Bilangan B diubah');
            }}
          >
            Ubah B ({valB})
          </SimButton>
        </div>
      </div>
    );
  }

  if (mode === 'powers') {
    const result = Math.pow(base, exp);
    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 120" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Visualisasi perpangkatan">
          <rect x={24} y={20} width={clamp(base * 10, 20, 90)} height={clamp(base * 10, 20, 90)} rx={6} className="fill-mq-primary/25 stroke-mq-primary" strokeWidth={2} />
          <text x={200} y={60} textAnchor="middle" className="fill-mq-primary text-[22px] font-black">
            {base}^{exp} = {result}
          </text>
          <text x={200} y={84} textAnchor="middle" className="fill-mq-muted text-[12px]">
            {Array.from({ length: exp }, () => base).join(' × ')}
          </text>
        </svg>
        <div className="flex flex-wrap gap-2">
          <SimButton
            buttonMinClass={buttonMinClass}
            onClick={() => {
              setBase((b) => (b >= 9 ? 2 : b + 1));
              onInteract('Basis pangkat diubah');
            }}
          >
            +1 Basis ({base})
          </SimButton>
          <SimButton
            buttonMinClass={buttonMinClass}
            onClick={() => {
              setExp((e) => (e >= 4 ? 1 : e + 1));
              onInteract('Pangkat diubah');
            }}
          >
            +1 Pangkat ({exp})
          </SimButton>
        </div>
      </div>
    );
  }

  const clampedCursor = clamp(cursor, min, max);
  const ratio = (clampedCursor - min) / Math.max(1, max - min);
  const markerX = 24 + ratio * 272;
  const zeroX = 24 + ((0 - min) / Math.max(1, max - min)) * 272;

  return (
    <div className="flex flex-col gap-3">
      <svg viewBox="0 0 320 115" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Garis bilangan bulat interaktif">
        <line x1={20} y1={65} x2={300} y2={65} stroke="#475569" strokeWidth={3} />
        <line x1={zeroX} y1={52} x2={zeroX} y2={78} stroke="#0f172a" strokeWidth={2} />
        <text x={zeroX} y={94} textAnchor="middle" className="fill-mq-muted text-[11px] font-bold">
          0
        </text>
        <text x={24} y={94} textAnchor="middle" className="fill-mq-muted text-[10px]">
          {min}
        </text>
        <text x={296} y={94} textAnchor="middle" className="fill-mq-muted text-[10px]">
          {max}
        </text>
        <circle cx={markerX} cy={65} r={10} className="fill-mq-primary" />
        <text x={markerX} y={40} textAnchor="middle" className="fill-mq-primary text-[14px] font-black">
          {clampedCursor}
        </text>
      </svg>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-bold text-mq-text">Posisi saat ini: {clampedCursor}</span>
        <div className="flex gap-2">
          <SimButton
            buttonMinClass={buttonMinClass}
            onClick={() => {
              setCursor((c) => clamp(c - 1, min, max));
              onInteract('Penanda digeser ke kiri');
            }}
          >
            Geser -1
          </SimButton>
          <SimButton
            buttonMinClass={buttonMinClass}
            onClick={() => {
              setCursor((c) => clamp(c + 1, min, max));
              onInteract('Penanda digeser ke kanan');
            }}
          >
            Geser +1
          </SimButton>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. World 6: RatioSocialBarSim                                              */
/* -------------------------------------------------------------------------- */

/** Interactive ratio tape diagram, proportion/scale, speed-distance-time, and social arithmetic simulator. */
export function RatioSocialBarSim({ params, zone, buttonMinClass, onInteract }: SimulatorProps) {
  const mode = strParam(params, 'mode', 'ratio');
  const [a, setA] = useState(() => clamp(numParam(params, 'a', 12), 1, 60));
  const [b, setB] = useState(() => clamp(numParam(params, 'b', 18), 1, 60));
  const [simplified, setSimplified] = useState(false);

  const [speed, setSpeed] = useState(() => clamp(numParam(params, 'speedKmh', 60), 10, 120));
  const [hours, setHours] = useState(3);

  const [buyPrice] = useState(() => numParam(params, 'buyPrice', 40000));
  const [sellPrice, setSellPrice] = useState(() => numParam(params, 'sellPrice', 50000));

  const [price] = useState(() => numParam(params, 'price', 200000));
  const [d1, setD1] = useState(() => clamp(numParam(params, 'd1', 20), 0, 50));
  const [d2, setD2] = useState(() => clamp(numParam(params, 'd2', 10), 0, 50));

  const [principal] = useState(() => numParam(params, 'principal', 1000000));
  const [rate, setRate] = useState(() => clamp(numParam(params, 'rate', 6), 1, 15));
  const [months, setMonths] = useState(() => clamp(numParam(params, 'months', 8), 1, 24));

  if (mode === 'speed') {
    const distance = speed * hours;
    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 110" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Lintasan jarak kecepatan dan waktu">
          <line x1={20} y1={65} x2={300} y2={65} stroke="#64748b" strokeWidth={4} strokeDasharray="6 4" />
          <circle cx={clamp(20 + (distance / 480) * 260, 24, 292)} cy={55} r={12} className="fill-mq-primary" />
          <text x={160} y={26} textAnchor="middle" className="fill-mq-text text-[14px] font-bold">
            Jarak = {speed} km/jam × {hours} jam = {distance} km
          </text>
        </svg>
        <div className="grid grid-cols-2 gap-3">
          <SimSlider
            id="sim-speed-v"
            label="Kecepatan"
            value={speed}
            min={20}
            max={120}
            step={10}
            unit=" km/j"
            zone={zone}
            onChange={(v) => {
              setSpeed(v);
              onInteract('Kecepatan diubah');
            }}
          />
          <SimSlider
            id="sim-speed-t"
            label="Waktu"
            value={hours}
            min={1}
            max={6}
            unit=" jam"
            zone={zone}
            onChange={(t) => {
              setHours(t);
              onInteract('Waktu tempuh diubah');
            }}
          />
        </div>
      </div>
    );
  }

  if (mode === 'profit' || mode === 'discount-neto' || mode === 'tax-interest') {
    const afterD1 = price * (1 - d1 / 100);
    const afterD2 = afterD1 * (1 - d2 / 100);
    const interest = Math.round(principal * (rate / 100) * (months / 12));
    const diff = sellPrice - buyPrice;
    const summaryText =
      mode === 'profit'
        ? `${diff >= 0 ? 'Untung' : 'Rugi'} ${formatRupiah(Math.abs(diff))} (${Math.round((Math.abs(diff) / buyPrice) * 100)}%)`
        : mode === 'discount-neto'
          ? `Harga akhir setelah diskon ${d1}% lalu ${d2}% = ${formatRupiah(afterD2)}`
          : `Bunga ${months} bulan (${rate}%/th) = ${formatRupiah(interest)}`;

    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 110" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Pita aritmetika sosial">
          <rect x={20} y={26} width={280} height={24} rx={6} className="fill-mq-primary/80" />
          <rect
            x={20}
            y={60}
            width={
              mode === 'profit'
                ? clamp((sellPrice / Math.max(buyPrice, sellPrice)) * 280, 40, 280)
                : mode === 'discount-neto'
                  ? clamp((afterD2 / price) * 280, 40, 280)
                  : clamp((interest / principal) * 280 + 80, 40, 280)
            }
            height={24}
            rx={6}
            className="fill-mq-accent"
          />
        </svg>
        <p className="text-sm font-bold text-mq-text">{summaryText}</p>
        <div className="flex flex-wrap gap-2">
          {mode === 'profit' && (
            <SimButton
              buttonMinClass={buttonMinClass}
              onClick={() => {
                setSellPrice((p) => (p >= 70000 ? 35000 : p + 5000));
                onInteract('Harga jual diubah');
              }}
            >
              Ubah Harga Jual
            </SimButton>
          )}
          {mode === 'discount-neto' && (
            <>
              <SimButton
                buttonMinClass={buttonMinClass}
                onClick={() => {
                  setD1((v) => (v >= 40 ? 10 : v + 10));
                  onInteract('Diskon 1 diubah');
                }}
              >
                Diskon 1 ({d1}%)
              </SimButton>
              <SimButton
                buttonMinClass={buttonMinClass}
                onClick={() => {
                  setD2((v) => (v >= 30 ? 5 : v + 5));
                  onInteract('Diskon 2 diubah');
                }}
              >
                Diskon 2 ({d2}%)
              </SimButton>
            </>
          )}
          {mode === 'tax-interest' && (
            <>
              <SimButton
                buttonMinClass={buttonMinClass}
                onClick={() => {
                  setRate((r) => (r >= 12 ? 3 : r + 1));
                  onInteract('Suku bunga diubah');
                }}
              >
                Bunga {rate}%
              </SimButton>
              <SimButton
                buttonMinClass={buttonMinClass}
                onClick={() => {
                  setMonths((m) => (m >= 12 ? 4 : m + 2));
                  onInteract('Lama menabung diubah');
                }}
              >
                {months} Bulan
              </SimButton>
            </>
          )}
        </div>
      </div>
    );
  }

  const divisor = gcd(a, b);
  const simA = simplified ? a / divisor : a;
  const simB = simplified ? b / divisor : b;
  const maxAB = Math.max(a, b, 1);

  return (
    <div className="flex flex-col gap-3">
      <svg viewBox="0 0 320 115" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Pita perbandingan rasio">
        <text x={18} y={24} className="fill-mq-text text-[12px] font-bold">
          A = {a} {mode === 'proportion' ? `(Skala 1:${numParam(params, 'scale', 500000).toLocaleString('id-ID')})` : ''}
        </text>
        <rect x={18} y={32} width={clamp((a / maxAB) * 260, 24, 280)} height={22} rx={6} className="fill-mq-primary" />
        <text x={18} y={72} className="fill-mq-text text-[12px] font-bold">
          B = {b}
        </text>
        <rect x={18} y={80} width={clamp((b / maxAB) * 260, 24, 280)} height={22} rx={6} className="fill-mq-accent" />
      </svg>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-bold text-mq-text">
          Rasio: {simA} : {simB}
        </span>
        <div className="flex flex-wrap gap-2">
          <SimButton
            buttonMinClass={buttonMinClass}
            active={simplified}
            onClick={() => {
              setSimplified((s) => !s);
              onInteract('Rasio disederhanakan');
            }}
          >
            Sederhanakan
          </SimButton>
          <SimButton
            buttonMinClass={buttonMinClass}
            onClick={() => {
              setA((v) => clamp(v + 2, 1, 60));
              onInteract('Nilai A ditambah');
            }}
          >
            Tambah A
          </SimButton>
          <SimButton
            buttonMinClass={buttonMinClass}
            onClick={() => {
              setB((v) => clamp(v + 2, 1, 60));
              onInteract('Nilai B ditambah');
            }}
          >
            Tambah B
          </SimButton>
        </div>
      </div>
    </div>
  );
}
