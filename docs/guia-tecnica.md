# Guía del proyecto

App de crecimiento personal serena y local-first. Fase 1: PWA con React, TypeScript y Dexie; Supabase para cuenta y sincronización; venta por Hotmart.
Promesa: siempre hay una acción de 2 minutos o menos. Nunca se castiga un día perdido.
El nombre vive solo en `src/config/brand.ts` (`APP_NAME`). No escribirlo en ningún otro archivo.

## Comandos
- Desarrollo: `npm run dev`
- Compilar: `npm run build`
- Tipos: `npm run typecheck`
- Lint: `npm run lint`
- Pruebas: `npm test`
- Todo lo anterior: `npm run check` (debe pasar antes de cada commit)
- Servir `dist` como el hosting: `npm run preview`
- Navegador, sobre la compilación real: `npm run e2e` o solo una parte, `npm run e2e -- hoy modulos` (usa Chrome instalado). Todas corren con Plus abierto (`e2e/plus.ts`), menos `cobro`, `entrada`, `legal`, `promesas`, `sitio` y `tienda`.
- Cuenta y dos teléfonos: `npm run e2e -- sync` (levanta la nube local de `scripts/cloud.mjs`: Postgres 16 instalado y los servicios de Supabase, sin Docker)
- Entrada: `npm run e2e -- entrada` (nube local, con un Google simulado en `/_google`). Las demás pruebas la saltan con `sinEntrada`.
- Conectores: `npm run e2e -- conectores` (también levanta la nube local; los webhooks no salen, se leen en `/_hooks`)
- Reglas del cobro: `npm run test:hotmart`. De punta a punta: `npm run e2e -- cobro`
- Autorizaciones y páginas legales: `npm run e2e -- legal`. Panel de administración, y que nadie más pueda usarlo: `npm run e2e -- admin`
- Sitio de venta y páginas legales: `npm run web` (en `web/dist`), `npm run web -- --publicar` (falla si falta un dato), `npm run e2e -- sitio`
- App de las tiendas: `npm run build:tienda` (en `dist-tienda`), `npx cap sync` (pide Node 24) y `npm run e2e -- tienda`, con un teléfono de mentira (`e2e/bolsillo.ts`)
- Muestra de componentes: `npm run dev` y abrir `/gallery.html`
- Iconos: `node scripts/icons.mjs`
- Sonidos: `python3 scripts/sounds.py` (numpy y ffmpeg); se crean desde cero, sin licencias
- Ambientes, escenas y movimiento: `npm run e2e -- luz`. Captura de texto: `npm run e2e -- captura`

## Estructura
- `src/config/`: marca, nube, planes y `launch.ts`, lo único que se llena para vender.
- `src/legal/`: política de datos y términos. Un solo texto para la app, sus dos páginas públicas y el sitio de venta.
- `src/domain/`: reglas puras. Sin React, DOM, red ni reloj; la fecha entra como parámetro. Lo exige ESLint.
- `src/ui/`: tokens y componentes base.
- `src/i18n/es.ts`: textos.
- `src/content/`: ideas, versiones mínimas y ejemplos de rutinas, caminos, identidades, metas y preguntas. Textos para cualquiera: sin datos de una persona en particular.
- `src/data/`: Dexie, cola de envío, copia de seguridad y sincronización. Solo escriben `repo.ts` y `sync.ts`.
- `src/screens/`: pantallas; componen, no calculan. `entry/` es lo primero que se ve; `today/`, `focus/`, `grow/`, `progress/` y `more/` llevan las partes de su pestaña.
- `src/session/`: la sesión que corre. `engine.ts` es la única puerta: guarda y acomoda sonido, pantalla encendida y avisos.
- `src/gallery/`: muestra de componentes; no entra en la compilación.
- `src/native/`: lo que la app de las tiendas le pide al teléfono. Solo se entra por `index.ts`; en la web no viaja.
- `android/` e `ios/`: los dos proyectos de Capacitor. La app web se copia adentro al sincronizar y no se guarda en el repositorio.
- `web/`: página de venta y páginas legales. Se generan como HTML estático con las constantes, los módulos y los dibujos de la app. `vida.js` mueve las entradas y la sala de muestra. `pila.js` mueve las tareas de la pila de muestra, con los cortes de `src/domain/today.ts`. Un dato legal vacío esconde su frase; `legal.js` la completa con lo escrito en Administración.
- `supabase/`: tablas, funciones y plantilla del correo. Sus pruebas corren con `npm test`, en una base en memoria.

## Datos
- El cliente crea los UUID. Nunca usar el reloj como identificador.
- `item_logs` y `day_states` usan UUID v5 a partir de su clave y el día local.
- Borrar es poner `deleted_at`. No hay `DELETE` desde el cliente.
- Toda escritura actualiza `updated_at` y entra en la cola en la misma transacción.
- Los días son fechas locales (`YYYY-MM-DD`) en la zona de la persona.
- Días y pausas de un hábito cambian solo con `changeSchedule`: guarda desde cuándo rige y no reescribe el pasado.
- El `id` del perfil, los días, las postales, las revisiones y los ejemplos depende de la persona: al unir una cuenta los recalcula `ownedBy`.
- Nunca editar una migración ya aplicada; crear otra. Vale también para las versiones de Dexie.
- Una transacción de Dexie recibe siempre una función `async`; si no, se cierra antes de tiempo.
- `energy` es la de la mañana y decide cuántas acciones se ven; `closing_energy` es la del cierre. No mezclarlas.
- El cierre pertenece al día anterior hasta las 03:00 (`closingDay`).
- La copia de seguridad se revisa entera antes de escribir, combina por `updated_at` y nunca borra. Una columna nueva se suma en `SHAPE`; una tabla nueva, además, en `LATER`.
- Lo que se necesita al instante al cerrar la app va en `phoneStore` (`data/phone.ts`), no en Dexie.
- `ROUTINES` y `PATHS` son ejemplos: se guardan recién cuando la persona los cambia, los empieza o los quita. No renombrar `template` ni el `id` de un paso.

## Interfaz
- Área táctil mínima: 44 x 44 px.
- Todo control tiene nombre accesible y estados presionado, foco visible y desactivado.
- El texto de ejemplo no reemplaza la etiqueta.
- Tamaños de letra en rem, con los tokens `--text-*`.
- Colores solo en `tokens.css`; la excepción son los paisajes de `ui/postcards.tsx`, que no llevan texto. Contraste de texto 4,5:1 o más; una prueba lo mide en los diez bloques.
- Superficies opacas siempre: nada se mezcla con el texto. `data-readable` refuerza el texto secundario y las líneas.
- Separar con espacio; si hace falta una línea, `--hairline`.
- Respetar zonas seguras y `prefers-reduced-motion`.
- Un aviso con Deshacer va por `notify`; con una hoja abierta se dibuja adentro, porque el navegador bloquea lo de afuera.
- Acción reversible: hacer y ofrecer Deshacer. Confirmar solo lo irreversible.

