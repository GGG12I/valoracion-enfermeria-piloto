import React from 'react';
import {
  AbsoluteFill,
  Audio,
  staticFile,
  Easing,
  interpolate,
  Sequence,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {loadFont} from '@remotion/google-fonts/Inter';

const {fontFamily} = loadFont('normal', {weights: ['400', '600', '800'], subsets: ['latin']});

// Colores de la app (index.html, tema oscuro + acento claro)
const C = {
  bg: '#0c1b20',
  card: '#14282f',
  ink: '#e3f1f3',
  soft: '#9dbbc2',
  line: '#2e4b54',
  acc: '#6fd0dc',
  brand: '#086b78',
  bad: '#ffb4ab',
  ok: '#8fd9a8',
  warn: '#f2c94c',
};

// Escenas: [inicio, duración] en cuadros a 30 fps
const ESCENAS = {
  intro: [0, 150],
  cifrado: [150, 240],
  bloqueo: [390, 210],
  internet: [600, 180],
  violencia: [780, 165],
  respaldo: [945, 180],
  oficial: [1125, 165],
  cierre: [1290, 165],
} as const;
export const DURACION = 1455;

// ---------- utilidades ----------
const useLayout = () => {
  const {width, height} = useVideoConfig();
  const vertical = height > width;
  const u = (Math.min(width, height) / 1080) * (vertical ? 1.15 : 1); // unidad de escala
  return {width, height, vertical, u};
};

const useEntrada = (delay = 0, config = {damping: 200}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: frame - delay, fps, config});
};

// Desvanecimiento de salida al final de cada escena
const Escena: React.FC<{dur: number; children: React.ReactNode}> = ({dur, children}) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 10, dur - 12, dur], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return <AbsoluteFill style={{opacity}}>{children}</AbsoluteFill>;
};

const Fondo: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const x = 50 + Math.sin(frame / 90) * 12;
  const y = 40 + Math.cos(frame / 110) * 10;
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at ${x}% ${y}%, #133640 0%, ${C.bg} 60%)`,
      }}
    >
      {/* rejilla sutil */}
      <svg width={width} height={height} style={{position: 'absolute', opacity: 0.07}}>
        <defs>
          <pattern id="g" width={60} height={60} patternUnits="userSpaceOnUse">
            <path d="M60 0H0V60" fill="none" stroke={C.acc} strokeWidth={1} />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#g)" />
      </svg>
    </AbsoluteFill>
  );
};

const Titulo: React.FC<{children: React.ReactNode; delay?: number; size?: number; color?: string}> = ({
  children,
  delay = 0,
  size = 76,
  color = C.ink,
}) => {
  const {u} = useLayout();
  const p = useEntrada(delay);
  return (
    <div
      style={{
        fontSize: size * u,
        fontWeight: 800,
        color,
        lineHeight: 1.1,
        letterSpacing: -1 * u,
        opacity: p,
        transform: `translateY(${(1 - p) * 40 * u}px)`,
      }}
    >
      {children}
    </div>
  );
};

const Texto: React.FC<{children: React.ReactNode; delay?: number; size?: number; color?: string}> = ({
  children,
  delay = 0,
  size = 40,
  color = C.soft,
}) => {
  const {u} = useLayout();
  const p = useEntrada(delay);
  return (
    <div
      style={{
        fontSize: size * u,
        fontWeight: 400,
        color,
        lineHeight: 1.35,
        opacity: p,
        transform: `translateY(${(1 - p) * 24 * u}px)`,
      }}
    >
      {children}
    </div>
  );
};

const Etiqueta: React.FC<{children: React.ReactNode; delay?: number}> = ({children, delay = 0}) => {
  const {u} = useLayout();
  const p = useEntrada(delay);
  return (
    <div
      style={{
        display: 'inline-block',
        fontSize: 26 * u,
        fontWeight: 600,
        color: C.acc,
        textTransform: 'uppercase',
        letterSpacing: 4 * u,
        opacity: p,
        marginBottom: 20 * u,
      }}
    >
      {children}
    </div>
  );
};

// Distribuye ilustración + texto en fila (16:9) o columna (9:16)
const Dos: React.FC<{ilustracion: React.ReactNode; children: React.ReactNode}> = ({ilustracion, children}) => {
  const {vertical, u} = useLayout();
  return (
    <AbsoluteFill
      style={{
        flexDirection: vertical ? 'column' : 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: (vertical ? 70 : 110) * u,
        padding: (vertical ? 90 : 120) * u,
        fontFamily,
      }}
    >
      <div style={{flex: vertical ? '0 0 auto' : '0 0 42%', display: 'flex', justifyContent: 'center'}}>
        {ilustracion}
      </div>
      <div style={{flex: vertical ? '0 0 auto' : 1, textAlign: vertical ? 'center' : 'left', display: 'flex', flexDirection: 'column', gap: 22 * u}}>
        {children}
      </div>
    </AbsoluteFill>
  );
};

