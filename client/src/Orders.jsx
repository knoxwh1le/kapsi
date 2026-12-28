import { Link, useParams } from 'react-router-dom'
import { Minus, Plus, Printer, Trash2 } from 'lucide-react'
import { money, photo, description } from './format'

function date(order) {
  return new Date(order.createdAt).toLocaleString('ru-RU')
}

// Одна и та же разметка для корзины и чека. Изменения доступны только в корзине.
function Lines({ data, change, busy }) {
  return (
    <>
      {data.lines.map((item) => (
        <div className="line" key={item.sku}>
          <img src={photo(item)} alt="" />
          <div>
            <h3>{item.name}</h3>
            <p>{description(item)}</p>
            <small>
              {item.quantity} × {money(item.price)}
            </small>
          </div>
          {change && (
            <div className="row counter">
              <button
                disabled={busy}
                aria-label="Уменьшить"
                onClick={() => change('cart', { sku: item.sku, delta: -1 })}
              >
                <Minus />
              </button>
              {item.quantity}
              <button
                disabled={busy}
                aria-label="Увеличить"
                onClick={() => change('cart', { sku: item.sku, delta: 1 })}
              >
                <Plus />
              </button>
              <button
                disabled={busy}
                aria-label="Удалить"
                onClick={() => change('cart', { sku: item.sku, delta: 0 })}
              >
                <Trash2 />
              </button>
            </div>
          )}
          <strong>{money(item.subtotal)}</strong>
        </div>
      ))}
      <div className="between total">
        <span>Итого · {data.quantity} шт.</span>
        <strong>{money(data.total)}</strong>
      </div>
    </>
  )
}

export function Cart({ cart, change, busy }) {
  function checkout() {
    const items = cart.lines.map((line) => [line.sku, line.quantity, line.price])
    change('order', { items })
  }

  return (
    <section className="panel glass">
      <h1>Корзина</h1>
      {cart.quantity === 0 ? (
        <>
          <p>В корзине пока пусто</p>
          <Link className="primary" to="/catalog">
            К покупкам
          </Link>
        </>
      ) : (
        <>
          <Lines data={cart} change={change} busy={busy} />
          <button className="primary" disabled={busy} onClick={checkout}>
            Оформить заказ
          </button>
        </>
      )}
    </section>
  )
}

export function Account({ user, orders, logout }) {
  return (
    <section className="panel glass">
      <div className="between">
        <h1>{user.name}</h1>
        <button className="chip" onClick={logout}>
          Выйти
        </button>
      </div>
      <p>{user.email}</p>
      <h2>Мои заказы</h2>
      {!orders.length && <p>Заказов пока нет</p>}
      {orders.map((order) => (
        <Link className="between order" key={order.id} to={'/receipt/' + order.id}>
          <span>
            Чек №{order.id}
            <small>{date(order)}</small>
          </span>
          <strong>{money(order.total)}</strong>
        </Link>
      ))}
    </section>
  )
}

export function Receipt({ orders }) {
  const { id } = useParams()
  const order = orders.find((order) => order.id === Number(id))
  if (!order) return <h1>Чек не найден</h1>

  return (
    <section className="panel glass">
      <h1>Заказ оформлен</h1>
      <p>
        Kapsi · Чек №{order.id} · {date(order)}
      </p>
      <Lines data={order} />
      <div className="row">
        <button className="primary" onClick={() => window.print()}>
          <Printer />
          Печать
        </button>
        <Link className="link" to="/account">
          Мои заказы
        </Link>
      </div>
    </section>
  )
}
