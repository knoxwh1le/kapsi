import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { LayoutGrid, ShoppingBag, Sparkles, UserRound, X } from 'lucide-react'
import { Catalog, Product, Budget } from './Store'
import { Account, Cart, Receipt } from './Orders'
import '@fontsource-variable/inter'
import './style.css'

// Запрос без данных читает информацию, с данными — отправляет её на сервер.
async function api(path, data) {
  const options = data && {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }
  const response = await fetch('/api/' + path, options)
  const result = await response.json()
  if (!response.ok) throw new Error(result.error)
  return result
}

function App() {
  const navigate = useNavigate()
  const location = useLocation()
  const [products, setProducts] = useState([])
  const [account, setAccount] = useState({ user: null })
  const [afterLogin, setAfterLogin] = useState(null)
  const [budgetOpen, setBudgetOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    async function load() {
      const [account, catalog] = await Promise.all([api('me'), api('products')])
      setAccount(account)
      setProducts(catalog)
    }
    load().catch(() => setLoadError('Не удалось загрузить магазин. Обновите страницу.'))
  }, [])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  // Пользователь мог выйти или сменить аккаунт в другой вкладке.
  useEffect(() => {
    function refresh() {
      api('me')
        .then(setAccount)
        .catch(() => setMessage('Не удалось обновить аккаунт'))
    }
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [])

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(''), 2400)
    return () => clearTimeout(timer)
  }, [message])

  // Гость может выбрать товар сразу. После входа продолжим его действие.
  function requireLogin(action) {
    if (account.user) action()
    else setAfterLogin(() => action)
  }

  async function change(path, data) {
    if (busy) return
    setBusy(true)
    try {
      const result = await api(path, data)
      setAccount(await api('me'))
      if (path === 'logout') navigate('/')
      if (path === 'order') navigate('/receipt/' + result.id)
      if (path === 'cart' && data.delta === 1) setMessage('Товар в корзине')
    } catch (error) {
      setMessage(error.message)
      api('me')
        .then(setAccount)
        .catch(() => setMessage('Нет связи с магазином'))
    } finally {
      setBusy(false)
    }
  }

  if (!products.length) return <p className="loading">{loadError || 'Загрузка Kapsi…'}</p>
  const { user, cart, orders = [] } = account
  const shop = {
    products,
    add: (sku) => requireLogin(() => change('cart', { sku, delta: 1 })),
  }
  return (
    <>
      <header className="surface">
        <Link to="/" className="logo">
          Kapsi
        </Link>
        <Link className="nav" to="/catalog">
          <LayoutGrid />
          Каталог
        </Link>
        <button
          className="nav helper"
          aria-label="Помощник по бюджету"
          onClick={() => setBudgetOpen(true)}
        >
          <Sparkles />
          <span>Помощник</span>
        </button>
        <button
          aria-label={user ? 'Личный кабинет' : 'Войти'}
          onClick={() => requireLogin(() => navigate('/account'))}
        >
          <UserRound />
        </button>
        <button
          aria-label={'Корзина, ' + (cart?.quantity || 0)}
          onClick={() => requireLogin(() => navigate('/cart'))}
        >
          <ShoppingBag />
          {cart?.quantity > 0 && <b>{cart.quantity}</b>}
        </button>
      </header>

      <main key={location.pathname}>
        <Routes>
          <Route path="/" element={<Catalog {...shop} />} />
          <Route path="/catalog" element={<Catalog {...shop} />} />
          <Route path="/product/:id" element={<Product {...shop} />} />
          {user && (
            <>
              <Route path="/cart" element={<Cart cart={cart} change={change} busy={busy} />} />
              <Route
                path="/account"
                element={
                  <Account user={user} orders={orders} logout={() => change('logout', {})} />
                }
              />
              <Route path="/receipt/:id" element={<Receipt orders={orders} />} />
            </>
          )}
          <Route
            path="*"
            element={
              user ? (
                <Link to="/">На главную</Link>
              ) : (
                <button className="primary" onClick={() => requireLogin(() => {})}>
                  Войти в аккаунт
                </button>
              )
            }
          />
        </Routes>
      </main>

      {afterLogin && (
        <Modal close={() => setAfterLogin(null)}>
          <Login
            onSuccess={async () => {
              setAccount(await api('me'))
              setAfterLogin(null)
              afterLogin()
            }}
          />
        </Modal>
      )}
      {budgetOpen && (
        <Modal close={() => setBudgetOpen(false)}>
          <Budget
            suggest={(query) => api('advice', { query })}
            close={() => setBudgetOpen(false)}
          />
        </Modal>
      )}
      {message && (
        <div role="status" className="toast">
          {message}
        </div>
      )}
    </>
  )
}

function Modal({ children, close }) {
  const ref = useRef(null)
  useEffect(() => {
    ref.current.showModal()
  }, [])
  return (
    <dialog ref={ref} onCancel={close}>
      <button className="close" aria-label="Закрыть" onClick={close}>
        <X />
      </button>
      {children}
    </dialog>
  )
}

function Login({ onSuccess }) {
  const [signup, setSignup] = useState(false)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  async function submit(event) {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(event.target))
    setSending(true)
    try {
      await api(signup ? 'register' : 'login', data)
      await onSuccess()
    } catch (error) {
      setError(error.message)
      setSending(false)
    }
  }
  return (
    <form onSubmit={submit}>
      <h2>{signup ? 'Регистрация' : 'Вход в Kapsi'}</h2>
      {signup && (
        <label>
          Имя
          <input name="name" autoComplete="name" required maxLength={60} />
        </label>
      )}
      <label>
        Почта
        <input name="email" type="email" autoComplete="email" required />
      </label>
      <label>
        Пароль
        <input
          name="password"
          type="password"
          autoComplete={signup ? 'new-password' : 'current-password'}
          required
          minLength={6}
        />
        {signup && (
          <small>Пароль хранится открыто. Придумайте учебный пароль, который нигде не используете.</small>
        )}
      </label>
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={sending}>
        {signup ? 'Зарегистрироваться' : 'Войти'}
      </button>
      <button
        type="button"
        className="link"
        onClick={() => {
          setSignup(!signup)
          setError('')
        }}
      >
        {signup ? 'Уже есть аккаунт' : 'Создать аккаунт'}
      </button>
    </form>
  )
}

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
)