## Luz y movimiento
- Un ambiente es un bloque `[data-palette]` en `tokens.css`, y todos definen los mismos nombres. «Luz del Día» son cinco (`hourOf`, `domain/light.ts`) y cambia sola con la hora. Uno nuevo se suma en `AMBIENTS`, en `tokens.css`, en `es.look.ambients` y en la restricción de `profiles.ambient`.
- `data-palette` y `data-tone` los pone solo `applyAppearance`. Sirven también en un elemento suelto: así se pintan las muestras de Apariencia.
- Las escenas (`ui/scenes.tsx`) son la cabecera de Hoy: capas SVG con los colores del ambiente. El sol y la luna salen de `sunAt`; lo que se enciende, de `lightsOf`. El montículo lleva el color de la página. Sin Brote no hay escena.
- El encabezado de Hoy es la parte alta del cielo: su texto se mide sobre `--sky-top`, y en «Cielo Nocturno» usa `--night-ink`.
- Lo que se mueve solo dura menos de un minuto. Todo es CSS, sin librerías.
- Curvas: `--ease-spring-snappy` para lo que se toca o se desliza, `--ease-spring-soft` para lo que llega, `--ease-bounce-gentle` solo para celebrar. Se hunde en 110 ms y vuelve con resorte.
- Cambiar de pantalla, abrir una hoja o cambiar de ambiente pasa por `morph` (`ui/motion.ts`). El cambio se aplica un instante después: si dos dependen entre sí, van en la misma llamada. `keepTouch` entrega el toque que caiga en medio.
- `useThumb` mide la opción elegida para deslizar el indicador; se usa en `Segments` y `TabBar`.
- Sonido y vibración (`ui/feedback.ts`): sonido calculado con Web Audio al marcar, y uno distinto al ganar un día hacia el regalo. En Android web vibran la pila, Brote y marcar. Se apagan en Apariencia; con movimiento reducido no vibra. Brote saluda según la energía de hoy.
- Celebración: pétalos y un aviso, solo cuando el día ya cuenta o cuando sube `weekUp`, los días activos de los últimos siete. Un día en blanco no la devuelve a cero.

## Producto
- Brote viene encendido en versión serena; `style: 'text'` lo apaga. Es decorativo: todo lo que comunica está también en texto.
- El guardarropa (`domain/wardrobe.ts`) se gana con lo acumulado. Nada se compra, se sortea ni se pierde, y ninguna meta pide días seguidos.
- Un accesorio nuevo lleva regla, dibujo en `ui/accessories.tsx` y nombre en `es.ts`; su `id` no se renombra. Las animaciones van en CSS y respetan `prefers-reduced-motion`.
- Una acción visible primero; lo demás, plegado.
- Con energía baja y el día ya contado, si queda algo anotado Hoy dice «Te queda: …», nunca «Listo por hoy»: una tarea recién escrita no puede parecer perdida. «Por hoy basta» lo calla hasta mañana y vuelve a «Listo por hoy».
- De noche se ve primero la acción y debajo la fila «Cierre del día». La pregunta sobre datos sensibles sale solo al abrirla.
- La energía de Hoy es una batería (`ui/Battery.tsx`), gratis: guarda baja, media o alta como siempre. Al arrastrar, Brote y la lista de abajo ya muestran lo que cabe; se guarda al soltar. Está siempre a la vista, justo debajo de la acción (de noche, debajo del cierre), también con el día resuelto. Con teclado o lector de pantalla guarda en cada paso. En las pruebas, `energia(page, 'Media')`.
- La pila mueve tareas (`domain/shift.ts`, gratis): el cupo es continuo (`keepFor`) y lo que no cabe pasa a mañana de una en una, en el orden de `byUrgency` (innegociable, fecha más vieja, más liviana, lista). Al soltarla, si algo cambia de día, primero se muestra Hoy contra Mañana (`screens/today/Frontier.tsx`) y se confirma. No se mueven los hábitos, la misión, las fechas importantes ni lo innegociable (`meta.anchors`, solo en este teléfono: no viaja a la cuenta ni a la copia). La energía se guarda con `repo.setEnergy`, nunca con `setDay`.
- Qué movió vive en `meta.shift` de este teléfono y vale solo ese día; lo que viaja a la cuenta es la fecha nueva de cada tarea. Si la persona cambia la fecha, la hace o la borra, la pila no la toca más. Lo que trae de vuelta queda en `kept` y no se mueve otra vez hoy. El viaje de cada fila es `ui/fly.ts` y respeta `prefers-reduced-motion`.
- Toda función nueva es un módulo de `domain/modules.ts`, con pestaña y nivel. Se muestra solo con `built: true`, nombre y descripción en `es.ts`.
- Una pestaña aparece solo si tiene un módulo encendido. Apagar esconde; no borra.
- Con todo encendido, Hoy muestra sin deslizar la acción, «Hecho», «Solo 2 min» y la batería, con un solo botón principal. Lo mide `modulos.spec.ts`.
- El coach son reglas locales (`domain/coach.ts`): una frase de 60 caracteres o menos, sin red.
- Sin rachas que vuelvan a cero, listas vencidas ni mensajes de culpa. Hay dos consecuencias, y las enciende la persona: la de «Boca abajo» y el Modo Estricto.
- La pantalla Plus agrupa lo que abre en `es.plan.groups`, en palabras sencillas; una prueba exige que estén todos los módulos de Plus y ninguno gratis. `npm run e2e -- promesas` abre todo lo prometido, gratis y con Plus.
- Textos en español neutro de Latinoamérica, de tú.

