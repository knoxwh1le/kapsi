import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate, useSearchParams, useParams, useLocation } from 'react-router-dom'
import {
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Plus,
  Heart,
  ShoppingBag,
  UserRound,
  LayoutGrid,
  Search,
  X,
  Check,
  SlidersHorizontal,
} from 'lucide-react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import { money, useShop, photo } from './shop'
import { Lens, Wave } from './Glass'
import { Helper } from './Helper'
import { ColorPicker } from './Colors'
import './colors.css'
import { Reviews, Summary, Specs } from './Reviews'

const categories = [
  'Все',
  'iPhone',
  'Mac',
  'iPad',
  'Apple Watch',
  'AirPods',
  'Vision',
  'ТВ и дом',
  'Аксессуары',
]
export function Header() {
  const { cart, user, auth, favorites } = useShop()
  const nav = useNavigate(),
    loc = useLocation()
  const [q, setQ] = useState('')
  const [focus, open] = useState(false)
  useEffect(() => {
    setQ(new URLSearchParams(loc.search).get('q') || '')
    open(false)
  }, [loc])
  const go = (to) => (user ? nav(to) : auth({ to }))
  return (
    <header className="top glass">
      <Lens radius={38} />
      <Link to="/" aria-label="Kapsi, главная" className="logo">
        Kapsi
      </Link>
      <Link className="catlink" to="/catalog">
        <LayoutGrid size={20} />
        <span>Каталог</span>
      </Link>
      <form
        className={'search ' + (focus ? 'active' : '')}
        onSubmit={(e) => {
          e.preventDefault()
          nav('/catalog?q=' + encodeURIComponent(q.trim()))
          e.currentTarget.querySelector('input').blur()
        }}
      >
        <button
          aria-label="Поиск"
          type="button"
          onClick={(e) => {
            open(true)
            e.currentTarget.nextElementSibling.focus()
          }}
        >
          <Search size={20} />
        </button>
        <input
          placeholder="Поиск по магазину"
          value={q}
          aria-label="Поиск по магазину"
          onFocus={() => open(true)}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') open(false)
          }}
        />
        {(focus || q) && (
          <button
            type="button"
            aria-label="Очистить поиск"
            onClick={() => {
              setQ('')
              open(false)
              if (loc.search.includes('q=')) nav('/catalog')
            }}
          >
            <X size={18} />
          </button>
        )}
      </form>
      <Helper />
      <div className="tools">
        <button aria-label="Избранное" onClick={() => go('/favorites')}>
          <Heart />
          {!!favorites.length && <i />}
        </button>
        <button
          aria-label={user ? 'Личный кабинет' : 'Войти'}
          title={user?.name || 'Войти'}
          onClick={() => go('/account')}
        >
          <UserRound />
          {user && <i />}
        </button>
        <button aria-label={'Корзина, ' + cart.quantity} onClick={() => go('/cart')}>
          <ShoppingBag />
          {!!cart.quantity && (
            <motion.b key={cart.quantity} initial={{ scale: 0.3 }} animate={{ scale: 1 }}>
              {cart.quantity}
            </motion.b>
          )}
        </button>
      </div>
    </header>
  )
}
const slides = [
  ['17pro', 'Мощность в каждой детали.'],
  ['air13', 'Лёгкость на весь день.'],
  ['podspro3', 'Слышно только главное.'],
]
function Banner() {
  const [i, select] = useState(0)
  const { products } = useShop()
  const [id, tagline] = slides[i],
    item = products.find((p) => p.id === id)
  const reduced = useReducedMotion(),
    start = useRef(null)
  const next = (step) => select((i + step + slides.length) % slides.length)
  return (
    <section
      className="hero"
      aria-label="Подборка Kapsi"
      onTouchStart={(e) => {
        start.current = e.touches[0].clientX
      }}
      onTouchEnd={(e) => {
        let dx = e.changedTouches[0].clientX - start.current
        if (Math.abs(dx) > 60) next(dx < 0 ? 1 : -1)
      }}
      onPointerMove={(e) => {
        if (reduced || e.pointerType !== 'mouse') return
        const el = e.currentTarget,
          r = el.getBoundingClientRect()
        el.style.setProperty('--dx', ((e.clientX - r.x) / r.width - 0.5) * 14 + 'px')
        el.style.setProperty('--dy', ((e.clientY - r.y) / r.height - 0.5) * 10 + 'px')
      }}
    >
      <Wave />
      <AnimatePresence initial={false} mode="wait">
        <motion.div
          className="slide"
          key={i}
          initial={{ opacity: 0, x: reduced ? 0 : 25 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: reduced ? 0 : -25 }}
          transition={{ duration: 0.25 }}
        >
          <div className="hero-copy">
            <h1>{item.name}</h1>
            <p>{tagline}</p>
            <div className="hero-actions">
              <Link to={'/product/' + id} className="primary">
                Подробнее <ArrowUpRight size={19} />
              </Link>
              <span>от {money(item.price)}</span>
            </div>
          </div>
          <div className={'hero-photo slide' + i}>
            {i === 0 ? (
              <div className="pair">
                <div className="phone silver">
                  <img alt="" src={photo(41)} />
                </div>
                <div className="phone blue">
                  <img alt={item.name} fetchPriority="high" src={photo(38)} />
                </div>
              </div>
            ) : (
              <img alt={item.name} src={photo(item.image)} />
            )}
          </div>
        </motion.div>
      </AnimatePresence>
      <Wave front />
      <div className="pager">
        {slides.map(([key], j) => (
          <button
            aria-label={'Слайд ' + (j + 1)}
            aria-current={i === j}
            onClick={() => select(j)}
            key={key}
          >
            <span />
          </button>
        ))}
      </div>
      <div className="arrows">
        <button className="round glass" aria-label="Предыдущий слайд" onClick={() => next(-1)}>
          <ChevronLeft />
        </button>
        <button className="round glass" aria-label="Следующий слайд" onClick={() => next(1)}>
          <ChevronRight />
        </button>
      </div>
    </section>
  )
}

