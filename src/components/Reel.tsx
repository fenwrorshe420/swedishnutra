import { useEffect, useRef, useState, type CSSProperties } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { AnimatePresence, motion } from 'motion/react'
import { byId, dosage, formatPrice, highlights, mainCategory, teaser, type Product } from '../products'
import { scrollToY } from '../scroll'
import type { BottlePose, Stage } from './BottleStage'
import Fruit, { type FruitKind } from './Fruit'

// Početni ekran: proizvodi na točku koji se okreće skrolom. Proizvod u sredini je oštar,
// ostali su u bluru, a sa strane staklena kartica s podacima o proizvodu u prvom planu.

const STEP = 24 // ugao između proizvoda na točku (stepeni)
const PER_SLIDE = 520 // koliko piksela skrola treba za jedan proizvod
const WIDE = 1100 // od ove širine kartica stoji sa strane, ispod nje na dnu ekrana

const slides: Array<{ id: string; bg: string; blob: string; fruits: FruitKind[] }> = [
  { id: 'ultra-multivitamin', bg: '#e4f2d8', blob: '#2f8f4e', fruits: ['leaf', 'kiwi-slice', 'orange', 'leaf', 'orange-slice', 'kiwi-slice', 'orange-slice', 'leaf', 'orange'] },
  { id: 'kolagen-15-000-marine', bg: '#f9efd2', blob: '#b98a1c', fruits: ['golden-berry', 'lemon', 'leaf', 'golden-berry', 'lemon-slice', 'lemon', 'lemon-slice', 'golden-berry', 'leaf'] },
  { id: 'kolagen-joint-support', bg: '#e1ebf9', blob: '#1657a8', fruits: ['blueberry', 'raspberry', 'blueberry', 'leaf', 'raspberry', 'blueberry', 'blackberry', 'blueberry', 'raspberry'] },
  { id: 'kosa-koza-i-nokti', bg: '#efe2f2', blob: '#7d3a8c', fruits: ['grape', 'blackberry', 'grape', 'leaf', 'blackberry', 'grape', 'cherry', 'grape', 'blackberry'] },
  { id: 'super-kids-multivitamin', bg: '#fff0d6', blob: '#e8780f', fruits: ['strawberry', 'orange', 'leaf', 'strawberry', 'orange-slice', 'orange', 'strawberry', 'leaf', 'orange-slice'] },
  { id: 'ginseng-energy', bg: '#fde4dc', blob: '#c42e27', fruits: ['cherry', 'strawberry', 'raspberry', 'leaf', 'grapefruit-slice', 'cherry', 'strawberry', 'raspberry', 'cherry'] },
  { id: 'hijaluronska-kiselina', bg: '#fde6ef', blob: '#d2386f', fruits: ['raspberry', 'lemon-slice', 'raspberry', 'leaf', 'grapefruit-slice', 'raspberry', 'lemon', 'raspberry', 'grapefruit-slice'] },
  { id: 'magnesium-bisglycinate-4-000-mg', bg: '#dcf1ef', blob: '#147a78', fruits: ['lime', 'kiwi-slice', 'leaf', 'lime', 'lime-slice', 'kiwi-slice', 'lime-slice', 'leaf', 'lime'] },
]
const products = slides.map((s) => byId(s.id))

// mjesta za voće oko boce: x i y u % okvira, veličina u vmin, dubina za paralaksu
const slots = [
  { x: 22, y: 20, size: 9, depth: 0.5, rot: -20, back: true },
  { x: 79, y: 16, size: 7, depth: 0.4, rot: 25, back: true },
  { x: 70, y: 60, size: 9, depth: 0.6, rot: 10, back: true },
  { x: 30, y: 68, size: 7, depth: 0.5, rot: -35, back: true },
  { x: 12, y: 50, size: 17, depth: 1.3, rot: -15 },
  { x: 88, y: 40, size: 14, depth: 1.2, rot: 20 },
  { x: 63, y: 90, size: 12, depth: 1.5, rot: -8, blur: true },
  { x: 38, y: 9, size: 8, depth: 1, rot: 40 },
  { x: 92, y: 84, size: 10, depth: 1.4, rot: -25, blur: true },
]

// mekana svjetla u pozadini (x, y u %, veličina u vmin)
const bokeh = [
  { x: 12, y: 22, size: 34, light: true },
  { x: 86, y: 14, size: 26 },
  { x: 92, y: 72, size: 40, light: true },
  { x: 30, y: 88, size: 30 },
  { x: 58, y: 8, size: 18, light: true },
]

