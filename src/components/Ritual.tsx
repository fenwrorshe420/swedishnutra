import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { byId, formatPrice, type Product } from '../products'

const options = [
  { label: 'Zglobovi i pokret', product: byId('kolagen-joint-support') },
  { label: 'Kosa, koža i nokti', product: byId('kosa-koza-i-nokti') },
  { label: 'Multivitamin za svaki dan', product: byId('ultra-multivitamin') },
  { label: 'Nešto za djecu', product: byId('super-kids-multivitamin') },
]

export default function Ritual({ onAdd }: { onAdd: (product: Product, source: Element) => void }) {
  const [result, setResult] = useState<Product | null>(null)

  return (
    <section className="ritual section" id="ritual">
      <p className="eyebrow">Pronađi svoj ritual</p>
      <AnimatePresence mode="wait">
        {!result ? (
          <motion.div
            key="question"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -30 }}
          >
            <h2 className="section__title">Šta te najviše zanima?</h2>
            <div className="ritual__options">
              {options.map((option) => (
                <motion.button
                  key={option.label}
                  whileHover={{ y: -6 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setResult(option.product)}
                >
                  <img src={option.product.image} alt="" loading="lazy" />
                  {option.label}
                </motion.button>
              ))}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="result"
            className="ritual__result"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
          >
            <img className="ritual__bottle" src={result.image} alt={result.name} />
            <div>
              <h2 className="section__title">{result.name}</h2>
              <p>{result.size}</p>
              <div className="ritual__actions">
                <button
                  className="button button--sun"
                  disabled={!result.inStock}
                  onClick={(event) => onAdd(result, event.currentTarget)}
                >
                  {result.inStock ? `Dodaj za ${formatPrice(result.price)}` : 'Nema na stanju'}
                </button>
                <button className="button button--ghost" onClick={() => setResult(null)}>
                  Kreni ispočetka
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
