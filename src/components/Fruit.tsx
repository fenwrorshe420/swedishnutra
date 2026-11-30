import { useId } from 'react'

// Sjajno voće nacrtano u SVG-u: prelivi daju oblik, a bijeli odsjaji "glossy" izgled.
export type FruitKind =
  | 'orange-slice'
  | 'lemon-slice'
  | 'lime-slice'
  | 'grapefruit-slice'
  | 'orange'
  | 'lemon'
  | 'lime'
  | 'kiwi-slice'
  | 'blueberry'
  | 'cherry'
  | 'grape'
  | 'golden-berry'
  | 'raspberry'
  | 'blackberry'
  | 'strawberry'
  | 'leaf'

type Shades = [string, string, string]
type Citrus = { peel: Shades; pith: string; flesh: Shades }

const CITRUS: Record<'orange' | 'lemon' | 'lime' | 'grapefruit', Citrus> = {
  orange: { peel: ['#ffc061', '#f28a0c', '#b65200'], pith: '#fff3dc', flesh: ['#ffd98a', '#ffa024', '#e2690a'] },
  lemon: { peel: ['#fff59a', '#f5d80c', '#c29c00'], pith: '#fffbe8', flesh: ['#fff8bd', '#ffe24d', '#e0b915'] },
  lime: { peel: ['#c4f07a', '#5cb52a', '#2a7110'], pith: '#f4fbe2', flesh: ['#e6f8b0', '#a9de52', '#6aae22'] },
  grapefruit: { peel: ['#ffc09a', '#f0703f', '#b93a14'], pith: '#fff1e8', flesh: ['#ffc0b4', '#f2665c', '#c3313a'] },
}

const SPHERES: Record<'blueberry' | 'cherry' | 'grape' | 'golden-berry', Shades> = {
  blueberry: ['#9fb4f0', '#3d51ad', '#161d4f'],
  cherry: ['#ff7f8c', '#c8102e', '#540311'],
  grape: ['#d39cf0', '#7d2fa3', '#350c4c'],
  'golden-berry': ['#fff3a8', '#f6b61a', '#a86200'],
}

// pseudo-slučajni brojevi, isti pri svakom crtanju
const rand = (seed: number) => {
  const x = Math.sin(seed * 12.9898) * 43758.5453
  return x - Math.floor(x)
}

function Soft({ id }: { id: string }) {
  return (
    <filter id={`${id}-soft`} x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="2.4" />
    </filter>
  )
}

function Radial({ id, shades, cx = 0.36, cy = 0.3, r = 0.8 }: { id: string; shades: Shades; cx?: number; cy?: number; r?: number }) {
  return (
    <radialGradient id={id} cx={cx} cy={cy} r={r}>
      <stop offset="0" stopColor={shades[0]} />
      <stop offset="0.55" stopColor={shades[1]} />
      <stop offset="1" stopColor={shades[2]} />
    </radialGradient>
  )
}

function Shine({ id, x, y, rx, ry, rot = -38, opacity = 0.8 }: { id: string; x: number; y: number; rx: number; ry: number; rot?: number; opacity?: number }) {
  return (
    <>
      <ellipse cx={x} cy={y} rx={rx} ry={ry} transform={`rotate(${rot} ${x} ${y})`} fill="#fff" opacity={opacity} filter={`url(#${id}-soft)`} />
      <circle cx={x - rx * 0.35} cy={y - ry * 0.25} r={2.3} fill="#fff" />
    </>
  )
}

