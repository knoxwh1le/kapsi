const colors = {
  Белый: '#fafbfc',
  Чёрный: '#242529',
  Серебристый: '#d5d8db',
  Золотой: '#eacfae',
  'Тёмная ночь': '#2e3c4e',
  'Сияющая звезда': '#ede4d5',
  'Розовое золото': '#edbba6',
  'Серый космос': '#88898e',
  'Космический чёрный': '#414147',
  'Чёрный глянец': '#202126',
  'Натуральный титан': '#b9afa3',
  'Пустынный титан': '#d8b499',
  'Чёрный титан': '#48474a',
  'Белый титан': '#efede9',
  'Синий титан': '#55637c',
  'Тёмно-синий': '#354466',
  Ультрамарин: '#8593fa',
  Бирюзовый: '#5cb1ad',
  Розовый: '#f299ba',
  Голубой: '#aecdeb',
  Оранжевый: '#f59246',
  Лаванда: '#d5c9f1',
  Шалфей: '#aabb92',
  'Небесно-голубой': '#c3d9ee',
  'Облачный белый': '#f9f8f3',
  'Светлое золото': '#efdfb9',
  'Нежно-розовый': '#f8d5dc',
  Ледниковый: '#c3cede',
  Бордовый: '#71343e',
  'Звёздный белый': '#efeee9',
  'Ночное небо': '#273041',
  Зелёный: '#8ac09c',
  Жёлтый: '#f9df7d',
  Фиолетовый: '#baa9d5',
  Красный: '#d82e40',
  'Тёмно-фиолетовый': '#675975',
  Синий: '#4b7996',
  'Альпийский зелёный': '#506653',
  Графитовый: '#686662',
  Индиго: '#39476e',
  Цитрусовый: '#e1e881',
  'Тёмная бронза': '#735140',
  Оливковый: '#716f4f',
  'Серо-коричневый': '#9a897a',
  'Серо-голубой': '#8192a7',
  Шелковичный: '#953a51',
  Малиновый: '#ba3c7c',
  Молочный: '#ede0cc',
  'Бордовая клетка': 'repeating-conic-gradient(#482535 0 25%,#ac737d 0 50%) 0 0/6px 6px',
  'Песочная клетка': 'repeating-conic-gradient(#ac7c46 0 25%,#ebc898 0 50%) 0 0/6px 6px',
}
export function ColorPicker({ options, selected, onChange, compact = false }) {
  const choices = options.filter((o) => o.size === selected.size && o.color)
  if (choices.length < 2) return null
  return (
    <fieldset className={compact ? 'swatches compact' : 'swatches'}>
      <legend className={compact ? 'sr-only' : ''}>
        Цвет · <span aria-live="polite">{selected.color}</span>
      </legend>
      <div>
        {choices.map((option) => (
          <button
            type="button"
            key={option.sku}
            title={option.color}
            aria-label={option.color}
            aria-pressed={selected.sku === option.sku}
            onClick={() => onChange(option)}
          >
            <i style={{ background: option.swatch || colors[option.color] || '#b5c5d3' }} />
            {!compact && <span>{option.color}</span>}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
