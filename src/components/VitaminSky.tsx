import { memo, useId, useRef, type CSSProperties } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'

// "Vitaminska kiša": sjajne kapsule, tablete, kapi i mjehurići u bojama logoa iza prodavnice.
// Ovo je samo ukras, nacrtan u SVG-u.

type Shape = 'capsule' | 'softgel' | 'tablet' | 'drop' | 'bubble'
type Item = {
  shape: Shape
  x: number // % širine
  y: number // % visine ekrana
  size: number // px
  rotate: number
  label?: string
  phone?: boolean // prikazuje se i na telefonu
}

// tri sloja daju dubinu; raspored je fiksan, da se ništa ne pomjera pri filtriranju
const layers: Array<{ name: string; depth: number; items: Item[] }> = [
  {
    name: 'back',
    depth: 0.5,
    items: [
      { shape: 'softgel', x: 20, y: 12, size: 46, rotate: 30, phone: true },
      { shape: 'bubble', x: 77, y: 8, size: 38, rotate: 0 },
      { shape: 'capsule', x: 9, y: 58, size: 58, rotate: -50 },
      { shape: 'drop', x: 88, y: 62, size: 40, rotate: 18, phone: true },
      { shape: 'tablet', x: 33, y: 82, size: 42, rotate: -15 },
      { shape: 'softgel', x: 66, y: 44, size: 36, rotate: -40 },
    ],
  },
  {
    name: 'middle',
    depth: 1,
    items: [
      { shape: 'capsule', x: 6, y: 24, size: 104, rotate: -28, phone: true },
      { shape: 'bubble', x: 18, y: 41, size: 72, rotate: 0, label: 'D3' },
      { shape: 'tablet', x: 93, y: 27, size: 76, rotate: 14, label: 'C', phone: true },
      { shape: 'softgel', x: 82, y: 46, size: 68, rotate: 52 },
      { shape: 'bubble', x: 4, y: 79, size: 64, rotate: 0, label: 'B12', phone: true },
      { shape: 'drop', x: 73, y: 86, size: 58, rotate: -14 },
      { shape: 'capsule', x: 55, y: 94, size: 82, rotate: 62, phone: true },
    ],
  },
  {
    name: 'front',
    depth: 1.8,
    items: [
      { shape: 'softgel', x: 13, y: 9, size: 92, rotate: -22 },
      { shape: 'capsule', x: 89, y: 11, size: 138, rotate: 38, phone: true },
      { shape: 'bubble', x: 96, y: 74, size: 90, rotate: 0, label: 'Zn', phone: true },
      { shape: 'tablet', x: 3, y: 47, size: 96, rotate: -24, label: 'E' },
      { shape: 'capsule', x: 17, y: 92, size: 120, rotate: -64 },
      { shape: 'bubble', x: 80, y: 20, size: 56, rotate: 0, label: 'Mg' },
    ],
  },
]