function Like({ item }) {
  const { favorite, favorites } = useShop()
  const liked = favorites.includes(item.id)
  return (
    <button
      className="like round"
      aria-label={'В избранное — ' + item.name}
      aria-pressed={liked}
      onClick={() => favorite(item.id)}
    >
      <Heart size={21} fill={liked ? 'currentColor' : 'none'} />
    </button>
  )
}

function ProductPhoto(props) {
  const [pending, setPending] = useState(true)
  const finish = () => setPending(false)
  return <img {...props} data-pending={pending || undefined} onLoad={finish} onError={finish} />
}

export function Grid({ items, home = false }) {
  const { change, cart } = useShop()
  const reduced = useReducedMotion()
  const [picked, setPicked] = useState({})
  return (
    <div className="cards">
      {items.map((p, i) => {
        const option = p.options.find((o) => o.sku === picked[p.id]) || p.options[0]
        const sku = option.sku,
          inCart = cart.lines.some((l) => l.sku === sku)
        return (
          <motion.article
            key={p.id}
            className="card glass"
            initial={reduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, delay: (home ? 0.14 : 0) + Math.min(i, 7) * 0.05 }}
          >
            {home && <Lens />}
            <div className="card-body">
              <div className={'pic product-' + p.id}>
                <ProductPhoto
                  key={option.image}
                  loading={i < 4 ? 'eager' : 'lazy'}
                  src={photo(option.image)}
                  alt={[p.name, option.color].filter(Boolean).join(' · ')}
                />
              </div>
              <div className="caption">
                <h3>
                  <Link
                    to={
                      '/product/' + p.id + (option.color ? '?sku=' + encodeURIComponent(sku) : '')
                    }
                  >
                    {p.name}
                  </Link>
                </h3>
                <p className="card-specs">{p.details}</p>
                <ColorPicker
                  compact
                  options={p.options}
                  selected={option}
                  onChange={(o) => setPicked((old) => ({ ...old, [p.id]: o.sku }))}
                />
                <Summary score={p.score} count={p.count} />
                <strong>{money(option.price)}</strong>
              </div>
            </div>
            <Like item={p} />
            <motion.button
              whileTap={{ scale: 0.8 }}
              className={'add round ' + (inCart ? 'added' : '')}
              aria-label={'Добавить в корзину — ' + p.name}
              onClick={() => change(sku, 1, true)}
            >
              {inCart ? <Check /> : <Plus />}
            </motion.button>
          </motion.article>
        )
      })}
    </div>
  )
}
export function Home() {
  const { products } = useShop()
  return (
    <>
      <Banner />
      <section className="popular">
        <div className="heading">
          <h2>Популярное</h2>
          <Link to="/catalog" className="link">
            Весь каталог <ArrowRight size={20} />
          </Link>
        </div>
        <Grid items={products.slice(0, 4)} home />
      </section>
      <nav className="categories">
        {categories.slice(1).map((c) => (
          <Link className="chip" key={c} to={'/catalog?category=' + encodeURIComponent(c)}>
            {c}
          </Link>
        ))}
      </nav>
    </>
  )
}
export function Blank({ title, children }) {
  return (
    <div className="blank surface">
      <h2>{title}</h2>
      <p>{children}</p>
      <Link to="/catalog" className="primary">
        В каталог <ArrowRight size={18} />
      </Link>
    </div>
  )
}
export function Catalog({ saved = false }) {
  const { products, favorites } = useShop()
  const [params, update] = useSearchParams()
  const cat = params.get('category') || 'Все',
    q = params.get('q') || '',
    limit = params.get('limit') || '',
    sort = params.get('sort') || ''
  function set(k, v) {
    const copy = new URLSearchParams(params)
    if (v) copy.set(k, v)
    else copy.delete(k)
    update(copy, { replace: true })
  }
  const query = q
    .toLowerCase()
    .replace(/айфон/g, 'iphone')
    .replace(/айпад/g, 'ipad')
    .replace(/макбук/g, 'macbook')
    .replace(/эйрподс|наушники/g, 'airpods')
    .replace(/часы/g, 'watch')
  const items = products.filter(
    (p) =>
      (!saved || favorites.includes(p.id)) &&
      (cat === 'Все' || p.category === cat) &&
      (!limit || p.price <= Number(limit)) &&
      [p.name, p.category, p.details].join(' ').toLowerCase().includes(query),
  )
  if (sort) items.sort((a, b) => (a.price - b.price) * (sort === 'asc' ? 1 : -1))
  if (saved && !favorites.length)
    return (
      <Blank title="Избранное пусто">
        Нажмите на сердце в карточке товара, чтобы сохранить его здесь.
      </Blank>
    )
  return (
    <section className="section">
      <div className="heading">
        <h1>
          {saved ? 'Избранное' : 'Каталог'} <small>{items.length}</small>
        </h1>
      </div>
      <div className="filters">
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <button
              className="chip"
              aria-pressed={cat === c}
              key={c}
              onClick={() => set('category', c)}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-3 items-center">
          <label className="maxprice">
            <SlidersHorizontal size={17} />
            <input
              type="text"
              inputMode="numeric"
              placeholder="Цена до"
              aria-label="Цена до"
              value={limit}
              onChange={(e) => set('limit', e.target.value.replace(/\D/g, '').slice(0, 8))}
            />
            ₸
          </label>
          <select
            aria-label="Сортировка"
            value={sort}
            onChange={(e) => set('sort', e.target.value)}
          >
            <option value="">Популярные</option>
            <option value="asc">Сначала дешевле</option>
            <option value="desc">Сначала дороже</option>
          </select>
          {q && (
            <button className="chip" aria-label={'Убрать запрос ' + q} onClick={() => set('q', '')}>
              {q} <X size={17} />
            </button>
          )}
          {params.size > 0 && (
            <button className="link" onClick={() => update({})}>
              Сбросить
            </button>
          )}
        </div>
      </div>
      {items.length ? (
        <Grid items={items} />
      ) : (
        <Blank title="Ничего не найдено">Попробуйте другую категорию или измените бюджет.</Blank>
      )}
    </section>
  )
}