type Props = {
  /** false dok traje ulazna animacija sajta */
  ready: boolean
  onAdd: (product: Product, source: Element) => void
  onDetails: (product: Product) => void
}

export default function Reel({ ready, onAdd, onDetails }: Props) {
  const rollIn = useRef<gsap.core.Tween | null>(null)
  const root = useRef<HTMLElement>(null)
  const trigger = useRef<ScrollTrigger | null>(null)
  // položaj točka kad nije vezan za skrol (telefon: prevlačenje lijevo-desno)
  const pos = useRef({ v: 0 })
  const dragged = useRef(0)
  const [active, setActive] = useState(0)
  const product = products[active]

  useGSAP(
    () => {
      const el = root.current!
      const n = slides.length
      const wheel = el.querySelector<HTMLElement>('.reel__wheel')!
      const items = gsap.utils.toArray<HTMLElement>('.reel__item', el)
      const bgAt = gsap.utils.interpolate(slides.map((s) => s.bg))
      const blobAt = gsap.utils.interpolate(slides.map((s) => s.blob))
      const ease = gsap.parseEase('power2.inOut')
      const intro = { v: 0 }
      const mouse = { x: 0, y: 0 }
      const moveX = gsap.quickTo(mouse, 'x', { duration: 0.9, ease: 'power3' })
      const moveY = gsap.quickTo(mouse, 'y', { duration: 0.9, ease: 'power3' })
      let last = 0
      let blur = 0
      let current = -1
      let visible = true
      const host = el.querySelector<HTMLElement>('.reel__stage')!
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      let stage: Stage | null = null
      let disposed = false
      let radius = 0
      let box = 0
      let cx = 0.5
      let cy = 0.54

      // raspored: na širokom ekranu točak ide udesno da kartica stane lijevo
      const size = () => {
        const wide = window.innerWidth >= WIDE
        cx = wide ? 0.6 : 0.5
        cy = wide ? 0.54 : 0.42
        radius = Math.max(560, window.innerWidth * 0.76)
        el.style.setProperty('--R', `${radius}px`)
        el.style.setProperty('--cx', `${cx * 100}%`)
        el.style.setProperty('--cy', `${cy * 100}%`)
        box = items[0].offsetHeight
      }
      size()
      window.addEventListener('resize', size)

      // 3D boce se učitavaju odvojeno; dok ne stignu (ili bez WebGL-a) vide se slike.
      // Priprema kreće tek poslije ulazne animacije, da ona ne secka.
      let requested = false
      const load3d = () => {
        if (requested || disposed) return
        requested = true
        import('./BottleStage')
          .then(({ createStage }) => createStage(host, products.map((p) => p.image), lite))
          .then((created) => {
            if (disposed) return created?.dispose()
            if (!created) return
            stage = created
            el.classList.add('reel--3d')
          })
          .catch(() => {})
      }
      if (still) load3d()

      // u stil se upisuje samo kad se vrijednost promijeni (manje preračunavanja u pregledaču)
      const written = new WeakMap<HTMLElement, Record<string, string>>()
      const put = (node: HTMLElement, prop: string, value: string) => {
        const seen = written.get(node) ?? {}
        if (seen[prop] === value) return
        seen[prop] = value
        written.set(node, seen)
        node.style.setProperty(prop, value)
      }

      // Računar: točak se okreće skrolom. Telefon i tablet: prevlačenje lijevo-desno,
      // a skrol nadolje normalno vodi dalje kroz sajt.
      let lite = false
      const mm = gsap.matchMedia()
      mm.add(
        // "any" je uvijek tačan: GSAP pokreće funkciju samo ako bar jedan uslov važi
        { any: 'all', desk: '(min-width: 801px) and (pointer: fine)', calm: '(prefers-reduced-motion: reduce)' },
        (ctx) => {
          const { desk, calm } = ctx.conditions as { desk: boolean; calm: boolean }
          lite = !desk
          el.dataset.mode = desk ? 'scroll' : 'swipe'
          if (desk && !calm) {
            trigger.current = ScrollTrigger.create({
              trigger: el,
              start: 'top top',
              end: `+=${(n - 1) * PER_SLIDE}`,
              pin: true,
            })
          }
          if (!calm) {
            // na ulasku se točak dokotrlja s desne strane
            rollIn.current = gsap.fromTo(
              intro,
              { v: 1.4 },
              { v: 0, duration: 2.4, ease: 'expo.out', paused: true, onComplete: load3d },
            )
            if (document.documentElement.dataset.intro === 'done') rollIn.current.play()
          }
          return () => {
            rollIn.current = null
            trigger.current = null
            intro.v = 0
          }
        },
      )

      // prevlačenje prstom (ili mišem u režimu za dodir)
      let drag: { id: number; x: number; y: number; start: number; on: boolean; t: number; vx: number } | null = null
      const width = () => Math.min(el.clientWidth, 520)
      const onDown = (event: PointerEvent) => {
        if (el.dataset.mode !== 'swipe' || (event.pointerType === 'mouse' && event.button !== 0)) return
        gsap.killTweensOf(pos.current)
        drag = { id: event.pointerId, x: event.clientX, y: event.clientY, start: pos.current.v, on: false, t: performance.now(), vx: 0 }
      }
      const onDrag = (event: PointerEvent) => {
        if (!drag || event.pointerId !== drag.id) return
        const dx = event.clientX - drag.x
        const dy = event.clientY - drag.y
        if (!drag.on) {
          if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) return void (drag = null) // to je skrol nadolje
          if (Math.abs(dx) < 10) return
          drag.on = true
          el.dataset.moved = 'true'
        }
        const now = performance.now()
        const next = gsap.utils.clamp(-0.35, n - 0.65, drag.start - dx / width())
        drag.vx = (next - pos.current.v) / Math.max(1, now - drag.t)
        drag.t = now
        pos.current.v = next
      }
      const onUp = (event: PointerEvent) => {
        if (!drag || event.pointerId !== drag.id) return
        if (drag.on) {
          dragged.current = performance.now()
          // već i kratak potez (ili brzo "bacanje") prelazi na sljedeći proizvod
          const from = Math.round(drag.start)
          const moved = pos.current.v - from
          const fling = drag.vx * 220
          let step = Math.round(moved)
          if (step === 0 && (Math.abs(moved) > 0.1 || Math.abs(fling) > 0.25)) step = Math.sign(Math.abs(moved) > 0.1 ? moved : fling)
          const target = gsap.utils.clamp(0, n - 1, from + step)
          gsap.to(pos.current, { v: target, duration: 0.55, ease: 'power3.out' })
        }
        drag = null
      }
      el.addEventListener('pointerdown', onDown)
      window.addEventListener('pointermove', onDrag, { passive: true })
      window.addEventListener('pointerup', onUp)
      window.addEventListener('pointercancel', onUp)

      const render = () => {
        if (!visible) return
        // dok je ulaz preko stranice, dovoljan je jedan nacrtan kadar
        if (current !== -1 && document.documentElement.dataset.intro !== 'done') return
        // dok su otvoreni detalji ili korpa, stranica ispod miruje (zamućena je, a ovako se štedi grafika)
        if (current !== -1 && document.body.style.overflow === 'hidden') return
        let display: number
        if (trigger.current) {
          const raw = trigger.current.progress * (n - 1)
          // svaki proizvod malo "zastane" u sredini, pa se točak okrene do sljedećeg
          const i = Math.min(Math.floor(raw), n - 2)
          const t = raw - i
          display = i + ease(gsap.utils.clamp(0, 1, (t - 0.22) / 0.56)) - intro.v
        } else {
          display = pos.current.v - intro.v
        }

        put(wheel, 'transform', `rotate(${(-display * STEP).toFixed(2)}deg)`)
        items.forEach((item, k) => {
          const d = Math.abs(k - display)
          put(item, 'opacity', d > 2.7 ? '0' : '1')
          put(item, 'z-index', String(10 - Math.round(d)))
          if (stage) return // slike su tada sakrivene, ne treba ih mijenjati
          put(item, '--s', (1 - Math.min(d, 2) * 0.11).toFixed(2))
          // bez 3D-a: proizvodi koji nisu u sredini su zamućeni
          put(item, '--b', `${(Math.min(d, 1) * 7).toFixed(1)}px`)
        })

        // zamućenje dok se točak brzo okreće (na telefonu isključeno, jer je skupo)
        const speed = Math.abs(display - last)
        last = display
        blur = lite ? 0 : blur + (Math.min(speed * 120, 8) - blur) * 0.25
        const filter = blur > 0.5 ? `blur(${blur.toFixed(1)}px)` : 'none'

        if (stage) {
          put(wheel, 'filter', 'none')
          put(host, 'filter', filter)
          // isti raspored kao HTML točak: centar ispod ekrana, proizvodi na krugu
          const ox = el.clientWidth * cx - mouse.x * 14
          const oy = el.clientHeight * cy + radius - mouse.y * 8
          const poses = items.map((_, k): BottlePose => {
            const offset = k - display
            const angle = (offset * STEP * Math.PI) / 180
            return {
              x: ox + radius * Math.sin(angle),
              y: oy - radius * Math.cos(angle),
              angle,
              box,
              scale: 1 - Math.min(Math.abs(offset), 2) * 0.11,
              offset,
              visible: Math.abs(offset) <= 2.7,
            }
          })
          stage.render(poses, still ? 0 : performance.now(), !still, still ? 0 : mouse.x)
        } else {
          put(wheel, 'filter', filter)
        }

        const p = gsap.utils.clamp(0, 1, display / (n - 1))
        put(el, '--bg', bgAt(p))
        put(el, '--blob', blobAt(p))
        put(el, '--mx', mouse.x.toFixed(2))
        put(el, '--my', mouse.y.toFixed(2))
        if (display > 0.3) el.dataset.moved = 'true'

        const index = gsap.utils.clamp(0, n - 1, Math.round(display))
        if (index !== current) {
          current = index
          setActive(index)
        }
      }
      gsap.ticker.add(render)

      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting
      })
      observer.observe(el)

      const onMove = (event: PointerEvent) => {
        if (event.pointerType !== 'mouse') return
        moveX(event.clientX / window.innerWidth - 0.5)
        moveY(event.clientY / window.innerHeight - 0.5)
      }
      window.addEventListener('pointermove', onMove)

      return () => {
        disposed = true
        stage?.dispose()
        el.classList.remove('reel--3d')
        gsap.ticker.remove(render)
        observer.disconnect()
        el.removeEventListener('pointerdown', onDown)
        window.removeEventListener('pointermove', onDrag)
        window.removeEventListener('pointerup', onUp)
        window.removeEventListener('pointercancel', onUp)
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('resize', size)
        mm.revert()
      }
    },
    { scope: root },
  )

  // točak se dokotrlja tek kad se stranica otkrije
  useEffect(() => {
    if (ready) rollIn.current?.play()
  }, [ready])

  const go = (index: number) => {
    const t = trigger.current
    if (t) scrollToY(t.start + (index / (slides.length - 1)) * (t.end - t.start))
    else gsap.to(pos.current, { v: index, duration: 0.6, ease: 'power3.out', overwrite: true })
  }

  // klik na bočni proizvod ga dovodi u sredinu, a klik na srednji otvara detalje;
  // klik koji je zapravo kraj prevlačenja se ignoriše
  const open = (index: number) => {
    if (performance.now() - dragged.current < 350) return
    if (index === active) onDetails(products[index])
    else go(index)
  }

  // strelice na telefonu: isto kao prevlačenje, za one koji radije dodiruju
  const step = (delta: number) => {
    if (performance.now() - dragged.current < 350) return
    go(Math.min(products.length - 1, Math.max(0, active + delta)))
  }

  const bottleElement = () => root.current!.querySelectorAll('.reel__item')[active]

  const fruits = (back: boolean) => {
    const box = { w: Math.min(760, window.innerWidth * 0.92), h: Math.min(720, window.innerHeight * 0.84) }
    return slots.map((slot, k) => {
      if (Boolean(slot.back) !== back) return null
      const dx = ((50 - slot.x) / 100) * box.w
      const dy = ((55 - slot.y) / 100) * box.h
      return (
        <motion.div
          key={`${active}-${k}`}
          className="reel__fruit"
          style={{ left: `${slot.x}%`, top: `${slot.y}%`, width: `${slot.size}vmin` }}
          initial={{ x: dx * 0.85, y: dy * 0.85, scale: 0.2, rotate: slot.rot - 120, opacity: 0 }}
          animate={{ x: 0, y: 0, scale: 1, rotate: slot.rot, opacity: 1 }}
          exit={{
            x: -dx * 0.9,
            y: -dy * 0.9,
            scale: 0.5,
            rotate: slot.rot + 90,
            opacity: 0,
            transition: { duration: 0.45, ease: [0.5, 0, 0.75, 0] },
          }}
          transition={{ type: 'spring', stiffness: 110, damping: 13, delay: 0.12 + k * 0.05 }}
        >
          <div className="reel__parallax" style={{ '--d': slot.depth } as CSSProperties}>
            <div
              className={`reel__float${slot.blur ? ' is-blur' : ''}`}
              style={{ animationDuration: `${5 + k * 0.7}s`, animationDelay: `${-k * 0.9}s` }}
            >
              <Fruit kind={slides[active].fruits[k]} />
            </div>
          </div>
        </motion.div>
      )
    })
  }

  const chips = highlights(product)
  const dose = dosage(product)

  return (
    <header className="reel" ref={root} aria-label="Izdvojeni proizvodi">
      {/* zamućena pozadina: boja proizvoda i meka svjetla */}
      <div className="reel__ambient" aria-hidden="true">
        <AnimatePresence>
          <motion.img
            key={product.id}
            src={product.image}
            alt=""
            initial={{ opacity: 0, scale: 1.2 }}
            animate={{ opacity: 0.55, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.1 }}
          />
        </AnimatePresence>
        {bokeh.map((b, i) => (
          <i
            key={i}
            className={b.light ? 'is-light' : undefined}
            style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.size}vmin`, animationDelay: `${-i * 3}s` }}
          />
        ))}
      </div>
      <div className="reel__blob" aria-hidden="true" />
      <div className="reel__fruits reel__fruits--back" aria-hidden="true">
        <AnimatePresence>{ready && fruits(true)}</AnimatePresence>
      </div>
      <div className="reel__stage" aria-hidden="true" />
      <div className="reel__wheel">
        {products.map((item, k) => (
          <button
            key={item.id}
            className="reel__item"
            style={{ transform: `rotate(${k * STEP}deg) translateY(calc(var(--R) * -1))` }}
            aria-label={k === active ? `${item.name}: sve o proizvodu` : `Prikaži: ${item.name}`}
            tabIndex={Math.abs(k - active) > 1 ? -1 : 0}
            onClick={() => open(k)}
          >
            <img src={item.image} alt="" draggable={false} />
          </button>
        ))}
      </div>
      <div className="reel__fruits reel__fruits--front" aria-hidden="true">
        <AnimatePresence>{ready && fruits(false)}</AnimatePresence>
      </div>

      {/* staklena kartica s podacima o proizvodu u prvom planu */}
      <aside className="reel__panel" aria-live="polite">
        <AnimatePresence mode="wait">
          <motion.div
            key={product.id}
            className="reel__info"
            initial={{ opacity: 0, y: 24, filter: 'blur(10px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -16, filter: 'blur(10px)' }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="reel__eyebrow">
              <span>{mainCategory(product.categories)}</span>
              {product.bestseller && <span>Najprodavanije</span>}
            </p>
            <h2>{product.name}</h2>
            <p className="reel__meta">
              {product.size} · <strong>{formatPrice(product.price)}</strong>
            </p>
            <p className="reel__teaser">{teaser(product)}</p>
            {chips.length > 0 && (
              <ul className="reel__chips">
                {chips.map((chip) => (
                  <li key={chip.name}>
                    <b>{chip.amount}</b>
                    {chip.name}
                  </li>
                ))}
              </ul>
            )}
            {dose && (
              <p className="reel__dose">
                <span>Upotreba</span>
                {dose}
              </p>
            )}
            <div className="reel__actions">
              <button
                className="button reel__buy"
                disabled={!product.inStock}
                onClick={() => onAdd(product, bottleElement())}
              >
                Dodaj u korpu
              </button>
              <button className="button reel__more" onClick={() => onDetails(product)}>
                Sve o proizvodu
              </button>
            </div>
          </motion.div>
        </AnimatePresence>
      </aside>

      <div className="reel__dots">
        {products.map((item, k) => (
          <button key={item.id} aria-label={`Prikaži: ${item.name}`} aria-pressed={k === active} onClick={() => go(k)} />
        ))}
      </div>
      <button className="reel__arrow reel__arrow--prev" aria-label="Prethodni proizvod" disabled={active === 0} onClick={() => step(-1)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M15 5l-7 7 7 7" />
        </svg>
      </button>
      <button
        className="reel__arrow reel__arrow--next"
        aria-label="Sljedeći proizvod"
        disabled={active === products.length - 1}
        onClick={() => step(1)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9 5l7 7-7 7" />
        </svg>
      </button>
      <div className="reel__hint" aria-hidden="true">
        <i />
      </div>
    </header>
  )
}