## Volver y conocer Plus
- Hoy muestra como mucho una tarjeta extra y solo después de hacer algo (`domain/nudge.ts`): al tercer día, la semana de Plus de regalo; antes, «¿Y mañana?»; con la semana terminada, el año en colores; y la primera semana en macetas. Los dos primeros días, sin Plus, «Listo por hoy» celebra con tres macetas «Llevas 1 de 3 días para abrir tu semana de Plus» (`towardGift`). «Después» calla lo de Plus 30 días. Al marcar lo que abre el regalo no sale aviso: taparía «Abrir mi semana».
- Semana de regalo: 7 días en ese teléfono, sin cuenta ni cobro. `data.locked` pasa a falso, pero `data.plus` no: crear salas y los conectores los sigue pidiendo el servidor (`domain/access.ts`, `NOT_IN_GIFT`). Lo que el servidor cobra se decide siempre con `plus`.
- Sin Plus, Progreso se asoma con los últimos 7 días propios (`screens/progress/Preview.tsx`), salvo en el nivel mínimo. Al activarse una compra se abre todo, con «Deshacer».
- Plus empieza por «Así va tu semana», con los días de verdad de la persona, y luego los beneficios (`es.plan.best`). Quien llega desde un camino o una sala lee primero sobre eso. La lista completa se abre con un toque. Abrir Plus quita el aviso que haya (`seePlus`, en `App.tsx`): taparía el botón de pagar.
- Pase Fundador: va primero y ya marcado mientras queden cupos; en la portada de la página, `legal/fill.js` pone su precio en vez del anual.
- Pase Fundador: 20 cupos que cuenta `founder_left()` por el código `off=` del enlace. Sin enlace dice «Disponible pronto» (`founderSoon`): en la página, en su tarjeta; en la app, bajo el botón de comprar, para no sacarlo de la pantalla. Con enlace pero sin número o sin cupos, no se ofrece: al venderse los 20, dejar el enlace puesto para que se esconda. Hotmart no corta solo: con 20, apagar la oferta allá.
- La semana de regalo dice hasta cuándo va en Progreso, en Más y en Plus, y avisa el último día. Al salir a pagar, «¿Ya pagaste?» queda bajo el botón (`Plan.tsx`); al volver con `?compra=1`, quien no tiene cuenta va directo a entrar con su correo, sin volver a ver precios.
- Conteo: `count_event` suma por día, canal y suceso, sin identificadores; `data/count.ts` en la app y `legal/fill.js` en la página. Los navegadores automáticos no cuentan. Se lee en Administración. Si cambia qué se cuenta, cambia la política de datos.
- No hay notificaciones: el aviso diario es un evento del calendario (`domain/reminder.ts`). En iPhone es un `aviso-HHMM.ics` que genera `npm run web`.
- `?de=ig|tt|fb|wa`, o `ad1|ad2|ad3` en los anuncios, queda en el teléfono y viaja a Hotmart como `sck`, junto al correo de quien ya entró (`domain/origin.ts`). En el navegador de una red social no se ofrece Google.

## Pantallas principales
- Hoy, Enfoque, Crecer y Plus usan `.page[data-grid]`: 24 px entre secciones y 8 dentro. Con menos de 700 px de alto (Safari del iPhone) el paisaje y los espacios se aprietan.
- La versión de 2 minutos es un botón suave junto a «Hecho». La pila de energía va justo después de la acción, desde el primer día, y luego la Misión. La pila cambia de color con `--energy-low|mid|high` (sin rojo).
- En sesión, la planta y la mascota van grandes dentro del anillo. El jardín sube al inicio de Crecer cuando ya tiene flores.

## Modo Estricto
- Un reto firmado de 7, 30, 60 o 90 días, las veces que quiera. Pide una compra (`data.plus`; la semana de regalo no alcanza). Sin Plus hay una prueba de 7 días, una sola vez por persona: su `id` sale de la cuenta (uuid v5, `isTrial`); los demás llevan uno al azar. Lo decide `maySign`. Si Plus se acaba a mitad del reto, el reto sigue hasta el final.
- Es la única excepción a «sin culpa»: aquí se dice «Fallaste». Se juzga el día, nunca a la persona. Sus textos viven aparte (`i18n/estricto.ts`) para que la prueba de `es.ts` siga prohibiendo esas palabras en el resto.
- Las reglas están en `domain/strict.ts`. Solo se guarda lo firmado (`commitments`); días cumplidos, fallados y ejecución se calculan siempre con las marcas. Firmar escribe el horario en el `history` de cada hábito, desde mañana y hasta el final, así que lo demás de la app lo respeta sin saber del reto.
- La guardia está en `data/repo.ts` y no en las pantallas: cualquier camino que cambie lo firmado, mueva algo de hoy o marque otro día lanza `StrictError`, y App lo dice con `estricto.rules`.
- El día cierra a las 12:00 a. m., y al viajar, en la última de las dos medianoches. `data/strict.ts` guarda en el teléfono el día abierto y `clock.today()` lo sigue: atrasar el reloj no reabre un día.
- Salir: escribir la frase y esperar 24 horas; «Sigo» lo deshace. Cuenta, copia, borrar datos, cancelar Plus, soporte y legales no se cierran nunca (`STRICT_PAGES`).
- Más exigente (opcional, al firmar): un hábito puede pedir foto o código (`SignedHabit.proof`, dentro de `habits`). La cámara la abre el propio teléfono (`<input capture>`): no hay permiso de cámara ni video en la página. El código (`strict/code.ts`) sale del `id` del hábito y se lee en el teléfono con `jsqr`, que se baja solo al usarlo. La foto se guarda en `photos` con el `id` de la marca: no viaja, sí entra en la copia. `repo.mark` rechaza sin prueba. Es para uno mismo: quien quiera engañarla, puede.
- Día de emergencia: uno cada 14 días cuenta la versión corta y no pide prueba. No se guarda aparte: es el día con una marca `micro` (`emergenciesOf`).
- El testigo, el cierre de la noche («Deja listo mañana», desde la hora de `closing_from`) y el aviso al salirse de Enfoque viven en este teléfono (`extras`). El mensaje lo envía la persona desde el menú de compartir; la app no escribe a nadie. Ninguno tapa salir, la cuenta, la copia ni los legales.
- No se hace, y por qué: bloquear otras apps, impedir desinstalar y alarmas que no paran necesitan la app de las tiendas y permisos especiales de Apple y Google; cobrar por fallar y mandar mensajes solos no se hacen; el lugar por GPS se cambió por el código pegado en el sitio, que no pide la ubicación.
- Premios: llegar al último día con al menos el 85 % de los días cumplidos (`WIN_SHARE`, `isWon`; los días sin nada programado no cuentan) da los accesorios de ese plazo (`prizesOf`, en `domain/wardrobe.ts`) y hace crecer a Brote: 30 un poco, 60 mediano, 90 completo (`GROWN`, dibujos en `ui/forms.tsx`). No se guarda nada nuevo: el tamaño sale de los retos terminados y de lo ya recibido (`companion.earned`), así que no se pierde al dejar Plus. Se anuncian con `ui/Prizes.tsx` al firmar, en Compromiso, en Plus y en el guardarropa; al volver, `strict/Prize.tsx` los celebra una vez. Con «Solo texto» se dicen los nombres y no hay hoja.
- Se siente: `ui/feel.ts` decide cada golpe. En Android web vibra; en las tiendas usa los del teléfono; en iPhone web solo hay un clic por toque, y únicamente si el dedo cae en un interruptor del sistema (`Tick.tsx`). Nada depende de sentirlo.
- Se mueve: resortes propios en `strict.css`, más secos que los de la app. Guardar y cambiar la pantalla van en una sola transición con `morphSave`.
- Se ve en blanco y negro (`mono`, `mono-dark`) según el claro u oscuro del teléfono: `applyAppearance({ strict })` y `ui/strict.css`. Ningún significado depende del color: el cuadro lleno, tachado o vacío lleva siempre su palabra.

