import { useCallback, useEffect, useRef, useState } from 'react';
import { STORE } from '../../../config/store.ts';
import { account, useAccount } from '../../../data/account.ts';
import type { LinkKind } from '../../../data/cloud.ts';
import type { Links } from '../../../data/connectors.ts';
import { es } from '../../../i18n/es.ts';
import { hint } from '../../../native/index.ts';
import { useShell } from '../../shared.ts';

type Doors = Partial<Record<LinkKind, string>>;
/** Cada dirección vale media hora: se cambian antes. */
const FRESH = 20 * 60_000;
const [LOOK, PATIENCE] = [3000, 5 * 60_000];

/**
 * Conectar con permiso. Las direcciones se piden al mostrar la pantalla, porque un teléfono solo deja abrir otra ventana
 * en respuesta directa a un toque. `doors` es null mientras no se sabe; vacío: el servidor no ofrece ninguno o no hay internet.
 */
export function useDoors(links: Links) {
  const id = useAccount().user?.id;
  const { notify } = useShell();
  const [doors, setDoors] = useState<Doors | null>(null);
  const [waiting, setWaiting] = useState<LinkKind | null>(null);
  const live = useRef(true);
  const load = useCallback(() => {
    if (id) void account.connectors.doors().catch(() => ({})).then((next) => { if (live.current) setDoors(next); });
  }, [id]);
  useEffect(() => {
    live.current = true;
    load();
    const timer = setInterval(load, FRESH);
    addEventListener('online', load);
    return () => { live.current = false; clearInterval(timer); removeEventListener('online', load); };
  }, [load]);

  const arrived = waiting !== null && links[waiting] === 'on';
  /** Está dando el permiso en otra ventana: aquí se pregunta si ya quedó. */
  useEffect(() => {
    if (!waiting || arrived) return;
    const look = () => void account.connectors.refresh().catch(() => undefined);
    let quit: ReturnType<typeof setTimeout> | undefined;
    // Volvió. Si en un momento no aparece, cerró la otra ventana sin aceptar.
    const back = () => {
      if (document.visibilityState !== 'visible') return;
      look();
      clearTimeout(quit);
      quit = setTimeout(() => setWaiting(null), 2 * LOOK);
    };
    const timer = setInterval(look, LOOK);
    const end = setTimeout(() => setWaiting(null), PATIENCE);
    addEventListener('focus', back);
    document.addEventListener('visibilitychange', back);
    return () => {
      clearInterval(timer);
      clearTimeout(end);
      clearTimeout(quit);
      removeEventListener('focus', back);
      document.removeEventListener('visibilitychange', back);
    };
  }, [waiting, arrived]);
  useEffect(() => {
    if (!arrived || !waiting) return;
    notify(es.connectors.permit.linked[waiting]);
    const done = setTimeout(() => setWaiting(null));
    return () => clearTimeout(done);
  }, [arrived, waiting, notify]);

  /** Llamar directo desde el toque. */
  const enter = (kind: LinkKind) => {
    const to = doors?.[kind];
    if (!to) return;
    if (STORE) {
      hint((phone) => phone.browse(to));
      setWaiting(kind);
    } else if (open(to, '_blank')) setWaiting(kind);
    else location.assign(to); // no dejó abrir otra ventana: va en esta, y vuelve igual
    load(); // la que se usó ya no sirve
  };
  return { doors, waiting: arrived ? null : waiting, enter };
}
