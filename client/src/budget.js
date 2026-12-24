const categories = [
  [/iphone|айфон|смартфон|телефон/i, 'iPhone'],
  [/mac|макбук|ноутбук|компьютер/i, 'Mac'],
  [/ipad|айпад|планшет/i, 'iPad'],
  [/науш|airpods|эйрпод/i, 'AirPods'],
  [/час|watch/i, 'Apple Watch'],
  [/колонк|homepod|телевизор|приставк/i, 'ТВ и дом'],
  [/vision|гарнитур/i, 'Vision'],
  [/чехол|заряд|кабел|клавиатур|мышь|стилус|аксессуар/i, 'Аксессуары'],
]
const intent = [
  [/чехол/i, /чехол/i],
  [/кабел/i, /кабел/i],
  [/заряд|адаптер/i, /заряд|адаптер/i],
  [/стилус|pencil/i, /pencil/i],
  [/клавиатур/i, /keyboard/i],
  [/мышь|мышк/i, /mouse/i],
  [/ноутбук|макбук|macbook/i, /macbook/i],
  [/колонк|homepod/i, /homepod/i],
  [/приставк|apple tv/i, /apple tv/i],
]
export function recommend(products, input) {
  const s = input
    .toLowerCase()
    .replace(/(\d)[\s  ]+(?=\d{3}(?!\d))/g, '$1')
    .replace(/(\d)[.,](\d{3})(?!\d)/g, '$1$2')
  const amounts = Array.from(s.matchAll(/(\d+(?:[.,]\d+)?)\s*(млн|миллион|тыс|[kк])?/gi))
  const match = amounts.findLast((m) => m[2] || Number(m[1]) >= 1000) ?? amounts.at(-1)
  if (!match) return { message: 'Укажите бюджет в тенге. Например, «наушники до 130 тысяч».' }
  const budget =
    Number(match[1].replace(',', '.')) * (match[2] ? (match[2].startsWith('м') ? 1e6 : 1e3) : 1)
  const type = intent.find(([re]) => re.test(s))?.[1]
  const category = categories.find(([re]) => re.test(s))?.[1]
  const filtered = products.filter((p) =>
    type ? type.test(p.name) : !category || p.category === category,
  )
  const options = filtered.filter((p) => p.price <= budget).sort((a, b) => b.price - a.price)
  const unique = Array.from(new Set(options.map((x) => x.category))).map((cat) =>
    options.find((x) => x.category === cat),
  )
  const items = [...new Set([...unique, ...options])].slice(0, 3)
  const min = Math.min(...filtered.map((p) => p.price))
  return { budget, items, min, category }
}
