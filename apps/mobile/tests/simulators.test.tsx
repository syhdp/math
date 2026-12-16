import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TOPICS } from '@mathquest/curriculum';
import type { AgeZone, SimulatorKind } from '@mathquest/shared';
import { SimulatorHost } from '../src/features/simulators/SimulatorHost';
import { ZoneProvider } from '../src/theme/ZoneProvider';
import { resetTtsAdapter, setTtsAdapter } from '../src/services/tts';

interface SimulatorCase {
  kind: SimulatorKind;
  zone: AgeZone;
  params: Record<string, number | string | boolean>;
  interact: (container: HTMLElement) => void;
}

const ALL_12_CASES: SimulatorCase[] = [
  {
    kind: 'counting-blocks',
    zone: 'cilik',
    params: { mode: 'count', initialCount: 7, maxCount: 20, groupByTen: true },
    interact: () => {
      fireEvent.click(screen.getByRole('button', { name: /Tambah balok|\+/i }));
    },
  },
  {
    kind: 'place-value',
    zone: 'cilik',
    params: { mode: 'add-carry', top: 47, bottom: 38 },
    interact: () => {
      fireEvent.click(screen.getByRole('button', { name: /Simpan ke Puluhan/i }));
    },
  },
  {
    kind: 'fraction-bar',
    zone: 'petualang',
    params: { numA: 1, denA: 2, numB: 2, denB: 4, mode: 'equivalent' },
    interact: (container) => {
      const sliceBtn = container.querySelector('[data-testid="fraction-slice-0"]');
      expect(sliceBtn).toBeInTheDocument();
      fireEvent.click(sliceBtn!);
    },
  },
  {
    kind: 'geometry-measurer',
    zone: 'petualang',
    params: { mode: 'angles', angleA: 50, angleB: 60 },
    interact: () => {
      const slider = screen.getByLabelText(/Sudut A/i);
      fireEvent.change(slider, { target: { value: '70' } });
    },
  },
  {
    kind: 'number-line',
    zone: 'petualang',
    params: { min: -15, max: 15, start: -5, delta: 8 },
    interact: () => {
      fireEvent.click(screen.getByRole('button', { name: /Geser \+1|Tambah Langkah/i }));
    },
  },
  {
    kind: 'ratio-bar',
    zone: 'petualang',
    params: { mode: 'ratio', a: 12, b: 18 },
    interact: () => {
      fireEvent.click(screen.getByRole('button', { name: /Sederhanakan/i }));
    },
  },
  {
    kind: 'algebra-balance',
    zone: 'petualang',
    params: { mode: 'plsv', a: 2, b: 3, rhs: 11 },
    interact: () => {
      fireEvent.click(screen.getByRole('button', { name: /Kurangi 1 kedua sisi/i }));
    },
  },
  {
    kind: 'pythagoras-net',
    zone: 'petualang',
    params: { mode: 'prism-box', length: 6, width: 4, height: 5 },
    interact: () => {
      const slider = screen.getByLabelText(/Lipat Jaring-jaring/i);
      fireEvent.change(slider, { target: { value: '75' } });
    },
  },
  {
    kind: 'data-probability',
    zone: 'petualang',
    params: { mode: 'probability', favorable: 2, total: 6 },
    interact: () => {
      fireEvent.click(screen.getByRole('button', { name: /Putar Roda/i }));
    },
  },
  {
    kind: 'function-parabola',
    zone: 'master',
    params: { mode: 'parabola', a: 1, b: -4, c: 3 },
    interact: () => {
      const slider = screen.getByLabelText(/Koefisien a/i);
      fireEvent.change(slider, { target: { value: '2' } });
    },
  },
  {
    kind: 'unit-circle',
    zone: 'master',
    params: { mode: 'unit-circle', angleDeg: 120 },
    interact: () => {
      const slider = screen.getByLabelText(/Sudut θ/i);
      fireEvent.change(slider, { target: { value: '45' } });
    },
  },
  {
    kind: 'calculus-tangent-area',
    zone: 'master',
    params: { mode: 'derivative', degree: 3, x0: 2 },
    interact: () => {
      const slider = screen.getByLabelText(/Selisih h/i);
      fireEvent.change(slider, { target: { value: '0.2' } });
    },
  },
];

