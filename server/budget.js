// Проверяем аксессуары первыми, чтобы «чехол для айфона» нашёл чехол.
const types = [
  [/чехол/i, /чехол/i],
  [/кабел/i, /кабель/i],
  [/заряд|адаптер/i, /заряд|адаптер/i],
  [/стилус|pencil/i, /pencil/i],
  [/клавиатур/i, /keyboard/i],
  [/мышь|мышк/i, /mouse/i],
  [/ремеш/i, /ремеш/i],
  [/ноутбук|макбук|macbook/i, /macbook/i],
  [/колонк|homepod/i, /homepod/i],
  [/приставк|apple tv/i, /apple tv/i],
]

const categories = [
  [/iphone|айфон|телефон|смартфон/i, 'iPhone'],
  [/mac|компьютер/i, 'Mac'],
  [/ipad|айпад|планшет/i, 'iPad'],
  [/науш|airpods|эйрпод/i, 'AirPods'],
  [/час|watch/i, 'Apple Watch'],
  [/телевизор/i, 'ТВ и дом'],
  [/vision|гарнитур/i, 'Vision'],
  [/аксессуар/i, 'Аксессуары'],
]

export function readBudget(input) {
  // Не принимаем номера моделей, года выпуска, память и разрешение за бюджет.
  const text = input
    .replace(/(?:iphone|айфон|ipad|айпад|airpods)\s*\d{1,2}(?!\d|[кk])/gi, '')
    .replace(/\d+\s*(гб|тб|gb|tb|мм|мп|год)/gi, '')
    .replace(/\b[48][kк](?![a-zа-я])/gi, '')
    .replace(/(\d)[\s.,]+(?=\d{3}\b)/g, '$1')
  const numbers =
    text.match(/\d+([.,]\d+)?\s*(млн|миллион|тыс|[кk](?![а-яa-z])|₸|тенге|тг)?/gi) || []
  const amount = numbers.findLast((n) => /[а-яk₸]/i.test(n) || Number(n) >= 1000)
  if (!amount) return null
  let budget = parseFloat(amount.replace(',', '.'))
  if (/млн|миллион/i.test(amount)) budget *= 1000000
  if (/тыс|к|k/i.test(amount)) budget *= 1000
  return Number.isSafeInteger(budget) && budget > 0 ? budget : null
}

// Резервный подбор без обращения к OpenRouter.
export function recommend(products, input) {
  const budget = readBudget(input)
  if (!budget) return { items: [], message: 'Укажите бюджет в тенге цифрами' }
  // Из подходящих по цене моделей показываем три ближайшие к бюджету.
  const type = types.find(([pattern]) => pattern.test(input))?.[1]
  const category = categories.find(([pattern]) => pattern.test(input))?.[1]
  const items = products
    .filter((p) => (type ? type.test(p.name) : !category || p.category === category))
    .filter((p) => p.price <= budget)
    .sort((a, b) => b.price - a.price)
    .slice(0, 3)

  if (!items.length) return { items, message: 'В этом бюджете нет подходящих товаров' }
  return { items, budget }
}
