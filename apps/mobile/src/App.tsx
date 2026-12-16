import { useAppStore } from './store/useAppStore';
import { ZoneProvider, useZone } from './theme/ZoneProvider';

function MobileShellPlaceholder() {
  const { zone, buttonMinClass } = useZone();

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-6">
      <section className="rounded-mq-card border border-mq-border bg-mq-surface p-5 shadow-sm">
        <h1 className="text-xl font-bold text-mq-text">MathQuest ID</h1>
        <p className="mt-2 text-sm text-mq-muted">
          Zona aktif: <span className="font-semibold text-mq-primary">{zone}</span>
        </p>
        <button
          type="button"
          className={`mt-4 rounded-xl bg-mq-primary px-4 py-2 font-semibold text-mq-primary-fg ${buttonMinClass}`}
        >
          Mulai Petualangan
        </button>
      </section>
    </main>
  );
}

export function App() {
  const zone = useAppStore((state) => state.profile?.activeZone ?? 'petualang');

  return (
    <ZoneProvider zone={zone}>
      <MobileShellPlaceholder />
    </ZoneProvider>
  );
}

export default App;
