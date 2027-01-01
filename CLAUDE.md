# Guía corta del proyecto (1.0.0)
PWA local-first de hábitos para días con poca energía. React, Vite, TS y Dexie; Netlify, Supabase y Hotmart.
«Aquí nada vuelve a cero»: siempre hay una acción de 2 minutos, nunca culpa. No sobrecargar Hoy.

## Trabajo
- Respuestas de 8 a 10 líneas, español simple; lo externo, de a un paso.
- Leer solo `package.json`, `src/config/launch.ts`, lo de la tarea y su sección `## ` de `docs/guia-tecnica.md`.
- Antes de tocar código: 3 líneas (hallazgo y plan) y esperar el OK. Un cambio a la vez.

## Sagrado
- Sin anuncios ni rastreadores. Las fotos del jardín no salen del teléfono.
- Nunca pedir claves ni datos personales en el chat; el repo es público.
- Precio, funciones o textos legales: solo con un sí. El robot Publicador sube `main` cuando todo está en verde; nada se fusiona ni se experimenta solo.
- Función nueva en la app: actualizar también la página de ventas (`web/`), visual y corta, ajustando o reemplazando puntos que ya están, sin bloques largos y con la misma estética.
- Netlify: app y página se juntan y se publican una sola vez por semana, con un sí. El Publicador queda apagado entre semana.
- Qué es gratis lo decide `src/domain/access.ts`. Crear salas es Plus; unirse, gratis.
- Sin librerías de animación, finanzas, biblioteca de libros ni «beta». No editar migraciones aplicadas.
- Ya hechos, leer la guía antes: Boca abajo, Enfoque en grupo, gestos de la mascota.
- Reglas en `src/domain`, pantallas en `src/screens`, textos en `src/i18n/es.ts`, nombre en `src/config/brand.ts`.

## Comprobar
- Siempre: `npm run check`. Pantallas: `npm run e2e -- e2e/<área>.spec.ts --trace off`. Cobro: `npm run test:hotmart`.
- Máximo 3 intentos; si sigue fallando, parar y contarlo.

## Ahorro de tokens
- Minimalismo: sin sobreingeniería, sin quitar validación, seguridad ni accesibilidad.
- Diffs, JSON y trazas, sin comprimir; nunca `--ultra-compact` en `npm test` ni en builds.
- Notas cortas; no volcar el repo. Si un error se arrastra, empezar sesión nueva.
- No instalar `LLMLingua-2`; usar `code-review-graph` o `token-savior`, no los dos.
- Sin saludos, relleno ni cierre. No releer un archivo que no cambió ni abrir los de más de 100 KB sin necesidad.
- No adivinar APIs, versiones, opciones ni paquetes: comprobar en el código o la documentación.
- El cambio más pequeño que resuelve la tarea; nada que no se haya pedido.
- Buscar, leer mucho o resumir: subagente `Explore` (modelo liviano). El modelo grande, para arquitectura y fallas difíciles.
- Pruebas con `npm test -- <archivo>`, nunca `npx vitest`: RTK lo cambia, crea `.vitest/` y rompe la prueba del nombre.
- Si el hook bloquea una lectura, buscar otra vía; abrirla solo si la persona pidió ese archivo. Detalles: `docs/AHORRO-TOKENS.md`.
