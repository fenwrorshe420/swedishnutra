import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { formatPrice, products } from '../products'

export type Cart = Record<string, number>

type Props = {
  cart: Cart
  onChange: (id: string, delta: number) => void
  onClose: () => void
}

export default function CartDrawer({ cart, onChange, onClose }: Props) {
  const [notice, setNotice] = useState(false)
  const closeButton = useRef<HTMLButtonElement>(null)
  const items = products.filter((p) => cart[p.id])
  const total = items.reduce((sum, p) => sum + p.price * cart[p.id], 0)

  useEffect(() => {
    closeButton.current?.focus()
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <>
      <motion.div
        className="backdrop"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      />
      <motion.aside
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Korpa"
        data-lenis-prevent
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 32, stiffness: 300 }}
      >
        <div className="drawer__head">
          <h2>Tvoja korpa</h2>
          <button ref={closeButton} onClick={onClose} aria-label="Zatvori korpu">
            ✕
          </button>
        </div>
        {items.length === 0 ? (
          <p className="drawer__empty">Korpa je još prazna.</p>
        ) : (
          <>
            <ul>
              {items.map((product) => (
                <motion.li
                  layout
                  key={product.id}
                  initial={{ opacity: 0, x: 40 }}
                  animate={{ opacity: 1, x: 0 }}
                >
                  <div className="drawer__thumb">
                    <img src={product.image} alt="" />
                  </div>
                  <div>
                    <strong>{product.name}</strong>
                    <span>{formatPrice(product.price)}</span>
                  </div>
                  <div className="stepper">
                    <button
                      onClick={() => onChange(product.id, -1)}
                      aria-label={`Smanji količinu: ${product.name}`}
                    >
                      −
                    </button>
                    <span>{cart[product.id]}</span>
                    <button
                      onClick={() => onChange(product.id, 1)}
                      aria-label={`Povećaj količinu: ${product.name}`}
                    >
                      +
                    </button>
                  </div>
                </motion.li>
              ))}
            </ul>
            <div className="drawer__foot">
              <p>
                <span>Ukupno</span>
                <strong>{formatPrice(total)}</strong>
              </p>
              <button className="button button--dark" onClick={() => setNotice(true)}>
                Nastavi na plaćanje
              </button>
              {notice && <small>Ovo je demo. Plaćanje još nije povezano.</small>}
            </div>
          </>
        )}
      </motion.aside>
    </>
  )
}
