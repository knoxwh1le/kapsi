const categories = [
  [/iphone|айфон|телефон|смартфон/i, 'iPhone'],
  [/mac|компьютер|ноутбук|макбук/i, 'Mac'],
  [/науш|airpods|эйрпод/i, 'AirPods'],
  [/час|watch/i, 'Apple Watch'],
]

// Запрос «чехол для айфона» не должен предлагать сам телефон.
const unavailable =
  /чехол|кабел|заряд|адаптер|стилус|pencil|клавиатур|мышь|мышк|ремеш|колонк|homepod|приставк|apple tv|ipad|айпад|планшет|телевизор|vision|аксессуар/i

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
export function recommend(products, input, budget = readBudget(input)) {
  if (!budget) return { items: [], message: 'Укажите бюджет в тенге цифрами' }
  // Из подходящих по цене моделей показываем три ближайшие к бюджету.
  const category = categories.find(([pattern]) => pattern.test(input))?.[1]
  const items = unavailable.test(input)
    ? []
    : products
        .filter((p) => p.price <= budget && (!category || p.category === category))
        .sort((a, b) => b.price - a.price)
        .slice(0, 3)

  if (!items.length) return { items, message: 'В этом бюджете нет подходящих товаров' }
  return { items, budget }
}
