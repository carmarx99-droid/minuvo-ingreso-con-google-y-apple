# Ahorro de tokens

## Cada día
- `/clear` al cambiar de tarea. `/compact conserva plan, archivos tocados y fallas` si la misma tarea se alarga.
- `/model sonnet` para textos y cambios chicos; `/model opus` para arquitectura y fallas difíciles.
- En claude.ai, apagar los conectores que la tarea no usa: cada uno suma nombres e instrucciones a la sesión.

## Pensamiento
- Los modelos actuales (Opus 4.7+, Sonnet 5+, Haiku 5.5) ignoran `MAX_THINKING_TOKENS` si no es 0. En ellos manda el esfuerzo: aquí, `medium`.
- Falla compleja: `/effort xhigh`. Al terminar: `/effort medium`. Para un solo mensaje, incluir la palabra `ultrathink`.
- `MAX_THINKING_TOKENS=8000` queda solo para modelos viejos. Para subirlo una vez: `claude --settings '{"env":{"MAX_THINKING_TOKENS":"32000"}}'`.

## Qué hay en `.claude/`
- `hooks/no-leer-pesado.mjs`: bloquea leer `node_modules`, `dist`, `build`, `.next`, lockfiles, binarios e imágenes de más de 500 KB. No toca `npm`, `git` ni las pruebas. Permiso por 10 minutos: `touch .claude/permitir-lectura`. Prueba: `node --test .claude/hooks/no-leer-pesado.test.mjs`.
- `agents/Explore.md`: búsquedas y lecturas con Haiku.
- `settings.json`: apaga aquí tres servidores MCP repetidos (`promptthrift`, `headroom`, `code-review-graph`; queda `token-savior`) y deja las skills de video y 3D solo con su nombre. Siguen funcionando.

## OmniRoute: solo preparación, no instalado
Es un programa de terceros que reparte pedidos entre proveedores. Opción más simple al llegar al límite: esperar el reinicio o activar el uso extra oficial en la cuenta de Claude.

Si algún día se quiere usar, en la computadora propia y no en la nube:
1. Crear una clave de API en otro proveedor y ponerle un tope de gasto.
2. `npm install -g --ignore-scripts --include=optional omniroute` y luego `omniroute` (panel en `http://localhost:20128`).
3. Conectar en el panel solo esa clave.
4. Abrir una sesión aparte: `omniroute run claude --model <proveedor/modelo>`. Para volver, abrir `claude` como siempre.

Cuidados:
- No conectar la suscripción de Claude ni su inicio de sesión: usarla a través de terceros puede ir contra los términos y arriesgar la cuenta.
- No usar `omniroute configure claude`: escribe en `~/.claude/settings.json` y cambia la configuración normal.
- No guardar claves en este repo, que es público. Con OmniRoute, el código y los mensajes pasan por el otro proveedor.

## Pendiente para el PC con Windows (sin activar)
Solo si hace falta: `winget install rtk-ai.rtk` y los plugins de DSH (`dsh-context`, `dsh-bash-encoding`, `dsh-context-mode-pure`). Comprobar cada nombre en su fuente oficial antes de instalar.