function Gradient({ id }: { id: string }) {
  return (
    <>
      {/* boje logoa, dijagonalno kao na znaku */}
      <linearGradient id={`${id}-logo`} x1="0" y1="1" x2="1" y2="0">
        <stop offset="0" stopColor="#ecd96a" />
        <stop offset="0.5" stopColor="#f59a0b" />
        <stop offset="1" stopColor="#e84e0f" />
      </linearGradient>
      <linearGradient id={`${id}-pale`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fffdf2" />
        <stop offset="1" stopColor="#f6dc8a" />
      </linearGradient>
      <radialGradient id={`${id}-shade`} cx="0.38" cy="0.3" r="0.75">
        <stop offset="0.45" stopColor="#7a2a00" stopOpacity="0" />
        <stop offset="1" stopColor="#7a2a00" stopOpacity="0.34" />
      </radialGradient>
    </>
  )
}

function Pill({ shape, label }: { shape: Shape; label?: string }) {
  const id = `v${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const logo = `url(#${id}-logo)`
  const pale = `url(#${id}-pale)`
  const shade = `url(#${id}-shade)`

  return (
    <svg viewBox="0 0 100 100">
      <defs>
        <Gradient id={id} />
        <clipPath id={`${id}-capsule`}>
          <rect x="4" y="31" width="92" height="38" rx="19" />
        </clipPath>
      </defs>

      {shape === 'capsule' && (
        <>
          <g clipPath={`url(#${id}-capsule)`}>
            <rect x="4" y="31" width="46" height="38" fill={logo} />
            <rect x="50" y="31" width="46" height="38" fill={pale} />
            <rect x="4" y="31" width="92" height="38" fill={shade} />
            <rect x="48" y="31" width="4" height="38" fill="#c2560a" opacity=".35" />
          </g>
          <rect x="14" y="36" width="72" height="8" rx="4" fill="#fff" opacity=".62" />
          <circle cx="19" cy="40" r="2.6" fill="#fff" />
          <rect x="16" y="61" width="66" height="3" rx="1.5" fill="#fff" opacity=".3" />
        </>
      )}

      {shape === 'softgel' && (
        <>
          <ellipse cx="50" cy="50" rx="44" ry="29" fill={logo} opacity=".92" />
          <ellipse cx="56" cy="58" rx="28" ry="13" fill="#fff3a8" opacity=".55" />
          <ellipse cx="50" cy="50" rx="44" ry="29" fill={shade} />
          <ellipse cx="36" cy="37" rx="19" ry="7" transform="rotate(-12 36 37)" fill="#fff" opacity=".75" />
          <circle cx="27" cy="38" r="3" fill="#fff" />
        </>
      )}

      {shape === 'tablet' && (
        <>
          <ellipse cx="50" cy="55" rx="43" ry="41" fill="#d9670a" />
          <ellipse cx="50" cy="49" rx="43" ry="41" fill={logo} />
          <ellipse cx="50" cy="49" rx="33" ry="31" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="2" />
          {!label && <path d="M22 62 78 36" stroke="#a83f04" strokeOpacity=".5" strokeWidth="3" strokeLinecap="round" />}
          <ellipse cx="36" cy="29" rx="20" ry="9" transform="rotate(-28 36 29)" fill="#fff" opacity=".55" />
          <circle cx="28" cy="31" r="3" fill="#fff" />
        </>
      )}

      {shape === 'drop' && (
        <>
          <path d="M50 4C64 28 84 46 84 63a34 34 0 0 1-68 0C16 46 36 28 50 4Z" fill={logo} opacity=".9" />
          <path d="M50 4C64 28 84 46 84 63a34 34 0 0 1-68 0C16 46 36 28 50 4Z" fill={shade} />
          <path d="M28 62c1 13 9 21 20 24" stroke="#fff" strokeOpacity=".75" strokeWidth="6" strokeLinecap="round" fill="none" />
          <circle cx="40" cy="38" r="3.4" fill="#fff" />
        </>
      )}

      {shape === 'bubble' && (
        <>
          <circle cx="50" cy="50" r="45" fill={logo} />
          <circle cx="50" cy="50" r="45" fill={shade} />
          <ellipse cx="38" cy="26" rx="22" ry="11" transform="rotate(-28 38 26)" fill="#fff" opacity=".6" />
          <circle cx="29" cy="29" r="3.4" fill="#fff" />
          <path d="M22 74a38 38 0 0 0 56 0" stroke="#fff3b0" strokeOpacity=".6" strokeWidth="4" fill="none" strokeLinecap="round" />
        </>
      )}

      {label && (
        <text x="50" y={shape === 'tablet' ? 60 : 62} textAnchor="middle" className="vitamins__label">
          {label}
        </text>
      )}
    </svg>
  )
}

function VitaminSky() {
  const root = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const el = root.current!
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // svaki sloj se pri skrolu pomjera različitom brzinom
        gsap.utils.toArray<HTMLElement>('.vitamins__layer', el).forEach((layer) => {
          const depth = Number(layer.dataset.depth)
          gsap.fromTo(
            layer,
            { y: 90 * depth },
            {
              y: -90 * depth,
              ease: 'none',
              scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
            },
          )
        })

        const x = gsap.quickTo(el, '--mx', { duration: 1.1, ease: 'power3' })
        const y = gsap.quickTo(el, '--my', { duration: 1.1, ease: 'power3' })
        const onMove = (event: PointerEvent) => {
          if (event.pointerType !== 'mouse' || !el.classList.contains('is-visible')) return
          x(event.clientX / window.innerWidth - 0.5)
          y(event.clientY / window.innerHeight - 0.5)
        }
        window.addEventListener('pointermove', onMove)
        return () => window.removeEventListener('pointermove', onMove)
      })

      // lebdenje stoji dok se prodavnica ne vidi
      const observer = new IntersectionObserver(([entry]) => {
        el.classList.toggle('is-visible', entry.isIntersecting)
      })
      observer.observe(el)

      return () => {
        observer.disconnect()
        mm.revert()
      }
    },
    { scope: root },
  )

  let n = 0
  return (
    <div className="vitamins" ref={root} aria-hidden="true">
      <div className="vitamins__view">
        <div className="vitamins__glow vitamins__glow--a" />
        <div className="vitamins__glow vitamins__glow--b" />
        {layers.map((layer) => (
          <div key={layer.name} className={`vitamins__layer vitamins__layer--${layer.name}`} data-depth={layer.depth}>
            {layer.items.map((item, i) => {
              n += 1
              return (
                <div
                  key={i}
                  className={`vitamins__item${item.phone ? ' is-phone' : ''}`}
                  style={{ left: `${item.x}%`, top: `${item.y}%`, '--size': `${item.size}px`, '--d': layer.depth } as CSSProperties}
                >
                  <div
                    className="vitamins__float"
                    style={{ animationDuration: `${6 + ((n * 7) % 6)}s`, animationDelay: `${-(n * 1.7)}s` }}
                  >
                    <div style={{ rotate: `${item.rotate}deg` }}>
                      <Pill shape={item.shape} label={item.label} />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

// memo: filtriranje u prodavnici ne smije ponovo crtati pozadinu
export default memo(VitaminSky)
