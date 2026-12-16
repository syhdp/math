import { useState } from 'react';
import {
  SimButton,
  SimSlider,
  clamp,
  gcd,
  numListParam,
  numParam,
  strParam,
  type SimulatorProps,
} from './simUtils';

const PIE_COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ec4899', '#06b6d4', '#8b5cf6'];

/** Format a signed additive constant cleanly (` + 3`, ` - 2`, or `''` when zero). */
function formatSignedConst(val: number): string {
  if (val === 0) return '';
  return val > 0 ? ` + ${val}` : ` - ${Math.abs(val)}`;
}

/** Format rational coefficient `num / den` as reduced fraction `(p/q)` or integer without float noise. */
function formatRationalCoeff(num: number, den: number): string {
  if (den === 0) return '0';
  if (!Number.isInteger(num) || !Number.isInteger(den)) {
    return String(Number((num / den).toFixed(2)));
  }
  const sign = (num < 0) !== (den < 0) ? '-' : '';
  const absN = Math.abs(num);
  const absD = Math.abs(den);
  const g = gcd(absN, absD);
  const p = absN / g;
  const q = absD / g;
  if (q === 1) return p === 1 ? sign : `${sign}${p}`;
  return `(${sign}${p}/${q})`;
}

/* -------------------------------------------------------------------------- */
/* 7. World 7: AlgebraBalanceSim                                              */
/* -------------------------------------------------------------------------- */