## Entrada
- Una sola pantalla en `screens/entry/`, la bienvenida, y de ahí a Hoy en un toque: no hay láminas ni planes. `firstStage` decide una sola vez al abrir: quien ya tiene algo, una sesión o ya la vio va directo a Hoy. Una cuenta nueva también llega directo. Entrar a una cuenta con datos también salta el resto. Quien vuelve de pagar (`?compra=1`) entra directo.
- Todo funciona sin internet, salvo entrar a una cuenta. «Probar sin cuenta» es el botón principal y se ve sin bajar, también en un iPhone chico y dentro de Instagram; las cuentas van debajo. Dentro de una red social no se ofrece instalar.
- La escena es una sola: `--e` (0 a 1) lleva el cielo y el sol. La mueve la energía. El texto va sobre el cielo: cada color nuevo se mide en `tokens.test.ts`.
- La energía elegida espera en `entrySaved` y se guarda al llegar a Hoy, salvo que la cuenta ya existiera. Si no se tocó el control, no se guarda nada.
- Hoy sin nada muestra `today/First.tsx`: al llegar ya hay una sola idea lista (la primera de `LIBRARY`), con tres opciones exactas: «Empezar (2 min)», «Otra idea» y «Escribir la mía». Las categorías van debajo y la cambian. Con lo primero creado no vuelve nunca, ni al quitarlo todo (`started`).

## Entrar con Google o Apple
- Google y correo están siempre. Google y Apple se encienden en Supabase; `data/providers.ts` lo pregunta en `/auth/v1/settings`. Google apagado lo dice en la misma pantalla; el botón de Apple está guardado hasta que se pague su cuenta: se enciende en Supabase y se agrega a `SHOWN` en `config/providers.ts`.
- Antes de salir pregunta a la función `health` si la dirección de la app está en Redirect URLs. Si no está, no sale: Supabase dejaría a la persona en la Site URL, que de fábrica es `http://localhost:3000`.
- El correo pide volver a la app (`emailRedirectTo`). El enlace entra solo en el teléfono que pidió el código para ese mismo correo; en otro se pregunta antes (`LinkIn`), porque cualquiera puede mandar un enlace así.
- PKCE propio (`data/pkce.ts`): el secreto queda en el teléfono, vale 15 minutos y un solo uso. Un código que esta app no pidió se ignora.
- iPhone instalado: salir de la página abre una ventana que no comparte la sesión, así que se usa `window.open` directo desde el toque; esa ventana guarda la sesión y la app la recoge (`Returned`, `adopt`). No poner nada asíncrono antes de abrirla. El correo con código es el camino que no depende de esto.
- `takeArrival` lee la dirección antes que `takeLink`: los dos la limpian.
- Los dos botones son `ui/ProviderButton.tsx`, con los colores que pide cada marca (`--google`, `--apple`), también en la hoja de la autorización. El logo de Google es el oficial (`ui/google.svg`). El de Apple lo dibuja el propio iPhone (`button` en `AppleLogin.swift`) y se pone encima. No guardar aquí los logos que Apple entrega: su licencia no deja repartirlos y el proyecto es público. Si un día Apple se enciende en la web, hay que usar su botón oficial para páginas.

## Enfoque
- Las reglas están en `domain/focus.ts` y guardan horas, no contadores: cerrar la app no desajusta el tiempo.
- «Sin salir de la app» (`strict` en el código): más de 15 segundos fuera seca la planta de esa sesión. El tiempo sigue, los minutos cuentan y la mascota no cambia. No tiene pausa.
- Modo «Boca abajo» (`run.box`): siempre lleva «Sin salir de la app». `armed` no cuenta; `down` cuenta y oscurece; `up` es que lo levantó o salió: el tiempo se detiene, suena la alarma y pregunta; `held` sigue sin voltear. Volver nunca cuesta. Las reglas están en `focus.ts` y el sensor en `session/facedown.ts`: sin sensor o sin permiso empieza solo con eso, sin errores.
- Terminar antes en «Boca abajo» (`finish`) no termina: abre la salida (`quit_at`). Sin consecuencias, tras la espera de 5 o 10 minutos con la app a la vista (`wait`, `waited`) o con el desbloqueo consciente (un minuto de aire y una frase). «Salir ya» (`giveUp`) siempre está: seca la planta y deja a la mascota sin fuerza por hoy (`session/wilt.ts`). Volver tiene que ser siempre lo más fácil.
- Sin fuerza dura ese día, o hasta completar una sesión; seguir la que dejó lo deshace. No baja la etapa ni quita nada. En «Solo texto» la consecuencia es solo la planta.
- La alarma (`session/alarm.ts`, `chime.ts`) es lo único con Web Audio: se calcula en el teléfono, se desbloquea en el toque de «Empezar» y suena aunque el iPhone esté en silencio. Con la pantalla bloqueada o en otra app, iPhone la calla y sigue al volver.
- iPhone pide el permiso del sensor en cada visita y solo desde un toque: se pide al encender el modo y al empezar. Lo que mide no se guarda.
- Terminar una sesión o un paso nunca marca un hábito solo: lo pide o lo confirma la persona.
- iPhone: un solo `<audio>` con un archivo en bucle, `src` puesto justo antes de `play()` y siempre desde un toque. Nada de Web Audio para lo que acompaña: se corta al bloquear.
- Los sonidos se leen completos y se usan como Blob: Safari rechaza la copia sin conexión si los pide por partes.
- El sonido puede fallar sin aviso; el tiempo nunca depende de él, y la pantalla dice qué pasó.

