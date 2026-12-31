# Traspaso de sesión
Léelo al empezar una sesión nueva y actualízalo antes de borrar la conversación. Sin claves ni datos personales: el repositorio es público. Última vez: 31 de diciembre de 2026.

## 1. Objetivo
Las primeras 20 personas que paguen Plus. Antes de los anuncios, mudar el alojamiento de Netlify a Cloudflare Pages para que las visitas no apaguen las páginas.

## 2. Estado actual
En vivo, por Netlify, está `af05eb0` (31 de diciembre de 2026): Modo Estricto con el mínimo del 85 %, premios, pila desde el primer día y Pase Fundador visible con «Disponible pronto». Quedan unos 8 créditos: no se publica más ahí. Esta rama, `claude/cloudflare`, es lo mismo con el robot, los encabezados y la política para Cloudflare. Falta el permiso «Cloudflare Pages: Edit» en la clave guardada (responde 403). El Publicador queda apagado fuera de cada publicación.

## 3. Archivos implicados
`scripts/publicar.mjs`, `.github/workflows/publicador.yml`, `src/config/_headers`, `web/_headers`, `src/legal/page.tsx`, `src/legal/documents.tsx`, `vite.config.ts`, `scripts/web.ts` y la guía técnica, en «Mudanza de Netlify a Cloudflare Pages».

## 4. Qué cambió
Robot que publica en Cloudflare, página de «no existe», quitar el `Access-Control-Allow-Origin` que Cloudflare pone solo, y la política de datos ya nombra a Cloudflare (aprobado).

## 5. Qué falló y por qué
- Las pruebas con otro archivo de ajustes no encendían la nube de mentira: `playwright.config.ts` mira los argumentos. Usar `--config=… --trace=off`, con el signo igual.
- La copia local de Cloudflare sigue mandando `Access-Control-Allow-Origin`: la agrega la herramienta. Confirmar en `*.pages.dev`.
- Borrar ramas en GitHub desde la sesión responde 403. Quedan `claude/prueba-franja` y `claude/prueba-mancha`, sin uso.

## 6. Siguiente paso
Comprobar el ensayo en `*.pages.dev` y luego los pasos 5 a 8 de la guía (conectar el dominio, con la persona dueña de la cuenta). Pendientes aparte: avisos de licencia de las librerías y de la letra (preguntado, sin respuesta), enlace del Pase Fundador en Administración, y la dirección de regreso de la app de Android en Supabase.
