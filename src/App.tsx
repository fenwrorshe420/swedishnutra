import { useCallback, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import Lenis from 'lenis'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { brand } from './brand'
import { setLenis } from './scroll'
import type { Product } from './products'
import CartDrawer, { type Cart } from './components/CartDrawer'
import Intro from './components/Intro'
import ProductDetails from './components/ProductDetails'
import Reel from './components/Reel'
import Ritual from './components/Ritual'
import Shop from './components/Shop'

gsap.registerPlugin(useGSAP, ScrollTrigger)

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const ribbon = [
  'Morski kolagen',
  'Hijaluronska kiselina',
  'Magnezijum',
  'Probiotici',
  'Ginseng',
  'Retinol',
  'Vitamin C',
  'Gvožđe',
]

export default function App() {
  const [cart, setCart] = useState<Cart>({})
  const [open, setOpen] = useState(false)
  const [details, setDetails] = useState<Product | null>(null)
  // ulazna animacija; preskače se kad su animacije isključene na uređaju
  const [intro, setIntro] = useState(() => !reducedMotion())
  const navLogo = useRef<HTMLImageElement>(null)
  const introTarget = useCallback(() => navLogo.current, [])
  const introDone = useCallback(() => setIntro(false), [])
  const cartButton = useRef<HTMLButtonElement>(null)
  const lenis = useRef<Lenis | null>(null)
  const count = Object.values(cart).reduce((a, b) => a + b, 0)

  // kad se fontovi učitaju, visine se mijenjaju pa ScrollTrigger mjeri ponovo
  useEffect(() => {
    document.fonts.ready.then(() => ScrollTrigger.refresh())
  }, [])

  // glatko skrolovanje, usklađeno sa GSAP animacijama
  useEffect(() => {
    if (reducedMotion()) return
    const instance = new Lenis({ anchors: true })
    lenis.current = instance
    setLenis(instance)
    instance.on('scroll', ScrollTrigger.update)
    const tick = (time: number) => instance.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    return () => {
      gsap.ticker.remove(tick)
      instance.destroy()
      lenis.current = null
      setLenis(null)
    }
  }, [])

  // dok je otvorena korpa ili prozor s detaljima, stranica ispod se ne skroluje
  const locked = intro || open || details !== null
  useEffect(() => {
    if (locked) lenis.current?.stop()
    else lenis.current?.start()
    document.body.style.overflow = locked ? 'hidden' : ''
  }, [locked])

  // kad ulaz završi, skrol se vraća pa ScrollTrigger mjeri ponovo
  useEffect(() => {
    if (intro) return
    document.documentElement.dataset.intro = 'done'
    ScrollTrigger.refresh()
  }, [intro])

  const change = useCallback((id: string, delta: number) => {
    setCart((current) => {
      const next = { ...current, [id]: (current[id] ?? 0) + delta }
      if (next[id] <= 0) delete next[id]
      return next
    })
  }, [])

  const close = useCallback(() => setOpen(false), [])
  const closeDetails = useCallback(() => setDetails(null), [])

  // "let" proizvoda do korpe po luku
  const add = useCallback(
    (product: Product, source: Element) => {
      const target = cartButton.current
      if (!target || reducedMotion()) return change(product.id, 1)

      const from = source.getBoundingClientRect()
      const to = target.getBoundingClientRect()
      const flyer = document.createElement('img')
      flyer.src = product.image
      flyer.alt = ''
      flyer.className = 'flyer'
      document.body.appendChild(flyer)

      gsap.set(flyer, {
        x: from.left + from.width / 2 - 45,
        y: from.top + from.height / 2 - 60,
        scale: 1.4,
      })
      gsap
        .timeline({
          onComplete: () => {
            flyer.remove()
            change(product.id, 1)
          },
        })
        .to(flyer, { x: to.left + to.width / 2 - 45, duration: 0.9, ease: 'power1.inOut' }, 0)
        .to(flyer, { y: to.top + to.height / 2 - 60, duration: 0.9, ease: 'back.in(1.6)' }, 0)
        .to(flyer, { scale: 0.2, rotate: 340, duration: 0.9, ease: 'power2.in' }, 0)
    },
    [change],
  )

  return (
    <MotionConfig reducedMotion="user">
      {intro && <Intro target={introTarget} onDone={introDone} />}
      <nav className={intro ? 'nav nav--waiting' : 'nav'}>
        <a className="nav__logo" href="#">
          <img ref={navLogo} src={brand.logo} alt={brand.name} />
        </a>
        <div className="nav__links">
          <a href="#shop">Prodavnica</a>
          <a href="#ritual">Ritual</a>
        </div>
        <button ref={cartButton} className="nav__cart" onClick={() => setOpen(true)}>
          Korpa
          <motion.span
            key={count}
            initial={{ scale: count ? 1.8 : 1 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 420, damping: 14 }}
          >
            {count}
          </motion.span>
        </button>
      </nav>

      <main>
        <Reel ready={!intro} onAdd={add} onDetails={setDetails} />
        <div className="ribbon" aria-hidden="true">
          <div>
            {[...ribbon, ...ribbon].map((item, i) => (
              <span key={i}>{item}</span>
            ))}
          </div>
        </div>
        <Shop onAdd={add} onDetails={setDetails} />
        <Ritual onAdd={add} />
      </main>

      <footer className="footer">
        <p className="footer__word">{brand.name}</p>
        <p>
          {brand.address} · <a href={`tel:+382${brand.phone.replace(/\s/g, '').slice(1)}`}>{brand.phone}</a> ·{' '}
          <a href={brand.instagram}>Instagram</a>
        </p>
        <p>
          Demo prijedlog novog sajta. Cijene i dostupnost treba potvrditi. Dodaci ishrani nijesu
          zamjena za raznovrsnu i uravnoteženu ishranu.
        </p>
      </footer>

      <div className="grain" aria-hidden="true" />

      <AnimatePresence>
        {open && <CartDrawer cart={cart} onChange={change} onClose={close} />}
      </AnimatePresence>
      <AnimatePresence>
        {details && <ProductDetails key={details.id} product={details} onAdd={add} onClose={closeDetails} />}
      </AnimatePresence>
    </MotionConfig>
  )
}
