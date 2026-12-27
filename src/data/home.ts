/** La carpeta de la app, sin lo que lleve la dirección. A donde vuelve quien entra con Google, Apple o el enlace del correo: debe estar en Redirect URLs de Supabase. */
export const home = () => new URL('./', location.href.split(/[?#]/)[0]).href;
