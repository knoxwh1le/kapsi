import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ChevronLeft, Plus, Sparkles } from 'lucide-react'
import { money, photo } from './format'

export function Catalog({ products, add }) {
  return (
    <>
      <h1>Каталог</h1>
      <div className="grid">
        {products.map((product) => (
          <Card key={product.id} product={product} add={add} />
        ))}
      </div>
    </>
  )
}

function Card({ product, add }) {
  return (
    <article className="card surface">
      <Link to={'/product/' + product.id}>
        <img src={photo(product)} alt="" loading="lazy" />
        <h3>{product.name}</h3>
        <p>{[product.details, product.size].filter(Boolean).join(' · ')}</p>
      </Link>

      <div className="between price">
        {money(product.price)}
        <button
          className="primary"
          onClick={() => add(product.sku)}
          aria-label={'Добавить в корзину — ' + product.name}
        >
          <Plus />
        </button>
      </div>
    </article>
  )
}

export function Product({ products, add }) {
  const { id } = useParams()
  const product = products.find((p) => p.id === id)
  if (!product) return <h1>Товар не найден</h1>

  return (
    <>
      <Link className="link back" to="/catalog">
        <ChevronLeft /> Каталог
      </Link>
      <section className="product surface">
        <img src={photo(product)} alt={product.name} />
        <div>
          <h1>{product.name}</h1>
          <p>{[product.details, product.size].filter(Boolean).join(' · ')}</p>
          <h2>{money(product.price)}</h2>
          <div className="row">
            <button className="primary" onClick={() => add(product.sku)}>
              В корзину
            </button>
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
          {loading ? 'Подбираю товары…' : 'Подобрать'}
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
          {result.source === 'local' && <small>{result.note}. Демо-подбор по каталогу.</small>}
          <p>{result.message || 'Подойдут модели до ' + money(result.budget)}</p>
          {result.items.map((item) => (
            <Link key={item.id} to={'/product/' + item.id} onClick={close}>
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