/** Two-pan SVG balance scale and algebra tile simulator for expressions, PLSV, PtLSV, and SPLDV. */
export function AlgebraBalanceSim({ params, zone, buttonMinClass, onInteract }: SimulatorProps) {
  const mode = strParam(params, 'mode', 'plsv');

  const [xVal, setXVal] = useState(() => numParam(params, 'xVal', numParam(params, 'x', 2)));
  const [yVal, setYVal] = useState(() => numParam(params, 'y', 2));
  const [offset, setOffset] = useState(0);
  const [kVal, setKVal] = useState(() => numParam(params, 'k', 3));

  const a = numParam(params, 'a', 2);
  const b = numParam(params, 'b', 3);
  const c = numParam(params, 'c', -2);
  const rhs = numParam(params, 'rhs', 11);
  const coeff = numParam(params, 'coeff', 3);
  const constant = numParam(params, 'constant', 5);

  if (mode === 'substitute') {
    const val = coeff * xVal + constant;
    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 115" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Mesin substitusi aljabar">
          <rect x={24} y={24} width={86} height={54} rx={10} className="fill-mq-surface stroke-mq-primary" strokeWidth={2} />
          <text x={67} y={56} textAnchor="middle" className="fill-mq-text text-[14px] font-bold">
            x = {xVal}
          </text>
          <line x1={110} y1={51} x2={136} y2={51} stroke="#4f46e5" strokeWidth={3} />
          <rect x={136} y={20} width={160} height={62} rx={10} className="fill-mq-primary/15 stroke-mq-primary" strokeWidth={2} />
          <text x={216} y={46} textAnchor="middle" className="fill-mq-text text-[13px] font-bold">
            {coeff}({xVal}){formatSignedConst(constant)}
          </text>
          <text x={216} y={68} textAnchor="middle" className="fill-mq-primary text-[16px] font-black">
            = {val}
          </text>
        </svg>
        <SimSlider
          id="sim-alg-x"
          label="Nilai x"
          value={xVal}
          min={-5}
          max={10}
          zone={zone}
          onChange={(v) => {
            setXVal(v);
            onInteract(`Nilai x disubstitusi menjadi ${v}`);
          }}
        />
      </div>
    );
  }

  if (mode === 'like-terms' || mode === 'distributive') {
    const combined = a + b + c;
    const distX = kVal * a;
    const distC = kVal * b;
    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 115" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Blok suku sejenis dan sifat distributif">
          <rect x={20} y={22} width={280} height={70} rx={10} className="fill-mq-surface stroke-mq-border" />
          <text x={160} y={50} textAnchor="middle" className="fill-mq-text text-[14px] font-bold">
            {mode === 'like-terms'
              ? `${a}x ${b < 0 ? `- ${Math.abs(b)}x` : `+ ${b}x`} ${c < 0 ? `- ${Math.abs(c)}x` : `+ ${c}x`}`
              : `${kVal}(${a}x${formatSignedConst(b)})`}
          </text>
          <text x={160} y={76} textAnchor="middle" className="fill-mq-primary text-[16px] font-black">
            {mode === 'like-terms' ? `= ${combined}x` : `= ${distX}x${formatSignedConst(distC)}`}
          </text>
        </svg>
        <div className="flex flex-wrap gap-2">
          {mode === 'distributive' ? (
            <SimButton
              buttonMinClass={buttonMinClass}
              onClick={() => {
                setKVal((k) => (k >= 6 ? 1 : k + 1));
                onInteract('Pengali k diubah');
              }}
            >
              Ubah k ({kVal})
            </SimButton>
          ) : (
            <SimButton
              buttonMinClass={buttonMinClass}
              onClick={() => {
                setXVal((x) => x + 1);
                onInteract('Evaluasi suku sejenis diperbarui');
              }}
            >
              Uji x = {xVal} (Hasil: {combined * xVal})
            </SimButton>
          )}
        </div>
      </div>
    );
  }

  const targetX = numParam(params, 'x', 3);
  const targetY = numParam(params, 'y', 2);
  const targetS = targetX + targetY;
  const targetT = 2 * targetX + targetY;

  const leftVal = mode === 'spldv' ? 2 * xVal + yVal + offset : a * xVal + b + offset;
  const rightVal = mode === 'spldv' ? targetT + offset : rhs + offset;
  const diff = leftVal - rightVal;
  const tiltDeg = clamp(diff * 2.5, -16, 16);
  const balanced = Math.abs(diff) < 1e-6;

  return (
    <div className="flex flex-col gap-3">
      <svg viewBox="0 0 320 140" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Timbangan dua lengan persamaan aljabar">
        <polygon points="150,126 170,126 160,92" className="fill-mq-muted" />
        <g transform={`rotate(${tiltDeg} 160 72)`}>
          <line x1={48} y1={72} x2={272} y2={72} stroke="#475569" strokeWidth={4} strokeLinecap="round" />
          <rect x={22} y={36} width={108} height={32} rx={8} className="fill-mq-primary/20 stroke-mq-primary" strokeWidth={2} />
          <text x={76} y={56} textAnchor="middle" className="fill-mq-text text-[11px] font-bold">
            {mode === 'spldv'
              ? `2x+y${formatSignedConst(offset)} = ${leftVal}`
              : `${a}(${xVal})${formatSignedConst(b + offset)} = ${leftVal}`}
          </text>
          <rect x={190} y={36} width={108} height={32} rx={8} className="fill-mq-accent/20 stroke-mq-accent" strokeWidth={2} />
          <text x={244} y={56} textAnchor="middle" className="fill-mq-text text-[11px] font-bold">
            {mode === 'spldv' && offset !== 0
              ? `${targetT}${formatSignedConst(offset)} = ${rightVal}`
              : rightVal}
          </text>
        </g>
        <text x={160} y={20} textAnchor="middle" className={`text-[11px] font-black ${balanced ? 'fill-mq-accent' : 'fill-mq-primary'}`}>
          {mode === 'ptlsv'
            ? `${a}x${formatSignedConst(b + offset)} ${leftVal <= rightVal ? '≤' : '>'} ${rightVal} (${leftVal} vs ${rightVal})`
            : mode === 'spldv'
              ? `x+y=${xVal + yVal} (target ${targetS}) • ${balanced ? 'Seimbang!' : `Selisih: ${diff > 0 ? `+${diff}` : diff}`}`
              : balanced
                ? 'Seimbang! Solusi tepat!'
                : `Selisih kedua sisi: ${diff > 0 ? `+${diff}` : diff}`}
        </text>
      </svg>

      <div className="flex flex-wrap gap-2">
        <SimButton
          buttonMinClass={buttonMinClass}
          onClick={() => {
            setOffset((o) => o - 1);
            onInteract('Kedua sisi dikurangi 1');
          }}
        >
          Kurangi 1 kedua sisi
        </SimButton>
        <SimButton
          buttonMinClass={buttonMinClass}
          onClick={() => {
            setXVal((x) => x + 1);
            onInteract('Nilai uji x ditambah 1');
          }}
        >
          Tambah x ({xVal})
        </SimButton>
        {mode === 'spldv' && (
          <SimButton
            buttonMinClass={buttonMinClass}
            onClick={() => {
              setYVal((y) => (y >= 6 ? 0 : y + 1));
              onInteract('Nilai uji y diubah');
            }}
          >
            Ubah y ({yVal})
          </SimButton>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 8. World 8: Pythagoras3DNetSim                                             */
/* -------------------------------------------------------------------------- */

/** Interactive Pythagoras area-squares, parallel-line angles, similarity, 3D net folder, and transform grid. */
export function Pythagoras3DNetSim({ params, zone, buttonMinClass, onInteract }: SimulatorProps) {
  const mode = strParam(params, 'mode', 'pythagoras');

  const [a, setA] = useState(() => clamp(numParam(params, 'a', 3), 2, 12));
  const [b, setB] = useState(() => clamp(numParam(params, 'b', 4), 2, 12));
  const [foldPct, setFoldPct] = useState(25);
  const [angle, setAngle] = useState(() => clamp(numParam(params, 'angle', 65), 20, 160));
  const [scale, setScale] = useState(() => clamp(numParam(params, 'scale', 3), 1, 5));
  const [transformMode, setTransformMode] = useState<'translate' | 'reflect' | 'rotate'>('translate');

  if (mode === 'prism-box' || mode === 'cylinder-cone') {
    const length = numParam(params, 'length', 6);
    const width = numParam(params, 'width', 4);
    const height = numParam(params, 'height', 5);
    const radius = numParam(params, 'radius', 7);
    const foldRatio = foldPct / 100;
    const flapOffset = Math.round((1 - foldRatio) * 34);

    const surfaceArea =
      mode === 'prism-box'
        ? 2 * (length * width + length * height + width * height)
        : Math.round(2 * (22 / 7) * radius * (radius + height));
    const volume =
      mode === 'prism-box'
        ? length * width * height
        : Math.round((22 / 7) * radius * radius * height);

    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 140" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Jaring-jaring bangun ruang 3D">
          {mode === 'prism-box' ? (
            <g>
              <rect x={125} y={48} width={60} height={44} className="fill-mq-primary/30 stroke-mq-primary" strokeWidth={2} />
              <rect x={125} y={48 - flapOffset} width={60} height={Math.max(12, flapOffset)} className="fill-mq-accent/30 stroke-mq-accent" strokeWidth={1.5} />
              <rect x={125} y={92} width={60} height={Math.max(12, flapOffset)} className="fill-mq-accent/30 stroke-mq-accent" strokeWidth={1.5} />
              <rect x={125 - flapOffset} y={48} width={Math.max(12, flapOffset)} height={44} className="fill-mq-primary/20 stroke-mq-primary" strokeWidth={1.5} />
              <rect x={185} y={48} width={Math.max(12, flapOffset)} height={44} className="fill-mq-primary/20 stroke-mq-primary" strokeWidth={1.5} />
            </g>
          ) : (
            <g>
              <ellipse cx={160} cy={36 + foldRatio * 14} rx={36} ry={12 - foldRatio * 4} className="fill-mq-accent/30 stroke-mq-accent" strokeWidth={2} />
              <rect x={124} y={48} width={72} height={48} className="fill-mq-primary/25 stroke-mq-primary" strokeWidth={2} />
              <ellipse cx={160} cy={108 - foldRatio * 12} rx={36} ry={12 - foldRatio * 4} className="fill-mq-accent/30 stroke-mq-accent" strokeWidth={2} />
            </g>
          )}
          <text x={160} y={132} textAnchor="middle" className="fill-mq-text text-[11px] font-bold">
            Lipatan: {foldPct}% | Luas Permukaan ≈ {surfaceArea} | Volume ≈ {volume}
          </text>
        </svg>
        <SimSlider
          id="sim-fold-net"
          label="Lipat Jaring-jaring"
          value={foldPct}
          min={0}
          max={100}
          step={5}
          unit="%"
          zone={zone}
          onChange={(v) => {
            setFoldPct(v);
            onInteract(`Jaring-jaring dilipat ${v}%`);
          }}
        />
      </div>
    );
  }

  if (mode === 'parallel-angles') {
    const supp = 180 - angle;
    const rad = (angle * Math.PI) / 180;
    const dx = Math.cos(rad) * 55;
    const dy = Math.sin(rad) * 55;
    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 120" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Garis sejajar dipotong garis transversal">
          <line x1={30} y1={40} x2={290} y2={40} stroke="#475569" strokeWidth={3} />
          <line x1={30} y1={84} x2={290} y2={84} stroke="#475569" strokeWidth={3} />
          <line x1={160 - dx} y1={62 + dy} x2={160 + dx} y2={62 - dy} stroke="#4f46e5" strokeWidth={3} />
          <text x={235} y={28} className="fill-mq-primary text-[11px] font-bold">
            Sehadap: {angle}°
          </text>
          <text x={235} y={108} className="fill-mq-accent text-[11px] font-bold">
            Pelurus: {supp}°
          </text>
        </svg>
        <SimSlider
          id="sim-parallel-angle"
          label="Sudut Transversal"
          value={angle}
          min={25}
          max={155}
          unit="°"
          zone={zone}
          onChange={(v) => {
            setAngle(v);
            onInteract(`Sudut transversal diubah ke ${v}°`);
          }}
        />
      </div>
    );
  }

  if (mode === 'similarity') {
    const sb = numParam(params, 'smallBase', 4);
    const sh = numParam(params, 'smallHeight', 3);
    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 125" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Dua segitiga sebangun">
          <polygon points="30,105 70,105 30,75" className="fill-mq-primary/30 stroke-mq-primary" strokeWidth={2} />
          <polygon
            points={`140,105 ${140 + sb * scale * 9},105 140,${105 - sh * scale * 7}`}
            className="fill-mq-accent/30 stroke-mq-accent"
            strokeWidth={2}
          />
          <text x={230} y={32} textAnchor="middle" className="fill-mq-text text-[12px] font-bold">
            Skala k = {scale} → Alas: {sb * scale}, Tinggi: {sh * scale}
          </text>
        </svg>
        <SimSlider
          id="sim-sim-scale"
          label="Faktor Skala (k)"
          value={scale}
          min={1}
          max={4}
          step={0.5}
          zone={zone}
          onChange={(s) => {
            setScale(s);
            onInteract(`Skala kesebangunan diubah ke ${s}`);
          }}
        />
      </div>
    );
  }

  if (mode === 'transform') {
    const x = numParam(params, 'x', 3);
    const y = numParam(params, 'y', 2);
    const dx = numParam(params, 'dx', 4);
    const dy = numParam(params, 'dy', -1);
    const img =
      transformMode === 'translate'
        ? { x: x + dx, y: y + dy }
        : transformMode === 'reflect'
          ? { x: -x, y }
          : { x: -y, y: x };
    const toSvg = (px: number, py: number) => ({ cx: 160 + px * 12, cy: 65 - py * 10 });
    const p0 = toSvg(x, y);
    const p1 = toSvg(img.x, img.y);

    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 130" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Bidang koordinat transformasi geometri">
          <line x1={20} y1={65} x2={300} y2={65} stroke="#94a3b8" strokeWidth={1.5} />
          <line x1={160} y1={10} x2={160} y2={120} stroke="#94a3b8" strokeWidth={1.5} />
          <circle cx={p0.cx} cy={p0.cy} r={6} className="fill-mq-primary" />
          <circle cx={p1.cx} cy={p1.cy} r={6} className="fill-mq-accent" />
          <text x={160} y={124} textAnchor="middle" className="fill-mq-text text-[11px] font-bold">
            Asal ({x}, {y}) → Bayangan ({img.x}, {img.y})
          </text>
        </svg>
        <div className="flex flex-wrap gap-2">
          {(['translate', 'reflect', 'rotate'] as const).map((t) => (
            <SimButton
              key={t}
              buttonMinClass={buttonMinClass}
              active={transformMode === t}
              onClick={() => {
                setTransformMode(t);
                onInteract(`Mode transformasi: ${t}`);
              }}
            >
              {t === 'translate' ? 'Translasi' : t === 'reflect' ? 'Refleksi Sb-Y' : 'Rotasi 90°'}
            </SimButton>
          ))}
        </div>
      </div>
    );
  }

  const c = Math.hypot(a, b);
  return (
    <div className="flex flex-col gap-3">
      <svg viewBox="0 0 320 130" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Segitiga siku-siku dan persegi Pythagoras">
        <rect x={85 - a * 5} y={96 - a * 5} width={a * 5} height={a * 5} className="fill-mq-primary/20 stroke-mq-primary" />
        <rect x={85} y={96} width={b * 6} height={b * 3} className="fill-mq-accent/20 stroke-mq-accent" />
        <polygon points={`85,96 ${85 + b * 6},96 85,${96 - a * 5}`} className="fill-mq-surface stroke-mq-text" strokeWidth={2} />
        <text x={230} y={54} textAnchor="middle" className="fill-mq-text text-[13px] font-bold">
          {a}² + {b}² = {a * a + b * b}
        </text>
        <text x={230} y={76} textAnchor="middle" className="fill-mq-primary text-[15px] font-black">
          c = {Number.isInteger(c) ? c : c.toFixed(2)}
        </text>
      </svg>
      <div className="grid grid-cols-2 gap-3">
        <SimSlider
          id="sim-pyth-a"
          label="Sisi Tegak (a)"
          value={a}
          min={2}
          max={12}
          zone={zone}
          onChange={(v) => {
            setA(v);
            onInteract(`Sisi a diubah ke ${v}`);
          }}
        />
        <SimSlider
          id="sim-pyth-b"
          label="Sisi Alas (b)"
          value={b}
          min={2}
          max={12}
          zone={zone}
          onChange={(v) => {
            setB(v);
            onInteract(`Sisi b diubah ke ${v}`);
          }}
        />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 9. World 9: DataChartProbabilitySim                                        */
/* -------------------------------------------------------------------------- */

/** Interactive chart switcher, central tendency/spread plot, counting rules, and probability spinner. */
export function DataChartProbabilitySim({ params, buttonMinClass, onInteract }: SimulatorProps) {
  const mode = strParam(params, 'mode', 'probability');
  const [values, setValues] = useState(() => numListParam(params, 'values', numListParam(params, 'dataset', [20, 35, 25, 20])));
  const [chartType, setChartType] = useState<'bar' | 'pie'>('bar');
  const [nVal, setNVal] = useState(() => clamp(numParam(params, 'n', 5), 2, 8));
  const [rVal, setRVal] = useState(() => clamp(numParam(params, 'r', numParam(params, 'k', 2)), 1, 6));
  const [useCombination, setUseCombination] = useState(false);

  const [favorable, setFavorable] = useState(() => clamp(numParam(params, 'favorable', 2), 1, 10));
  const totalSectors = clamp(numParam(params, 'total', 6), 2, 12);
  const [spinAngle, setSpinAngle] = useState(0);
  const [spinCount, setSpinCount] = useState(0);
  const [hitCount, setHitCount] = useState(0);

  if (mode === 'probability') {
    const prob = (favorable / totalSectors).toFixed(2);
    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 130" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Roda peluang interaktif">
          <g transform="translate(88, 65)">
            {Array.from({ length: totalSectors }, (_, i) => {
              const a0 = (i / totalSectors) * 2 * Math.PI - Math.PI / 2;
              const a1 = ((i + 1) / totalSectors) * 2 * Math.PI - Math.PI / 2;
              const x0 = Math.cos(a0) * 48;
              const y0 = Math.sin(a0) * 48;
              const x1 = Math.cos(a1) * 48;
              const y1 = Math.sin(a1) * 48;
              const isFav = i < favorable;
              return (
                <path
                  key={i}
                  d={`M 0 0 L ${x0} ${y0} A 48 48 0 0 1 ${x1} ${y1} Z`}
                  className={isFav ? 'fill-mq-primary/80 stroke-white' : 'fill-mq-surface stroke-mq-border'}
                  strokeWidth={1.5}
                />
              );
            })}
            <g transform={`rotate(${spinAngle})`}>
              <line x1={0} y1={0} x2={0} y2={-36} stroke="#ef4444" strokeWidth={3} strokeLinecap="round" />
              <circle cx={0} cy={0} r={5} fill="#ef4444" />
            </g>
          </g>
          <text x={225} y={48} textAnchor="middle" className="fill-mq-text text-[13px] font-bold">
            P(A) = {favorable}/{totalSectors} ({prob})
          </text>
          <text x={225} y={74} textAnchor="middle" className="fill-mq-muted text-[12px]">
            Putaran: {spinCount} | Kena: {hitCount}
          </text>
        </svg>
        <div className="flex flex-wrap gap-2">
          <SimButton
            buttonMinClass={buttonMinClass}
            onClick={() => {
              const nextSector = (spinCount * 7 + 3) % totalSectors;
              setSpinAngle((prev) => prev + 137);
              setSpinCount((c) => c + 1);
              if (nextSector < favorable) setHitCount((h) => h + 1);
              onInteract('Roda peluang diputar');
            }}
          >
            Putar Roda
          </SimButton>
          <SimButton
            buttonMinClass={buttonMinClass}
            onClick={() => {
              setFavorable((f) => (f >= totalSectors ? 1 : f + 1));
              onInteract('Sektor peluang diubah');
            }}
          >
            Ubah Sektor ({favorable}/{totalSectors})
          </SimButton>
        </div>
      </div>
    );
  }

  if (mode === 'counting-rules' || mode === 'perm-comb') {
    const factorial = (m: number): number => (m <= 1 ? 1 : m * factorial(m - 1));
    const safeR = Math.min(rVal, nVal);
    const perm = factorial(nVal) / factorial(nVal - safeR);
    const comb = perm / factorial(safeR);
    const displayVal = mode === 'counting-rules' ? factorial(nVal) : useCombination ? comb : perm;

    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 115" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Diagram pencacahan permutasi dan kombinasi">
          {Array.from({ length: safeR }, (_, idx) => (
            <g key={idx}>
              <rect x={30 + idx * 54} y={24} width={44} height={44} rx={8} className="fill-mq-primary/20 stroke-mq-primary" strokeWidth={2} />
              <text x={52 + idx * 54} y={51} textAnchor="middle" className="fill-mq-text text-[14px] font-bold">
                {nVal - idx}
              </text>
            </g>
          ))}
          <text x={160} y={96} textAnchor="middle" className="fill-mq-primary text-[14px] font-black">
            {mode === 'counting-rules'
              ? `${nVal}! = ${displayVal}`
              : useCombination
                ? `C(${nVal}, ${safeR}) = ${displayVal}`
                : `P(${nVal}, ${safeR}) = ${displayVal}`}
          </text>
        </svg>
        <div className="flex flex-wrap gap-2">
          <SimButton
            buttonMinClass={buttonMinClass}
            onClick={() => {
              setNVal((n) => (n >= 7 ? 3 : n + 1));
              onInteract('Nilai n diubah');
            }}
          >
            Ubah n ({nVal})
          </SimButton>
          <SimButton
            buttonMinClass={buttonMinClass}
            onClick={() => {
              setRVal((r) => (r >= nVal ? 1 : r + 1));
              onInteract('Nilai r diubah');
            }}
          >
            Ubah r ({safeR})
          </SimButton>
          {mode === 'perm-comb' && (
            <SimButton
              buttonMinClass={buttonMinClass}
              active={useCombination}
              onClick={() => {
                setUseCombination((u) => !u);
                onInteract('Mode permutasi/kombinasi diganti');
              }}
            >
              {useCombination ? 'Pakai Permutasi' : 'Pakai Kombinasi'}
            </SimButton>
          )}
        </div>
      </div>
    );
  }

  const maxV = Math.max(...values, 1);
  const sum = values.reduce((acc, v) => acc + v, 0);
  const mean = (sum / values.length).toFixed(1);
  const sorted = [...values].sort((x, y) => x - y);
  const mid = Math.floor(sorted.length / 2);
  const rawMedian =
    sorted.length === 0
      ? 0
      : sorted.length % 2 === 0
        ? (sorted[mid - 1] + sorted[mid]) / 2
        : sorted[mid];
  const median = Number.isInteger(rawMedian) ? String(rawMedian) : String(Number(rawMedian.toFixed(2)));
  const range = sorted[sorted.length - 1] - sorted[0];

  const pieSlices = (() => {
    if (sum <= 0) return [];
    let angle = -Math.PI / 2;
    const radius = 40;
    return values.map((v, idx) => {
      const frac = Math.max(0, v) / sum;
      const sweep = frac * 2 * Math.PI;
      const startAngle = angle;
      const endAngle = angle + sweep;
      angle = endAngle;
      const x0 = Math.cos(startAngle) * radius;
      const y0 = Math.sin(startAngle) * radius;
      const x1 = Math.cos(endAngle) * radius;
      const y1 = Math.sin(endAngle) * radius;
      const largeArc = sweep > Math.PI ? 1 : 0;
      const d =
        frac >= 0.9999
          ? `M 0 ${-radius} A ${radius} ${radius} 0 1 1 0 ${radius} A ${radius} ${radius} 0 1 1 0 ${-radius} Z`
          : `M 0 0 L ${x0.toFixed(2)} ${y0.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`;
      return { idx, v, pct: Math.round(frac * 100), d, color: PIE_COLORS[idx % PIE_COLORS.length] };
    });
  })();

  return (
    <div className="flex flex-col gap-3">
      <svg viewBox="0 0 320 125" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Diagram data dan statistika">
        {chartType === 'bar' ? (
          values.map((v, idx) => {
            const h = Math.max(12, Math.round((v / maxV) * 76));
            const x = 32 + idx * 54;
            return (
              <g key={idx}>
                <rect x={x} y={96 - h} width={34} height={h} rx={5} className="fill-mq-primary" />
                <text x={x + 17} y={90 - h} textAnchor="middle" className="fill-mq-text text-[11px] font-bold">
                  {v}
                </text>
              </g>
            );
          })
        ) : (
          <>
            <g transform="translate(96, 56)">
              {pieSlices.length > 0 ? (
                pieSlices.map((slice) => (
                  <path
                    key={slice.idx}
                    data-testid={`pie-slice-${slice.idx}`}
                    d={slice.d}
                    fill={slice.color}
                    stroke="#ffffff"
                    strokeWidth={1.5}
                  />
                ))
              ) : (
                <circle cx={0} cy={0} r={40} className="fill-mq-primary/30 stroke-mq-primary" strokeWidth={2} />
              )}
            </g>
            {pieSlices.map((slice, i) => (
              <g key={slice.idx} transform={`translate(168, ${24 + i * 18})`}>
                <rect x={0} y={-8} width={10} height={10} rx={2} fill={slice.color} />
                <text x={16} y={1} className="fill-mq-text text-[11px] font-bold">
                  Data {i + 1}: {slice.v} ({slice.pct}%)
                </text>
              </g>
            ))}
          </>
        )}
        <text x={160} y={116} textAnchor="middle" className="fill-mq-muted text-[11px] font-bold">
          Mean: {mean} | Median: {median} | Jangkauan: {range}
        </text>
      </svg>
      <div className="flex flex-wrap gap-2">
        <SimButton
          buttonMinClass={buttonMinClass}
          onClick={() => {
            setValues((arr) => arr.map((v, idx) => (idx === 0 ? (v >= 40 ? 5 : v + 5) : v)));
            onInteract('Data pertama diperbarui');
          }}
        >
          Ubah Data Pertama
        </SimButton>
        {mode === 'charts' && (
          <SimButton
            buttonMinClass={buttonMinClass}
            active={chartType === 'pie'}
            onClick={() => {
              setChartType((t) => (t === 'bar' ? 'pie' : 'bar'));
              onInteract('Jenis diagram diganti');
            }}
          >
            {chartType === 'bar' ? 'Diagram Lingkaran' : 'Diagram Batang'}
          </SimButton>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 10. World 10: FunctionParabolaPlotterSim                                   */
/* -------------------------------------------------------------------------- */

/** Live SVG Cartesian plotter for linear, quadratic parabola, exponential, logarithm, and sequences. */
export function FunctionParabolaPlotterSim({ params, zone, buttonMinClass, onInteract }: SimulatorProps) {
  const mode = strParam(params, 'mode', 'parabola');

  const [a, setA] = useState(() => numParam(params, 'a', 1));
  const [b, setB] = useState(() => numParam(params, 'b', -4));
  const [c, setC] = useState(() => numParam(params, 'c', 3));
  const [m, setM] = useState(() => numParam(params, 'm', 2));
  const [xInput, setXInput] = useState(() => numParam(params, 'x', 2));
  const [base, setBase] = useState(() => clamp(numParam(params, 'base', 2), 2, 5));
  const [diff, setDiff] = useState(() => numParam(params, 'diff', 4));

  const evalY = (x: number): number => {
    if (mode === 'parabola') return a * x * x + b * x + c;
    if (mode === 'exponent') return Math.pow(base, x / 2);
    if (mode === 'logarithm') return x > 0.2 ? Math.log(x) / Math.log(base) : -3;
    return m * x + c;
  };

  const toSvgX = (x: number) => 160 + x * 18;
  const toSvgY = (y: number) => clamp(82 - y * 8, 10, 146);

  const pathPoints = Array.from({ length: 41 }, (_, i) => {
    const x = -6 + i * 0.3;
    return `${i === 0 ? 'M' : 'L'} ${toSvgX(x).toFixed(1)} ${toSvgY(evalY(x)).toFixed(1)}`;
  }).join(' ');

  if (mode === 'sequence') {
    const a1 = numParam(params, 'a1', 3);
    const nTerms = clamp(numParam(params, 'n', 6), 4, 8);
    const seq = Array.from({ length: nTerms }, (_, i) => a1 + i * diff);
    const maxS = Math.max(...seq, 1);

    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 135" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Grafik suku barisan bilangan">
          {seq.map((val, idx) => {
            const h = Math.max(10, Math.round((val / maxS) * 84));
            const x = 22 + idx * 42;
            return (
              <g key={idx}>
                <rect x={x} y={108 - h} width={26} height={h} rx={4} className="fill-mq-primary" />
                <text x={x + 13} y={102 - h} textAnchor="middle" className="fill-mq-text text-[10px] font-bold">
                  {val}
                </text>
              </g>
            );
          })}
          <text x={160} y={128} textAnchor="middle" className="fill-mq-muted text-[11px] font-bold">
            U₁={a1}, beda b={diff} → Suku ke-{nTerms} = {seq[seq.length - 1]}
          </text>
        </svg>
        <SimSlider
          id="sim-seq-diff"
          label="Beda (b)"
          value={diff}
          min={1}
          max={10}
          zone={zone}
          onChange={(v) => {
            setDiff(v);
            onInteract(`Beda barisan diubah ke ${v}`);
          }}
        />
      </div>
    );
  }

  const disc = b * b - 4 * a * c;
  const vertexX = a !== 0 ? -b / (2 * a) : 0;
  const vertexY = a * vertexX * vertexX + b * vertexX + c;

  return (
    <div className="flex flex-col gap-3">
      <svg viewBox="0 0 320 155" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Plotter grafik fungsi Kartesius">
        <line x1={16} y1={82} x2={304} y2={82} stroke="#94a3b8" strokeWidth={1.5} />
        <line x1={160} y1={10} x2={160} y2={146} stroke="#94a3b8" strokeWidth={1.5} />
        <path d={pathPoints} fill="none" stroke="#4f46e5" strokeWidth={3} strokeLinecap="round" />
        {mode === 'parabola' && a !== 0 && (
          <circle cx={toSvgX(vertexX)} cy={toSvgY(vertexY)} r={5.5} className="fill-mq-accent" />
        )}
        <text x={160} y={150} textAnchor="middle" className="fill-mq-text text-[11px] font-bold">
          {mode === 'parabola'
            ? `f(x) = ${a}x² + (${b})x + (${c}) | D = ${disc}`
            : mode === 'exponent'
              ? `y = ${base}^x`
              : mode === 'logarithm'
                ? `y = ^${base}log(x)`
                : `f(${xInput}) = ${m}(${xInput}) + (${c}) = ${m * xInput + c}`}
        </text>
      </svg>

      {mode === 'parabola' ? (
        <div className="grid grid-cols-3 gap-2">
          <SimSlider
            id="sim-para-a"
            label="Koefisien a"
            value={a}
            min={-3}
            max={3}
            step={0.5}
            zone={zone}
            onChange={(v) => {
              setA(v);
              onInteract(`Koefisien a diubah ke ${v}`);
            }}
          />
          <SimSlider
            id="sim-para-b"
            label="Koefisien b"
            value={b}
            min={-6}
            max={6}
            zone={zone}
            onChange={(v) => {
              setB(v);
              onInteract(`Koefisien b diubah ke ${v}`);
            }}
          />
          <SimSlider
            id="sim-para-c"
            label="Konstanta c"
            value={c}
            min={-5}
            max={5}
            zone={zone}
            onChange={(v) => {
              setC(v);
              onInteract(`Konstanta c diubah ke ${v}`);
            }}
          />
        </div>
      ) : mode === 'exponent' || mode === 'logarithm' ? (
        <SimSlider
          id="sim-exp-base"
          label="Basis"
          value={base}
          min={2}
          max={5}
          zone={zone}
          onChange={(v) => {
            setBase(v);
            onInteract(`Basis diubah ke ${v}`);
          }}
        />
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <SimSlider
            id="sim-lin-m"
            label="Gradien m"
            value={m}
            min={-4}
            max={4}
            zone={zone}
            onChange={(v) => {
              setM(v);
              onInteract(`Gradien diubah ke ${v}`);
            }}
          />
          <SimButton
            buttonMinClass={buttonMinClass}
            onClick={() => {
              setXInput((x) => (x >= 5 ? -2 : x + 1));
              onInteract('Nilai x fungsi diubah');
            }}
          >
            Uji x = {xInput}
          </SimButton>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 11. World 11: UnitCircleTrigSim                                            */
/* -------------------------------------------------------------------------- */

/** Interactive unit circle with sin/cos projections, right triangle, trig laws, vectors, and 2x2 matrices. */
export function UnitCircleTrigSim({ params, zone, buttonMinClass, onInteract }: SimulatorProps) {
  const mode = strParam(params, 'mode', 'unit-circle');

  const [angleDeg, setAngleDeg] = useState(() => clamp(numParam(params, 'angleDeg', numParam(params, 'angleC', 120)), 0, 360));
  const [opp, setOpp] = useState(() => clamp(numParam(params, 'opp', 3), 1, 12));
  const [adj, setAdj] = useState(() => clamp(numParam(params, 'adj', 4), 1, 12));
  const [ax, setAx] = useState(() => numParam(params, 'ax', 3));
  const [ay, setAy] = useState(() => numParam(params, 'ay', 4));
  const [matA, setMatA] = useState(() => numParam(params, 'a', numParam(params, 'a11', 4)));
  const [matB, setMatB] = useState(() => numParam(params, 'b', numParam(params, 'a12', 3)));
  const matC = numParam(params, 'c', numParam(params, 'a21', 2));
  const matD = numParam(params, 'd', numParam(params, 'a22', 2));

  if (mode === 'right-triangle') {
    const hyp = Math.hypot(opp, adj);
    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 130" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Segitiga siku-siku trigonometri">
          <polygon points={`45,105 ${45 + adj * 12},105 45,${105 - opp * 8}`} className="fill-mq-primary/20 stroke-mq-primary" strokeWidth={2.5} />
          <text x={225} y={48} textAnchor="middle" className="fill-mq-text text-[12px] font-bold">
            sin θ = {(opp / hyp).toFixed(2)} | cos θ = {(adj / hyp).toFixed(2)}
          </text>
          <text x={225} y={72} textAnchor="middle" className="fill-mq-primary text-[12px] font-bold">
            tan θ = {(opp / adj).toFixed(2)} | r = {hyp.toFixed(2)}
          </text>
        </svg>
        <div className="grid grid-cols-2 gap-3">
          <SimSlider
            id="sim-trig-opp"
            label="Sisi Depan"
            value={opp}
            min={1}
            max={10}
            zone={zone}
            onChange={(v) => {
              setOpp(v);
              onInteract('Sisi depan diubah');
            }}
          />
          <SimSlider
            id="sim-trig-adj"
            label="Sisi Samping"
            value={adj}
            min={1}
            max={10}
            zone={zone}
            onChange={(v) => {
              setAdj(v);
              onInteract('Sisi samping diubah');
            }}
          />
        </div>
      </div>
    );
  }

  if (mode === 'trig-laws') {
    const sideA = clamp(numParam(params, 'sideA', 6), 2, 15);
    const sideB = clamp(numParam(params, 'sideB', 8), 2, 15);
    const radC = (angleDeg * Math.PI) / 180;
    const sideC = Math.sqrt(Math.max(0.01, sideA * sideA + sideB * sideB - 2 * sideA * sideB * Math.cos(radC)));
    const area = 0.5 * sideA * sideB * Math.sin(radC);

    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 130" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Aturan sinus, cosinus, dan luas segitiga">
          <polygon
            points={`40,108 ${40 + sideB * 14},108 ${40 + Math.cos(radC) * sideA * 12},${108 - Math.sin(radC) * sideA * 12}`}
            className="fill-mq-primary/20 stroke-mq-primary"
            strokeWidth={2.5}
          />
          <text x={225} y={48} textAnchor="middle" className="fill-mq-text text-[12px] font-bold">
            a={sideA}, b={sideB}, ∠C={angleDeg}°
          </text>
          <text x={225} y={72} textAnchor="middle" className="fill-mq-primary text-[12px] font-bold">
            c ≈ {sideC.toFixed(2)} | Luas ≈ {area.toFixed(2)}
          </text>
        </svg>
        <SimSlider
          id="sim-trig-law-c"
          label="Sudut Apit C"
          value={angleDeg}
          min={15}
          max={165}
          step={5}
          unit="°"
          zone={zone}
          onChange={(v) => {
            setAngleDeg(v);
            onInteract(`Sudut apit C diubah ke ${v}°`);
          }}
        />
      </div>
    );
  }

  if (mode === 'vector') {
    const bx = numParam(params, 'bx', 1);
    const by = numParam(params, 'by', -2);
    const dot = ax * bx + ay * by;
    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 130" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Plotter vektor 2D">
          <line x1={20} y1={70} x2={300} y2={70} stroke="#94a3b8" strokeWidth={1.5} />
          <line x1={160} y1={10} x2={160} y2={120} stroke="#94a3b8" strokeWidth={1.5} />
          <line x1={160} y1={70} x2={160 + ax * 14} y2={70 - ay * 10} stroke="#4f46e5" strokeWidth={3} />
          <line x1={160} y1={70} x2={160 + bx * 14} y2={70 - by * 10} stroke="#10b981" strokeWidth={3} />
          <text x={160} y={122} textAnchor="middle" className="fill-mq-text text-[11px] font-bold">
            u=({ax},{ay}), v=({bx},{by}) | u+v=({ax + bx},{ay + by}) | u·v = {dot}
          </text>
        </svg>
        <div className="grid grid-cols-2 gap-3">
          <SimSlider
            id="sim-vec-ax"
            label="Komponen u_x"
            value={ax}
            min={-6}
            max={6}
            zone={zone}
            onChange={(v) => {
              setAx(v);
              onInteract('Vektor u_x diubah');
            }}
          />
          <SimSlider
            id="sim-vec-ay"
            label="Komponen u_y"
            value={ay}
            min={-5}
            max={5}
            zone={zone}
            onChange={(v) => {
              setAy(v);
              onInteract('Vektor u_y diubah');
            }}
          />
        </div>
      </div>
    );
  }

  if (mode === 'matrix-mul' || mode === 'matrix-det') {
    const det = matA * matD - matB * matC;
    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 120" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Transformasi matriks 2 kali 2">
          <polygon
            points={`70,95 ${70 + matA * 12},${95 - matC * 12} ${70 + (matA + matB) * 12},${95 - (matC + matD) * 12} ${70 + matB * 12},${95 - matD * 12}`}
            className="fill-mq-primary/25 stroke-mq-primary"
            strokeWidth={2}
          />
          <text x={225} y={50} textAnchor="middle" className="fill-mq-text text-[13px] font-bold">
            [{matA}, {matB}; {matC}, {matD}]
          </text>
          <text x={225} y={76} textAnchor="middle" className="fill-mq-primary text-[14px] font-black">
            det = {det} (Luas = {Math.abs(det)})
          </text>
        </svg>
        <div className="flex flex-wrap gap-2">
          <SimButton
            buttonMinClass={buttonMinClass}
            onClick={() => {
              setMatA((v) => (v >= 6 ? 1 : v + 1));
              onInteract('Elemen matriks a diubah');
            }}
          >
            +1 Elemen a ({matA})
          </SimButton>
          <SimButton
            buttonMinClass={buttonMinClass}
            onClick={() => {
              setMatB((v) => (v >= 6 ? 0 : v + 1));
              onInteract('Elemen matriks b diubah');
            }}
          >
            +1 Elemen b ({matB})
          </SimButton>
        </div>
      </div>
    );
  }

  const rad = (angleDeg * Math.PI) / 180;
  const px = 86 + Math.cos(rad) * 46;
  const py = 68 - Math.sin(rad) * 46;
  const wavePath = Array.from({ length: 37 }, (_, i) => {
    const deg = i * 10;
    const x = 165 + (deg / 360) * 135;
    const y = 68 - Math.sin((deg * Math.PI) / 180) * 34;
    return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ');
  const waveDotX = 165 + (angleDeg / 360) * 135;

  return (
    <div className="flex flex-col gap-3">
      <svg viewBox="0 0 320 135" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Lingkaran satuan trigonometri dan gelombang sinus">
        <circle cx={86} cy={68} r={46} className="fill-mq-surface stroke-mq-border" strokeWidth={2} />
        <line x1={32} y1={68} x2={140} y2={68} stroke="#94a3b8" strokeWidth={1.5} />
        <line x1={86} y1={14} x2={86} y2={122} stroke="#94a3b8" strokeWidth={1.5} />
        <line x1={86} y1={68} x2={px} y2={68} stroke="#10b981" strokeWidth={3} />
        <line x1={px} y1={68} x2={px} y2={py} stroke="#ef4444" strokeWidth={3} />
        <line x1={86} y1={68} x2={px} y2={py} stroke="#4f46e5" strokeWidth={2.5} />
        <circle cx={px} cy={py} r={5} className="fill-mq-primary" />

        <line x1={165} y1={68} x2={300} y2={68} stroke="#94a3b8" strokeWidth={1.5} />
        <path d={wavePath} fill="none" stroke="#4f46e5" strokeWidth={2.5} />
        <circle cx={waveDotX} cy={py === 68 ? 68 : 68 - Math.sin(rad) * 34} r={4.5} fill="#ef4444" />

        <text x={232} y={124} textAnchor="middle" className="fill-mq-text text-[11px] font-bold">
          sin {angleDeg}° = {Math.sin(rad).toFixed(2)} | cos {angleDeg}° = {Math.cos(rad).toFixed(2)}
        </text>
      </svg>

      <SimSlider
        id="sim-unit-angle"
        label="Sudut θ"
        value={angleDeg}
        min={0}
        max={360}
        step={5}
        unit="°"
        zone={zone}
        onChange={(v) => {
          setAngleDeg(v);
          onInteract(`Sudut θ diubah ke ${v}°`);
        }}
      />

      <div className="flex flex-wrap gap-2">
        {[30, 45, 60, 90, 120].map((deg) => (
          <SimButton
            key={deg}
            buttonMinClass={buttonMinClass}
            active={angleDeg === deg}
            onClick={() => {
              setAngleDeg(deg);
              onInteract(`Sudut istimewa ${deg}° dipilih`);
            }}
          >
            {deg}°
          </SimButton>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 12. World 12: CalculusTangentAreaSim                                       */
/* -------------------------------------------------------------------------- */

/** Interactive limit approach, secant-to-tangent derivative plotter, optimization, and Riemann-sum integral plotter. */
export function CalculusTangentAreaSim({ params, zone, buttonMinClass, onInteract }: SimulatorProps) {
  const mode = strParam(params, 'mode', 'derivative');

  const [x0, setX0] = useState(() => clamp(numParam(params, 'x0', numParam(params, 'targetX', 2)), 0.5, 5));
  const [hVal, setHVal] = useState(1.2);
  const [riemannN, setRiemannN] = useState(6);
  const [constC, setConstC] = useState(2);

  const lower = numParam(params, 'lower', 0);
  const upper = numParam(params, 'upper', 3);
  const coeff = numParam(params, 'coeff', 2);
  const power = numParam(params, 'power', 2);

  const toX = (x: number) => 28 + x * 46;
  const toY = (y: number) => clamp(128 - y * 6, 12, 134);

  if (mode === 'definite-integral') {
    const f = (x: number) => coeff * x;
    const dx = (upper - lower) / riemannN;
    const riemannSum = Array.from({ length: riemannN }, (_, i) => {
      const xi = lower + (i + 0.5) * dx;
      return f(xi) * dx;
    }).reduce((a, b) => a + b, 0);
    const exactArea = 0.5 * coeff * (upper * upper - lower * lower);

    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 145" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Plotter luas integral tentu dan jumlah Riemann">
          <line x1={20} y1={128} x2={300} y2={128} stroke="#94a3b8" strokeWidth={1.5} />
          <line x1={28} y1={12} x2={28} y2={134} stroke="#94a3b8" strokeWidth={1.5} />
          {Array.from({ length: riemannN }, (_, i) => {
            const xLeft = lower + i * dx;
            const rectH = f(xLeft + dx * 0.5) * 6;
            const svgX = toX(xLeft);
            const svgW = Math.max(4, dx * 46 - 1);
            return (
              <rect
                key={i}
                x={svgX}
                y={128 - rectH}
                width={svgW}
                height={rectH}
                className="fill-mq-primary/35 stroke-mq-primary"
                strokeWidth={1}
              />
            );
          })}
          <line x1={toX(lower)} y1={toY(f(lower))} x2={toX(upper)} y2={toY(f(upper))} stroke="#ef4444" strokeWidth={2.5} />
          <text x={160} y={140} textAnchor="middle" className="fill-mq-text text-[11px] font-bold">
            Riemann ({riemannN} pias) ≈ {riemannSum.toFixed(2)} | Eksak = {exactArea.toFixed(2)}
          </text>
        </svg>
        <SimSlider
          id="sim-riemann-n"
          label="Banyak Persegi Panjang (n)"
          value={riemannN}
          min={2}
          max={24}
          zone={zone}
          onChange={(n) => {
            setRiemannN(n);
            onInteract(`Banyak pias Riemann diubah ke ${n}`);
          }}
        />
      </div>
    );
  }

  if (mode === 'indefinite-integral') {
    const antiCoeff = coeff / (power + 1);
    const antiCoeffText = formatRationalCoeff(coeff, power + 1);
    const constText = constC >= 0 ? `+ ${constC}` : `- ${Math.abs(constC)}`;
    const curve = (offset: number) =>
      Array.from({ length: 25 }, (_, i) => {
        const x = i * 0.2;
        const y = antiCoeff * Math.pow(x, power + 1) + offset;
        return `${i === 0 ? 'M' : 'L'} ${toX(x).toFixed(1)} ${toY(y).toFixed(1)}`;
      }).join(' ');

    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 140" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Keluarga kurva antiturunan plus C">
          <line x1={20} y1={128} x2={300} y2={128} stroke="#94a3b8" strokeWidth={1.5} />
          <path d={curve(0)} fill="none" stroke="#94a3b8" strokeWidth={2} strokeDasharray="4 4" />
          <path d={curve(constC)} fill="none" stroke="#4f46e5" strokeWidth={3} />
          <text x={160} y={24} textAnchor="middle" className="fill-mq-text text-[12px] font-bold">
            ∫ {coeff}x^{power} dx = {antiCoeffText}x^{power + 1} {constText}
          </text>
        </svg>
        <SimSlider
          id="sim-integral-c"
          label="Konstanta C"
          value={constC}
          min={-4}
          max={8}
          zone={zone}
          onChange={(v) => {
            setConstC(v);
            onInteract(`Konstanta integral C diubah ke ${v}`);
          }}
        />
      </div>
    );
  }

  if (mode === 'linear-algebra') {
    const a = numParam(params, 'a', 2);
    const b = numParam(params, 'b', 1);
    const c = numParam(params, 'c', 1);
    const d = numParam(params, 'd', 3);
    const rhs1 = numParam(params, 'rhs1', 5);
    const rhs2 = numParam(params, 'rhs2', 5);
    const det = a * d - b * c;
    const hasUnique = Math.abs(det) > 1e-6;
    const ix = hasUnique ? (rhs1 * d - b * rhs2) / det : 0;
    const iy = hasUnique ? (a * rhs2 - rhs1 * c) / det : 0;

    const toLinX = (x: number) => clamp(50 + x * 48, 20, 300);
    const toLinY = (y: number) => clamp(102 - y * 16, 14, 114);
    const lineCoords = (ca: number, cb: number, crhs: number) => {
      if (Math.abs(cb) < 1e-6) {
        const xv = Math.abs(ca) > 1e-6 ? crhs / ca : 0;
        const sx = toLinX(xv);
        return { x1: sx, y1: 14, x2: sx, y2: 114 };
      }
      const xStart = -0.3;
      const xEnd = 4.8;
      return {
        x1: toLinX(xStart),
        y1: toLinY((crhs - ca * xStart) / cb),
        x2: toLinX(xEnd),
        y2: toLinY((crhs - ca * xEnd) / cb),
      };
    };

    const l1 = lineCoords(a, b, rhs1);
    const l2 = lineCoords(c, d, rhs2);
    const y1AtX0 = Math.abs(b) > 1e-6 ? (rhs1 - a * x0) / b : 0;
    const y2AtX0 = Math.abs(d) > 1e-6 ? (rhs2 - c * x0) / d : 0;
    const sx0 = toLinX(x0);
    const sy1 = toLinY(y1AtX0);
    const sy2 = toLinY(y2AtX0);

    return (
      <div className="flex flex-col gap-3">
        <svg viewBox="0 0 320 142" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Sistem linear dan determinan Cramer">
          <line x1={20} y1={102} x2={300} y2={102} stroke="#94a3b8" strokeWidth={1.2} />
          <line x1={50} y1={14} x2={50} y2={114} stroke="#94a3b8" strokeWidth={1.2} />
          <line x1={l1.x1} y1={l1.y1} x2={l1.x2} y2={l1.y2} stroke="#4f46e5" strokeWidth={2.5} />
          <line x1={l2.x1} y1={l2.y1} x2={l2.x2} y2={l2.y2} stroke="#10b981" strokeWidth={2.5} />
          <line x1={sx0} y1={sy1} x2={sx0} y2={sy2} stroke="#f59e0b" strokeWidth={2} strokeDasharray="3 3" />
          <circle cx={sx0} cy={sy1} r={4} fill="#4f46e5" />
          <circle cx={sx0} cy={sy2} r={4} fill="#10b981" />
          {hasUnique && <circle cx={toLinX(ix)} cy={toLinY(iy)} r={5.5} className="fill-mq-primary stroke-white" strokeWidth={1.5} />}
          <text x={160} y={130} textAnchor="middle" className="fill-mq-text text-[10.5px] font-bold">
            Det={det} {hasUnique ? `• Titik (${ix.toFixed(1)}, ${iy.toFixed(1)})` : '• Sejajar'} • x₀={x0}: y₁={y1AtX0.toFixed(1)}, y₂={y2AtX0.toFixed(1)}
          </text>
        </svg>
        <SimButton
          buttonMinClass={buttonMinClass}
          onClick={() => {
            setX0((v) => (v >= 5 ? 1 : v + 1));
            onInteract('Titik uji SPL digeser');
          }}
        >
          Uji Kombinasi Linear (x₀ = {x0})
        </SimButton>
      </div>
    );
  }

  const f = (x: number) =>
    mode === 'optimization'
      ? numParam(params, 'a', -1) * x * x + numParam(params, 'b', 8) * x
      : x * x;
  const x1 = x0 + hVal;
  const y0 = f(x0);
  const y1 = f(x1);
  const secantSlope = (y1 - y0) / Math.max(0.05, hVal);
  const exactSlope =
    mode === 'optimization'
      ? 2 * numParam(params, 'a', -1) * x0 + numParam(params, 'b', 8)
      : 2 * x0;

  const curvePath = Array.from({ length: 26 }, (_, i) => {
    const x = i * 0.25;
    return `${i === 0 ? 'M' : 'L'} ${toX(x).toFixed(1)} ${toY(f(x)).toFixed(1)}`;
  }).join(' ');

  return (
    <div className="flex flex-col gap-3">
      <svg viewBox="0 0 320 145" className="w-full rounded-xl bg-mq-surface-2/60 p-2" role="img" aria-label="Plotter garis sekan menuju garis singgung kalkulus">
        <line x1={20} y1={128} x2={300} y2={128} stroke="#94a3b8" strokeWidth={1.5} />
        <line x1={28} y1={12} x2={28} y2={134} stroke="#94a3b8" strokeWidth={1.5} />
        <path d={curvePath} fill="none" stroke="#4f46e5" strokeWidth={3} />
        <line x1={toX(x0)} y1={toY(y0)} x2={toX(x1)} y2={toY(y1)} stroke="#ef4444" strokeWidth={2.5} />
        <circle cx={toX(x0)} cy={toY(y0)} r={5} className="fill-mq-primary" />
        <circle cx={toX(x1)} cy={toY(y1)} r={4.5} fill="#ef4444" />
        <text x={160} y={140} textAnchor="middle" className="fill-mq-text text-[11px] font-bold">
          {mode === 'limit'
            ? `x → ${x0.toFixed(2)}, f(x) → ${y0.toFixed(2)}`
            : `Gradien Sekan: ${secantSlope.toFixed(2)} | Singgung f'(${x0.toFixed(1)}) = ${exactSlope.toFixed(2)}`}
        </text>
      </svg>

      <div className="grid grid-cols-2 gap-3">
        <SimSlider
          id="sim-calc-h"
          label="Selisih h"
          value={hVal}
          min={0.1}
          max={2.0}
          step={0.1}
          zone={zone}
          onChange={(v) => {
            setHVal(v);
            onInteract(`Selisih h diperkecil ke ${v}`);
          }}
        />
        <SimSlider
          id="sim-calc-x0"
          label="Titik x₀"
          value={x0}
          min={0.5}
          max={4.5}
          step={0.5}
          zone={zone}
          onChange={(v) => {
            setX0(v);
            onInteract(`Titik x₀ digeser ke ${v}`);
          }}
        />
      </div>
    </div>
  );
}
