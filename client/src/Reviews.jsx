import { useState, useEffect } from 'react'
import { Star, Trash2, MessageSquareText } from 'lucide-react'
import { api, useShop } from './shop'

const labels = [
  [/^A\d|^M\d|чип/i, 'Процессор'],
  [/памяти/, 'Оперативная память'],
  [/^\d+ мм/, 'Размер корпуса'],
  [/gps/i, 'Связь и навигация'],
  [/телекамера|камера|камер|телеобъектив|зум|киноэффект/i, 'Съёмка'],
  [/диспле|retina|″|oled|экран|ProMotion/i, 'Экран'],
  [/поколение/, 'Поколение'],
  [/корпус|^Титан/, 'Корпус'],
  [/^для /i, 'Совместимость'],
  [/футляр|ремешок|пульт/i, 'Комплектация'],
  [/^USB|Thunderbolt|PCI Express/, 'Интерфейс'],
  [/AirPlay|Bluetooth|Wi-Fi/, 'Подключение'],
  [/MagSafe|зарядк/i, 'Зарядка'],
  [/звук|аудио/i, 'Звук'],
  [/Touch ID|Face ID/, 'Разблокировка'],
  [/шумоподавление/i, 'Шумоподавление'],
  [/посадка/, 'Посадка'],
  [/датчик/i, 'Датчики'],
  [/длина/i, 'Длина'],
  [/до .*бит/i, 'Скорость'],
  [/наушник|компьютер|планшет|ноутбук|смартфон|плеер|колонка|адаптер|метка/i, 'Тип устройства'],
]
function specRows(p) {
  if (p.specs) return p.specs
  return p.details
    .split(' · ')
    .map((value, i) => [
      labels.find(([regex]) => regex.test(value))?.[1] ||
        ['Назначение', 'Функция', 'Особенность'][i],
      value,
    ])
}
export function Specs({ item, config }) {
  const rows = [...specRows(item)]
  if (config.color) rows.push(['Цвет', config.color])
  if (config.size) rows.push(['Накопитель', config.size])
  return (
    <div className="specifications">
      <h3>Характеристики</h3>
      <dl>
        {rows.map(([label, value], i) => (
          <div key={i}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
export function Summary({ score, count }) {
  return (
    <span className={'summary ' + (count ? 'rated' : '')}>
      <Star size={15} fill={count ? 'currentColor' : 'none'} />
      {count ? (
        <>
          <b>
            {score.toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
          </b>
          <span>Оценок · {count}</span>
        </>
      ) : (
        'Нет отзывов'
      )}
    </span>
  )
}
export function Reviews({ item }) {
  const { user, auth, refreshProducts, flash } = useShop()
  const [reviews, set] = useState(null),
    [error, fail] = useState(''),
    [busy, wait] = useState(false)
  const [rating, rate] = useState(0),
    [body, write] = useState('')
  const path = 'reviews/' + item.id
  const mine = reviews?.find((r) => r.userId === user?.id)
  useEffect(() => {
    let live = true
    api(path)
      .then((data) => {
        if (live) set(data)
      })
      .catch((e) => {
        if (live) fail(e.message)
      })
    return () => {
      live = false
    }
  }, [path, user?.id])
  useEffect(() => {
    rate(mine?.rating || 0)
    write(mine?.body || '')
  }, [mine?.id, mine?.updatedAt, user?.id])
  async function update(event, id) {
    event.preventDefault()
    if (id && !window.confirm('Удалить этот отзыв?')) return
    fail('')
    wait(true)
    try {
      const saved = await api(path + (id ? '/remove' : ''), id ? { id } : { rating, body })
      const others = reviews.filter((r) => r.id !== saved.id)
      set(id ? others : [saved, ...others])
      flash(id ? 'Отзыв удалён' : mine ? 'Отзыв обновлён' : 'Спасибо за отзыв!')
      await refreshProducts()
    } catch (e) {
      fail(e.message)
    } finally {
      wait(false)
    }
  }
  return (
    <section className="surface panel reviewbox" id="reviews">
      <div>
        <div className="review-title">
          <h2>Отзывы</h2>
          <Summary count={item.count} score={item.score} />
        </div>
        {reviews?.length === 0 && <p>Пока нет отзывов. Поделитесь впечатлениями о товаре.</p>}
        {reviews?.map((r) => (
          <article className="review" key={r.id}>
            <div className="row">
              <strong>{r.author.name}</strong>
              {r.author.isRoot && <small>Администратор</small>}
              <small>{new Date(r.updatedAt).toLocaleDateString('ru-RU')}</small>
              {(user?.id === r.userId || user?.isRoot) && (
                <button
                  aria-label="Удалить отзыв"
                  className="delete ml-auto"
                  onClick={(e) => update(e, r.id)}
                  disabled={busy}
                >
                  <Trash2 size={17} />
                </button>
              )}
            </div>
            <div className="stars" aria-label={r.rating + ' из 5'}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Star size={16} key={n} fill={n <= r.rating ? 'currentColor' : 'none'} />
              ))}
            </div>
            <p>{r.body}</p>
          </article>
        ))}
      </div>
      <div className="write-review">
        {user ? (
          <form onSubmit={(e) => update(e)}>
            <h3>{mine ? 'Ваш отзыв' : 'Оставить отзыв'}</h3>
            <div className="stars">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  className={n <= rating ? 'selected' : ''}
                  key={n}
                  type="button"
                  aria-label={'Оценка ' + n}
                  aria-pressed={rating === n}
                  onClick={() => rate(n)}
                >
                  <Star size={25} fill={n <= rating ? 'currentColor' : 'none'} />
                </button>
              ))}
            </div>
            <textarea
              className="field"
              aria-label="Текст отзыва"
              placeholder="Что вам понравилось? Что можно улучшить?"
              required
              maxLength="1500"
              rows="4"
              value={body}
              onChange={(e) => write(e.target.value)}
            />
            <button className="primary" disabled={busy || !rating || !body.trim() || !reviews}>
              {mine ? 'Сохранить отзыв' : 'Опубликовать'}
            </button>
          </form>
        ) : (
          <button className="chip" onClick={() => auth()}>
            <MessageSquareText size={17} />
            Войти и оставить отзыв
          </button>
        )}
        {error && (
          <p role="alert" className="danger">
            {error}
          </p>
        )}
      </div>
    </section>
  )
}
