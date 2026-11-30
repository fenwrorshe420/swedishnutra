import { useRef, useState, type PointerEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { formatPrice, products, type Category, type Product } from '../products'
import VitaminSky from './VitaminSky'

type AddHandler = (product: Product, source: Element) => void
type DetailsHandler = (product: Product) => void
type Filter = Category | 'Sve'

const PAGE = 8
const filters: Filter[] = ['Sve', 'Kolageni', 'Dodaci ishrani', 'Kozmetika', 'Djeca']

function Card({ product, onAdd, onDetails }: { product: Product; onAdd: AddHandler; onDetails: DetailsHandler }) {
  const image = useRef<HTMLImageElement>(null)

  const tilt = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return
    const card = event.currentTarget
    const box = card.getBoundingClientRect()
    const px = (event.clientX - box.left) / box.width
    const py = (event.clientY - box.top) / box.height
    card.style.setProperty('--rx', `${(0.5 - py) * 10}deg`)
    card.style.setProperty('--ry', `${(px - 0.5) * 12}deg`)
    card.style.setProperty('--mx', `${px * 100}%`)
    card.style.setProperty('--my', `${py * 100}%`)
  }

  const reset = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.style.setProperty('--rx', '0deg')
    event.currentTarget.style.setProperty('--ry', '0deg')
  }

  const tag = !product.inStock
    ? 'Nedostupno'
    : product.regularPrice
      ? 'Akcija'
      : product.bestseller
        ? 'Najprodavanije'
        : null

  return (
    <div
      className="card"
      style={{ '--accent': product.accent } as React.CSSProperties}
      onPointerMove={tilt}
      onPointerLeave={reset}
    >
      <div className="card__art" onClick={() => onDetails(product)}>
        {tag && <span className="card__tag">{tag}</span>}
        <img ref={image} src={product.image} alt={product.name} loading="lazy" />
      </div>
      <div className="card__body">
        <h3>
          <button className="card__open" onClick={() => onDetails(product)}>
            {product.name}
          </button>
        </h3>
        <p>{product.size}</p>
        <div className="card__row">
          <strong>
            {product.regularPrice && <s>{formatPrice(product.regularPrice)}</s>}
            {formatPrice(product.price)}
          </strong>
          <button
            className="button button--dark"
            disabled={!product.inStock}
            onClick={() => onAdd(product, image.current!)}
          >
            {product.inStock ? 'Dodaj u korpu' : 'Nema na stanju'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Shop({ onAdd, onDetails }: { onAdd: AddHandler; onDetails: DetailsHandler }) {
  const [filter, setFilter] = useState<Filter>('Sve')
  const [limit, setLimit] = useState(PAGE)
  const matching = products.filter((p) => filter === 'Sve' || p.categories.includes(filter))
  const visible = matching.slice(0, limit)

  return (
    <section className="shop section" id="shop">
      <VitaminSky />
      <p className="eyebrow">Prodavnica</p>
      <h2 className="section__title">
        Izaberi svog <em>saveznika</em>
      </h2>
      <div className="filters" role="group" aria-label="Kategorije">
        {filters.map((item) => (
          <button
            key={item}
            aria-pressed={filter === item}
            onClick={() => {
              setFilter(item)
              setLimit(PAGE)
            }}
          >
            {filter === item && <motion.span layoutId="filter-pill" className="filters__pill" />}
            <span>{item}</span>
          </button>
        ))}
      </div>
      <motion.div layout className="grid">
        <AnimatePresence mode="popLayout">
          {visible.map((product, i) => (
            <motion.div
              layout
              key={product.id}
              initial={{ opacity: 0, y: 60 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              exit={{ opacity: 0, scale: 0.85 }}
              transition={{ duration: 0.6, delay: (i % 4) * 0.08, ease: [0.22, 1, 0.36, 1] }}
            >
              <Card product={product} onAdd={onAdd} onDetails={onDetails} />
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
      {matching.length > visible.length && (
        <button className="button button--dark shop__more" onClick={() => setLimit(matching.length)}>
          Prikaži sve ({matching.length})
        </button>
      )}
    </section>
  )
}
