// Uses a fresh, isolated PostgreSQL schema. Never grants roles in the store's schema.
import fs from 'node:fs'
import { randomBytes } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import express from 'express'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { PrismaClient } from '../node_modules/.kapsi-client/index.js'
import { createApp } from '../server/app.js'

const schema = 'kapsi_test_' + randomBytes(8).toString('hex')
const local =
  'postgresql://kapsi:' +
  fs.readFileSync('.local/password', 'utf8').trim() +
  '@127.0.0.1:55439/postgres'
const url = local + '?schema=' + schema
const db = new PrismaClient({ datasourceUrl: url })
const password = randomBytes(16).toString('hex')
let server, browser
try {
  execFileSync(
    process.execPath,
    ['node_modules/prisma/build/index.js', 'db', 'push', '--skip-generate'],
    { env: { ...process.env, DATABASE_URL: url } },
  )
  const app = await createApp(db)
  app.use(express.static('dist'))
  app.get('/{*splat}', (req, res) => res.sendFile('index.html', { root: 'dist' }))
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve)
  })
  const base = 'http://127.0.0.1:' + server.address().port
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
  const root = await browser.newPage({ viewport: { width: 1366, height: 900 } }),
    client = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const errors = []
  for (let p of [root, client]) {
    p.setDefaultTimeout(8500)
    p.on('pageerror', (e) => errors.push(e.message))
  }
  const post = (p, path, data = {}) => p.request.post(base + '/api/' + path, { data })
  const get = (p, path) => p.request.get(base + '/api/' + path)
  const button = (p, name) => p.getByRole('button', { name, exact: true }).first()
  const create = async (p, n) =>
    (
      await (
        await post(p, 'register', { name: n, email: n + '@example.test', password, isRoot: true })
      ).json()
    ).user
  const admin = await create(root, 'manager')
  assert.equal(admin.isRoot, false)
  await db.user.update({ where: { id: admin.id }, data: { name: 'root', isRoot: true } })
  const buyer = await create(client, 'Buyer')
  assert.equal((await get(client, 'admin/users')).status(), 403)
  assert.equal((await post(client, 'admin/products')).status(), 403)
  assert.equal((await post(root, 'admin/block', { id: admin.id, blocked: true })).status(), 403)
  assert.equal((await get(root, 'admin/users')).status(), 200)
  assert.doesNotMatch(await (await get(root, 'admin/users')).text(), /password|sessionVersion/)
  await root.goto(base + '/admin')
  await button(root, 'Добавить товар').click()
  await root.locator('[name="name"]').fill('Test Watch')
  await root.locator('[name="category"]').selectOption('Apple Watch')
  await root.locator('[name="price"]').fill('120000')
  await root.getByLabel('Параметр 1').fill('Размер корпуса')
  await root.getByLabel('Значение 1').fill('42 мм')
  await root.locator('input[type=file]').setInputFiles('client/public/images/92.webp')
  await button(root, 'Добавить варианты цвета').click()
  await root.getByLabel('Название цвета 1').fill('Чёрный')
  await root.getByLabel('Название цвета 2').fill('Серебристый')
  await root.getByLabel('Фото цвета 2').setInputFiles('client/public/images/228.webp')
  await button(root, 'Добавить в каталог').click()
  await root.getByText(/Открыть товар/).waitFor()
  const item = await db.product.findFirstOrThrow()
  const product = '/product/' + item.id
  await client.goto(base + product)
  await client.getByText('42 мм', { exact: true }).waitFor()
  await client.locator('.detailpic img').evaluate((img) => img.decode())
  await button(client, 'Серебристый').click()
  await client.reload()
  await client.locator('.detailpic img').evaluate((img) => img.decode())
  assert.equal(await button(client, 'Серебристый').getAttribute('aria-pressed'), 'true')
  assert.match(await client.locator('.detailpic img').getAttribute('src'), /-1$/)
  await button(client, 'Оценка 5').click()
  await client.getByLabel('Текст отзыва').fill('Удобный ремешок')
  await button(client, 'Опубликовать').click()
  await client.locator('.review').waitFor()
  await button(client, 'Оценка 4').click()
  await button(client, 'Сохранить отзыв').click()
  await client.getByLabel('4 из 5').waitFor()
  assert.equal(await db.review.count(), 1)
  assert.equal((await post(client, 'reviews/' + item.id, { rating: 8, body: '-' })).status(), 400)
  await button(client, 'В корзину').click()
  await button(client, 'Корзина, 1').click()
  await client.getByText('Серебристый', { exact: true }).waitFor()
  await button(client, 'Оформить заказ').click()
  await client.getByText('Заказ оформлен').waitFor()
  await client.getByText('Серебристый', { exact: true }).waitFor()
  await root.locator('.alert-link.unread').waitFor({ timeout: 12000 })
  await root.locator('.alert-link').click()
  await root.locator('.admin-order summary').click()
  await root.locator('.order-row').filter({ hasText: 'Test Watch' }).waitFor()
  await button(root, 'Заказ прочитан').click()
  await root.locator('.alert-link:not(.unread)').waitFor()
  await client.goto(base + '/')
  const card = client.locator('.card').first()
  for (const color of ['Белый', 'Бирюзовый']) {
    await card.getByRole('button', { name: color, exact: true }).click()
    await card.locator('.add').click()
    await card.locator('.added').waitFor()
  }
  await button(client, 'Корзина, 2').click()
  await client.getByText('Белый · 128 ГБ', { exact: true }).waitFor()
  await client.getByText('Бирюзовый · 128 ГБ', { exact: true }).waitFor()
  await client.locator('.line').filter({ hasText: 'Белый' }).locator('a').click()
  assert.equal(await button(client, 'Белый').getAttribute('aria-pressed'), 'true')
  await button(client, '256 ГБ').click()
  await button(client, 'Розовый').click()
  await client.reload()
  assert.equal(await button(client, '256 ГБ').getAttribute('aria-pressed'), 'true')
  assert.equal(await button(client, 'Розовый').getAttribute('aria-pressed'), 'true')
  await button(root, 'Пользователи').click()
  root.on('dialog', (d) => d.accept())
  await button(root, 'Заблокировать').click()
  await button(root, 'Разблокировать').waitFor()
  assert.equal((await post(client, 'cart', { sku: 'upload-' + item.id, delta: 1 })).status(), 401)
  const credentials = { email: buyer.email, password }
  assert.equal((await post(client, 'login', credentials)).status(), 403)
  await button(root, 'Разблокировать').click()
  await button(root, 'Заблокировать').waitFor()
  assert.equal((await post(client, 'login', credentials)).status(), 200)
  await root.goto(base + product)
  await button(root, 'Удалить отзыв').click()
  await root.getByText(/Пока нет отзывов/).waitFor()
  assert.equal(await db.review.count(), 0)
  assert.deepEqual(errors, [])
  console.log(
    'PASS: permissions, upload, specs, reviews, cart, notifications, orders, blocking, moderation',
  )
} finally {
  await browser?.close()
  server?.close()
  // The only identifier here is freshly generated above. No user input or existing schema.
  if (/^kapsi_test_[0-9a-f]{16}$/.test(schema))
    await db.$executeRawUnsafe('DROP SCHEMA IF EXISTS "' + schema + '" CASCADE')
  await db.$disconnect()
}
