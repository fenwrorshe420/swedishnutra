import { useEffect, useRef } from 'react'
import { motion } from 'motion/react'
import { formatPrice, mainCategory, type Product } from '../products'

type Props = {
  product: Product
  onAdd: (product: Product, source: Element) => void
  onClose: () => void
}

// Sve informacije o proizvodu, preuzete s postojećeg sajta.
export default function ProductDetails({ product, onAdd, onClose }: Props) {
  const closeButton = useRef<HTMLButtonElement>(null)
  const image = useRef<HTMLImageElement>(null)
  const { details } = product

  useEffect(() => {
    closeButton.current?.focus()
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <>
      <motion.div
        className="backdrop backdrop--glass"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      />
      <motion.div
        className="details"
        role="dialog"
        aria-modal="true"
        aria-label={product.name}
        data-lenis-prevent
        style={{ '--accent': product.accent } as React.CSSProperties}
        initial={{ opacity: 0, y: 60, scale: 0.96, filter: 'blur(12px)' }}
        animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
        exit={{ opacity: 0, y: 40, scale: 0.97, filter: 'blur(12px)' }}
        transition={{ type: 'spring', damping: 26, stiffness: 220 }}
      >
        <button ref={closeButton} className="details__close" onClick={onClose} aria-label="Zatvori">
          ✕
        </button>
        <div className="details__art">
          <img ref={image} src={product.image} alt={product.name} />
        </div>
        <div className="details__body">
          <p className="details__eyebrow">
            {mainCategory(product.categories)}
            {product.bestseller && <span>Najprodavanije</span>}
          </p>
          <h2>{product.name}</h2>
          <p className="details__meta">
            {product.size} ·{' '}
            <strong>
              {product.regularPrice && <s>{formatPrice(product.regularPrice)}</s>} {formatPrice(product.price)}
            </strong>
          </p>
          <button
            className="button button--sun"
            disabled={!product.inStock}
            onClick={() => onAdd(product, image.current!)}
          >
            {product.inStock ? 'Dodaj u korpu' : 'Trenutno nije dostupno'}
          </button>

          {details.headline && <p className="details__headline">{details.headline}</p>}
          {details.summary && <p className="details__summary">{details.summary}</p>}

          {details.sections.map((section, i) => (
            <section key={i} className="details__section">
              {section.title && (section.items.length || section.paragraphs.length) ? (
                <h3>{section.title}</h3>
              ) : section.title ? (
                <p className="details__note">{section.title}</p>
              ) : null}
              {section.paragraphs.map((text, k) => (
                <p key={k}>{text}</p>
              ))}
              {section.items.length > 0 && (
                <ul>
                  {section.items.map((text, k) => (
                    <li key={k}>{text}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          {details.nutrition && details.nutrition.rows.length > 0 && (
            <section className="details__section">
              <h3>{details.nutrition.title}</h3>
              <div className="details__table">
                <table>
                  {details.nutrition.columns.length > 0 && (
                    <thead>
                      <tr>
                        <th />
                        {details.nutrition.columns.map((column, k) => (
                          <th key={k}>{column}</th>
                        ))}
                      </tr>
                    </thead>
                  )}
                  <tbody>
                    {details.nutrition.rows.map((row, k) => (
                      <tr key={k}>
                        <th>{row.name}</th>
                        {row.values.map((value, j) => (
                          <td key={j}>{value}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {details.permalink && (
            <p className="details__source">
              Izvor podataka: <a href={details.permalink}>stranica proizvoda na postojećem sajtu</a>
              {details.sku && ` · šifra ${details.sku}`}
            </p>
          )}
        </div>
      </motion.div>
    </>
  )
}
