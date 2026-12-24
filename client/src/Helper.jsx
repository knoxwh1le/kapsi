import { useState, useRef, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { createPortal } from 'react-dom'
import { Sparkles, X, ArrowUp } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { money, useShop, photo } from './shop'
import { recommend } from './budget'
import { Lens } from './Glass'

export function Helper() {
  const [open, toggle] = useState(false)
  const [history, set] = useState([])
  const [input, write] = useState('')
  const { products } = useShop()
  const messages = useRef()
  const location = useLocation()
  useEffect(() => toggle(false), [location])
  useEffect(() => {
    if (open) {
      messages.current.scrollTop = messages.current.scrollHeight
      const leave = (e) => {
        if (e.key === 'Escape') toggle(false)
      }
      window.addEventListener('keydown', leave)
      return () => window.removeEventListener('keydown', leave)
    }
  }, [history, open])
  function send(value) {
    if (!value.trim()) return
    const { items, message, budget, min, category } = recommend(products, value)
    set([
      ...history,
      {
        value,
        items,
        message:
          message ||
          (items.length
            ? 'Варианты до ' + money(budget) + ':'
            : 'Подходящих вариантов нет. Цены начинаются от ' + money(min) + '.'),
      },
    ])
    write('')
  }
  return (
    <div className="helper">
      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.aside
              className="chat surface"
              initial={{ opacity: 0, y: 15, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10 }}
            >
              <div className="flex items-center gap-3">
                <Sparkles className="text-blue-600" />
                <h3>Подбор по бюджету</h3>
                <button
                  className="round ml-auto"
                  aria-label="Закрыть помощника"
                  onClick={() => toggle(false)}
                >
                  <X size={20} />
                </button>
              </div>
              <small>Локальный подбор без подключения к ИИ</small>
              <div ref={messages} className="messages" aria-live="polite">
                <p>Какой у вас бюджет? Можно указать и тип техники.</p>
                {history.length === 0 &&
                  ['До 250 000 ₸', 'iPhone до 500 тысяч', 'Наушники до 130 000 ₸'].map((s) => (
                    <button key={s} className="chip" onClick={() => send(s)}>
                      {s}
                    </button>
                  ))}
                {history.map(({ value, items, message }, i) => (
                  <div key={i}>
                    <div className="sent">{value}</div>
                    <p>{message}</p>
                    {items?.map((p) => (
                      <Link key={p.id} to={'/product/' + p.id} onClick={() => toggle(false)}>
                        <img src={photo(p.image)} alt="" />
                        <div>
                          {p.name}
                          <br />
                          <strong>{money(p.price)}</strong>
                        </div>
                      </Link>
                    ))}
                  </div>
                ))}
              </div>
              <form
                className="chat-input"
                onSubmit={(e) => {
                  e.preventDefault()
                  send(input)
                }}
              >
                <input
                  placeholder="Например, до 300 000 ₸"
                  maxLength="150"
                  value={input}
                  onChange={(e) => write(e.target.value)}
                  autoFocus
                />
                <button aria-label="Отправить" className="round">
                  <ArrowUp size={18} />
                </button>
              </form>
            </motion.aside>
          )}
        </AnimatePresence>,
        document.body,
      )}
      <button
        className="helper-btn glass"
        aria-label="Помощник по бюджету"
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        <Lens radius={25} />
        <Sparkles size={19} />
        <span>Помощник</span>
      </button>
    </div>
  )
}