export function Product() {
  const { products, change, cart } = useShop(),
    { id } = useParams(),
    nav = useNavigate()
  const p = products.find((item) => item.id === id)
  const [query, update] = useSearchParams()
  if (!p) return <Blank title="Товар не найден" />
  const config = p.options.find((o) => o.sku === query.get('sku')) || p.options[0]
  const pick = (option) => update({ sku: option.sku }, { replace: true })
  const sizes = [...new Set(p.options.map((o) => o.size))]
  function select(changes) {
    const { color, size } = { ...config, ...changes }
    pick(p.options.find((o) => o.size === size && o.color === color))
  }
  const count = cart.lines.find((l) => l.sku === config.sku)?.quantity
  return (
    <section className="section">
      <button
        className="link mb-6"
        onClick={() => (window.history.state?.idx ? nav(-1) : nav('/catalog'))}
      >
        <ArrowLeft size={18} /> Назад
      </button>
      <div className="detail surface">
        <div className="detailpic">
          <ProductPhoto key={config.image} src={photo(config.image)} alt={p.name} />
        </div>
        <div className="config">
          <Link className="link" to={'/catalog?category=' + encodeURIComponent(p.category)}>
            {p.category}
          </Link>
          <h1>{p.name}</h1>
          <a className="inline-block mb-3" href="#reviews">
            <Summary score={p.score} count={p.count} />
          </a>
          <Specs item={p} config={config} />
          <ColorPicker options={p.options} selected={config} onChange={pick} />
          {sizes.length > 1 && (
            <fieldset>
              <legend>Память</legend>
              {sizes.map((s) => (
                <button
                  key={s}
                  className="chip"
                  aria-pressed={config.size === s}
                  onClick={() => select({ size: s })}
                >
                  {s}
                </button>
              ))}
            </fieldset>
          )}
          <h2>{money(config.price)}</h2>
          <div className="flex gap-4 items-center">
            <button className="primary" onClick={() => change(config.sku, 1, true)}>
              <ShoppingBag size={19} /> В корзину
            </button>
            <Like item={p} />
          </div>
          {!!count && (
            <Link className="link mt-4" to="/cart">
              В корзине {count} шт. <ArrowRight size={18} />
            </Link>
          )}
        </div>
      </div>
      <Reviews item={p} />
    </section>
  )
}