// ---------- ilustraciones ----------
const Cruz: React.FC<{size: number}> = ({size}) => (
  <svg width={size} height={size} viewBox="0 0 512 512">
    <rect width="512" height="512" rx="110" fill={C.brand} />
    <path d="M216 112h80v104h104v80H296v104h-80V296H112v-80h104z" fill="#fff" />
  </svg>
);

const Candado: React.FC<{size: number; cerrado: number; color?: string}> = ({size, cerrado, color = C.acc}) => {
  // cerrado: 0 = abierto, 1 = cerrado
  const lift = (1 - cerrado) * 38;
  return (
    <svg width={size} height={size} viewBox="0 0 200 200">
      <path
        d={`M60 ${95 - lift}V${70 - lift}a40 40 0 0 1 80 0V${95 - lift}`}
        fill="none"
        stroke={color}
        strokeWidth={16}
        strokeLinecap="round"
      />
      <rect x="35" y="90" width="130" height="95" rx="18" fill={color} />
      <circle cx="100" cy="130" r="13" fill={C.bg} />
      <rect x="94" y="132" width="12" height="28" rx="5" fill={C.bg} />
    </svg>
  );
};

// ---------- escenas ----------
const Intro: React.FC = () => {
  const {u, vertical} = useLayout();
  const p = useEntrada(0, {damping: 12});
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', fontFamily, textAlign: 'center', gap: 50 * u, padding: 80 * u}}>
      <div style={{transform: `scale(${p}) rotate(${(1 - p) * -90}deg)`}}>
        <Cruz size={(vertical ? 260 : 220) * u} />
      </div>
      <div style={{display: 'flex', flexDirection: 'column', gap: 24 * u, alignItems: 'center'}}>
        <Texto delay={12} size={34} color={C.acc}>
          Valoración de enfermería · Prueba piloto
        </Texto>
        <Titulo delay={20} size={vertical ? 96 : 104}>
          Los datos de tus pacientes,
          <br />
          protegidos
        </Titulo>
        <Texto delay={34} size={38}>
          Lo que hace la app con la información, en menos de un minuto
        </Texto>
      </div>
    </AbsoluteFill>
  );
};

const LINEAS_CLARAS = ['Cama 12 · Lactante 8 m', 'FC 168 · SatO₂ 91 %', 'Dx: Patrón respiratorio ineficaz'];
const HEX = '0123456789abcdef';
const cifrar = (s: string, frame: number, avance: number) =>
  s
    .split('')
    .map((ch, i) => {
      if (i / s.length > avance) return ch;
      const n = (i * 31 + Math.floor(frame / 2) * 7) % 16;
      return ch === ' ' ? ' ' : HEX[n];
    })
    .join('');

const Cifrado: React.FC = () => {
  const frame = useCurrentFrame();
  const {u} = useLayout();
  const avance = interpolate(frame, [40, 110], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  const cerrado = interpolate(frame, [110, 125], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(2))});
  const tarjeta = useEntrada(4);
  const color = avance >= 1 ? C.acc : C.ink;
  return (
    <Dos
      ilustracion={
        <div style={{position: 'relative', transform: `scale(${tarjeta})`}}>
          <div
            style={{
              background: C.card,
              border: `${2 * u}px solid ${C.line}`,
              borderRadius: 28 * u,
              padding: `${36 * u}px ${40 * u}px`,
              width: 640 * u,
              fontFamily: 'DejaVu Sans Mono, monospace',
              fontSize: 30 * u,
              color,
              display: 'flex',
              flexDirection: 'column',
              gap: 18 * u,
            }}
          >
            {LINEAS_CLARAS.map((l) => (
              <div key={l} style={{whiteSpace: 'nowrap', overflow: 'hidden'}}>
                {cifrar(l, frame, avance)}
              </div>
            ))}
          </div>
          <div style={{position: 'absolute', right: -80 * u, bottom: -110 * u, transform: `scale(${0.6 + 0.4 * cerrado})`}}>
            <Candado size={170 * u} cerrado={cerrado} />
          </div>
        </div>
      }
    >
      <div>
        <Etiqueta delay={8}>1 · Cifrado</Etiqueta>
        <Titulo delay={14}>Todo se guarda cifrado con <span style={{whiteSpace: 'nowrap'}}>AES-256</span></Titulo>
      </div>
      <Texto delay={60}>Los datos se quedan en la tableta y solo se leen con la contraseña de la unidad.</Texto>
      <Texto delay={120} color={C.ink}>
        Sin la contraseña nadie puede leerlos (y si se pierde, tampoco tú).
      </Texto>
    </Dos>
  );
};

