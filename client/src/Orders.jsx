import { Link, useParams } from 'react-router-dom'
import { LogOut, Plus, Minus, Trash2, Printer, ArrowRight, CheckCircle2 } from 'lucide-react'
import { motion, AnimatePresence } from 'motion/react'
import { money, choice, useShop, photo } from './shop'
import { Blank } from './Store'

const date = (value) =>
  new Date(value).toLocaleString('ru-RU', { dateStyle: 'long', timeStyle: 'short' })
function Total({ value }) {
  return (
    <div className="sum">
      <span>Итого · {value.quantity} шт.</span>
      <strong>{money(value.total)}</strong>
    </div>
  )
}
function Rows({ value, edit = false }) {
  const { change, busy } = useShop()
  return (
    <div>
      <AnimatePresence initial={false}>
        {value.lines.map((l) => (
          <motion.div className="line" key={l.sku} layout exit={{ opacity: 0, x: -16 }}>
            <img width="76" src={photo(l.image)} alt="" />
            <div className="line-info">
              <Link to={'/product/' + l.id + '?sku=' + encodeURIComponent(l.sku)}>{l.name}</Link>
              <p>{choice(l)}</p>
              <small>
                {money(l.price)} × {l.quantity}
              </small>
            </div>
            {edit && (
              <div className="stepper">
                <button
                  disabled={busy || l.quantity === 1}
                  onClick={() => change(l.sku, -1)}
                  aria-label="Уменьшить"
                >
                  <Minus size={16} />
                </button>
                <span>{l.quantity}</span>
                <button
                  disabled={busy || l.quantity === 10}
                  onClick={() => change(l.sku)}
                  aria-label="Увеличить"
                >
                  <Plus size={16} />
                </button>
              </div>
            )}
            <strong>{money(l.subtotal)}</strong>
            {edit && (
              <button
                className="delete"
                disabled={busy}
                onClick={() => change(l.sku, 0)}
                aria-label="Удалить товар"
              >
                <Trash2 size={18} />
              </button>
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
export function Cart() {
  const { cart, checkout, busy } = useShop()
  if (!cart.quantity)
    return (
      <Blank title="В корзине пока пусто">Добавьте товар из каталога, чтобы оформить заказ.</Blank>
    )
  return (
    <section className="section">
      <h1>Корзина</h1>
      <div className="basket">
        <div className="surface panel">
          <Rows value={cart} edit />
        </div>
        <aside className="surface panel">
          <Total value={cart} />
          <p>Демонстрационный заказ. Деньги не спишутся.</p>
          <button className="primary w-full" disabled={busy} onClick={checkout}>
            Оформить заказ <ArrowRight size={18} />
          </button>
        </aside>
      </div>
    </section>
  )
}
export function Receipt() {
  const { orders } = useShop(),
    { id } = useParams()
  const value = orders.find((o) => String(o.id) === id)
  if (!value) return <Blank title="Чек не найден" />
  return (
    <section className="surface receipt panel">
      <span className="logo">Kapsi</span>
      <h1>Чек № {value.id}</h1>
      <p>{date(value.createdAt)}</p>
      <div className="confirmed">
        <CheckCircle2 size={18} />
        Заказ оформлен
      </div>
      <Rows value={value} />
      <Total value={value} />
      <p>Демонстрационный чек. Без оплаты и фискальной регистрации.</p>
      <div className="flex flex-wrap items-center gap-5 mt-6">
        <button className="primary" onClick={() => window.print()}>
          <Printer size={18} />
          Печать / PDF
        </button>
        <Link to="/account" className="link">
          Мои заказы <ArrowRight size={18} />
        </Link>
      </div>
    </section>
  )
}
export function Account() {
  const { user, logout, orders } = useShop()
  return (
    <section className="section">
      <div className="surface panel flex items-center justify-between flex-wrap gap-5">
        <div className="break-all">
          <h1>{user.name}</h1>
          <p>{user.email}</p>
        </div>
        <button onClick={logout} className="chip">
          <LogOut size={17} /> Выйти
        </button>
      </div>
      {user.isRoot && (
        <Link className="primary mt-5" to="/admin">
          Управление магазином <ArrowRight size={18} />
        </Link>
      )}
      <h2 className="mt-10 mb-5">История заказов</h2>
      {orders.length ? (
        orders.map((o) => (
          <Link key={o.id} className="surface panel history" to={'/receipt/' + o.id}>
            <div>
              <b>Заказ № {o.id}</b>
              <p>{date(o.createdAt)}</p>
            </div>
            <Total value={o} />
            <ArrowRight size={20} />
          </Link>
        ))
      ) : (
        <Blank title="Здесь появятся ваши заказы">
          После оформления вы сможете открыть и распечатать чек.
        </Blank>
      )}
    </section>
  )
}
