import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import type { AgeZone } from '@mathquest/shared';

export interface ZoneContextValue {
  zone: AgeZone;
  isCilik: boolean;
  buttonMinClass: string;
}

const ZoneContext = createContext<ZoneContextValue>({
  zone: 'petualang',
  isCilik: false,
  buttonMinClass: 'min-h-[44px] min-w-[44px]',
});

export interface ZoneProviderProps {
  zone: AgeZone;
  children: ReactNode;
  className?: string;
}

/**
 * Applies `data-zone` tokens to both `document.documentElement` and its wrapper container,
 * exposing zone flags and WCAG/cilik-compliant minimum hit-target classes via `useZone()`.
 */
export function ZoneProvider({ zone, children, className }: ZoneProviderProps) {
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-zone', zone);
    }
  }, [zone]);

  const value = useMemo<ZoneContextValue>(() => {
    const isCilik = zone === 'cilik';
    return {
      zone,
      isCilik,
      buttonMinClass: isCilik ? 'min-h-[56px] min-w-[56px]' : 'min-h-[44px] min-w-[44px]',
    };
  }, [zone]);

  return (
    <ZoneContext.Provider value={value}>
      <div
        data-zone={zone}
        className={className ? `min-h-screen bg-mq-bg text-mq-text ${className}` : 'min-h-screen bg-mq-bg text-mq-text'}
      >
        {children}
      </div>
    </ZoneContext.Provider>
  );
}

/** Access current adaptive zone state and minimum interactive button size classes. */
export function useZone(): ZoneContextValue {
  return useContext(ZoneContext);
}