const Reloj: React.FC<{minutos: number; etiqueta: string; delay: number}> = ({minutos, etiqueta, delay}) => {
  const frame = useCurrentFrame();
  const {u} = useLayout();
  const p = useEntrada(delay);
  const prog = interpolate(frame, [delay + 10, delay + 90], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const r = 80;
  const circ = 2 * Math.PI * r;
  const listo = prog >= 1;
  return (
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 * u, opacity: p, transform: `scale(${0.8 + 0.2 * p})`}}>
      <svg width={220 * u} height={220 * u} viewBox="0 0 200 200">
        <circle cx="100" cy="100" r={r} fill="none" stroke={C.line} strokeWidth={14} />
        <circle
          cx="100"
          cy="100"
          r={r}
          fill="none"
          stroke={listo ? C.ok : C.acc}
          strokeWidth={14}
          strokeDasharray={circ}
          strokeDashoffset={circ * (1 - prog)}
          strokeLinecap="round"
          transform="rotate(-90 100 100)"
        />
        <text x="100" y="112" textAnchor="middle" fill={C.ink} fontSize="46" fontWeight="800" fontFamily={fontFamily}>
          {minutos} min
        </text>
      </svg>
      <div style={{fontFamily, color: C.soft, fontSize: 28 * u, textAlign: 'center', maxWidth: 260 * u}}>{etiqueta}</div>
    </div>
  );
};

const Bloqueo: React.FC = () => {
  const frame = useCurrentFrame();
  const {u} = useLayout();
  const cerrar = interpolate(frame, [130, 145], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <Dos
      ilustracion={
        <div style={{position: 'relative', display: 'flex', gap: 40 * u}}>
          <div style={{display: 'flex', gap: 40 * u, opacity: 1 - cerrar * 0.85}}>
            <Reloj minutos={5} etiqueta="sin usar la app" delay={20} />
            <Reloj minutos={2} etiqueta="fuera de la app" delay={40} />
          </div>
          <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: cerrar, transform: `scale(${0.5 + 0.5 * cerrar})`}}>
            <Candado size={220 * u} cerrado={cerrar} color={C.ok} />
          </div>
        </div>
      }
    >
      <div>
        <Etiqueta delay={6}>2 · Bloqueo automático</Etiqueta>
        <Titulo delay={12}>Se bloquea sola</Titulo>
      </div>
      <Texto delay={30}>A los 5 minutos sin uso, o al volver a la app después de 2 minutos fuera.</Texto>
      <Texto delay={140} color={C.ink}>
        Si te interrumpen a media valoración, queda guardada como borrador.
      </Texto>
    </Dos>
  );
};