function CitrusSlice({ id, c }: { id: string; c: Citrus }) {
  const point = (r: number, a: number) => `${(50 + r * Math.cos(a)).toFixed(2)} ${(50 + r * Math.sin(a)).toFixed(2)}`
  const wedges = Array.from({ length: 10 }, (_, k) => {
    const a0 = (k / 10) * Math.PI * 2 + 0.07
    const a1 = ((k + 1) / 10) * Math.PI * 2 - 0.07
    return {
      d: `M${point(5, a0)} L${point(37, a0)} A37 37 0 0 1 ${point(37, a1)} L${point(5, a1)} Z`,
      mid: (a0 + a1) / 2,
    }
  })
  return (
    <svg viewBox="0 0 100 100">
      <defs>
        <Radial id={`${id}-peel`} shades={c.peel} />
        <Radial id={`${id}-flesh`} shades={c.flesh} cx={0.5} cy={0.5} r={0.5} />
        <Soft id={id} />
      </defs>
      <circle cx="50" cy="50" r="47" fill={`url(#${id}-peel)`} />
      <circle cx="50" cy="50" r="42" fill={c.pith} />
      {wedges.map((w, k) => (
        <g key={k}>
          <path d={w.d} fill={`url(#${id}-flesh)`} stroke={c.flesh[2]} strokeOpacity="0.35" strokeWidth="0.8" strokeLinejoin="round" />
          {[16, 24, 31].map((r) => {
            const x = 50 + r * Math.cos(w.mid)
            const y = 50 + r * Math.sin(w.mid)
            return <ellipse key={r} cx={x} cy={y} rx="2.6" ry="0.9" transform={`rotate(${(w.mid * 180) / Math.PI} ${x} ${y})`} fill="#fff" opacity="0.45" />
          })}
        </g>
      ))}
      <circle cx="50" cy="50" r="4.5" fill={c.pith} />
      <circle cx="50" cy="50" r="45" fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="1.4" strokeDasharray="46 240" transform="rotate(195 50 50)" />
      <Shine id={id} x={36} y={30} rx={21} ry={8} opacity={0.6} />
    </svg>
  )
}

function WholeCitrus({ id, c, lemon }: { id: string; c: Citrus; lemon?: boolean }) {
  const pores = Array.from({ length: 70 }, (_, k) => {
    const a = rand(k + 1) * Math.PI * 2
    const r = Math.sqrt(rand(k + 101)) * 42
    return { x: 50 + r * Math.cos(a), y: 52 + r * Math.sin(a) * (lemon ? 0.78 : 1), light: k % 3 === 0 }
  })
  return (
    <svg viewBox="0 0 100 100">
      <defs>
        <Radial id={`${id}-peel`} shades={c.peel} />
        <Soft id={id} />
        <clipPath id={`${id}-clip`}>
          {lemon ? <ellipse cx="50" cy="52" rx="42" ry="32" /> : <circle cx="50" cy="52" r="43" />}
        </clipPath>
      </defs>
      <g transform={lemon ? 'rotate(-28 50 52)' : undefined}>
        {lemon && (
          <>
            <ellipse cx="7" cy="52" rx="7" ry="5" fill={c.peel[1]} />
            <ellipse cx="93" cy="52" rx="7" ry="5" fill={c.peel[2]} />
          </>
        )}
        {lemon ? (
          <ellipse cx="50" cy="52" rx="42" ry="32" fill={`url(#${id}-peel)`} />
        ) : (
          <circle cx="50" cy="52" r="43" fill={`url(#${id}-peel)`} />
        )}
        <g clipPath={`url(#${id}-clip)`}>
          {pores.map((p, k) => (
            <circle key={k} cx={p.x} cy={p.y} r="0.9" fill={p.light ? '#fff' : c.peel[2]} opacity={p.light ? 0.35 : 0.22} />
          ))}
        </g>
      </g>
      {!lemon && (
        <>
          <circle cx="50" cy="10" r="3" fill="#5b7a1e" />
          <path d="M51 9C58 1 70 0 78 4 72 11 60 13 51 9Z" fill="#3f9a2c" />
          <path d="M52 9C60 6 68 5 76 4" stroke="#bff09a" strokeOpacity=".6" strokeWidth="1" fill="none" />
        </>
      )}
      <Shine id={id} x={34} y={lemon ? 38 : 30} rx={16} ry={9} />
    </svg>
  )
}

