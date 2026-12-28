import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { PrismaClient } from '../node_modules/.kapsi-client/index.js'
import fs from 'node:fs'
const base = 'http://127.0.0.1:' + (process.env.PORT || 5188)
const emails = ['test-a-', 'test-b-'].map((prefix) => prefix + Date.now() + '@example.test')
const password = 'Kapsi-test-987'
const db = new PrismaClient({
  datasourceUrl:
    'postgresql://kapsi:' +
    fs.readFileSync('.local/password', 'utf8').trim() +
    '@127.0.0.1:55439/postgres',
})
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'msedge',
  headless: true,
})
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
page.setDefaultTimeout(4500)
page.on('pageerror', (e) => console.error(e))
const click = (label) => page.getByRole('button', { name: label, exact: true }).first().click()
const show = (text) => page.getByText(text, { exact: true }).first().waitFor()
const account = () => click('Личный кабинет')
const logout = async () => {
  await account()
  await click('Выйти')
  await page.locator('.hero').waitFor()
}
async function login(i, signup = true) {
  if (signup) {
    await click('Создать аккаунт')
    await page.locator('[name="name"]').fill('Kapsi Test')
  }
  await page.locator('[name="email"]').fill(emails[i])
  await page.locator('[name="password"]').fill(password)
  await page.locator('dialog .primary').click()
  await page.locator('dialog').waitFor({ state: 'hidden' })
}
try {
  await page.goto(base)
  await page.locator('.card').first().waitFor()
  assert.equal(await page.locator('.card').count(), 4)
  await click('Следующий слайд')
  await page.locator('.slide1').waitFor()
  await click('Добавить в корзину — iPhone 16')
  await login(0)
  await show('Товар в корзине')
  await click('В избранное — MacBook Air 13″')
  await click('Корзина, 1')
  await click('Увеличить')
  await show('799 980 ₸')
  await logout()
  await click('Войти')
  await login(1)
  await click('Корзина, 0')
  await show('В корзине пока пусто')
  await logout()
  await click('Войти')
  await login(0, false)
  await click('Избранное')
  await show('MacBook Air 13″')
  await click('Корзина, 2')
  await show('799 980 ₸')
  await click('Оформить заказ')
  await show('Заказ оформлен')
  await show('799 980 ₸')
  let url = page.url()
  await page.reload()
  await show('Заказ оформлен')
  await logout()
  await click('Войти')
  await login(1, false)
  await page.goto(url)
  await show('Чек не найден')
  // Фиксированный ответ для проверки интерфейса без расхода запросов OpenRouter.
  await page.route('**/api/recommend', (route) =>
    route.fulfill({
      json: {
        source: 'ai',
        budget: 130000,
        items: [
          {
            id: 'podspro2',
            sku: 'podspro2-5-0',
            name: 'AirPods Pro 2',
            price: 119990,
            image: 5,
            reason: 'Шумоподавление пригодится в дороге.',
          },
        ],
      },
    }),
  )
  await click('Помощник по бюджету')
  await click('Наушники до 130 000 ₸')
  await show('Шумоподавление пригодится в дороге.')
  await page.locator('.messages a').first().click()
  await show('AirPods Pro 2')
  await page.goto(base + '/product/16')
  await click('Розовый')
  await click('256 ГБ')
  await click('В корзину')
  await show('Товар в корзине')
  await click('Корзина, 1')
  await show('Розовый · 256 ГБ')
  const request = page.request
  let cart = (await (await request.get(base + '/api/me')).json()).cart
  assert.equal(cart.total, 449990)
  let items = cart.lines.map((l) => [l.sku, l.quantity, l.price])
  assert.equal(
    (await request.post(base + '/api/order', { data: { items: [[items[0][0], 1, 1]] } })).status(),
    409,
  )
  const send = () => request.post(base + '/api/order', { data: { items } })
  const responses = await Promise.all([send(), send()])
  assert.deepEqual(responses.map((r) => r.status()).sort(), [200, 409])

  // Пример покупки из README. Обе позиции должны перейти в чек без изменений.
  await page.goto(base)
  await click('Добавить в корзину — AirPods Pro 2')
  await page.getByRole('button', { name: 'Корзина, 1' }).waitFor()
  await click('Добавить в корзину — Apple Watch Series 10')
  await click('Корзина, 2')
  await page.locator('.line').filter({ hasText: 'AirPods Pro 2' }).getByLabel('Увеличить').click()
  await show('Итого · 3 шт.')
  await show('459 970 ₸')
  await click('Оформить заказ')
  await show('Заказ оформлен')
  await show('Итого · 3 шт.')
  await show('459 970 ₸')
  await account()
  await page.locator('.order').first().click()
  await show('459 970 ₸')
  await click('Корзина, 0')
  await show('В корзине пока пусто')
  console.log(
    'PASS: accounts, isolation, favorites, cart, totals, receipt, reload, budget, variants, stale and duplicate checkout',
  )
} catch (e) {
  console.error(
    e.message,
    await page
      .locator('body')
      .innerText()
      .then((s) => s.slice(0, 600)),
  )
  process.exitCode = 1
} finally {
  await browser.close()
  const where = { email: { in: emails }, name: 'Kapsi Test' }
  await db.$transaction([
    db.order.deleteMany({ where: { user: where } }),
    db.user.deleteMany({ where }),
  ])
  await db.$disconnect()
}