const Internet: React.FC = () => {
  const frame = useCurrentFrame();
  const {u} = useLayout();
  const tachar = interpolate(frame, [40, 60], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const ondas = [0, 1, 2];
  return (
    <Dos
      ilustracion={
        <svg width={360 * u} height={360 * u} viewBox="0 0 200 200">
          {ondas.map((i) => {
            const a = useEntrada(6 + i * 8);
            const r = 30 + i * 30;
            return (
              <path
                key={i}
                d={`M${100 - r} ${140 - r * 0.15}A${r} ${r} 0 0 1 ${100 + r} ${140 - r * 0.15}`}
                fill="none"
                stroke={C.soft}
                strokeWidth={12}
                strokeLinecap="round"
                opacity={a * (1 - tachar * 0.6)}
              />
            );
          })}
          <circle cx="100" cy="150" r="11" fill={C.soft} />
          <line x1="35" y1="35" x2={35 + 130 * tachar} y2={35 + 130 * tachar} stroke={C.bad} strokeWidth={14} strokeLinecap="round" />
        </svg>
      }
    >
      <div>
        <Etiqueta delay={6}>3 · Sin conexión</Etiqueta>
        <Titulo delay={12}>No envía datos a ningún lado</Titulo>
      </div>
      <Texto delay={50}>Funciona sin internet, ni siquiera descarga las tipografías. No hay servidor ni nube.</Texto>
      <Texto delay={100} color={C.ink}>
        Cada tableta guarda sus propios datos; no se sincronizan.
      </Texto>
    </Dos>
  );
};

const Violencia: React.FC = () => {
  const frame = useCurrentFrame();
  const {u} = useLayout();
  const hoja = useEntrada(10);
  const borrar = interpolate(frame, [70, 100], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <Dos
      ilustracion={
        <div style={{display: 'flex', gap: 50 * u, alignItems: 'center'}}>
          {/* hoja impresa */}
          <div style={{transform: `translateY(${(1 - hoja) * 60 * u}px)`, opacity: hoja}}>
            <svg width={200 * u} height={260 * u} viewBox="0 0 100 130">
              <rect x="2" y="2" width="96" height="126" rx="8" fill={C.ink} />
              {[24, 40, 56, 72, 88].map((y) => (
                <rect key={y} x="14" y={y} width={y === 88 ? 44 : 72} height="6" rx="3" fill={C.soft} />
              ))}
              <path d="M30 110l10 10 22-22" stroke={C.brand} strokeWidth="7" fill="none" strokeLinecap="round" />
            </svg>
            <div style={{fontFamily, color: C.ok, fontSize: 26 * u, textAlign: 'center', marginTop: 12 * u}}>Se imprime</div>
          </div>
          {/* disco que no guarda */}
          <div style={{opacity: hoja}}>
            <svg width={200 * u} height={260 * u} viewBox="0 0 100 130">
              <rect x="6" y="20" width="88" height="90" rx="10" fill="none" stroke={C.soft} strokeWidth="6" strokeDasharray={`${(1 - borrar) * 400} 400`} />
              <line x1="22" y1="40" x2={22 + 56 * borrar} y2={40 + 56 * borrar} stroke={C.bad} strokeWidth="8" strokeLinecap="round" />
              <line x1="78" y1="40" x2={78 - 56 * borrar} y2={40 + 56 * borrar} stroke={C.bad} strokeWidth="8" strokeLinecap="round" />
            </svg>
            <div style={{fontFamily, color: C.bad, fontSize: 26 * u, textAlign: 'center', marginTop: 12 * u}}>No se guarda</div>
          </div>
        </div>
      }
    >
      <div>
        <Etiqueta delay={6}>4 · Protocolo de violencia sexual</Etiqueta>
        <Titulo delay={12}>Se imprime, nunca se guarda</Titulo>
      </div>
      <Texto delay={60}>Lo que se marca en ese protocolo va a la hoja impresa y no queda en el dispositivo.</Texto>
    </Dos>
  );
};

const Respaldo: React.FC = () => {
  const frame = useCurrentFrame();
  const {u} = useLayout();
  const baja = interpolate(frame, [30, 70], [-60, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const op = interpolate(frame, [30, 45], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const brillo = useEntrada(75, {damping: 10});
  return (
    <Dos
      ilustracion={
        <div style={{position: 'relative', width: 300 * u, height: 340 * u}}>
          <svg width={300 * u} height={340 * u} viewBox="0 0 150 170">
            <path d="M75 8v60M50 45l25 25 25-25" stroke={C.acc} strokeWidth="10" fill="none" strokeLinecap="round" strokeLinejoin="round" transform={`translate(0 ${baja / 3})`} opacity={op} />
            <path d="M20 90h110a10 10 0 0 1 10 10v50a10 10 0 0 1-10 10H20a10 10 0 0 1-10-10v-50a10 10 0 0 1 10-10z" fill={C.card} stroke={C.line} strokeWidth="4" />
            <text x="75" y="135" textAnchor="middle" fill={C.ink} fontSize="18" fontWeight="600" fontFamily={fontFamily}>
              respaldo
            </text>
          </svg>
          <div style={{position: 'absolute', right: -10 * u, bottom: -20 * u, transform: `scale(${brillo})`}}>
            <Candado size={110 * u} cerrado={1} />
          </div>
        </div>
      }
    >
      <div>
        <Etiqueta delay={6}>5 · Respaldo</Etiqueta>
        <Titulo delay={12}>Descarga el respaldo cifrado</Titulo>
      </div>
      <Texto delay={50}>Los datos viven en el navegador. Si cambias de navegador o de dirección, o borras los datos de navegación, se pierden.</Texto>
      <Texto delay={95} color={C.ink}>
        Antes de eso: «Descargar respaldo cifrado». La coordinación lo descarga cada semana.
      </Texto>
    </Dos>
  );
};

const Oficial: React.FC = () => {
  const {u} = useLayout();
  const sello = useEntrada(55, {damping: 9});
  return (
    <Dos
      ilustracion={
        <div style={{position: 'relative'}}>
          <svg width={260 * u} height={330 * u} viewBox="0 0 100 127">
            <rect x="2" y="2" width="96" height="123" rx="6" fill={C.ink} />
            {[18, 30, 42, 54, 66].map((y) => (
              <rect key={y} x="12" y={y} width="76" height="5" rx="2.5" fill={C.soft} />
            ))}
            <path d="M14 104c8-10 14 6 22-4s12 2 18-2" stroke={C.brand} strokeWidth="3" fill="none" strokeLinecap="round" />
            <rect x="12" y="110" width="40" height="2" fill={C.soft} />
          </svg>
          <div
            style={{
              position: 'absolute',
              right: -40 * u,
              top: 90 * u,
              transform: `scale(${2 - sello}) rotate(-14deg)`,
              opacity: sello,
              border: `${6 * u}px solid ${C.ok}`,
              color: C.ok,
              borderRadius: 14 * u,
              padding: `${8 * u}px ${18 * u}px`,
              fontFamily,
              fontWeight: 800,
              fontSize: 34 * u,
              background: 'rgba(12,27,32,0.85)',
            }}
          >
            VÁLIDA
          </div>
        </div>
      }
    >
      <div>
        <Etiqueta delay={6}>6 · Expediente</Etiqueta>
        <Titulo delay={12}>La hoja impresa y firmada sigue siendo el documento oficial</Titulo>
      </div>
      <Texto delay={45}>O el registro institucional, conforme a la <span style={{whiteSpace: 'nowrap'}}>NOM-004-SSA3-2012</span>. La app es un apoyo para valorar.</Texto>
    </Dos>
  );
};

const PUNTOS = [
  'Cifrado AES-256 en el dispositivo',
  'Bloqueo a los 5 min (o 2 min fuera)',
  'Sin internet, sin nube',
  'Violencia sexual: solo impreso',
  'Respaldo cifrado cada semana',
  'Hoja firmada = documento oficial',
];

const Cierre: React.FC = () => {
  const {u, vertical} = useLayout();
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', fontFamily, padding: 90 * u, gap: 40 * u}}>
      <Titulo delay={0} size={vertical ? 80 : 70}>
        En resumen
      </Titulo>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: vertical ? '1fr' : '1fr 1fr',
          gap: `${22 * u}px ${60 * u}px`,
        }}
      >
        {PUNTOS.map((t, i) => {
          const p = useEntrada(10 + i * 8);
          return (
            <div key={t} style={{display: 'flex', alignItems: 'center', gap: 20 * u, opacity: p, transform: `translateX(${(1 - p) * -40 * u}px)`}}>
              <svg width={48 * u} height={48 * u} viewBox="0 0 48 48" style={{flex: '0 0 auto'}}>
                <circle cx="24" cy="24" r="22" fill={C.brand} />
                <path d="M14 25l7 7 13-14" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span style={{color: C.ink, fontSize: 38 * u, fontWeight: 600}}>{t}</span>
            </div>
          );
        })}
      </div>
      <Texto delay={70} size={32}>
        Dudas o algo raro: usa «Reportar un problema o sugerencia» y avisa a la coordinación del piloto.
      </Texto>
    </AbsoluteFill>
  );
};

// ---------- composición ----------
const Barra: React.FC = () => {
  const frame = useCurrentFrame();
  const {u} = useLayout();
  const w = interpolate(frame, [0, DURACION], [0, 100]);
  return (
    <AbsoluteFill style={{justifyContent: 'flex-end'}}>
      <div style={{height: 8 * u, width: `${w}%`, background: C.acc, opacity: 0.8}} />
    </AbsoluteFill>
  );
};

export const Privacidad: React.FC = () => {
  const s = (k: keyof typeof ESCENAS, El: React.FC) => (
    <Sequence key={k} from={ESCENAS[k][0]} durationInFrames={ESCENAS[k][1]}>
      <Escena dur={ESCENAS[k][1]}>
        <El />
      </Escena>
    </Sequence>
  );
  return (
    <AbsoluteFill style={{backgroundColor: C.bg, fontFamily}}>
      <Fondo />
      {/* Música de fondo suave: generada con scripts/generar_musica.py */}
      <Audio
        src={staticFile('musica.mp3')}
        volume={(f) => 0.45 * interpolate(f, [0, 45, DURACION - 75, DURACION], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}
      />
      {s('intro', Intro)}
      {s('cifrado', Cifrado)}
      {s('bloqueo', Bloqueo)}
      {s('internet', Internet)}
      {s('violencia', Violencia)}
      {s('respaldo', Respaldo)}
      {s('oficial', Oficial)}
      {s('cierre', Cierre)}
      <Barra />
    </AbsoluteFill>
  );
};