function Sphere({ id, kind }: { id: string; kind: keyof typeof SPHERES }) {
  const shades = SPHERES[kind]
  const cherry = kind === 'cherry'
  const cy = cherry ? 62 : 52
  const r = cherry ? 34 : 40
  const ry = kind === 'grape' ? r * 1.12 : r
  return (
    <svg viewBox="0 0 100 100">
      <defs>
        <Radial id={`${id}-body`} shades={shades} />
        <Soft id={id} />
      </defs>
      {cherry && (
        <>
          <path d="M50 32C52 20 60 9 72 4" stroke="#5b7a1e" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M72 4C78 -2 90 0 94 6 86 11 76 10 72 4Z" fill="#3f9a2c" />
        </>
      )}
      {kind === 'grape' && <path d="M50 12C50 7 53 3 57 1" stroke="#7a6a2e" strokeWidth="3" fill="none" strokeLinecap="round" />}
      <ellipse cx="50" cy={cy} rx={r} ry={ry} fill={`url(#${id}-body)`} />
      {cherry && <path d={`M43 ${cy - r + 5}Q50 ${cy - r + 11} 57 ${cy - r + 5}`} stroke={shades[2]} strokeOpacity=".6" strokeWidth="2" fill="none" />}
      {kind === 'blueberry' && (
        <>
          <ellipse cx="50" cy={cy} rx={r} ry={ry} fill="#dfe6ff" opacity="0.14" />
          <ellipse cx="50" cy={cy - r + 7} rx="8" ry="4" fill={shades[2]} />
          <ellipse cx="50" cy={cy - r + 6.4} rx="4.5" ry="2" fill="#5a6bb8" />
        </>
      )}
      <ellipse cx="50" cy={cy} rx={r - 1} ry={ry - 1} fill="none" stroke={shades[0]} strokeOpacity=".5" strokeWidth="1.6" strokeDasharray="40 300" transform={`rotate(150 50 ${cy})`} />
      <Shine id={id} x={37} y={cy - ry * 0.42} rx={r * 0.38} ry={r * 0.2} />
    </svg>
  )
}

function Drupes({ id, shades }: { id: string; shades: Shades }) {
  const points: Array<{ x: number; y: number }> = []
  for (let row = 0; row < 7; row++) {
    const y = 20 + row * 10.5
    const half = 34 * Math.sin(((row + 0.75) / 7.5) * Math.PI)
    const n = Math.max(1, Math.round((half * 2) / 11))
    for (let k = 0; k < n; k++) points.push({ x: 50 - half + (k + 0.5) * ((half * 2) / n) + (row % 2) * 1.5, y })
  }
  return (
    <svg viewBox="0 0 100 100">
      <defs>
        <Radial id={`${id}-drupe`} shades={shades} cx={0.35} cy={0.3} r={0.75} />
        <radialGradient id={`${id}-shade`} cx="0.42" cy="0.38" r="0.62">
          <stop offset="0.55" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.38" />
        </radialGradient>
        <Soft id={id} />
      </defs>
      {points.map((p, k) => (
        <g key={k}>
          <circle cx={p.x} cy={p.y} r="6.6" fill={`url(#${id}-drupe)`} />
          <circle cx={p.x - 2.1} cy={p.y - 2.2} r="1.5" fill="#fff" opacity="0.85" />
        </g>
      ))}
      <ellipse cx="50" cy="51" rx="39" ry="40" fill={`url(#${id}-shade)`} />
      <Shine id={id} x={35} y={30} rx={13} ry={7} opacity={0.55} />
    </svg>
  )
}

function Strawberry({ id }: { id: string }) {
  const seeds = []
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 7; col++) {
      const x = 20 + col * 10 + (row % 2) * 5
      const y = 34 + row * 9
      if (((x - 50) / 34) ** 2 + ((y - 56) / 36) ** 2 < 0.8 && y < 90 - Math.abs(x - 50) * 0.6) seeds.push({ x, y })
    }
  }
  return (
    <svg viewBox="0 0 100 100">
      <defs>
        <Radial id={`${id}-body`} shades={['#ff7a7a', '#e3172f', '#7e0517']} />
        <linearGradient id={`${id}-leaf`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9be15d" />
          <stop offset="1" stopColor="#2f7d1e" />
        </linearGradient>
        <Soft id={id} />
      </defs>
      <path d="M50 22C75 20 90 36 86 56 82 76 64 94 50 96 36 94 18 76 14 56 10 36 25 20 50 22Z" fill={`url(#${id}-body)`} />
      {seeds.map((s, k) => (
        <g key={k}>
          <ellipse cx={s.x} cy={s.y + 0.8} rx="1.8" ry="2.4" fill="#8e0a1c" opacity=".35" />
          <ellipse cx={s.x} cy={s.y} rx="1.3" ry="2" fill="#ffe27a" />
        </g>
      ))}
      {[-170, -140, -110, -70, -40, -10].map((a) => (
        <path key={a} d="M0 0C4-4 13-4 18 0 13 4 4 4 0 0Z" fill={`url(#${id}-leaf)`} transform={`translate(50 23) rotate(${a}) scale(1.25)`} />
      ))}
      <path d="M50 23C50 16 52 10 56 6" stroke="#4f8a22" strokeWidth="3" fill="none" strokeLinecap="round" />
      <Shine id={id} x={33} y={44} rx={14} ry={7} rot={-50} />
    </svg>
  )
}

