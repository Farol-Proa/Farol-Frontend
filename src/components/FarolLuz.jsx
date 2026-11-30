import { useId } from 'react';
import './FarolLuz.css';

const FASES = [
  { nome: 'Início', lua: 0, estrelas: 0, halo: 0 },
  {
    nome: 'Primeira luz',
    lua: 0,
    estrelas: 1,
    halo: 0.6,
    alcance: 152,
    topo: 85,
    base: 106,
    inicio: 0.45,
    fim: 0,
  },
  {
    nome: 'Crescendo',
    lua: 0.5,
    estrelas: 4,
    halo: 0.75,
    alcance: 176,
    topo: 78,
    base: 111,
    inicio: 0.52,
    fim: 0,
  },
  {
    nome: 'Noite estrelada',
    lua: 1,
    estrelas: 6,
    halo: 0.85,
    alcance: 199,
    topo: 67,
    base: 118,
    inicio: 0.56,
    fim: 0,
  },
  {
    nome: 'Farol pleno',
    lua: 1,
    estrelas: 7,
    halo: 1,
    alcance: 221,
    topo: 48,
    base: 145,
    inicio: 0.62,
    fim: 0.21,
  },
];

// O serviço distingue seis níveis. Os dois intermediários altos compartilham
// a noite estrelada para reservar o desenho pleno ao nível máximo do backend.
const FASE_POR_NIVEL = [0, 1, 2, 3, 3, 4];
const ESTRELAS = [
  [62, 39, 3],
  [89, 27, 3],
  [25, 78, 3.2],
  [161, 63, 3],
  [49, 102, 3],
  [123, 46, 2.8],
  [176, 119, 3.8],
];

export default function FarolLuz({ nivelLuz = 0, className = '' }) {
  const id = useId();
  const indice = FASE_POR_NIVEL[nivelLuz] ?? 0;
  const fase = FASES[indice];
  const tinta = (nome) => `url(#${id}-${nome})`;

  return (
    <div className={`farol-luz-container ${className}`}>
      <svg
        className="farol-luz-svg"
        viewBox="0 0 200 200"
        role="img"
        aria-label={`Luz da ofensiva — ${fase.nome}`}
      >
        <defs>
          <clipPath id={`${id}-ceu`}>
            <circle cx="100" cy="100" r="100" />
          </clipPath>
          <clipPath id={`${id}-torre`}>
            <path d="M86 101H114L124 203H75Z" />
          </clipPath>
          <radialGradient id={`${id}-halo`}>
            <stop stopColor="#ffda24" stopOpacity=".85" />
            <stop offset=".44" stopColor="#ffdc29" stopOpacity=".31" />
            <stop offset="1" stopColor="#ffda24" stopOpacity="0" />
          </radialGradient>
          {FASES.slice(1).map((luz, i) => (
            <linearGradient
              key={luz.nome}
              id={`${id}-feixe-${i}`}
              x1="111"
              y1="0"
              x2={luz.alcance}
              y2="0"
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="#ffe622" stopOpacity={luz.inicio} />
              <stop offset="1" stopColor="#ffdf2c" stopOpacity={luz.fim} />
            </linearGradient>
          ))}
        </defs>
        <g clipPath={tinta('ceu')}>
          <circle cx="100" cy="100" r="100" fill="#101d41" />
          <g fill="#ffe723">
            <circle className="farol-luz-transicao" cx={ESTRELAS[1][0]} cy={ESTRELAS[1][1]}
              r="10" opacity={indice === 4 ? 0.55 : 0} fill={tinta('halo')} />
            {ESTRELAS.map(([x, y, r], i) => (
              <g
                key={x}
                transform={`translate(${x} ${y}) scale(${r})`}
                className="farol-luz-transicao"
                opacity={i < fase.estrelas ? 1 : 0}
              >
                <path d="M0 -1.2Q.12 -.18 1.1 0Q.14 .13 0 1.2Q-.14 .12 -1.1 0Q-.12 -.18 0 -1.2Z" />
              </g>
            ))}
            <g className="farol-luz-transicao" opacity={fase.lua}>
              <circle cx="149" cy="34" r="19" fill={tinta('halo')} opacity=".38" />
              <path d="M144 22C158 25 159 45 141 45C152 41 153 29 144 22Z" />
            </g>
          </g>

          {/* A geometria do feixe final ultrapassa o círculo. O recorte do céu dá forma à borda. */}
          {FASES.slice(1).map((luz, i) => (
            <path
              key={luz.nome}
              className="farol-luz-transicao"
              opacity={indice === i + 1 ? (nivelLuz === 3 ? 0.7 : 1) : 0}
              d={`M110 89L${luz.alcance} ${luz.topo}V${luz.base}L110 101Z`}
              fill={tinta(`feixe-${i}`)}
            />
          ))}
          <g fill="none" stroke="#3673f1" strokeWidth="8">
            <path d="M-9 146Q37 119 76 156M124 156Q161 119 209 146" />
            <path d="M-9 165Q36 137 74 174M126 174Q163 137 209 165" />
            <path d="M-9 183Q37 156 71 200M129 200Q163 156 209 183" />
          </g>
          <path d="M84 100H116L128 204H72Z" fill="#091329" />
          <g clipPath={tinta('torre')} fill="#80a9ff">
            <path d="M74 136L119 104V129L74 161ZM72 181L121 145V168L72 205Z" />
          </g>
          <ellipse
            className="farol-luz-transicao"
            opacity={fase.halo}
            cx="100"
            cy="95"
            rx="33"
            ry="25"
            fill={tinta('halo')}
          />
          <path d="M86 89H113V102H86Z" fill="#635f44" />
          <path
            className="farol-luz-transicao"
            opacity={indice > 0 ? 1 : 0}
            d="M86 89H113V102H86Z"
            fill="#ffe926"
          />
          <circle className="farol-luz-transicao" cx="100" cy="95.5" r="6"
            opacity={indice > 0 ? 1 : 0} fill={tinta('halo')} />
          <g fill="#346be6" stroke="#0b1731" strokeWidth="1.5">
            <path d="M96 57H104V65H96Z" />
            <path d="M80 83C82 59 117 59 120 83Z" />
          </g>
        </g>
      </svg>
    </div>
  );
}
