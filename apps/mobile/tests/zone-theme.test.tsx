import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ZoneProvider, useZone } from '../src/theme/ZoneProvider';
import { resetTtsAdapter, setTtsAdapter, ttsService } from '../src/services/tts';

function ZoneProbe() {
  const { zone, isCilik, buttonMinClass } = useZone();
  return (
    <div>
      <span data-testid="zone-name">{zone}</span>
      <span data-testid="is-cilik">{String(isCilik)}</span>
      <button type="button" data-testid="zone-btn" className={buttonMinClass}>
        Mulai
      </button>
    </div>
  );
}

describe('ZoneProvider & id-ID TTS service', () => {
  beforeEach(() => {
    resetTtsAdapter();
    document.documentElement.removeAttribute('data-zone');
  });

  afterEach(() => {
    cleanup();
    resetTtsAdapter();
    vi.restoreAllMocks();
  });

  it('applies data-zone token and enforces 56x56 min button target in cilik zone', () => {
    const { rerender, container } = render(
      <ZoneProvider zone="cilik">
        <ZoneProbe />
      </ZoneProvider>,
    );

    const rootEl = container.querySelector('[data-zone="cilik"]');
    expect(rootEl).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute('data-zone', 'cilik');
    expect(screen.getByTestId('is-cilik')).toHaveTextContent('true');

    const cilikBtn = screen.getByTestId('zone-btn');
    expect(cilikBtn.className).toContain('min-h-[56px]');
    expect(cilikBtn.className).toContain('min-w-[56px]');

    rerender(
      <ZoneProvider zone="master">
        <ZoneProbe />
      </ZoneProvider>,
    );

    expect(container.querySelector('[data-zone="master"]')).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute('data-zone', 'master');
    expect(screen.getByTestId('is-cilik')).toHaveTextContent('false');
    expect(screen.getByTestId('zone-btn').className).not.toContain('min-h-[56px]');
  });

  it('auto-speaks id-ID in cilik zone and stays silent in master unless forced', async () => {
    const speakSpy = vi.fn().mockResolvedValue(undefined);
    const stopSpy = vi.fn().mockResolvedValue(undefined);
    setTtsAdapter({ speak: speakSpy, stop: stopSpy });

    await ttsService.speak('Halo, mari berhitung!', 'cilik');
    expect(speakSpy).toHaveBeenCalledTimes(1);
    expect(speakSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        text: 'Halo, mari berhitung!',
        lang: 'id-ID',
      }),
    );

    speakSpy.mockClear();
    await ttsService.speak('Turunan fungsi kuadrat', 'master');
    expect(speakSpy).not.toHaveBeenCalled();

    await ttsService.speak('Turunan fungsi kuadrat', 'master', { force: true });
    expect(speakSpy).toHaveBeenCalledTimes(1);
    expect(speakSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        text: 'Turunan fungsi kuadrat',
        lang: 'id-ID',
      }),
    );

    await ttsService.stop();
    expect(stopSpy).toHaveBeenCalledTimes(1);
  });

  it('falls back to Web Speech API with id-ID and safely no-ops when unavailable', async () => {
    const webSpeak = vi.fn();
    const webCancel = vi.fn();
    const originalSpeechSynthesis = window.speechSynthesis;
    const originalUtterance = globalThis.SpeechSynthesisUtterance;

    class MockUtterance {
      text: string;
      lang = '';
      rate = 1;
      constructor(text: string) {
        this.text = text;
      }
    }

    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: { speak: webSpeak, cancel: webCancel },
    });
    Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', {
      configurable: true,
      value: MockUtterance,
    });

    try {
      await ttsService.speak('Ayo belajar!', 'cilik');
      expect(webCancel).toHaveBeenCalledTimes(1);
      expect(webSpeak).toHaveBeenCalledTimes(1);
      const utteranceArg = webSpeak.mock.calls[0][0] as MockUtterance;
      expect(utteranceArg.text).toBe('Ayo belajar!');
      expect(utteranceArg.lang).toBe('id-ID');

      // Remove speechSynthesis -> safe no-op without throwing
      Object.defineProperty(window, 'speechSynthesis', {
        configurable: true,
        value: undefined,
      });
      await expect(ttsService.speak('Aman tanpa suara', 'cilik')).resolves.toBeUndefined();
      await expect(ttsService.stop()).resolves.toBeUndefined();
    } finally {
      Object.defineProperty(window, 'speechSynthesis', {
        configurable: true,
        value: originalSpeechSynthesis,
      });
      Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', {
        configurable: true,
        value: originalUtterance,
      });
    }
  });
});
