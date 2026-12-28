export function money(value) {
  return value.toLocaleString('ru-RU') + ' ₸'
}

export function photo(item) {
  return '/images/' + item.image + '.webp'
}

export function description(item) {
  return [item.color, item.size].filter(Boolean).join(' · ')
}
