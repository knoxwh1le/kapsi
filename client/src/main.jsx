import { createRoot } from 'react-dom/client'
import { useEffect } from 'react'
import { BrowserRouter, Link, Routes, Route, useLocation } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import '@fontsource-variable/inter'
import '@fontsource-variable/manrope'
import './style.css'
import { Provider, useShop } from './shop'
import { Header, Home, Catalog, Product, Blank } from './Store'
import { Cart, Account, Receipt } from './Orders'

function Member({ children }) {
  const { user, auth } = useShop()
  return user ? (
    children
  ) : (
    <div className="surface blank">
      <h2>Войдите в аккаунт</h2>
      <button className="primary" onClick={() => auth()}>
        Войти
      </button>
    </div>
  )
}
function App() {
  const location = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])
  return (
    <div
      className="shell"
      onPointerMove={(event) => {
        const glass = event.target.closest('.glass')
        if (!glass) return
        const bounds = glass.getBoundingClientRect()
        glass.style.setProperty('--glow', event.clientX - bounds.left + 'px')
      }}
    >
      <svg width="0" height="0" aria-hidden="true" className="absolute">
        <defs>
          <filter id="white-studio" colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -5 -5 -5 15 0" />
          </filter>
        </defs>
      </svg>
      <Header />
      <main key={location.pathname}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/catalog" element={<Catalog />} />
          <Route path="/product/:id" element={<Product />} />
          <Route
            path="/favorites"
            element={
              <Member>
                <Catalog saved />
              </Member>
            }
          />
          <Route
            path="/cart"
            element={
              <Member>
                <Cart />
              </Member>
            }
          />
          <Route
            path="/account"
            element={
              <Member>
                <Account />
              </Member>
            }
          />
          <Route
            path="/receipt/:id"
            element={
              <Member>
                <Receipt />
              </Member>
            }
          />
          <Route path="*" element={<Blank title="Страница не найдена" />} />
        </Routes>
      </main>
      <footer>
        <Link to="/" className="logo">
          Kapsi
        </Link>
        <span>Демонстрационный магазин · Цены в тенге</span>
      </footer>
    </div>
  )
}
createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <MotionConfig reducedMotion="user">
      <Provider>
        <App />
      </Provider>
    </MotionConfig>
  </BrowserRouter>,
)
