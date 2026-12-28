import { test } from 'node:test'
import assert from 'node:assert/strict'
import { suggest } from '../server/ai.js'
import { products } from '../server/catalog.js'
import { readBudget } from '../server/budget.js'

const settings = { key: 'test-key', model: 'openrouter/free' }
const query = 'Хочу айфон с 256 ГБ для видео, до 450 тыс'

function response(items) {
  return Response.json({ choices: [{ message: { content: JSON.stringify({ items }) } }] })
}

test('ИИ видит только доступные варианты, а цены и ссылки определяет магазин', async () => {
  let sent
  const result = await suggest(products, query, settings, async (url, options) => {
    sent = { url, headers: options.headers, body: JSON.parse(options.body) }
    return response([
      { sku: 'fake', reason: 'Нет в каталоге' },
      { sku: '16-32-512', reason: 'Превышает бюджет' },
      { sku: '16-32-256', reason: 'Больше места для видео.', price: 1, id: 'fake' },
      { sku: '16-32-128', reason: 'Та же модель' },
    ])
  })
  assert.equal(sent.url, 'https://openrouter.ai/api/v1/chat/completions')
  assert.equal(sent.headers.Authorization, 'Bearer test-key')
  assert.equal(sent.body.model, settings.model)
  assert.equal(sent.body.reasoning.enabled, false)
  assert.equal(sent.body.max_tokens, 4096)
  assert.equal(sent.body.response_format.type, 'json_schema')
  const data = JSON.parse(sent.body.messages[1].content)
  assert.deepEqual(Object.keys(data), ['query', 'budget', 'catalog'])
  assert.equal(data.query, query)
  assert.equal(data.budget, 450000)
  assert.ok(data.catalog.flatMap((p) => p.sizes).every((o) => o.price <= data.budget))
  assert.equal(result.source, 'ai')
  assert.equal(result.items.length, 1)
  assert.equal(result.items[0].id, '16')
  assert.equal(result.items[0].price, 449990)
  assert.equal(result.items[0].size, '256 ГБ')
  assert.equal(result.items[0].reason, 'Больше места для видео.')
})

test('Без ключа, подходящей цены или суммы запрос к провайдеру не отправляется', async () => {
  let called = false
  const request = () => {
    called = true
  }
  assert.equal((await suggest(products, query, {}, request)).source, 'local')
  for (const input of ['Хочу iPhone 16 на 256 ГБ', 'До 100 ₸', 'До 1 ТБ']) {
    const result = await suggest(products, input, settings, request)
    assert.deepEqual(result.items, [])
  }
  assert.equal(called, false)
  assert.equal(readBudget('До 1 200 000 ₸, память 1024 ГБ'), 1200000)
  assert.equal(readBudget('iPhone 16, 450 000 ₸ для видео 4К'), 450000)
  assert.equal(readBudget('Айфон до 350к, модель 2025 года'), 350000)
})

test('Недоступность OpenRouter или неверный ответ явно включают резервный режим', async () => {
  const requests = [
    async () => new Response('test-key', { status: 401 }),
    async () => new Response('', { status: 429 }),
    async () => Response.json({ choices: [{ finish_reason: 'length', message: {} }] }),
    async () => {
      throw new Error('test-key')
    },
    async () => Response.json({ choices: [{ message: { content: '{' } }] }),
    async () => response([{ sku: 'missing', reason: 'Не существует' }]),
  ]
  for (const request of requests) {
    const result = await suggest(products, 'Наушники до 130 000 ₸', settings, request)
    assert.equal(result.source, 'local')
    assert.ok(result.note)
    assert.ok(!JSON.stringify(result).includes(settings.key))
    assert.equal(result.items[0].name, 'AirPods Pro 2')
  }
})
