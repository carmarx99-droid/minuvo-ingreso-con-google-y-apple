import { useEffect, useRef, useState } from 'react';
import type { Provider } from '../config/providers.ts';
import { inApp } from '../native/index.ts';
import { Button } from './Button.tsx';
import google from './google.svg'; // el oficial, de fonts.gstatic.com/s/i/productlogos/googleg: no se redibuja ni cambia de color

/** El botón de Apple lo dibuja el propio iPhone, con su logo y su texto, y se pone encima del nuestro. Si no llega, queda el nuestro en blanco o negro. */
function AppleFace() {
  const here = useRef<HTMLSpanElement>(null);
  const [face, setFace] = useState('');
  useEffect(() => {
    const button = here.current?.closest('button');
    if (!button) return;
    let on = true;
    const draw = () => {
      const { offsetWidth: width, offsetHeight: height } = button;
      if (!width) return;
      const radius = parseFloat(getComputedStyle(button).borderTopLeftRadius) || 0;
      inApp((phone) => phone.appleFace({ width, height, radius, dark: document.documentElement.dataset.tone === 'dark' })).then((image) => { if (on) setFace(image ?? ''); }, () => undefined);
    };
    const size = new ResizeObserver(draw); // también avisa al empezar
    size.observe(button);
    const tone = new MutationObserver(draw);
    tone.observe(document.documentElement, { attributeFilter: ['data-tone'] });
    return () => { on = false; size.disconnect(); tone.disconnect(); };
  }, []);
  return <span ref={here} className="face">{face && <img src={face} alt="" />}</span>;
}

type Action = { submit: true; onPress?: never } | { submit?: false; onPress: () => void };
/** «Continuar con Google» o «con Apple», con los colores y el logo de su marca. Nunca con los nuestros: Apple revisa el suyo a mano. */
export function ProviderButton({ provider, disabled = false, children, ...action }: { provider: Provider; disabled?: boolean; children: string } & Action) {
  return (
    <Button wide brand={provider} disabled={disabled} {...action}>
      {provider === 'google' && <img src={google} alt="" width="20" height="20" />}
      {provider === 'apple' && !disabled && <AppleFace />}
      {children}
    </Button>
  );
}
