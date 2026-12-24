import { createContext, useContext, useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { X, Check, AlertCircle } from 'lucide-react'

const Shop = createContext(null)
export const useShop = () => useContext(Shop)
export const money = (n) => n.toLocaleString('ru-RU').replaceAll(' ', ' ') + ' ₸'
export const photo = (id) =>
  typeof id === 'string' && id.startsWith('upload-')
    ? '/api/images/' + id.slice(7)
    : '/images/' + id + '.webp'
export const empty = { quantity: 0, total: 0, lines: [] }
export const choice = (item) => [item.color, item.size].filter(Boolean).join(' · ')

export async function api(path, data) {
  const response = await fetch(
    '/api/' + path,
    data
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        }
      : {},
  )
  const json = await response.json()
  if (!response.ok) throw Object.assign(new Error(json.error), { status: response.status })
  return json
}

export function Provider({ children }) {
  const [products, setProducts] = useState([])
  const [account, setAccount] = useState({})
  const { user, cart = empty, favorites = [], orders = [] } = account
  const [pending, prompt] = useState(null)
  const [busy, setBusy] = useState(false)
  const [toast, notify] = useState(null)
  const [error, setError] = useState('')
  const [failed, setFailed] = useState(false)
  const [alerts, setAlerts] = useState({ count: 0, last: null })
  const [noticeError, setNoticeError] = useState(false)
  const lastAlert = useRef(0)
  const generation = useRef(0)
  const timer = useRef()
  const nav = useNavigate()
  const lock = useRef(false)
  function flash(message, warn = false) {
    clearTimeout(timer.current)
    notify({ message, warn })
    timer.current = setTimeout(() => notify(null), 2400)
  }
  useEffect(() => {
    Promise.all([api('products'), api('me')])
      .then(([items, state]) => {
        setProducts(items)
        setAccount(state)
      })
      .catch(() => setFailed(true))
  }, [])
  async function refreshProducts() {
    const ticket = ++generation.current
    const list = await api('products')
    if (ticket === generation.current) setProducts(list)
  }
  useEffect(() => {
    const update = () => refreshProducts().catch(() => {})
    window.addEventListener('focus', update)
    return () => window.removeEventListener('focus', update)
  }, [])
  useEffect(() => {
    if (!user) return
    let active = true,
      request = false
    async function poll() {
      if (request) return
      request = true
      try {
        const data = await api(user.isRoot ? 'admin/alerts' : 'session')
        if (!active) return
        if (!user.isRoot) {
          if (!data.id) {
            setAccount({})
            flash('Сеанс завершён. Войдите снова', true)
          } else if (data.id !== user.id || data.isRoot) location.reload()
          return
        }
        setNoticeError(false)
        setAlerts(data)
        if (data.last && data.last.id > lastAlert.current) {
          lastAlert.current = data.last.id
          flash('Новый заказ № ' + data.last.id + ' · ' + money(data.last.total))
        }
      } catch (e) {
        if (!active) return
        if (e.status === 401 || e.status === 403) setAccount({})
        else setNoticeError(true)
      } finally {
        request = false
      }
    }
    poll()
    const interval = setInterval(poll, user.isRoot ? 5000 : 15000)
    window.addEventListener('focus', poll)
    return () => {
      active = false
      clearInterval(interval)
      window.removeEventListener('focus', poll)
      lastAlert.current = 0
      setAlerts({ count: 0, last: null })
    }
  }, [user?.id, user?.isRoot])
  function auth(action = {}) {
    setError('')
    prompt(action)
  }
  async function run(fn) {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    try {
      await fn()
    } catch (e) {
      if (e.status === 401) {
        setAccount({})
        auth()
      }
      flash(e.message, true)
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  async function perform(action) {
    if (action.type === 'cart') {
      const update = await api('cart', action)
      setAccount((old) => ({ ...old, ...update }))
      if (action.show) flash('Товар в корзине')
    } else if (action.type === 'favorite') {
      const update = await api('favorite', action)
      setAccount((old) => ({ ...old, ...update }))
      flash(action.active ? 'Добавлено в избранное' : 'Удалено из избранного')
    } else if (action.to) nav(action.to)
  }
  const protect = (action) => (user ? run(() => perform(action)) : auth(action))
  const change = (sku, delta = 1, show = false) => protect({ type: 'cart', sku, delta, show })
  const favorite = (product) =>
    protect({ type: 'favorite', product, active: !favorites.includes(product) })
  function login(path, data) {
    run(async () => {
      let state
      try {
        state = await api(path, data)
      } catch (e) {
        setError(e.message)
        return
      }
      setAccount(state)
      prompt(null)
      await perform(pending)
    })
  }
  function logout() {
    run(async () => {
      await api('logout', {})
      setAccount({})
      nav('/')
      flash('Вы вышли из аккаунта')
    })
  }
  function checkout() {
    run(async () => {
      const order = await api('order', {
        items: cart.lines.map((l) => [l.sku, l.quantity, l.price]),
      })
      setAccount((old) => ({ ...old, cart: empty, orders: [order, ...old.orders] }))
      nav('/receipt/' + order.id)
    })
  }
  const ready = failed || products.length > 0
  useEffect(() => {
    const splash = document.getElementById('startup')
    if (!ready || !splash) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !splash.animate) {
      splash.remove()
      return
    }
    splash
      .animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(1.04)' }], {
        duration: 280,
        easing: 'ease-out',
        fill: 'forwards',
      })
      .finished.finally(() => splash.remove())
  }, [ready])
  if (failed)
    return (
      <div className="loading">
        Магазин недоступен
        <button className="primary" onClick={() => location.reload()}>
          Повторить
        </button>
      </div>
    )
  if (!products.length) return null
  return (
    <Shop.Provider
      value={{
        products,
        refreshProducts,
        alerts,
        setAlerts,
        noticeError,
        flash,
        user,
        cart,
        orders,
        favorites,
        change,
        favorite,
        auth,
        logout,
        checkout,
        busy,
      }}
    >
      {children}
      <AnimatePresence>
        {pending && (
          <SignIn
            key="signin"
            error={error}
            clear={() => setError('')}
            login={login}
            close={() => {
              if (!busy) prompt(null)
            }}
            action={pending}
          />
        )}
        {toast && (
          <motion.div
            key="notice"
            role="status"
            className="toast"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
          >
            {toast.warn ? <AlertCircle /> : <Check />}
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>
    </Shop.Provider>
  )
}

function SignIn({ close, login, error, clear, action }) {
  const [signup, toggle] = useState(false)
  const { busy } = useShop()
  const dialog = useRef()
  useEffect(() => {
    const el = dialog.current
    el.showModal()
    return () => el.close()
  }, [])
  function submit(e) {
    e.preventDefault()
    login(signup ? 'register' : 'login', Object.fromEntries(new FormData(e.currentTarget)))
  }
  return (
    <motion.dialog
      ref={dialog}
      initial={{ opacity: 0, y: 20, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10 }}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
      aria-labelledby="auth-title"
    >
      <form className="surface sign" onSubmit={submit}>
        <button type="button" className="round close" aria-label="Закрыть" onClick={close}>
          <X />
        </button>
        <span className="logo">Kapsi</span>
        <h2 id="auth-title">{signup ? 'Создать аккаунт' : 'Вход в аккаунт'}</h2>
        {action.type && (
          <p>
            После входа товар попадёт в {action.type === 'cart' ? 'вашу корзину' : 'избранное'}.
          </p>
        )}
        {signup && (
          <label>
            Имя
            <input name="name" autoComplete="name" required maxLength="60" />
          </label>
        )}
        <label>
          Электронная почта
          <input
            type="email"
            autoComplete="email"
            name="email"
            placeholder="mail@example.kz"
            required
          />
        </label>
        <label>
          Пароль
          <input
            type="password"
            autoComplete={signup ? 'new-password' : 'current-password'}
            name="password"
            minLength="6"
            placeholder="Минимум 6 символов"
            required
          />
        </label>
        {error && (
          <p role="alert" className="danger">
            {error}
          </p>
        )}
        <button disabled={busy} className="primary">
          {signup ? 'Зарегистрироваться' : 'Войти'}
        </button>
        <button
          disabled={busy}
          className="link"
          type="button"
          onClick={() => {
            toggle(!signup)
            clear()
          }}
        >
          {signup ? 'Уже есть аккаунт? Войти' : 'Создать аккаунт'}
        </button>
      </form>
    </motion.dialog>
  )
}
