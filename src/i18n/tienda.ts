import { APP_NAME } from '../config/brand.ts';
import type { AnchorId } from '../domain/index.ts';

/** Textos que solo existen en la app de App Store y Google Play. Los demás están en `es.ts`. */
export const tienda = {
  shop: {
    label: 'Elige tu plan',
    year: 'Plan anual',
    month: 'Plan mensual',
    per: { year: '/ año', month: '/ mes' },
    monthly: (price: string) => `Sale a ${price} al mes`,
    monthNote: 'Lo mismo, pagando mes a mes',
    save: (percent: number) => `Ahorras ${percent} %`,
    choose: { year: 'Continuar con el plan anual', month: 'Continuar con el plan mensual' },
    buying: 'Abriendo la tienda…',
    /** Lo que Apple y Google exigen decir junto al botón: cuánto, cada cuánto, que se renueva y cómo se cancela. */
    renews: {
      year: (price: string, store: string) => `${APP_NAME} Plus, 1 año: ${price}. Se cobra en tu cuenta de ${store} y se renueva sola cada año por el mismo valor, hasta que canceles.`,
      month: (price: string, store: string) => `${APP_NAME} Plus, 1 mes: ${price}. Se cobra en tu cuenta de ${store} y se renueva sola cada mes por el mismo valor, hasta que canceles.`,
    },
    cancel: (store: string) => `Cancelas cuando quieras en ${store}, al menos 24 horas antes de la renovación. Plus sigue abierto hasta el final de lo que pagaste.`,
    noAccount: 'No necesitas una cuenta para usar Plus en este teléfono. Crear salas, conectar tu calendario y verlo en otros equipos sí la piden.',
    loading: 'Buscando los planes…',
    none: 'Los planes no están disponibles en este momento. No se cobró nada, y todo lo gratis sigue abierto.',
    offline: 'No se pudo abrir la tienda. Revisa tu conexión e intenta otra vez.',
    retry: 'Intentar de nuevo',
    pending: 'Tu compra está pendiente. Cuando la tienda la confirme, Plus se abre solo.',
    failed: 'La compra no se completó. No se cobró nada. Intenta otra vez.',
    restore: 'Restaurar compras',
    restoring: 'Buscando tus compras…',
    nothing: 'No encontramos una compra activa en esta cuenta de la tienda.',
    manage: 'Administrar suscripción',
    already: 'Ya tengo Plus',
    account: 'Entrar a mi cuenta',
    elsewhere: 'Esta suscripción no se administra desde esta app.',
  },
  alerts: {
    title: 'Avisos',
    row: 'Un recordatorio al día, si lo quieres',
    note: 'Los pone tu teléfono y empiezan apagados. Uno al día como mucho, sin insistir.',
    daily: 'Recordarme mis 2 minutos',
    after: 'Después de',
    off: 'Sin aviso',
    times: (after: string, time: string) => `${after}, ${time}`,
    timer: 'Avisarme al terminar una sesión',
    timerNote: 'Solo si cerraste la app antes de que acabe el tiempo.',
    denied: `Tu teléfono no permite avisos de ${APP_NAME}. Actívalos en Ajustes, Notificaciones.`,
    on: 'Listo. Te avisa cada día',
    stopped: 'Sin avisos diarios',
    /** Lo que dice el aviso: nunca reclama. */
    dailyTitle: APP_NAME,
    dailyBody: 'Con 2 minutos basta. Si hoy no se puede, no pasa nada.',
    endTitle: 'Terminó tu sesión',
    endBody: 'Ese rato ya cuenta.',
    /** En la tarjeta de «¿Y mañana?». */
    card: 'Tu teléfono puede recordártelo cada día, una sola vez.',
    set: (time: string) => `Avisarme cada día a las ${time}`,
    active: (time: string) => `Te avisa cada día a las ${time}. Lo cambias en Más, Avisos.`,
    ended: { breakfast: 'Desayunar', lunch: 'Almorzar', home: 'Llegar a casa', dinner: 'Cenar' } satisfies Record<AnchorId, string>,
  },
  account: {
    /** Lo guardado en la versión web no pasa solo a esta app. */
    moving: `¿Ya usas ${APP_NAME} en otro lado? Lo tuyo no pasa solo a esta app: entra con la misma cuenta o, si no tienes, trae tu archivo desde Más, Copia de seguridad.`,
  },
  remove: {
    /** Quien no tiene cuenta también puede dejar el teléfono limpio. */
    phone: 'Borrar todo de este teléfono',
    phoneNote: 'Se borran tus hábitos, tus notas, tus fotos y tus ajustes. No se puede deshacer.',
    phoneYes: 'Borrar todo',
    store: 'Si pagas Plus en la tienda, borrar tu cuenta no cancela el cobro: cancélalo antes en «Administrar suscripción».',
    apple: 'Para terminar, Apple te pide confirmar una vez más. Así también se corta el permiso que le diste.',
  },
} as const;
