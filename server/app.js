import express from 'express'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { secret } from './db.js'
import { products, bySku, calculateCart } from './catalog.js'
import { suggest } from './ai.js'

const cookie = { httpOnly: true, sameSite: 'strict', secure: process.env.SECURE_COOKIE === 'true' }

function reject(message, status = 400) {
  throw Object.assign(new Error(message), { status })
}

async function getCart(db, userId) {
  const rows = await db.cartItem.findMany({ where: { userId }, orderBy: { sku: 'asc' } })
  // Показываем только товары текущего каталога.
  return calculateCart(rows.filter((row) => bySku.has(row.sku)))
}

export function createApp(db) {
  const app = express()
  const api = express.Router()
  app.use('/api', api)
  api.use(express.json({ limit: '32kb' }))
  api.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    if (
      req.method === 'POST' &&
      (!req.is('application/json') || !req.body || req.get('sec-fetch-site') === 'cross-site')
    ) {
      reject('Некорректный запрос')
    }
    next()
  })

  api.get('/products', (req, res) => res.json(products))

  api.post(['/advice', '/recommend'], async (req, res) => {
    const { query, budget } = req.body
    const text = Number.isSafeInteger(budget) && budget > 0 ? String(budget) + ' ₸' : query
    if (typeof text !== 'string' || !text.trim() || text.length > 400) {
      reject('Опишите покупку в пределах 400 символов')
    }
    res.json(await suggest(products, text.trim()))
  })

  // После входа или регистрации браузер запоминает подписанный токен.
  api.post(['/register', '/login'], async (req, res) => {
    const email = String(req.body.email || '')
      .trim()
      .toLowerCase()
    const password = req.body.password
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) reject('Проверьте почту')
    if (typeof password !== 'string' || password.length < 6 || Buffer.byteLength(password) > 72) {
      reject('Пароль должен содержать от 6 символов и не более 72 байт')
    }

    let user
    if (req.path === '/register') {
      const name = String(req.body.name || '').trim()
      if (!name || name.length > 60 || name.toLowerCase() === 'root') reject('Выберите другое имя')
      // Учебные пароли хранятся открыто. Префикс отличает их от старых записей.
      user = await db.user.create({ data: { name, email, password: 'demo:' + password } })
    } else {
      user = await db.user.findUnique({ where: { email } })
      if (!user) reject('Неверная почта или пароль', 401)
      const valid = user.password.startsWith('demo:')
        ? user.password === 'demo:' + password
        : await bcrypt.compare(password, user.password)
      if (!valid) reject('Неверная почта или пароль', 401)
      if (user.blocked) reject('Аккаунт заблокирован', 403)
    }

    const token = jwt.sign({ id: user.id, version: user.sessionVersion }, secret, {
      expiresIn: '7d',
    })
    res.cookie('kapsi', token, { ...cookie, maxAge: 7 * 86400000 }).json({ ok: true })
  })

  api.post('/logout', (req, res) => res.clearCookie('kapsi', cookie).json({ ok: true }))

  // Владелец корзины определяется по токену. Клиент не выбирает userId.
  api.use(async (req, res, next) => {
    const token = req.headers.cookie?.match(/(?:^|; *)kapsi=([^;]+)/)?.[1]
    let session
    if (token) {
      try {
        session = jwt.verify(token, secret, { algorithms: ['HS256'] })
      } catch {
        res.clearCookie('kapsi', cookie)
      }
    }
    if (session) {
      const user = await db.user.findUnique({ where: { id: session.id } })
      if (user && !user.blocked && user.sessionVersion === session.version) {
        req.user = { id: user.id, name: user.name, email: user.email }
      }
    }
    if (!req.user && req.path !== '/me') reject('Войдите в аккаунт', 401)
    next()
  })

  api.get('/me', async (req, res) => {
    if (!req.user) return res.json({ user: null })
    const userId = req.user.id
    const [cart, orders] = await Promise.all([
      getCart(db, userId),
      db.order.findMany({ where: { userId }, orderBy: { id: 'desc' } }),
    ])
    res.json({ user: req.user, cart, orders })
  })

  // PostgreSQL выполняет изменения корзины одного покупателя по очереди.
  function changeCart(userId, action) {
    return db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`
      return action(tx)
    })
  }

  api.post('/cart', async (req, res) => {
    const userId = req.user.id
    const { sku, delta } = req.body
    if (!bySku.has(sku) || ![-1, 0, 1].includes(delta)) reject('Проверьте товар и количество')
    await changeCart(userId, async (tx) => {
      const where = { userId_sku: { userId, sku } }
      const row = await tx.cartItem.findUnique({ where })
      const quantity = (row?.quantity || 0) + delta
      if (quantity > 10) reject('Можно добавить до 10 штук одного товара')
      if (delta === 0 || quantity <= 0) await tx.cartItem.deleteMany({ where: { userId, sku } })
      else
        await tx.cartItem.upsert({ where, create: { userId, sku, quantity }, update: { quantity } })
    })
    res.json({ ok: true })
  })

  api.post('/order', async (req, res) => {
    const userId = req.user.id
    const order = await changeCart(userId, async (tx) => {
      const cart = await getCart(tx, userId)
      const items = cart.lines.map((line) => [line.sku, line.quantity, line.price])
      if (!items.length || JSON.stringify(items) !== JSON.stringify(req.body.items)) {
        reject('Корзина изменилась. Проверьте её ещё раз', 409)
      }
      if (cart.total > 2147483647) reject('Разделите заказ на несколько частей')
      // Сохраняем готовый чек и очищаем корзину в одной транзакции.
      const saved = await tx.order.create({ data: { userId, ...cart } })
      const purchased = cart.lines.map((line) => line.sku)
      await tx.cartItem.deleteMany({ where: { userId, sku: { in: purchased } } })
      return saved
    })
    res.json({ id: order.id })
  })

  api.use((req, res) => res.status(404).json({ error: 'Страница не найдена' }))
  api.use((error, req, res, next) => {
    if (error.code === 'P2002') return res.status(409).json({ error: 'Почта уже зарегистрирована' })
    if (error.type) return res.status(400).json({ error: 'Проверьте данные' })
    if (error.status) return res.status(error.status).json({ error: error.message })
    console.error(error)
    res.status(500).json({ error: 'Ошибка сервера' })
  })
  return app
}
