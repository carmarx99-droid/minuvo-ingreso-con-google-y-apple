import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { continueRender, delayRender, staticFile, useCurrentFrame } from 'remotion';
import { CanvasTexture, LinearFilter, type Mesh, MeshBasicMaterial, MeshStandardMaterial, PMREMGenerator, SRGBColorSpace, Texture } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/** Un píxel de la composición, en unidades de la escena: con esto, el teléfono y lo que va encima coinciden. */
const LEJOS = 34, FOV = 22;
export const PX = 1920 / (2 * LEJOS * Math.tan((FOV * Math.PI) / 360));
let glb: Promise<Mesh[]> | undefined, mallas: Mesh[] | undefined;
const modelo = () => (glb ??= new GLTFLoader().loadAsync(staticFile('telefono.glb')).then((g) => { const m: Mesh[] = []; g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if ('isMesh' in o) m.push(o as Mesh); }); mallas = m; return m; }));
const fotos = new Map<string, Texture>();
async function carga(src: string) {
  const i = new Image(); i.src = staticFile(src); await i.decode();
  const t = new Texture(i); t.flipY = false; t.colorSpace = SRGBColorSpace; t.minFilter = LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
  fotos.set(src, t);
  if (fotos.size > 20) { const [k, v] = fotos.entries().next().value!; fotos.delete(k); v.dispose(); }
}
const textura = (src: string) => { const t = fotos.get(src); if (t) { fotos.delete(src); fotos.set(src, t); } return t; };
let halo: CanvasTexture | undefined;
/** La sombra de contacto, suave. */
const sombra = () => {
  if (halo) return halo;
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const g = c.getContext('2d')!; g.filter = 'blur(13px)'; g.fillStyle = '#000'; g.beginPath(); g.roundRect(26, 26, 76, 204, 14); g.fill();
  return (halo = new CanvasTexture(c));
};
function Estudio() {
  const { gl, scene } = useThree();
  useLayoutEffect(() => { const p = new PMREMGenerator(gl), t = p.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = t; scene.environmentIntensity = 0.75; return () => { t.dispose(); p.dispose(); }; }, [gl, scene]);
  return null;
}
export interface Pose { x?: number; y?: number; s?: number; /** Grados. */ rx?: number; ry?: number; rz?: number; src: string; color?: string; /** Dónde toca el dedo, de 0 a 1. */ dedo?: readonly [x: number, y: number, fuerza: number] | null }
function Cuerpo({ x = 540, y = 960, s = 1, rx = 0, ry = 0, rz = 0, src, color = '#0E4634', dedo }: Pose) {
  const pantalla = textura(src)!, g = Math.PI / 180;
  const piezas = useMemo(() => mallas!.map((m) => {
    const n = (m.material as MeshStandardMaterial).name, base = (m.material as MeshStandardMaterial).clone();
    if (n === 'cuerpo') { base.color.set(color); base.metalness = 0.5; base.roughness = 0.3; }
    return { m, n, base };
  }), [color]);
  const luz = useMemo(() => new MeshBasicMaterial({ map: pantalla, toneMapped: false }), [pantalla]);
  return (
    <group position={[(x - 540) / PX, (960 - y) / PX, 0]} rotation={[rx * g, ry * g, rz * g]} scale={s}>
      <mesh position={[0.35, -0.6, -1.4]} scale={[1, 1, 1]}><planeGeometry args={[7.6, 13]} /><meshBasicMaterial map={sombra()} transparent opacity={0.34 * Math.max(0, Math.cos(ry * g)) ** 2} depthWrite={false} toneMapped={false} /></mesh>
      {piezas.map(({ m, n, base }) => <mesh key={m.uuid} geometry={m.geometry} matrixAutoUpdate={false} matrix={m.matrixWorld} material={n === 'pantalla' ? luz : base} />)}
      {dedo && dedo[2] > 0 && (
        <group position={[(dedo[0] - 0.5) * 4, (0.5 - dedo[1]) * 8.6, 0.25]}>
          <mesh scale={0.34 + 0.5 * (1 - dedo[2])}><ringGeometry args={[0.82, 1, 48]} /><meshBasicMaterial color="#12201A" transparent opacity={dedo[2]} toneMapped={false} /></mesh>
          <mesh scale={0.27}><circleGeometry args={[1, 40]} /><meshBasicMaterial color="#12201A" transparent opacity={0.34 * dedo[2]} toneMapped={false} /></mesh>
        </group>
      )}
    </group>
  );
}
/** Pinta otra vez cuando llega una pantalla nueva, y solo entonces deja seguir. */
function Pinta({ luego }: { luego: () => void }) {
  const advance = useThree((q) => q.advance);
  useEffect(() => { advance(performance.now()); luego(); });
  return null;
}
export const Telefonos = ({ poses, z }: { poses: Pose[]; z?: number }) => {
  useCurrentFrame();
  const [, otra] = useState(0), esperas = useRef<number[]>([]), faltan = poses.map((p) => p.src).filter((x) => !fotos.has(x)), listo = Boolean(mallas) && faltan.length === 0;
  useLayoutEffect(() => { if (!listo) { esperas.current.push(delayRender('pantalla')); void Promise.all([modelo(), ...faltan.map(carga)]).then(() => { otra((n) => n + 1); }); } }, [listo, faltan.join()]);
  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: z }}>
      <ThreeCanvas width={1080} height={1920} camera={{ fov: FOV, position: [0, 0, LEJOS], near: 1, far: 90 }} gl={{ antialias: true, alpha: true }}>
        <Estudio />
        <ambientLight intensity={0.5} />
        <directionalLight position={[-7, 10, 14]} intensity={2.1} color="#FFF3DF" />
        <directionalLight position={[10, -2, 8]} intensity={0.8} color="#DDEBFF" />
        {listo && poses.map((p, i) => <Cuerpo key={i} {...p} />)}
        {listo && <Pinta luego={() => { for (const h of esperas.current.splice(0)) continueRender(h); }} />}
      </ThreeCanvas>
    </div>
  );
};
const LARGO: Record<string, number> = { pila: 181, minimo: 121, descanso: 73, enfoque: 109, sala: 98, progreso: 77, firma: 139, premio: 80 };
/** El cuadro grabado de la app en el segundo `t`. */
export const graba = (clip: string, t: number) => `app/${clip}/${String(Math.min(LARGO[clip]!, Math.max(1, Math.floor(t * 30) + 1))).padStart(3, '0')}.jpg`;
/** El último toque anotado al grabar, mientras se ve. */
export const dedo = (toques: number[][], t: number) => { const q = toques.findLast((k) => t >= k[0]! - 0.05 && t < k[0]! + 0.28); return q ? ([q[1]!, q[2]!, 1 - Math.max(0, (t - q[0]!) / 0.28)] as const) : null; };
