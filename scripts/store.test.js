import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { products, variants } from '../server/catalog.js'
import { recommend } from '../client/src/budget.js'

test('Catalog has unique IDs, valid images and positive prices', () => {
  assert.equal(new Set(products.map((p) => p.id)).size, products.length)
  assert.equal(variants.size, products.flatMap((p) => p.options).length)
  for (const p of products) {
    assert.equal(p.price, Math.min(...p.options.map((o) => o.price)))
    for (const option of p.options) {
      assert.ok(existsSync('client/public/images/' + option.image + '.webp'))
      assert.ok(Number.isSafeInteger(option.price) && option.price > 0)
    }
  }
})

test('Each finish has its own photo and works for all memory options', () => {
  const single = new Set([
    'podspro2',
    'mini',
    'studio',
    'macpro',
    'display',
    'pods4',
    'pods4anc',
    'pods5',
    'podspro3',
    'vision',
    'tv',
    'tag',
    'pencilpro',
    'pencil',
    'power',
    'magsafe',
    'thunder',
  ])
  for (const item of products) {
    const colors = new Set(item.options.map((o) => o.color))
    const sizes = new Set(item.options.map((o) => o.size))
    assert.equal(colors.size === 1, single.has(item.id), item.name)
    if (colors.size > 1) assert.ok(!colors.has(''), item.name)
    assert.equal(new Set(item.options.map((o) => o.image)).size, colors.size)
    for (const size of sizes) {
      const options = item.options.filter((o) => o.size === size)
      assert.deepEqual(new Set(options.map((o) => o.color)), colors, item.name)
      assert.equal(new Set(options.map((o) => o.price)).size, 1)
      for (const o of options) assert.equal(variants.get(o.sku).color, o.color)
    }
  }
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
  assert.equal(recommend(products, 'зарядка для iPhone до 30 000').items[0].category, 'Аксессуары')
  assert.ok(recommend(products, 'хочу телефон').message)
})