describe('Task 7: 12 Parameterized Interactive Explore Simulators', () => {
  beforeEach(() => {
    resetTtsAdapter();
    setTtsAdapter({
      speak: vi.fn().mockResolvedValue(undefined),
      stop: vi.fn().mockResolvedValue(undefined),
    });
  });

  afterEach(() => {
    cleanup();
    resetTtsAdapter();
    vi.restoreAllMocks();
  });

  it.each(ALL_12_CASES)(
    'renders $kind simulator, displays Indonesian prompt and SVG, gates completion until interaction, then fires onComplete()',
    ({ kind, zone, params, interact }) => {
      const onComplete = vi.fn();

      const { container } = render(
        <ZoneProvider zone={zone}>
          <SimulatorHost kind={kind} params={params} zone={zone} onComplete={onComplete} />
        </ZoneProvider>,
      );

      expect(screen.getByTestId('simulator-host')).toHaveAttribute('data-simulator-kind', kind);
      expect(screen.getByTestId('explore-goal-banner')).toHaveTextContent(/[a-zA-Z]{3,}/);

      const svg = container.querySelector('svg');
      expect(svg).toBeInTheDocument();

      const continueBtn = screen.getByRole('button', { name: /Lanjut ke Materi/i });
      expect(continueBtn).toBeDisabled();

      interact(container);

      expect(continueBtn).toBeEnabled();
      fireEvent.click(continueBtn);
      expect(onComplete).toHaveBeenCalledTimes(1);
    },
  );

  it('enforces min-h-[56px] and min-w-[56px] on interactive action buttons in cilik zone and speaks Indonesian prompt', () => {
    const speakSpy = vi.fn().mockResolvedValue(undefined);
    setTtsAdapter({
      speak: speakSpy,
      stop: vi.fn().mockResolvedValue(undefined),
    });

    render(
      <ZoneProvider zone="cilik">
        <SimulatorHost
          kind="counting-blocks"
          params={{ mode: 'count', initialCount: 5, maxCount: 20, groupByTen: true }}
          zone="cilik"
          onComplete={vi.fn()}
        />
      </ZoneProvider>,
    );

    const addBtn = screen.getByRole('button', { name: /Tambah balok|\+/i });
    const continueBtn = screen.getByRole('button', { name: /Lanjut ke Materi/i });

    expect(addBtn.className).toContain('min-h-[56px]');
    expect(addBtn.className).toContain('min-w-[56px]');
    expect(continueBtn.className).toContain('min-h-[56px]');
    expect(continueBtn.className).toContain('min-w-[56px]');
    expect(speakSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        lang: 'id-ID',
      }),
    );
  });

  it('renders every one of the 72 curriculum topics cleanly with an SVG graphic and zero errors', () => {
    expect(TOPICS).toHaveLength(72);

    for (const topic of TOPICS) {
      const { container, unmount } = render(
        <ZoneProvider zone="petualang">
          <SimulatorHost
            kind={topic.simulatorKind}
            params={topic.simulatorParams}
            zone="petualang"
            onComplete={vi.fn()}
          />
        </ZoneProvider>,
      );

      expect(container.querySelector('svg')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Lanjut ke Materi/i })).toBeDisabled();
      unmount();
    }
  }, 20_000);

  describe('Review Fix Round 1 regressions', () => {
    it('guards Kali 2 (Senilai) in FractionBarPizzaSim when denA * 2 > 12 so false fractions like 6/12 are never produced', () => {
      const { container } = render(
        <ZoneProvider zone="petualang">
          <SimulatorHost
            kind="fraction-bar"
            params={{ mode: 'equivalent', numA: 3, denA: 8, numB: 1, denB: 2 }}
            zone="petualang"
            onComplete={vi.fn()}
          />
        </ZoneProvider>,
      );

      const doubleBtn = screen.getByRole('button', { name: /Kali 2 \(Senilai\)/i });
      expect(doubleBtn).toBeDisabled();
      fireEvent.click(doubleBtn);
      expect(container.textContent).toContain('3/8');
      expect(container.textContent).not.toContain('6/12');
    });

    it('computes exact even-length median (22.5) and renders SVG path slices in DataChartProbabilitySim pie mode', () => {
      const { container } = render(
        <ZoneProvider zone="petualang">
          <SimulatorHost
            kind="data-probability"
            params={{ mode: 'charts', values: '20,35,25,20' }}
            zone="petualang"
            onComplete={vi.fn()}
          />
        </ZoneProvider>,
      );

      expect(container.textContent).toContain('Median: 22.5');
      expect(container.textContent).not.toContain('Median: 25');

      fireEvent.click(screen.getByRole('button', { name: /Diagram Lingkaran/i }));
      const paths = container.querySelectorAll('svg path');
      expect(paths.length).toBeGreaterThanOrEqual(4);
    });

    it('makes AlgebraBalanceSim spldv mode responsive to params and offset without +- formatting bugs', () => {
      const { container, unmount } = render(
        <ZoneProvider zone="petualang">
          <SimulatorHost
            kind="algebra-balance"
            params={{ mode: 'spldv', x: 4, y: 1 }}
            zone="petualang"
            onComplete={vi.fn()}
          />
        </ZoneProvider>,
      );

      const svg = container.querySelector('svg');
      expect(svg?.textContent).toContain('9');
      fireEvent.click(screen.getByRole('button', { name: /Kurangi 1 kedua sisi/i }));
      expect(svg?.textContent).toContain('8');
      expect(svg?.textContent).not.toContain('+-');
      unmount();

      const { container: plsvContainer } = render(
        <ZoneProvider zone="petualang">
          <SimulatorHost
            kind="algebra-balance"
            params={{ mode: 'plsv', a: 2, b: 1, rhs: 7 }}
            zone="petualang"
            onComplete={vi.fn()}
          />
        </ZoneProvider>,
      );

      const subtractBtn = screen.getByRole('button', { name: /Kurangi 1 kedua sisi/i });
      fireEvent.click(subtractBtn);
      fireEvent.click(subtractBtn);
      const plsvSvg = plsvContainer.querySelector('svg');
      expect(plsvSvg?.textContent).not.toContain('+-');
      expect(plsvSvg?.textContent).toContain('- 1');
    });

    it('resets SimulatorHost hasInteracted and simulator state when params change even with identical kind and mode', () => {
      const onComplete = vi.fn();
      const { container, rerender } = render(
        <ZoneProvider zone="petualang">
          <SimulatorHost
            kind="counting-blocks"
            params={{ mode: 'count', initialCount: 5, maxCount: 20, groupByTen: true }}
            zone="petualang"
            onComplete={onComplete}
          />
        </ZoneProvider>,
      );

      const continueBtn = screen.getByRole('button', { name: /Lanjut ke Materi/i });
      expect(continueBtn).toBeDisabled();
      fireEvent.click(screen.getByRole('button', { name: /Tambah balok|\+/i }));
      expect(continueBtn).toBeEnabled();
      expect(container.textContent).toContain('6');

      rerender(
        <ZoneProvider zone="petualang">
          <SimulatorHost
            kind="counting-blocks"
            params={{ mode: 'count', initialCount: 9, maxCount: 20, groupByTen: true }}
            zone="petualang"
            onComplete={onComplete}
          />
        </ZoneProvider>,
      );

      expect(screen.getByRole('button', { name: /Lanjut ke Materi/i })).toBeDisabled();
      expect(container.textContent).toContain('9');
    });

    it('formats non-integer antiderivatives as clean fractions and updates SVG dynamically in linear-algebra mode', () => {
      const { container, unmount } = render(
        <ZoneProvider zone="master">
          <SimulatorHost
            kind="calculus-tangent-area"
            params={{ mode: 'indefinite-integral', coeff: 2, power: 2 }}
            zone="master"
            onComplete={vi.fn()}
          />
        </ZoneProvider>,
      );

      expect(container.textContent).toContain('(2/3)x^3');
      expect(container.textContent).not.toContain('0.66666666');
      unmount();

      const { container: laContainer, unmount: unmountLa } = render(
        <ZoneProvider zone="master">
          <SimulatorHost
            kind="calculus-tangent-area"
            params={{ mode: 'linear-algebra', a: 2, b: 1, c: 1, d: 3 }}
            zone="master"
            onComplete={vi.fn()}
          />
        </ZoneProvider>,
      );

      const getLineCoords = (root: HTMLElement) =>
        Array.from(root.querySelectorAll('svg line')).map((el) =>
          [el.getAttribute('x1'), el.getAttribute('y1'), el.getAttribute('x2'), el.getAttribute('y2')].join(','),
        );

      const initialLines = getLineCoords(laContainer);
      const initialText = laContainer.querySelector('svg')?.textContent ?? '';
      fireEvent.click(screen.getByRole('button', { name: /Uji Kombinasi Linear/i }));
      const updatedLines = getLineCoords(laContainer);
      const updatedText = laContainer.querySelector('svg')?.textContent ?? '';
      expect(updatedLines).not.toEqual(initialLines);
      expect(updatedText).not.toEqual(initialText);
      unmountLa();

      const { container: laContainer2 } = render(
        <ZoneProvider zone="master">
          <SimulatorHost
            kind="calculus-tangent-area"
            params={{ mode: 'linear-algebra', a: 1, b: 2, c: 3, d: 1 }}
            zone="master"
            onComplete={vi.fn()}
          />
        </ZoneProvider>,
      );
      expect(getLineCoords(laContainer2)).not.toEqual(initialLines);
    });
  });
});
