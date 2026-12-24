import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Bell,
  ShieldCheck,
  PackagePlus,
  UsersRound,
  ReceiptText,
  Trash2,
  Plus,
  RefreshCw,
  ChevronDown,
} from 'lucide-react'
import { api, useShop, photo, choice, money } from './shop'

export function AdminBar() {
  const { user, alerts, noticeError } = useShop()
  if (!user?.isRoot) return null
  return (
    <nav className="adminbar">
      <Link className="link" to="/admin">
        <ShieldCheck size={18} />
        Управление
      </Link>
      <Link
        className={'alert-link ' + (alerts.count ? 'unread' : '')}
        to="/admin?tab=orders"
        aria-live="polite"
      >
        <Bell size={17} />
        {noticeError ? 'Нет связи' : alerts.count ? 'Новые заказы · ' + alerts.count : 'Все заказы'}
      </Link>
    </nav>
  )
}
const tabs = [
  ['orders', 'Заказы', ReceiptText],
  ['products', 'Добавить товар', PackagePlus],
  ['users', 'Пользователи', UsersRound],
]
export function Admin() {
  const { user } = useShop()
  const [params, change] = useSearchParams()
  const tab = params.get('tab') || 'orders'
  if (!user?.isRoot)
    return (
      <section className="surface blank">
        <h2>Недостаточно прав</h2>
        <Link to="/" className="link">
          В магазин
        </Link>
      </section>
    )
  return (
    <section className="section manage">
      <h1>Управление магазином</h1>
      <nav className="row">
        {tabs.map(([key, title, Icon]) => (
          <button
            key={key}
            className="chip"
            aria-pressed={tab === key}
            onClick={() => change({ tab: key })}
          >
            <Icon size={17} />
            {title}
          </button>
        ))}
      </nav>
      {tab === 'products' ? <CreateProduct /> : tab === 'users' ? <People /> : <Orders />}
    </section>
  )
}