## Enfoque en grupo
- Crear una sala es de Plus y pide sesión: lo decide `room_open` en la base (`plus_open`), y la pantalla solo lo refleja. Unirse es gratis y sin cuenta. Los gestos de la mascota son gratis.
- Sala de 2 a 6 teléfonos: código de cinco letras y el nombre de una planta (`PLANTS`), de una lista cerrada que también revisa la base (`room_plant`): nadie escribe un nombre, y por eso no hace falta moderar. Reglas en `domain/room.ts`; la red, en `data/room.ts`; quién manda qué y cuándo, en `session/room.ts` (pregunta cada 2 segundos; sin Realtime ni librerías).
- Cada teléfono corre su propia sesión (`run.room`) con las reglas de «Boca abajo»; la sala solo dice cuándo empezar y cómo van los demás. Sin señal, el tiempo sigue igual.
- `armed` con sala no empieza al voltearlo: marca `flat` y espera. Empieza con todos boca abajo, o con «Empezar ya» de quien la creó.
- Al levantarlo suena la alarma de quien lo hizo y se inclina solo su planta; a los demás les suena un aviso bajito de 4 segundos y, en Android, vibra. «Salir ya» marchita la planta de la sala para todos, nunca la mascota de los demás. Seguir la sesión la revive.
- Las plantas respiran juntas porque la animación arranca según la hora del servidor (`--at`), no porque viaje cada movimiento.
- `room_join`, `room_sync` y `room_leave` son las únicas funciones que se llaman sin sesión, además de `launch_settings`. La llave de cada teléfono nunca sale en lo que ve la sala. Todo se borra a las 24 horas (`room_sweep`, con pg_cron): la política lo promete.
- El enlace usa `room`, no `code`: ese lo leen Google y Apple.

## Gestos de la mascota
- Es la misma en toda la app: `Brote` toma color y accesorios del contexto `OwnLook` y solo recibe `look` para dibujar otra (el guardarropa, los demás en una sala). `PetName` pone el nombre debajo, si la persona le puso uno.
- Piensa algo en la mañana, al mediodía y en la noche (`momentOf`, `content/thoughts.ts`): 21 frases por momento, una al día. Se apaga con «Frase del coach». Desde el quinto toque seguido se queja (`cryAt`).
- `Pet` es la mascota que se toca: cinco gestos (`data-move`, 0 a 4), nunca el mismo dos veces seguidas; sin fuerza, solo los tranquilos. Con movimiento reducido responde con un guiño quieto.
- En Hoy, tocarla la saluda. El guardarropa se abre en Más y desde el aviso «Tengo algo nuevo».

## Captura
- `domain/capture.ts` lee una frase con reglas, sin red ni IA. Ante la duda devuelve null y queda el formulario de siempre: una regla nueva lleva su prueba, y la lista de «sin una pista segura» no puede romperse.
- Vive en «Agregar» y en Pendientes, siempre con la vista previa antes de guardar. En Pendientes no se propone una tarea sin fecha: ahí se anota para después.
- «Sin ganas» o «estoy cansado» no crean nada: ofrecen la versión mínima de hoy o respirar.

## Crecer
- Empieza por lo de la persona: `Seed.tsx` pregunta qué quiere lograr, en cuántos días y su primer paso. Nada viene escrito; los ejemplos se tocan y se cambian (`ui/Ideas.tsx`, rotan menos de un minuto). Los caminos de ejemplo van plegados en «¿Sin ideas? Mira ejemplos».
- El primer paso se repite cada día (`sow`). «Cambiar lo que sigue» (`reword`) toca solo lo que falta y pide lo mismo; lo hecho no cambia. Los días iguales seguidos se muestran juntos (`stretches`).
- El camino dibujado (`Trail.tsx`) es decorativo: el día y los pasos van siempre en texto al lado. La planta crece con cada paso y siempre termina en flor; un camino más largo da una más grande (`flowerFor`).
- «Tu jardín» (gratis) sale de los caminos terminados (`flowersOf`); repetir uno siembra otro y la flor se queda. El nombre y la nota (`paths.memory`) se sincronizan. La foto vive en la tabla local `photos`: achicada, sin ubicación, nunca sube a la nube y sí va en la copia de seguridad.
- Gratis hay un camino en marcha a la vez (`mayStart` en `domain/access.ts`); terminarlo o dejarlo para después abre lugar. Es una regla de la app: la nube guarda los caminos de cualquier cuenta.
- Un camino avanza por pasos, no por fechas: faltar días no lo reinicia. Lo hecho se une al `id` del paso, así que editar, mover o alargar lo conserva.
- Repaso: 1, 3, 7, 16, 35 y 70 días. «No la supe» vuelve en la misma tanda; «Me costó», mañana y sin perder lo ganado. Tandas de 20.
- Misiones (`domain/missions.ts`): hasta tres, salen de la fecha y solo de módulos encendidos, y no cambian durante el día. Una regla nueva declara su `module`.
- La postal llega sola al completarlas, una por día. Deshacer una acción no la quita. El aviso es un punto en la pestaña; no interrumpe.
- Nada de esto aparece en Hoy.

## Tu resumen
- Módulo `recap` de Crecer, gratis: el resumen del mes y del año, hecho para presumir. Las cuentas y la planta que toca salen de `domain/recap.ts`; las láminas, de `screens/recap/cards.ts`.
- La lámina es un lienzo de 1080 x 1920 (`draw.ts`): lo que se ve es la misma imagen que se comparte. Se crea en el teléfono y nada se envía.
- Nunca lleva ánimo, energía, notas ni fotos. Lo que la persona escribió (hábito, metas) se puede ocultar con una casilla y no sale en la última lámina.
- Ninguna planta es mejor que otra y ninguna se pierde. Una nueva lleva regla, dibujo en `ui/RecapPlant.tsx` y texto en `es.recap.plants`.
- Los colores son `--recap-1` a `--recap-6`, cada uno con su tinta; `tokens.test.ts` mide el contraste.

## Calificar
- Se ofrece en una tarjeta al final de Hoy, con el día ya hecho, desde el día 7 y con 3 días activos (`mayAsk`). «Ahora no» la calla 60 días, y al segundo, para siempre. Nunca es una ventana encima. En Más está siempre.
- Se envía sin sesión y sin decir de quién es (`send_rating`). El `id` al azar queda en el teléfono y solo sirve para cambiarla o borrarla.
- Se leen en Administración, Estado. Publicar solo las que traen permiso; a todos se les pregunta igual, sin importar las estrellas.

## Progreso
- Solo lee: no crea datos, salvo la identidad de un hábito. Las cuentas están en `domain/stats.ts` y usan `allItems`, con lo quitado: quitar un hábito no borra lo que se hizo.
- Cumplimiento de un día: hechos sobre los que tocaban. Con energía baja o en descanso basta uno; descansar sin hacer nada no cuenta, y hoy no resta.
- «Días buenos» habla con 14 días de cada lado y una prueba estadística. Cambiarla exige que las dos pruebas de azar de `stats.test.ts` sigan bajo 8 %. Siempre dice que ir juntos no prueba una causa.
- El mejor día se nombra desde la cuarta semana y solo si se separa del resto.
- Los votos de una identidad son todas las marcas de sus hábitos: suben y no vuelven a cero. El texto lo escribe la persona.
- La semana va de lunes a domingo. Lunes y martes se muestra la que terminó. Sus láminas no avanzan solas.
- Los colores del año son `--year-0` a `--year-5`: un solo tono. Todo gráfico se puede leer también como texto.

