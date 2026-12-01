// products.data.json i products.details.json su snimak javnih podataka prodavnice swedishnutra.me.
// Cijene, dostupnost i tekstove prije objave treba potvrditi s firmom.
import data from './products.data.json'
import detailData from './products.details.json'

export type Category = 'Kolageni' | 'Dodaci ishrani' | 'Kozmetika' | 'Djeca'

export type Section = { title: string; paragraphs: string[]; items: string[] }
export type Nutrition = { title: string; columns: string[]; rows: Array<{ name: string; values: string[] }> }
export type Details = {
  sku: string
  permalink: string
  summary: string
  headline: string
  sections: Section[]
  nutrition: Nutrition | null
  gallery: string[]
}

export type Product = {
  id: string
  name: string
  size: string
  price: number
  regularPrice?: number
  inStock: boolean
  categories: string[]
  image: string
  bestseller: boolean
  accent: string
  details: Details
}

const detailMap = new Map(
  (detailData as unknown as Array<Details & { id: string }>).map(({ id, ...rest }) => [id, rest]),
)

// Prodavnica ne vraća kategoriju "Kozmetika" za kreme i serum, pa se ovdje dodaje ručno.
const cosmetics = ['serum-retinol', 'krema-nocna-retinol', 'dnevna-krema-retinol']

// boja po proizvodu, prema boji etikete
const accents: Record<string, string> = {
  'ultra-multivitamin': '#2f8f4e',
  'kolagen-15-000-marine': '#b98a1c',
  'kolagen-joint-support': '#1657a8',
  'super-kids-multivitamin': '#e8780f',
  'kosa-koza-i-nokti': '#8a3f8f',
}

const categoryAccent: Record<Category, string> = {
  Kolageni: '#1f6fb2',
  'Dodaci ishrani': '#2a8a78',
  Kozmetika: '#6f9a52',
  Djeca: '#e8780f',
}

const empty: Details = { sku: '', permalink: '', summary: '', headline: '', sections: [], nutrition: null, gallery: [] }

export const products: Product[] = data
  .map((item) => {
    const categories = cosmetics.includes(item.id) ? [...item.categories, 'Kozmetika'] : item.categories
    return {
      ...item,
      categories,
      bestseller: categories.includes('Najprodavanije'),
      accent: accents[item.id] ?? categoryAccent[mainCategory(categories)],
      details: detailMap.get(item.id) ?? empty,
    }
  })
  // prvo najprodavaniji, a nedostupni na kraj
  .sort((a, b) => Number(b.inStock) - Number(a.inStock) || Number(b.bestseller) - Number(a.bestseller))

export const byId = (id: string) => {
  const product = products.find((p) => p.id === id)
  if (!product) throw new Error(`Nepoznat proizvod: ${id}`)
  return product
}

export function mainCategory(categories: string[]): Category {
  return (['Kozmetika', 'Djeca', 'Kolageni', 'Dodaci ishrani'] as const).find((c) => categories.includes(c)) ?? 'Dodaci ishrani'
}

export const formatPrice = (value: number) => `${value.toFixed(2).replace('.', ',')} €`

/** Prve rečenice kratkog opisa, za kraći prikaz. */
export function teaser(product: Product, limit = 150) {
  // rečenica se završava tačkom iza koje slijedi razmak i veliko slovo (ne "12.000 mg")
  // bez "lookbehind" izraza: stariji iPhone (iOS ispod 16.4) zbog njega ne prikaže cijeli sajt
  const sentences = product.details.summary.replace(/([.!?])\s+(?=[A-ZČĆŠĐŽ„"])/g, '$1\n').split('\n')
  let text = ''
  for (const sentence of sentences) {
    if (text && (text + ' ' + sentence).length > limit) break
    text = text ? `${text} ${sentence}` : sentence
  }
  return text.trim()
}

/** Tekst iz odjeljka "Način upotrebe". */
export function dosage(product: Product) {
  const section = product.details.sections.find((s) => /način upotrebe/i.test(s.title))
  return (section?.paragraphs[0] ?? section?.items[0] ?? '').trim()
}

const toMg = (amount: string) => {
  const match = /([\d.,\s]+)\s*(mg|g|μg|µg|mcg)/i.exec(amount)
  if (!match) return 0
  const value = Number(match[1].replace(/\s/g, '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.'))
  const unit = match[2].toLowerCase()
  return unit === 'g' ? value * 1000 : unit === 'mg' ? value : value / 1000
}

/** Sastojci s najvećom količinom u dnevnoj dozi. */
export function highlights(product: Product, count = 4) {
  return (product.details.nutrition?.rows ?? [])
    .map((row) => ({ name: row.name.replace(/\s*\(.*?\)\s*/g, ' ').trim(), amount: row.values[0] ?? '', mg: toMg(row.values[0] ?? '') }))
    .filter((row) => row.amount && row.mg > 0)
    .sort((a, b) => b.mg - a.mg)
    .slice(0, count)
}
