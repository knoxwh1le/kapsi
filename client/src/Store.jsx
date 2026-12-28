import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Heart,
  Plus,
  Sparkles,
} from 'lucide-react'
import { money, photo } from './format'
import colors from './colors.json'

const slides = [
  { id: '17pro', text: 'Три камеры по 48 Мп' },
  { id: 'air13', text: 'Лёгкий ноутбук с чипом M4' },
  { id: 'podspro3', text: 'Активное шумоподавление' },
]

export function Home({ products, ...actions }) {
  const [index, setIndex] = useState(0)
  const slide = slides[index]
  const product = products.find((p) => p.id === slide.id)

  return (
    <>
      <section className={'hero slide' + index}>
        <div key={slide.id} className="art">
          {index === 0 ? (
            <>
              <div className="phone silver">
                <img src="/images/41.webp" alt="" />
              </div>
              <div className="phone blue">
                <img src="/images/38.webp" alt="" />
              </div>
            </>
          ) : (
            <img src={photo(product)} alt="" />
          )}
        </div>
        <div className="caption">
          <h1>{product.name}</h1>
          <p>{slide.text}</p>
          <div className="row">
            <Link className="primary" to={'/product/' + product.id}>
              Подробнее <ArrowUpRight />
            </Link>
            <strong>от {money(product.price)}</strong>
          </div>
        </div>
        <div className="arrows">
          <button
            aria-label="Предыдущий слайд"
            onClick={() => setIndex((index + slides.length - 1) % slides.length)}
          >
            <ChevronLeft />
          </button>
          <button
            aria-label="Следующий слайд"
            onClick={() => setIndex((index + 1) % slides.length)}
          >
            <ChevronRight />
          </button>
        </div>
      </section>
      <div className="between title">
        <h2>Популярное</h2>
        <Link className="link" to="/catalog">
          Весь каталог <ArrowRight />
        </Link>
      </div>
      <Grid products={products.slice(0, 4)} {...actions} />
    </>
  )
}

export function Catalog({ products, onlyFavorites, ...actions }) {
  const [params, setParams] = useSearchParams()
  const query = params.get('q') || ''
  const category = params.get('category') || ''
  const categories = [...new Set(products.map((p) => p.category))]
  const [sort, setSort] = useState('')

  const results = products.filter((p) => {
    if (onlyFavorites) return actions.favorites.includes(p.id)
    if (category && p.category !== category) return false
    return (p.name + ' ' + p.category).toLowerCase().includes(query.toLowerCase())
  })
  if (sort === 'low') results.sort((a, b) => a.price - b.price)
  if (sort === 'high') results.sort((a, b) => b.price - a.price)

  return (
    <>
      <div className="between title">
        <h1>{onlyFavorites ? 'Избранное' : 'Каталог'}</h1>
        <select aria-label="Сортировка" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="">По умолчанию</option>
          <option value="low">Сначала дешевле</option>
          <option value="high">Сначала дороже</option>
        </select>
      </div>
      {!onlyFavorites && (
        <div className="row filters">
          {['', ...categories].map((c) => (
            <button
              className="chip"
              key={c}
              aria-pressed={c === category}
              onClick={() => setParams({ category: c, q: query })}
            >
              {c || 'Все'}
            </button>
          ))}
          {query && (
            <Link className="link" to="/catalog">
              Сбросить поиск «{query}» ×
            </Link>
          )}
        </div>
      )}
      {results.length ? (
        <Grid products={results} {...actions} />
      ) : (
        <p>{onlyFavorites ? 'Вы ещё ничего не добавили' : 'Ничего не найдено'}</p>
      )}
    </>
  )
}

function Grid({ products, ...actions }) {
  return (
    <div className="grid">
      {products.map((product) => (
        <Card key={product.id} product={product} {...actions} />
      ))}
    </div>
  )
}

// При смене цвета сохраняем выбранный объём памяти.
function Colors({ product, item, select }) {
  const options = product.options.filter((option) => option.size === item.size)
  if (options.length < 2) return null
  return (
    <div className="row colors">
      {options.map((option) => (
        <button
          key={option.sku}
          title={option.color}
          aria-label={option.color}
          aria-pressed={option.color === item.color}
          style={{ background: colors[option.color] }}
          onClick={() => select(option)}
        />
      ))}
    </div>
  )
}

