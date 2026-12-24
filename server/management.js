import sharp from 'sharp'
import { products, variants } from './catalog.js'

const productFields = {
  id: true,
  name: true,
  category: true,
  price: true,
  specs: true,
  finishes: { select: { position: true, color: true, swatch: true }, orderBy: { position: 'asc' } },
}
const identity = { id: true, name: true, email: true }
const author = { select: { id: true, name: true, isRoot: true } }
const categories = new Set(products.map((p) => p.category))
const known = (id) => products.some((p) => p.id === id)
const trim = (value) => (typeof value === 'string' ? value.trim() : '')
const summary = (db) =>
  db.review.groupBy({ by: ['product'], _avg: { rating: true }, _count: { _all: true } })

function addProduct({ finishes, ...row }) {
  const image = 'upload-' + row.id
  const item = { ...row, image, details: row.specs.map(([k, v]) => k + ': ' + v).join(' · ') }
  const choices = finishes.length ? finishes : [{ position: 0, color: '' }]
  const options = choices.map(({ position, color, swatch }) => {
    const sku = position ? image + '-' + position : image
    const option = { image: sku, sku, price: row.price, size: '', color, swatch }
    variants.set(sku, { ...option, name: item.name, id: item.id })
    return option
  })
  const product = { ...item, options }
  if (!known(row.id)) products.push(product)
  return product
}
export async function registerProducts(db) {
  const rows = await db.product.findMany({ select: productFields, orderBy: { createdAt: 'asc' } })
  for (const row of rows) if (!known(row.id)) addProduct(row)
}
export function publicCatalog(api, db, reject) {
  api.get('/products', async (req, res) => {
    await registerProducts(db)
    const stats = new Map(
      (await summary(db)).map((r) => [r.product, { score: r._avg.rating, count: r._count._all }]),
    )
    res.json(products.map((p) => ({ ...p, ...stats.get(p.id) })))
  })
  api.get('/images/:id', async (req, res) => {
    const match = /^([a-z0-9]+)(?:-([1-7]))?$/.exec(req.params.id)
    if (!match) reject('Фото не найдено', 404)
    const [, id, index] = match
    const row = index
      ? await db.productFinish.findUnique({
          where: { productId_position: { productId: id, position: Number(index) } },
          select: { image: true },
        })
      : await db.product.findUnique({ where: { id }, select: { image: true } })
    if (!row?.image) reject('Фото не найдено', 404)
    res
      .set({
        'Content-Type': 'image/webp',
        'Cache-Control': 'public, max-age=86400',
        'X-Content-Type-Options': 'nosniff',
      })
      .send(Buffer.from(row.image))
  })
  api.get('/reviews/:product', async (req, res) => {
    const { product } = req.params
    if (!known(product)) reject('Товар не найден', 404)
    res.json(
      await db.review.findMany({
        where: { product },
        orderBy: { updatedAt: 'desc' },
        include: { author },
      }),
    )
  })
}
export function reviews(api, db, reject) {
  api.post('/reviews/:product', async (req, res) => {
    const { product } = req.params,
      userId = req.user.id
    if (!known(product)) reject('Товар не найден', 404)
    const rating = req.body.rating,
      body = trim(req.body.body)
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 || !body || body.length > 1500)
      reject('Поставьте от 1 до 5 звёзд и напишите отзыв до 1500 символов')
    const saved = await db.review.upsert({
      where: { product_userId: { product, userId } },
      update: { rating, body },
      create: { rating, body, product, userId },
      include: { author },
    })
    res.json(saved)
  })
  api.post('/reviews/:product/remove', async (req, res) => {
    const { id } = req.body
    if (!Number.isSafeInteger(id)) reject('Проверьте номер отзыва')
    const where = { id, product: req.params.product }
    if (!req.user.isRoot) where.userId = req.user.id
    const { count } = await db.review.deleteMany({ where })
    if (!count) reject('Нельзя удалить этот отзыв', 403)
    res.json({ id })
  })
}
export function management(api, db, reject) {
  api.use('/admin', (req, res, next) => {
    if (!req.user.isRoot) reject('Доступ только для главного администратора', 403)
    next()
  })
  api.get('/admin/alerts', async (req, res) => {
    const where = { seen: false }
    const [count, last] = await db.$transaction([
      db.order.count({ where }),
      db.order.findFirst({ where, orderBy: { id: 'desc' }, select: { id: true, total: true } }),
    ])
    res.json({ count, last })
  })
  api.get('/admin/orders', async (req, res) => {
    res.json(
      await db.order.findMany({ include: { user: { select: identity } }, orderBy: { id: 'desc' } }),
    )
  })
  api.post('/admin/seen', async (req, res) => {
    const ids = req.body.ids
    if (!Array.isArray(ids) || !ids.every(Number.isSafeInteger)) reject('Проверьте номера заказов')
    res.json(
      await db.order.updateMany({ where: { id: { in: ids }, seen: false }, data: { seen: true } }),
    )
  })
  api.get('/admin/users', async (req, res) => {
    res.json(
      await db.user.findMany({
        select: {
          ...identity,
          isRoot: true,
          blocked: true,
          _count: { select: { orders: true, reviews: true } },
        },
        orderBy: [{ isRoot: 'desc' }, { id: 'desc' }],
      }),
    )
  })
  api.post('/admin/block', async (req, res) => {
    const { id, blocked } = req.body
    if (!Number.isSafeInteger(id) || typeof blocked !== 'boolean')
      reject('Проверьте данные пользователя')
    if (id === req.user.id) reject('Нельзя заблокировать себя', 403)
    const { count } = await db.user.updateMany({
      where: { id, isRoot: false },
      data: { blocked, sessionVersion: { increment: 1 } },
    })
    if (!count) reject('Изменение этого аккаунта запрещено', 403)
    res.json({ id, blocked })
  })
  api.post('/admin/products', async (req, res) => {
    const { price, category, photo } = req.body,
      name = trim(req.body.name)
    if (!name || name.length > 90 || !categories.has(category))
      reject('Укажите название и категорию')
    if (!Number.isInteger(price) || price < 1 || price > 99999999)
      reject('Введите цену в целых тенге до 99 999 999')
    if (!Array.isArray(req.body.specs) || !req.body.specs.length || req.body.specs.length > 16)
      reject('Добавьте от 1 до 16 характеристик')
    const specs = req.body.specs.map((pair) => [trim(pair?.[0]), trim(pair?.[1])])
    if (
      specs.some(([k, v]) => !k || !v || k.length > 45 || v.length > 140) ||
      new Set(specs.map(([k]) => k.toLowerCase())).size !== specs.length
    )
      reject('Заполните характеристики без повторов')
    async function readPhoto(photo) {
      if (
        typeof photo !== 'string' ||
        photo.length > 1450000 ||
        !photo.startsWith('data:image/webp;base64,')
      )
        reject('Добавьте фотографию')
      try {
        const input = sharp(Buffer.from(photo.split(',')[1], 'base64'), {
          limitInputPixels: 4096000,
        })
        if ((await input.metadata()).format !== 'webp') throw Error()
        return await input
          .resize(1000, 1000, { fit: 'inside', withoutEnlargement: true })
          .webp({ quality: 90 })
          .toBuffer()
      } catch {
        reject('Не удалось прочитать фотографию')
      }
    }
    const choices = req.body.finishes ?? []
    if (!Array.isArray(choices) || choices.length > 8) reject('Можно добавить до восьми цветов')
    const used = new Set(),
      finishes = []
    for (const [position, f] of choices.entries()) {
      const color = trim(f?.color),
        swatch = trim(f?.swatch)
      if (
        !color ||
        color.length > 45 ||
        used.has(color.toLowerCase()) ||
        !/^#[a-f0-9]{6}$/i.test(swatch)
      )
        reject('Проверьте названия и оттенки цветов. Названия должны быть разными')
      used.add(color.toLowerCase())
      finishes.push({ color, swatch, position, image: position ? await readPhoto(f.photo) : null })
    }
    const image = await readPhoto(photo)
    const row = await db.product.create({
      data: { name, price, category, specs, image, finishes: { create: finishes } },
      select: productFields,
    })
    res.status(201).json(addProduct(row))
  })
}
