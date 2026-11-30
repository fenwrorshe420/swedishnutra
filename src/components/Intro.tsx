import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { brand } from '../brand'

// Ulaz na sajt: logo se pojavi na sredini, pa se smanji i odleti na svoje mjesto u meniju.

type Props = {
  /** meni logo na koji se "spušta" veliki logo */
  target: () => HTMLImageElement | null
  onDone: () => void
}

const SAFETY_MS = 5000 // ako bilo šta zapne, sajt se svakako otvara

export default function Intro({ target, onDone }: Props) {
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const overlay = root.current!
    const flyer = overlay.querySelector<HTMLElement>('.intro__logo')!
    const mark = overlay.querySelector<HTMLElement>('.intro__mark')!
    const word = overlay.querySelector<HTMLElement>('.intro__word')!
    const sheen = overlay.querySelector<HTMLElement>('.intro__sheen i')!
    const veil = overlay.querySelector<HTMLElement>('.intro__veil')!
    let timeline: gsap.core.Timeline | null = null
    let cancelled = false
    let finished = false

    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    window.scrollTo(0, 0)

    const finish = () => {
      if (finished || cancelled) return
      finished = true
      onDone()
    }
    let safety = window.setTimeout(finish, SAFETY_MS)
    // klik preskače ulaz
    const skip = () => timeline?.progress(1)
    overlay.addEventListener('click', skip)

    const play = async () => {
      try {
        const nav = target()
        const images = [nav, ...overlay.querySelectorAll('img')].filter((i): i is HTMLImageElement => !!i)
        await Promise.all(images.map((image) => image.decode()))
        if (cancelled || !nav) return

        // veliki logo se postavi tačno na mjesto malog, pa se transformacijom vrati na sredinu
        const end = nav.getBoundingClientRect()
        gsap.set(flyer, { left: end.left, top: end.top, width: end.width, height: end.height })
        const big = Math.min(380, window.innerWidth * 0.72)
        const start = {
          x: window.innerWidth / 2 - (end.left + end.width / 2),
          y: window.innerHeight / 2 - (end.top + end.height / 2),
          scale: big / end.width,
        }
        gsap.set(flyer, { ...start, autoAlpha: 1 })

        // slike su učitane: animacija sada dobija puno vrijeme i na sporijim uređajima
        window.clearTimeout(safety)
        safety = window.setTimeout(finish, SAFETY_MS * 2)

        timeline = gsap
          .timeline({ onComplete: finish })
          // 1. znak iskoči, pa se otkrije ime
          .fromTo(
            mark,
            { scale: 0.2, rotate: -50, opacity: 0, filter: 'blur(14px)', transformOrigin: '17% 55%' },
            { scale: 1, rotate: 0, opacity: 1, filter: 'blur(0px)', duration: 0.8, ease: 'back.out(1.6)' },
          )
          .fromTo(
            word,
            { clipPath: 'inset(0 100% 0 34%)', x: -6 },
            { clipPath: 'inset(0 0% 0 34%)', x: 0, duration: 0.65, ease: 'power3.out' },
            '-=0.25',
          )
          // 2. odsjaj preko loga
          .fromTo(sheen, { xPercent: -160 }, { xPercent: 420, duration: 0.7, ease: 'power2.inOut' }, '-=0.2')
          // 3. let na lijevu stranu, a stranica se otkriva
          .to(flyer, { x: 0, y: 0, scale: 1, duration: 1.05, ease: 'expo.inOut' }, '+=0.15')
          .to(veil, { clipPath: 'circle(0% at 8% 6%)', duration: 1.05, ease: 'power3.inOut' }, '<0.12')
      } catch {
        finish()
      }
    }
    play()

    return () => {
      cancelled = true
      window.clearTimeout(safety)
      overlay.removeEventListener('click', skip)
      timeline?.kill()
    }
  }, [target, onDone])

  return (
    <div className="intro" ref={root} aria-hidden="true">
      <div className="intro__veil" />
      <div className="intro__logo">
        <img className="intro__mark" src={brand.logo} alt="" />
        <img className="intro__word" src={brand.logo} alt="" />
        <span className="intro__sheen" style={{ maskImage: `url(${brand.logo})`, WebkitMaskImage: `url(${brand.logo})` }}>
          <i />
        </span>
      </div>
    </div>
  )
}