function KiwiSlice({ id }: { id: string }) {
  const seeds = Array.from({ length: 26 }, (_, k) => {
    const a = (k / 26) * Math.PI * 2
    const r = 15 + (k % 2) * 4
    return { x: 50 + r * Math.cos(a), y: 50 + r * Math.sin(a), a: (a * 180) / Math.PI }
  })
  return (
    <svg viewBox="0 0 100 100">
      <defs>
        <Radial id={`${id}-skin`} shades={['#b08a55', '#7d5a2c', '#4a3214']} />
        <Radial id={`${id}-flesh`} shades={['#e8f8a0', '#93cc3e', '#5a961c']} cx={0.5} cy={0.5} r={0.5} />
        <Soft id={id} />
      </defs>
      <circle cx="50" cy="50" r="47" fill={`url(#${id}-skin)`} />
      <circle cx="50" cy="50" r="43" fill={`url(#${id}-flesh)`} />
      {Array.from({ length: 24 }, (_, k) => {
        const a = (k / 24) * Math.PI * 2
        return <path key={k} d={`M${50 + 12 * Math.cos(a)} ${50 + 12 * Math.sin(a)}L${50 + 40 * Math.cos(a)} ${50 + 40 * Math.sin(a)}`} stroke="#f4ffd8" strokeOpacity=".35" strokeWidth=".8" />
      })}
      <ellipse cx="50" cy="50" rx="11" ry="9" fill="#f6f9dc" />
      {seeds.map((s, k) => (
        <ellipse key={k} cx={s.x} cy={s.y} rx="2.2" ry="1" transform={`rotate(${s.a} ${s.x} ${s.y})`} fill="#1a1408" />
      ))}
      <Shine id={id} x={36} y={30} rx={20} ry={8} opacity={0.55} />
    </svg>
  )
}

function Leaf({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 100 100">
      <defs>
        <linearGradient id={`${id}-leaf`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#1f5e1c" />
          <stop offset="0.5" stopColor="#3c9a2e" />
          <stop offset="1" stopColor="#a5e866" />
        </linearGradient>
        <Soft id={id} />
      </defs>
      <path d="M8 86C14 40 52 8 94 8 90 52 58 90 8 86Z" fill={`url(#${id}-leaf)`} />
      <path d="M10 85C40 60 66 36 92 10" stroke="#e8ffd0" strokeOpacity=".6" strokeWidth="1.6" fill="none" />
      {[0.25, 0.42, 0.58, 0.74].map((t) => {
        const x = 10 + 82 * t
        const y = 85 - 75 * t
        return (
          <g key={t} stroke="#e8ffd0" strokeOpacity=".35" strokeWidth="1" fill="none">
            <path d={`M${x} ${y}Q${x - 2} ${y - 10} ${x - 6} ${y - 17}`} />
            <path d={`M${x} ${y}Q${x + 9} ${y + 1} ${x + 15} ${y + 5}`} />
          </g>
        )
      })}
      <Shine id={id} x={50} y={36} rx={24} ry={5} rot={-42} opacity={0.65} />
    </svg>
  )
}

export default function Fruit({ kind }: { kind: FruitKind }) {
  const id = `f${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  switch (kind) {
    case 'orange-slice':
      return <CitrusSlice id={id} c={CITRUS.orange} />
    case 'lemon-slice':
      return <CitrusSlice id={id} c={CITRUS.lemon} />
    case 'lime-slice':
      return <CitrusSlice id={id} c={CITRUS.lime} />
    case 'grapefruit-slice':
      return <CitrusSlice id={id} c={CITRUS.grapefruit} />
    case 'orange':
      return <WholeCitrus id={id} c={CITRUS.orange} />
    case 'lime':
      return <WholeCitrus id={id} c={CITRUS.lime} />
    case 'lemon':
      return <WholeCitrus id={id} c={CITRUS.lemon} lemon />
    case 'kiwi-slice':
      return <KiwiSlice id={id} />
    case 'raspberry':
      return <Drupes id={id} shades={['#ff9aae', '#e0214c', '#6e0822']} />
    case 'blackberry':
      return <Drupes id={id} shades={['#8a6ab0', '#2e1745', '#0b0312']} />
    case 'strawberry':
      return <Strawberry id={id} />
    case 'leaf':
      return <Leaf id={id} />
    default:
      return <Sphere id={id} kind={kind} />
  }
}
