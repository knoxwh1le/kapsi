import express from 'express'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcrypt'
import { products, variants } from './catalog.js'
import { secret } from './db.js'
import { management, registerProducts, publicCatalog, reviews } from './management.js'

const profile = { id: true, email: true, name: true, isRoot: true }
const reject = (message, status = 400) => {
  throw Object.assign(new Error(message), { status })
}
const text = (v) => (typeof v === 'string' ? v.trim() : '')
const cookie = {
  httpOnly: true,
  sameSite: 'strict',
  path: '/',
  secure: process.env.SECURE_COOKIE === 'true',
}

async function cart(db, userId) {
  const rows = await db.cartItem.findMany({ where: { userId }, orderBy: { sku: 'asc' } })
  const lines = rows.map(({ sku, quantity }) => {
    const item = variants.get(sku)
    if (!item) reject('Товар больше не доступен', 409)
    return { ...item, quantity, subtotal: item.price * quantity }
  })
  return {
    lines,
    total: lines.reduce((a, b) => a + b.subtotal, 0),
    quantity: lines.reduce((a, b) => a + b.quantity, 0),
  }
}

export async function createApp(db) {
  await registerProducts(db)
  const app = express()
  app.disable('x-powered-by')
  const api = express.Router()
  app.use('/api', api)
  api.use('/admin/products', express.json({ limit: '1500kb' }))
  api.use(express.json({ limit: '8kb' }))
  api.use(async (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    if (
      req.method !== 'GET' &&
      (!req.is('application/json') || !req.body || req.get('sec-fetch-site') === 'cross-site')
    )
      reject('Некорректный запрос', 400)
    const token = req.headers.cookie?.match(/(?:^|; *)kapsi=([^;]+)/)?.[1]
    if (
      ['/cart', '/me', '/login', '/favorite', '/order'].includes(req.path) ||
      req.path.startsWith('/reviews/')
    )
      await registerProducts(db)
    let payload
    if (token) {
      try {
        payload = jwt.verify(token, secret, { algorithms: ['HS256'] })
      } catch {}
    }
    if (payload?.id) {
      const account = await db.user.findUnique({
        where: { id: payload.id },
        select: { ...profile, blocked: true, sessionVersion: true },
      })
      if (account && !account.blocked && account.sessionVersion === (payload.version ?? 0)) {
        const { sessionVersion, blocked, ...user } = account
        req.user = user
      } else res.clearCookie('kapsi', cookie)
    }
    next()
  })
  async function state(res, user) {
    if (!user) return res.json({ user: null })
    const [basket, favorites, orders] = await Promise.all([
      cart(db, user.id),
      db.favorite.findMany({ where: { userId: user.id } }),
      db.order.findMany({ where: { userId: user.id }, orderBy: { id: 'desc' } }),
    ])
    return res.json({ user, cart: basket, favorites: favorites.map((x) => x.product), orders })
  }
  publicCatalog(api, db, reject)
  api.get('/session', (req, res) =>
    res.json({ id: req.user?.id ?? null, isRoot: req.user?.isRoot ?? false }),
  )
  api.get('/me', (req, res) => state(res, req.user))
  api.post('/logout', (req, res) => res.clearCookie('kapsi', cookie).json({ user: null }))
  api.post(['/register', '/login'], async (req, res) => {
    const email = text(req.body.email).toLowerCase(),
      name = text(req.body.name),
      password = req.body.password
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254)
      reject('Проверьте адрес почты')
    if (typeof password !== 'string' || password.length < 6 || Buffer.byteLength(password) > 72)
      reject('Пароль должен содержать от 6 символов и не более 72 байт')
    let user,
      version = 0
    if (req.path === '/register') {
      if (!name || name.length > 60) reject('Введите имя до 60 символов')
      if (name.toLowerCase() === 'root') reject('Это имя зарезервировано')
      user = await db.user.create({
        data: { name, email, password: await bcrypt.hash(password, 11) },
        select: profile,
      })
    } else {
      const account = await db.user.findUnique({ where: { email } })
      if (!account || !(await bcrypt.compare(password, account.password)))
        reject('Почта или пароль не совпадают', 401)
      if (account.blocked) reject('Аккаунт заблокирован администратором', 403)
      version = account.sessionVersion
      user = { id: account.id, name: account.name, email, isRoot: account.isRoot }
    }
    res.cookie('kapsi', jwt.sign({ id: user.id, version }, secret, { expiresIn: '7d' }), {
      ...cookie,
      maxAge: 604800000,
    })
    return state(res, user)
  })
  api.use((req, res, next) => {
    if (!req.user) reject('Войдите в аккаунт', 401)
    next()
  })
  // Serialize writes for the same account, including checkout from two tabs.
  const locked = (id, fn) =>
    db.$transaction(async (tx) => {
      const [owner] = await tx.$queryRaw`SELECT blocked FROM "User" WHERE id = ${id} FOR UPDATE`
      if (!owner || owner.blocked) reject('Нет доступа', 403)
      return fn(tx)
    })
  reviews(api, db, reject)
  management(api, db, reject)
  api.post('/cart', async (req, res) => {
    const userId = req.user.id
    const { sku, delta } = req.body
    if (!variants.has(sku) || ![1, -1, 0].includes(delta)) reject('Проверьте товар и количество')
    const result = await locked(userId, async (tx) => {
      const where = { userId_sku: { userId, sku } }
      const row = await tx.cartItem.findUnique({ where })
      const quantity = delta ? (row?.quantity || 0) + delta : 0
      if (quantity > 10) reject('Можно добавить до 10 штук одного варианта')
      if (quantity <= 0) await tx.cartItem.deleteMany({ where: { userId, sku } })
      else
        await tx.cartItem.upsert({ where, create: { userId, sku, quantity }, update: { quantity } })
      return cart(tx, userId)
    })
    res.json({ cart: result })
  })
  api.post('/favorite', async (req, res) => {
    const userId = req.user.id,
      { product, active } = req.body
    if (typeof active !== 'boolean' || !products.some((p) => p.id === product))
      reject('Проверьте товар')
    if (active)
      await db.favorite.upsert({
        where: { userId_product: { userId, product } },
        create: { userId, product },
        update: {},
      })
    else await db.favorite.deleteMany({ where: { userId, product } })
    res.json({
      favorites: (await db.favorite.findMany({ where: { userId } })).map((x) => x.product),
    })
  })
  api.post('/order', async (req, res) => {
    const userId = req.user.id
    const order = await locked(userId, async (tx) => {
      const current = await cart(tx, userId)
      if (!current.quantity) reject('Корзина пуста', 409)
      const signature = current.lines.map((l) => [l.sku, l.quantity, l.price])
      if (JSON.stringify(signature) !== JSON.stringify(req.body.items))
        reject('Корзина изменилась. Обновите страницу и проверьте заказ', 409)
      if (current.total > 2147483647) reject('Разделите заказ на несколько частей')
      const saved = await tx.order.create({ data: { userId, ...current, seen: false } })
      await tx.cartItem.deleteMany({ where: { userId } })
      return saved
    })
    res.json(order)
  })
  api.use((req, res) => res.status(404).json({ error: 'Страница не найдена' }))
  api.use((err, req, res, next) => {
    if (err.code === 'P2002')
      return res.status(409).json({ error: 'Этот адрес уже зарегистрирован' })
    if (!err.status) console.error(err)
    res.status(err.status || 500).json({
      error: err.type
        ? 'Проверьте запрос'
        : err.status
          ? err.message
          : 'Ошибка сервера. Попробуйте ещё раз',
    })
  })
  return app
}
