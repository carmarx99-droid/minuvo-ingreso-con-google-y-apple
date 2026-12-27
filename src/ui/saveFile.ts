/**
 * En iPhone abre el menú de compartir, donde está «Guardar en Archivos»; en los demás, descarga.
 * Se llama directo desde el toque: Safari no deja compartir después de esperar.
 * Devuelve falso si la persona canceló.
 */
export async function saveFile(name: string, text: string, type = 'application/json'): Promise<boolean> {
  const file = new File([text], name, { type });
  if ('standalone' in navigator && navigator.canShare?.({ files: [file] })) { // solo iPhone y iPad tienen esa propiedad
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return false;
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}
