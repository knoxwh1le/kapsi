import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { products, bySku, calculateCart } from '../server/catalog.js'
import { recommend } from '../server/budget.js'

test('Четыре товара, у каждого одно фото и одна цена', () => {
  assert.equal(products.length, 4)
  assert.equal(bySku.size, 4)
  for (const p of products) {
    assert.ok(existsSync('client/public/images/' + p.image + '.webp'))
    assert.ok(p.price > 0)
    assert.equal(p.options, undefined)
    assert.equal(bySku.get(p.sku), p)
  }
  assert.throws(() => calculateCart([{ sku: '16-26-256', quantity: 1 }]))
})

test('Recommendations respect category and price', () => {
  for (const [input, budget, category] of [
    ['айфон за 500 тыс', 500000, 'iPhone'],
    ['наушники до 130 000 ₸', 130000, 'AirPods'],
    ['iPhone 16 до 400к', 400000, 'iPhone'],
    ['макбук 1,2 млн', 1200000, 'Mac'],
  ]) {
    const result = recommend(products, input)
    assert.equal(result.budget, budget)
    assert.ok(result.items.length > 0)
    for (const p of result.items) assert.ok(p.price <= budget && p.category === category)
  }
  assert.deepEqual(recommend(products, 'до 50 ₸').items, [])
  assert.deepEqual(recommend(products, 'ноутбук до 350 тысяч').items, [])
  assert.deepEqual(recommend(products, 'зарядка для iPhone до 30 000').items, [])
  assert.ok(recommend(products, 'хочу телефон').message)
})

test('Корзина суммирует количество и цены всех позиций', () => {
  const rows = [
    { sku: 'podspro2-5-0', quantity: 2 },
    { sku: 's10-92-0', quantity: 1 },
  ]
  const cart = calculateCart(rows)
  assert.equal(cart.quantity, 3)
  assert.equal(cart.lines[0].subtotal, 239980)
  assert.equal(cart.total, 459970)
  assert.deepEqual(calculateCart([]), { lines: [], total: 0, quantity: 0 })
})

test('Подбор различает ноутбуки, аксессуары и сами устройства', () => {
  assert.ok(
    recommend(products, 'макбук до 900 000').items.every((p) => p.name.startsWith('MacBook')),
  )
  assert.deepEqual(recommend(products, 'чехол для айфона до 100 000').items, [])
  assert.ok(recommend(products, 'до 1 000 000 ₸').items.length <= 3)
})