function useList(endpoint, signal) {
  const [list, set] = useState(null),
    [error, fail] = useState(''),
    [version, bump] = useState(0)
  useEffect(() => {
    let active = true
    api('admin/' + endpoint)
      .then((data) => {
        if (active) {
          set(data)
          fail('')
        }
      })
      .catch((e) => {
        if (active) fail(e.message)
      })
    return () => {
      active = false
    }
  }, [endpoint, signal, version])
  return { list, error, fail, refresh: () => bump((v) => v + 1) }
}
function Toolbar({ q, setQ, label, refresh, children }) {
  return (
    <div className="toolbar row">
      <input
        className="field"
        placeholder={label}
        aria-label={label}
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <button className="round" onClick={refresh} aria-label="Обновить список">
        <RefreshCw size={17} />
      </button>
      {children}
    </div>
  )
}
function Orders() {
  const { alerts, setAlerts, flash } = useShop()
  const { list, error, fail, refresh } = useList('orders', alerts.last?.id)
  const [q, setQ] = useState(''),
    [fresh, filter] = useState(false)
  const rows = list?.filter(
    (o) =>
      (!fresh || !o.seen) &&
      [o.id, o.user.name, o.user.email, ...o.lines.map((l) => l.name)]
        .join(' ')
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  )
  async function mark(ids) {
    try {
      await api('admin/seen', { ids })
      setAlerts(await api('admin/alerts'))
      refresh()
      flash('Отмечено как прочитанное')
    } catch (e) {
      fail(e.message)
    }
  }
  return (
    <div className="surface panel">
      <div className="row">
        <h2>Заказы · {list?.length ?? '…'}</h2>
        {list && <b className="muted">{money(list.reduce((sum, o) => sum + o.total, 0))}</b>}
      </div>
      <Toolbar q={q} setQ={setQ} refresh={refresh} label="Номер, покупатель или товар">
        <button className="chip" aria-pressed={fresh} onClick={() => filter(!fresh)}>
          Только новые
        </button>
        {rows?.some((o) => !o.seen) && (
          <button
            className="link"
            onClick={() => mark(rows.filter((o) => !o.seen).map((o) => o.id))}
          >
            Отметить прочитанными
          </button>
        )}
      </Toolbar>
      {error && <p className="danger">{error}</p>}
      {rows?.length === 0 && <p>Заказов нет</p>}
      {rows?.map((o) => (
        <details key={o.id} className="admin-order">
          <summary>
            <div>
              <b>№ {o.id}</b> {!o.seen && <span className="badge">Новый</span>}
              <p>{new Date(o.createdAt).toLocaleString('ru-RU')}</p>
            </div>
            <div className="person">
              <b>{o.user.name}</b>
              <p>{o.user.email}</p>
            </div>
            <strong>{money(o.total)}</strong>
            <ChevronDown size={18} />
          </summary>
          {o.lines.map((l) => (
            <div className="order-row" key={l.sku}>
              <img alt="" src={photo(l.image)} />
              <div>
                {l.name}
                <p>{choice(l)}</p>
                <small>
                  {money(l.price)} × {l.quantity}
                </small>
              </div>
              <b>{money(l.subtotal)}</b>
            </div>
          ))}
          <div className="row justify-between my-4">
            <b>Всего · {o.quantity} шт.</b>
            {!o.seen && (
              <button className="link" onClick={() => mark([o.id])}>
                Заказ прочитан
              </button>
            )}
          </div>
        </details>
      ))}
    </div>
  )
}
function People() {
  const { flash } = useShop()
  const { list, error, fail, refresh } = useList('users')
  const [q, setQ] = useState(''),
    [pending, wait] = useState(false)
  const rows = list?.filter((p) =>
    [p.id, p.name, p.email].join(' ').toLowerCase().includes(q.trim().toLowerCase()),
  )
  async function block(p) {
    if (!p.blocked && !confirm('Заблокировать ' + p.email + ' и завершить все сеансы?')) return
    wait(true)
    try {
      await api('admin/block', { id: p.id, blocked: !p.blocked })
      refresh()
      flash(p.blocked ? 'Блокировка снята' : 'Пользователь заблокирован')
    } catch (e) {
      fail(e.message)
    } finally {
      wait(false)
    }
  }
  return (
    <div className="surface panel">
      <h2>Пользователи · {list?.length ?? '…'}</h2>
      <Toolbar q={q} setQ={setQ} refresh={refresh} label="Имя, ID или почта" />
      {error && <p className="danger">{error}</p>}
      {rows?.length === 0 && <p>Пользователи не найдены</p>}
      {rows?.map((p) => (
        <div className="user-row" key={p.id}>
          <div className="person">
            <b>{p.name}</b> <small>#{p.id}</small>
            <p>{p.email}</p>
          </div>
          <div>
            <small>Заказов · {p._count.orders}</small>
            <br />
            <small>Отзывов · {p._count.reviews}</small>
          </div>
          <div>
            {p.isRoot ? (
              <span className="badge">Главный администратор</span>
            ) : (
              <>
                <p>{p.blocked ? 'Заблокирован' : 'Активен'}</p>
                <button
                  disabled={pending}
                  className={p.blocked ? 'link' : 'danger'}
                  onClick={() => block(p)}
                >
                  {p.blocked ? 'Разблокировать' : 'Заблокировать'}
                </button>
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

async function upload(file) {
  if (
    !file ||
    !['image/webp', 'image/png', 'image/jpeg'].includes(file.type) ||
    file.size > 10485760
  )
    throw Error('Выберите PNG, JPEG или WebP до 10 МБ')
  const img = await createImageBitmap(file)
  const canvas = document.createElement('canvas'),
    scale = Math.min(1, 1080 / Math.max(img.width, img.height))
  canvas.width = Math.round(img.width * scale)
  canvas.height = Math.round(img.height * scale)
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
  img.close()
  const data = canvas.toDataURL('image/webp', 0.88)
  if (data.length > 1450000) throw Error('Файл слишком большой. Выберите другое фото')
  return data
}
function CreateProduct() {
  const { products, flash, refreshProducts } = useShop()
  const [finishes, setFinishes] = useState([])
  function updateColor(index, changes) {
    setFinishes((old) => old.map((f, i) => (i === index ? { ...f, ...changes } : f)))
  }
  function addColor() {
    const blank = () => ({ key: crypto.randomUUID(), color: '', swatch: '#8ba9d5', photo: '' })
    setFinishes((old) => (old.length ? [...old, blank()] : [blank(), blank()]))
  }
  const [specs, set] = useState([['', '']]),
    [image, preview] = useState(''),
    [error, fail] = useState(''),
    [busy, wait] = useState(false),
    [created, show] = useState(null)
  async function fileChange(event, index = 0) {
    const file = event.target.files[0]
    const assign = (data) => (index ? updateColor(index, { photo: data }) : preview(data))
    assign('')
    fail('')
    wait(true)
    try {
      if (file) assign(await upload(file))
    } catch (e) {
      fail(e.message)
    } finally {
      wait(false)
    }
  }
  async function submit(e) {
    e.preventDefault()
    const form = e.currentTarget,
      data = Object.fromEntries(new FormData(form))
    fail('')
    wait(true)
    show(null)
    try {
      const p = await api('admin/products', {
        ...data,
        price: Number(data.price),
        photo: image,
        finishes: finishes.map(({ color, swatch, photo }) => ({ color, swatch, photo })),
        specs,
      })
      form.reset()
      set([['', '']])
      preview('')
      setFinishes([])
      show(p)
      await refreshProducts()
      flash('Товар добавлен в каталог')
    } catch (e) {
      fail(e.message)
    } finally {
      wait(false)
    }
  }
  return (
    <form onSubmit={submit} className="surface panel add-product">
      <div>
        <h2>Новый товар</h2>
        <label>
          Название
          <input
            className="field"
            required
            name="name"
            maxLength="90"
            placeholder="Например, iPad Air 11″"
          />
        </label>
        <div className="row">
          <label>
            Категория
            <select required name="category" className="field">
              {[...new Set(products.map((p) => p.category))].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Цена, ₸
            <input
              className="field"
              required
              name="price"
              type="number"
              min="1"
              max="99999999"
              step="1"
            />
          </label>
        </div>
        <h3 className="mt-6">Характеристики</h3>
        {specs.map((pair, i) => (
          <div className="spec-input" key={i}>
            {pair.map((v, j) => (
              <input
                className="field"
                required
                aria-label={(j ? 'Значение ' : 'Параметр ') + (i + 1)}
                placeholder={j ? 'Например, 6,1″' : 'Экран'}
                maxLength={j ? 140 : 45}
                key={j}
                value={v}
                onChange={(e) =>
                  set(
                    specs.map((row, k) =>
                      k === i ? row.map((val, l) => (l === j ? e.target.value : val)) : row,
                    ),
                  )
                }
              />
            ))}
            <button
              type="button"
              className="delete"
              disabled={specs.length === 1}
              aria-label="Удалить характеристику"
              onClick={() => set(specs.filter((_, k) => i !== k))}
            >
              <Trash2 size={17} />
            </button>
          </div>
        ))}
        {specs.length < 16 && (
          <button type="button" className="link mt-3" onClick={() => set([...specs, ['', '']])}>
            <Plus size={16} />
            Ещё характеристика
          </button>
        )}
      </div>
      <div>
        <label>
          Фотография
          <div className="upload">
            {image ? <img src={image} alt="Предпросмотр" /> : <PackagePlus size={44} />}
            <span>Выбрать фото</span>
            <small>PNG, JPEG или WebP до 10 МБ</small>
            <input
              type="file"
              aria-label="Фотография"
              accept="image/png,image/jpeg,image/webp"
              required
              disabled={busy}
              onChange={fileChange}
            />
          </div>
        </label>
        {finishes.map((f, i) => (
          <fieldset key={f.key} className="finish-edit" disabled={busy}>
            <legend>{i === 0 ? 'Цвет основного фото' : 'Цвет ' + (i + 1)}</legend>
            <div className="row">
              <input
                type="color"
                aria-label={'Образец ' + (i + 1)}
                value={f.swatch}
                onChange={(e) => updateColor(i, { swatch: e.target.value })}
              />
              <input
                className="field"
                aria-label={'Название цвета ' + (i + 1)}
                placeholder="Название цвета"
                value={f.color}
                onChange={(e) => updateColor(i, { color: e.target.value })}
                required
                maxLength={45}
              />
              {i > 0 && (
                <button
                  type="button"
                  className="delete"
                  aria-label={'Убрать цвет ' + (i + 1)}
                  onClick={() =>
                    setFinishes((old) => (old.length === 2 ? [] : old.filter((_, j) => i !== j)))
                  }
                >
                  <Trash2 size={17} />
                </button>
              )}
            </div>
            {i > 0 && (
              <label className="extra-photo">
                {f.photo && <img src={f.photo} alt={f.color} />}
                <input
                  type="file"
                  aria-label={'Фото цвета ' + (i + 1)}
                  accept="image/png,image/jpeg,image/webp"
                  required
                  onChange={(e) => fileChange(e, i)}
                />
              </label>
            )}
          </fieldset>
        ))}
        {finishes.length < 8 && (
          <button className="link mt-4" disabled={busy} type="button" onClick={addColor}>
            <Plus size={16} />
            {finishes.length ? 'Ещё цвет' : 'Добавить варианты цвета'}
          </button>
        )}
        {error && (
          <p className="danger" role="alert">
            {error}
          </p>
        )}
        <button
          className="primary mt-6"
          disabled={busy || !image || finishes.slice(1).some((f) => !f.photo)}
        >
          Добавить в каталог
        </button>
        {created && (
          <Link className="link mt-4" to={'/product/' + created.id}>
            Открыть товар «{created.name}»
          </Link>
        )}
      </div>
    </form>
  )
}