- El simulador (`domain/simulator.ts`) empieza por lo que la persona escribe: cuenta horas, o la medida que ella diga. Leer e Idioma son guías que se cambian. Siempre dice con qué cuenta (`simulator.basis`). Se usa en Progreso (`MyYear.tsx`); sus textos van en `i18n/simulator.ts`. Lo último probado queda solo en el teléfono (`yearPlan.ts`).

## Más
- Calendario: una fecha es algo que pasa; una tarea, algo por hacer. La fecha se dice en Hoy solo ese día, en una línea bajo el encabezado.
- Una tarea con fecha aparece cuando llega, va primera y no se esconde tras «Listo por hoy» ese mismo día. Si se pasó, sigue primera, sin marca de vencida.
- La vista de semana (`weekPlan`) mueve tareas en un toque. Lo que quedó de antes aparece hoy, una sola vez.
- En el calendario se puede marcar un día pasado; uno futuro, no.
- Metas (`domain/goals.ts`): un número, pasos o ambos; con número, manda el número. Lo del hábito se cuenta desde sus marcas, no se copia. Llegar no la marca sola: lo dice la persona.
- `changeGoal` recibe una función sobre lo guardado: dos toques seguidos suman los dos.
- Revisión semanal: se guarda mientras se escribe. La respuesta con id `next` vuelve en la revisión siguiente; no renombrar los `id` de `content/questions.ts`. El aviso es un punto en Más, solo el día elegido.

## Conectores
- Es un módulo de Más (`connectors`), de Plus. Todo se maneja en Más > Conectores; en Calendario, tareas, Repaso, Revisión y el cierre ya guardado hay como mucho un botón de texto. Hoy no cambia: lo mide `conectores.spec.ts`.
- Dos grupos: los que trabajan en el teléfono (`.ics` suelto, Markdown, Anki, enlaces) no usan cuenta ni red; el calendario automático y el webhook necesitan cuenta y nacen apagados.
- `domain/ics.ts` no importa nada: lo usan la app y la función `calendar`. Escribe la zona completa con sus cambios de hora; un 29 de febrero se repite el último día del mes, como en la app.
- La llave del calendario la crea el servidor (`set_feed`), va en la dirección y es el único permiso. Por eso el feed lleva solo títulos, días y horas: no sumar porqués, notas ni ánimo. No registrarla en consola; aun así, Supabase anota las direcciones visitadas y las ve quien administra el proyecto. Sin Plus responde vacío, no con error.
- iPhone, o un servicio sin claves en Supabase: la suscripción. Un toque crea la llave y abre el calendario con ella puesta (`subscribeUrl`). La app no puede saber si la persona aceptó. Lo manual queda en «Más opciones».
- Google Calendar, Outlook y Notion: un toque y dar permiso en su página, por la función `connect` (`services.ts` lo propio de cada uno, `handler.ts` lo común, `seal.ts` el sello). Un servicio aparece solo si sus dos claves están en Supabase, Edge Functions, Secrets: `GOOGLE_CALENDAR_CLIENT_ID` y `_SECRET`, `MICROSOFT_CLIENT_ID` y `_SECRET`, `NOTION_CLIENT_ID` y `_SECRET`. Sin ellas, Google y Outlook usan la suscripción y Notion no se muestra. En los tres, la dirección de regreso es `<proyecto>/functions/v1/connect/back`.
- Las llaves que dan esos servicios nunca llegan a la app: se guardan en `links`, selladas con una clave que sale de la del servidor. Si se cambia la clave secreta de Supabase, cada persona tiene que conectar otra vez.
- `links.sent` tiene una huella por fecha, nunca el texto. `sync` compara y envía solo lo distinto; el código de cada evento sale del de la app, así que repetir un envío no lo duplica. La app llama solo si cambió lo que va al calendario (`footprint`) y una vez al día.
- Permisos mínimos: en Google, `calendar.app.created`, que solo alcanza el calendario creado por la app. No pedir uno más amplio: obliga a una verificación larga. Lo que se envía a cada servicio se cuenta en `src/legal/documents.tsx`.
- La última revisión semanal guardada llega sola a Notion (`WeekToNotion`). El texto pasa por la función sin guardarse.
- Las direcciones para dar permiso se piden al mostrar la pantalla (`useDoors`): un teléfono solo deja abrir otra ventana en respuesta directa al toque.
- Enlaces (`domain/links.ts`): preparan algo y la persona lo termina. Ninguno guarda, borra ni inicia una sesión: cualquier página puede llevar a uno. Uno nuevo se suma en `Link`, en `linkTo` y en la guía.
- En iPhone, Atajos abre Safari, que no comparte datos con la app instalada. Sin cuenta en Safari, `Away` lo explica antes de anotar.
- Webhook: los avisos nacen solo en `repo.ts` (`tell`), en la misma transacción, y esperan en `hooks`, que no se sincroniza. Salen a los 8 segundos, cuando ya no se puede deshacer, o al cerrar la app. Tres intentos y tres días como máximo, sin mostrar errores.
- La app nunca llama a la dirección de la persona: la función `relay` le pregunta a la base cuál es (`use_hook`), rechaza redes internas y redirecciones, y no devuelve lo que respondió el servicio. `connect-src` sigue cerrado.
- Un aviso nuevo se suma en `HookEvent`, en `read` de `relay/handler.ts`, en la lista «Qué envía» y en `src/legal/documents.tsx`. Nunca lleva ánimo, energía, notas ni respuestas.
- Repaso y Anki: 5000 tarjetas por archivo; se importan las tarjetas, no su progreso. `.apkg` no se abre.

## Cuenta y nube
- La cuenta es opcional: se ofrece en la entrada y en Más, y nunca aparece en Hoy. Sin ella no sale nada del teléfono ni se carga `cloud.ts`.
- `data/sync.ts` envía la cola y luego trae por `rev`. Gana la edición más reciente de cada fila; lo ganado y las postales suman (`keepBoth`). Lo que llega se guarda de una vez.
- Los archivos de `supabase/migrations` llevan la versión con que se instalaron en el proyecto real; uno instalado ya no se edita, se agrega otro.
- Una columna o tabla nueva se crea primero en el servidor, después en la app. La tabla entra en `sync_tables()` y en `TABLES`, en el mismo orden.
- Una fila que el servidor rechaza queda en la cola con `attempts` y no frena a las demás. Los límites de los campos no superan los del SQL.
- La cuenta cuyos datos guarda el teléfono es `meta.account`; sigue al cerrar sesión. Entrar con otra pregunta antes de mezclar.
- `rev` se asigna con un candado por persona: no quitarlo de `sync_touch`, o traer cambios podría saltarse filas.
- `config/cloud.ts` lleva la dirección y la clave pública. Una clave `sb_secret_` detiene la compilación.

