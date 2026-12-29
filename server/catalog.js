import data from './products.json' with { type: 'json' }

export const products = data
export const bySku = new Map(products.map((p) => [p.sku, p]))

// В базе храним код и количество. Цена всегда берётся из каталога.
export function calculateCart(rows) {
  const cart = { lines: [], quantity: 0, total: 0 }
  for (const { sku, quantity } of rows) {
    const item = bySku.get(sku)
    if (!item) throw new Error('Товар отсутствует в каталоге')
    const subtotal = item.price * quantity
    cart.lines.push({ ...item, quantity, subtotal })
    cart.quantity += quantity
    cart.total += subtotal
  }
  return cart
}