function Favorite({ product, favorites, like }) {
  const liked = favorites.includes(product.id)
  return (
    <button
      className="heart"
      aria-pressed={liked}
      aria-label={(liked ? 'Убрать из избранного — ' : 'В избранное — ') + product.name}
      onClick={() => like(product.id)}
    >
      <Heart fill={liked ? 'currentColor' : 'none'} />
    </button>
  )
}

function Card({ product, add, favorites, like }) {
  const [item, select] = useState(product.options[0])
  return (
    <article className="card glass">
      <Favorite product={product} favorites={favorites} like={like} />
      <Link to={'/product/' + product.id + '?sku=' + item.sku}>
        <img src={photo(item)} alt="" loading="lazy" />
        <h3>{product.name}</h3>
        <p>{product.details}</p>
      </Link>
      <Colors product={product} item={item} select={select} />
      <div className="between price">
        {money(item.price)}
        <button
          className="primary"
          onClick={() => add(item.sku)}
          aria-label={'Добавить в корзину — ' + product.name}
        >
          <Plus />
        </button>
      </div>
    </article>
  )
}

export function Product({ products, add, favorites, like }) {
  const { id } = useParams()
  const [params] = useSearchParams()
  const product = products.find((p) => p.id === id)
  const [item, select] = useState(
    () => product?.options.find((o) => o.sku === params.get('sku')) || product?.options[0],
  )
  if (!product) return <h1>Товар не найден</h1>
  const sizes = product.options.filter((option) => option.color === item.color)

  return (
    <>
      <Link className="link back" to="/catalog">
        <ChevronLeft /> Каталог
      </Link>
      <section className="product glass">
        <img key={item.image} src={photo(item)} alt={product.name} />
        <div>
          <h1>{product.name}</h1>
          <p>{product.details}</p>
          {item.color && <h3>Цвет · {item.color}</h3>}
          <Colors product={product} item={item} select={select} />
          {item.size && (
            <>
              <h3>Память</h3>
              <div className="row filters">
                {sizes.map((option) => (
                  <button
                    key={option.sku}
                    className="chip"
                    aria-pressed={option === item}
                    onClick={() => select(option)}
                  >
                    {option.size}
                  </button>
                ))}
              </div>
            </>
          )}
          <h2>{money(item.price)}</h2>
          <div className="row">
            <button className="primary" onClick={() => add(item.sku)}>
              В корзину
            </button>
            <Favorite product={product} favorites={favorites} like={like} />
          </div>
        </div>
      </section>
    </>
  )
}

export function Budget({ suggest, close }) {
  const [query, setQuery] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const example = 'Наушники до 130 000 ₸'

  async function submit(text) {
    if (loading || !text.trim()) return
    setQuery(text)
    setResult(null)
    setLoading(true)
    try {
      setResult(await suggest(text))
    } catch {
      setResult({ message: 'Не удалось связаться с магазином. Попробуйте ещё раз.', items: [] })
    } finally {
      setLoading(false)
    }
  }
  return (
    <>
      <h2>Помощник Kapsi</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          submit(query)
        }}
      >
        <label>
          Для чего нужна техника и какой у вас бюджет?
          <textarea
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setResult(null)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                submit(query)
              }
            }}
            rows={3}
            maxLength={400}
            disabled={loading}
            placeholder="Например, нужен айфон до 400 тысяч для съёмки видео"
            required
          />
          <small>
            Текст запроса может быть отправлен в OpenRouter. Не указывайте личные данные.
          </small>
        </label>
        <button className="primary" disabled={loading || !query.trim()}>
          {loading ? 'Подбираю варианты…' : 'Подобрать'}
        </button>
      </form>
      {!result && !loading && (
        <button className="link" onClick={() => submit(example)}>
          {example}
        </button>
      )}
      {result && (
        <div className="messages" aria-live="polite">
          {result.source === 'ai' && (
            <small className="ai">
              <Sparkles /> ИИ · OpenRouter
            </small>
          )}
          {result.source === 'local' && <small>{result.note}. Подбор по каталогу без ИИ.</small>}
          <p>{result.message || 'Подойдут модели до ' + money(result.budget)}</p>
          {result.items.map((item) => (
            <Link
              key={item.id}
              to={'/product/' + item.id + (item.sku ? '?sku=' + item.sku : '')}
              onClick={close}
            >
              <img src={photo(item)} alt="" />
              <b>
                {item.name} {item.size}
              </b>
              <strong>{money(item.price)}</strong>
              {item.reason && <small>{item.reason}</small>}
            </Link>
          ))}
        </div>
      )}
    </>
  )
}
