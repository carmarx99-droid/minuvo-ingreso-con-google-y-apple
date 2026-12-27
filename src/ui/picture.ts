/** Lo que se resuelve antes de sacar un dibujo de la página: afuera ya no existen los colores ni los estilos de la app. */
const KEEP = ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'opacity'] as const;

/** Convierte un SVG que está en la página en una imagen que se puede pintar en un lienzo. */
export async function pictureOf(svg: SVGSVGElement, width: number): Promise<HTMLImageElement> {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  const from = [svg, ...svg.querySelectorAll<SVGElement>('*')], to = [copy, ...copy.querySelectorAll<SVGElement>('*')];
  from.forEach((el, i) => {
    const css = getComputedStyle(el), out = to[i]!;
    const style = KEEP.map((k) => `${k}:${css.getPropertyValue(k)}`);
    if (css.transform !== 'none') style.push(`transform:${css.transform}`, `transform-origin:${css.transformOrigin}`, `transform-box:${css.getPropertyValue('transform-box')}`);
    out.setAttribute('style', style.join(';'));
    out.removeAttribute('class');
  });
  const box = svg.viewBox.baseVal;
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  copy.setAttribute('width', String(width));
  copy.setAttribute('height', String((width * box.height) / box.width));
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  await image.decode();
  return image;
}
