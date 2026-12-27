import { useEffect, useRef, useState } from 'react';
import type { Problem } from '../../data/cloud.ts';
import { es } from '../../i18n/es.ts';

const textOf = (error: unknown) => es.account.problems[(error as { problem?: Problem }).problem ?? 'server'];

/** Hace una cosa a la vez y dice por qué falló, junto al control. */
export function useTask() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  const go = (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    work().catch((e: unknown) => { if (live.current) setError(textOf(e)); }).finally(() => { if (live.current) setBusy(false); });
  };
  return { busy, error, setError, go };
}