## Autorizaciones
- Antes de crear una cuenta, `Ways` abre `Agree`: mayoría de edad con términos, y tratamiento de datos. Nada viene marcado. Lo sensible (ánimo, energía, notas y revisión semanal) va aparte y es opcional; la ley prohíbe condicionar algo a esos datos.
- La prueba queda en `consents`, un renglón por decisión, con fecha y texto (`legal/version.ts`). Cambiar esa versión vuelve a preguntar a todos: hacerlo solo si cambia algo que necesite autorización nueva.
- La base no acepta una fila sin la autorización que le toca (`need_consent`). Una tabla nueva con algo sensible se suma en `SENSITIVE` (`data/repo.ts`) y en ese disparador.
- Sin autorizar lo sensible, sus filas se quedan en el teléfono y salen de la cola. Al autorizar, `share` sube lo que ya había; al retirar, `set_sensitive(false)` lo borra de la nube.
- Quien no ha respondido ve `AskSensitive` una vez, al abrir el cierre, las notas o la revisión.

## Administración
- Más > Administración sale solo si `my_account()` dice `admin`. Eso solo la muestra: cada función `admin_*` empieza por `require_admin()`, y las tablas no se pueden leer ni escribir directo.
- El rol está en `staff.is_admin`, falso por defecto. Solo se da con `make_admin('correo')` desde el editor SQL de Supabase.
- `admin_launch` guarda los enlaces de Hotmart y los datos de quien responde. La base solo acepta enlaces de hotmart.com. Se leen con `launch_settings()`, sin sesión, y mandan sobre `config/launch.ts`.
- Quitar Plus cierra los accesos; no borra nada ni cancela el cobro en Hotmart.
- Todo cambio queda en `admin_log`.

## Cobro
- Gratis: todo Hoy con su cierre, el temporizador, Respira y un camino a la vez en Crecer (`FREE` y `mayStart`, en `domain/access.ts`). Lo demás pide Plus, también en la base (`plus_open`). Plus se ofrece en Más, nunca al entrar ni dentro de una acción. Perderlo esconde módulos; no borra ni bloquea la copia de seguridad.
- Los enlaces de pago los usan la entrada, Más > Plus y el sitio. Si falta uno, `Buy` lo dice y deja seguir; nunca hay un botón muerto. La primera compra en un teléfono confirma los 18 años. Las cuentas del ahorro salen de `domain/prices.ts`, redondeadas en contra.
- El Pase Fundador sale de `founder` y `founder_price` en `launch.ts` o en Administración. Sin enlace dice «Disponible pronto»; nunca en la versión de las tiendas. En la base es una compra única, sin fecha final.
- El plan se pregunta con `my_plan()` después de sincronizar y se guarda en `meta.plan`; sin internet vale hasta su fecha.
- `functions/hotmart`: compara el Hottok antes de leer, descarta documento, dirección, teléfono y nombre, y llama a `process_hotmart_event` con la clave del servidor. No lleva dependencias.
- Compra y suscripción van por funciones separadas del SQL: una compra es una transacción; una suscripción, el código del suscriptor, que se extiende con cada cobro y tiene 7 días de gracia.
- Todo resultado conocido responde 200, también `unknown_offer`: Hotmart apaga un webhook que devuelve errores. 500 solo cuando conviene que reintente.
- Una oferta nueva se registra en `hotmart_offers`; lo vendido antes de registrarla se aplica solo.
- `review` lo mira una persona: reembolso parcial, reclamo, contracargo ganado o devolución de un cobro anterior. No se automatiza.
- Al cambiar una función (`hotmart`, `calendar`, `relay`, `health`, `store`), desplegarla con `verify_jwt` apagado y comparar con la copia del proyecto. `calendar` y `relay` suben también los archivos de `src` que importan, con la misma ruta.

## App de las tiendas
- Es la misma app con `STORE` en verdadero (`config/store.ts`), decidido al compilar. Sin Hotmart, precios de la web, instalar, Administración ni service worker; `scripts/audit-tienda.mjs` detiene la compilación si se cuela algo. Los textos propios van en `i18n/tienda.ts`.
- Todo viaja dentro de la app: no se carga la página de internet ni se actualiza por fuera de la tienda (Apple 2.5.2 y 4.2).
- Nunca mencionar otra forma de pagar ni otra tienda (Apple 3.1.1 y 2.3.10). Quien compró en la web entra a su cuenta y tiene Plus (3.1.3 b). El Pase Fundador es solo de la web.
- Compras (`native/shop.ts`, `data/shop.ts`) por RevenueCat, con las claves públicas de `SHOP`. Vacías, la pantalla dice que los planes no están disponibles. Se compra sin cuenta: lo de la tienda queda en `meta.store_plan`, y entre eso y lo de la cuenta manda `bestPlan`. No se le habla a la tienda hasta abrir Plus. RevenueCat recibe un número interno, nunca el correo ni un identificador de anuncios.
- `functions/store` guarda en la cuenta lo comprado (`store_access`), escucha los avisos de RevenueCat y corta el permiso de Apple al borrar la cuenta. Secretos: `REVENUECAT_SECRET`, `REVENUECAT_HOOK`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_KEY_P8`.
- Google se abre en el navegador seguro del teléfono y vuelve por `<APP_ID>://entrar`, que debe estar en Redirect URLs. Apple usa su propia hoja (`ios/App/App/AppleLogin.swift`), y Supabase debe aceptar ese mismo `APP_ID` (`config/brand.ts`).
- El identificador y las direcciones internas (`capacitor://localhost`, `https://localhost`) no se cambian nunca: con otros, la persona pierde lo guardado.
- En los Android con un WebView anterior al 140 la app no llega a los bordes: `Edges.java` pinta detrás de la hora y de la barra de gestos con los colores de la pantalla (`paintBar`), y los repone si Capacitor los borra al cambiar un ajuste del teléfono. `tiendas.yml` lo comprueba cambiando el modo oscuro y el tamaño de la letra. La portada la quita `MainActivity`: si la quita Android, la primera apertura a veces deja la app corrida hacia abajo, con una franja negra arriba.
- Avisos: los pone el teléfono, uno al día como mucho, apagados al empezar. Sin permiso de alarma exacta ni notificaciones por internet.
- Android no copia los datos a la nube de Google (`allowBackup`, `xml/copia.xml`). En iPhone, el iCloud de la persona sí puede incluirlos, y la política lo dice.
- La versión sale de `package.json`; el número de paquete, de `BUILD`. La firma llega por variables (`ANDROID_KEYSTORE`) y nunca entra al repositorio.
- `tiendas.yml` arma las dos y las abre en teléfonos simulados. No firma ni envía: eso pide las cuentas de desarrollador.
- Imágenes de las fichas: `web/ficha.ts` las toma de esta misma app con datos de ejemplo (6 de 1080 × 1920, 6 de 1206 × 2622, portada e ícono de Google). Sin precios; lo que es de Plus lo dice la imagen. El uso está al comienzo del archivo.

