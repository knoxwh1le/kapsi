import data from './products.json' with { type: 'json' }

export const products = []
export const variants = new Map()

function capacity(gb) {
  if (gb === 0) return ''
  if (gb >= 1024) return gb / 1024 + ' ТБ'
  return gb + ' ГБ'
}

// Для каждой пары «цвет + память» создаём один вариант со своим кодом (SKU).
for (const { id, name, category, details, photos, prices } of data) {
  const options = []
  for (const [color, image] of Object.entries(photos)) {
    for (const [gb, price] of Object.entries(prices)) {
      const sku = id + '-' + image + '-' + gb
      const option = { sku, color, image, size: capacity(Number(gb)), price }
      options.push(option)
      variants.set(sku, { ...option, id, name })
    }
  }
  products.push({
    id,
    name,
    category,
    details,
    options,
    price: options[0].price,
    image: options[0].image,
  })
}

// В базе храним код и количество. Цена всегда берётся из каталога.
export function calculateCart(rows) {
  const cart = { lines: [], quantity: 0, total: 0 }
  for (const { sku, quantity } of rows) {
    const item = variants.get(sku)
    if (!item) throw new Error('Товар отсутствует в каталоге')
    const subtotal = item.price * quantity
    cart.lines.push({ ...item, quantity, subtotal })
    cart.quantity += quantity
    cart.total += subtotal
  }
  return cart
}