## Sitio y textos legales
- Los datos del negocio van en `config/launch.ts` o en Administración; los precios, en `PRICES` (`config/plans.ts`). Las cuentas del ahorro se calculan, no se escriben.
- La garantía (`GUARANTEE_DAYS`) y los precios deben coincidir con Hotmart.
- Sin testimonios, cifras de usuarios ni urgencias que no sean reales. El ahorro se explica una sola vez, en la tarjeta del plan anual, junto a lo que se cobra y cuándo. Plus va antes que Gratis, con sus seis funciones más deseables a la vista y sin contar funciones: un «14 y 16» se lee como si Plus sumara dos. La garantía se dice una sola vez, bajo los botones de compra y para todos los planes. En el celular, la página cabe en unas siete pantallas: lo que se agregue reemplaza algo.
- Si la app empieza a guardar un dato nuevo, a usar otro proveedor o a cambiar un plazo, se actualiza `src/legal/documents.tsx` en el mismo cambio.
- Lo que promete la política tiene que existir en la app. Las páginas `privacidad.html` y `terminos.html` van dentro del paquete de la app; `legal/fill.js` les pone los datos de Administración al abrirse.
- `web/img/compartir.jpg` (1200 × 630) es lo que se ve al compartir el enlace. Si cambia la portada, se vuelve a hacer.
- El pie de la página dice solo la marca. Los datos de quien vende (nombre, NIT, dirección) van completos en Términos, a un toque del pie: no se cambian por la marca.
- Colores de la página: los mismos bloques de la app. `data-bloque="menta|miel|cielo"` pone fondo, tinta y botones; el plan destacado va en miel y los demás en verde hondo. Si cambia una pantalla de la app, se rehacen sus fotos en `web/img` (624 × 1248, datos de ejemplo).
- Capturas: `npm run preview` y `node web/capturas.ts <carpeta>`, después de cualquier prueba de navegador.

## Publicación
- `src/config/_headers` define los encabezados del hosting; vite.config.ts agrega la nube y `scripts/serve.mjs` los aplica en las pruebas. Otro servicio externo se suma en `connect-src`.
- Se sube el contenido de `dist` en un ZIP con `index.html` en la raíz. Cambiar la dirección del sitio deja los datos de cada teléfono en la dirección anterior.
- En iPhone, Safari y la app instalada no comparten datos.

### Despliegue del 30 de diciembre de 2026
Subieron la versión para tiendas, la página de ventas y los cambios del servidor (`20261230140942_store`, `20261230140946_room_plants`, `20261230140947_ad_channels` y `health`). Queda pendiente, sin publicar nada: el enlace del Pase Fundador en Administración, y la función `store` cuando existan las cuentas de las tiendas y sus claves.

## Precios y moneda de la página
- Los precios están en `src/config/plans.ts` (dólares y pesos). Hotmart cobra lo que tenga su panel: se cambian los dos a la vez.
- `functions/api/geo.js` lee `CF-IPCountry`; con `CO`, la página muestra pesos (`web/moneda.js`). Sin respuesta, dólares. Necesita «IP Geolocation» encendido en Cloudflare.

## Mudanza de Netlify a Cloudflare Pages
Preparada en la rama `claude/cloudflare`. El día de la mudanza, con un sí, en este orden. Netlify no se toca y queda de respaldo.
1. Cuenta gratis de Cloudflare. En GitHub → Settings → Secrets → Actions, los dos secretos de abajo. Nunca por chat.
2. Texto legal: en la rama ya dice que quien aloja es Cloudflare (aprobado el 30 de diciembre de 2026). Sale con la mudanza.
3. Rama a `main` y Publicador encendido una vez. Crea los dos proyectos y publica en `*.pages.dev`; el dominio sigue en Netlify.
4. Ensayo en `*.pages.dev`: abre sin internet, `/no-existe` responde 404, no viene `Access-Control-Allow-Origin` y `soporte.html` abre.
5. Dominio: ya está registrado y administrado en Cloudflare (consultado el 30 de diciembre de 2026), así que no se cambian nameservers y el correo no se toca. Antes de seguir, anotar los dos registros que hoy apuntan a Netlify (el del dominio y el de `app`): son la vuelta atrás.
6. En cada proyecto de Pages, agregar su dominio: Cloudflare cambia ese registro. En la zona, revisar que «Email Address Obfuscation», «Rocket Loader» y «Web Analytics» estén apagados: meten código que no es nuestro.
7. Comprobar la app, la página de ventas, los textos legales, entrar con correo y con Google, y una sala. Apagar el Publicador.
8. Para volver atrás: poner otra vez los dos registros anotados.

## Robots de GitHub
- `vigia.yml` abre la página y la app cada hora; `inspectores.yml` corre `check` y todas las pruebas de pantallas con cada cambio y cada noche; `guardian.yml` revisa cada lunes las librerías y que no haya claves en los archivos. `tiendas.yml` arma la app de Android y la de iPhone, sin publicarlas.
- `publicador.yml` es el único que publica: cuando un cambio de `main` pasa Inspectores, sube la app y la página de ventas a Cloudflare Pages con `scripts/publicar.mjs`. Deja `version.json` con el commit, comprueba que abra y, si no, vuelve a la versión anterior. Si nada cambió para la gente no publica. Las visitas a archivos fijos no tienen tope en el plan gratis. Necesita los secretos `CLOUDFLARE_API_TOKEN` (permiso «Cloudflare Pages: Edit») y `CLOUDFLARE_ACCOUNT_ID`; sin ellos no hace nada.
- Los demás solo leen: sin secretos, sin publicar. Ninguno fusiona. Las acciones van fijadas por su código, no por su versión. Si uno falla, GitHub avisa por correo.
- GitHub apaga los de horario tras 60 días sin cambios en el proyecto; se vuelven a encender en la pestaña Actions.

## Seguridad
- RLS en toda tabla nueva, con prueba de acceso cruzado.
- La clave de servicio y el Hottok viven solo en los secretos de Supabase.
- `entitlements` se escribe solo desde `process_hotmart_event`, `store_access` y las funciones de administración.
- No registrar correos ni contenido personal en consola.

## Forma de trabajo
- Un hito a la vez; no empezar el siguiente sin aprobación.
- Regla de dominio nueva: primero la prueba.
- Producto para cualquier persona: ni código, ni textos, ni pruebas llevan datos de alguien real, y no hay conexión con otros proyectos.
