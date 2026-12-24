// Prices are illustrative, in whole tenge. Each SKU is resolved on the server.
export const products = []
export const variants = new Map()
const memory = { 64: 0, 128: 30000, 256: 80000, 512: 170000, 1024: 310000, 2048: 550000 }
const capacity = (n) => (n >= 1024 ? n / 1024 + ' ТБ' : n + ' ГБ')
function group(category) {
  return (id, name, price, details, images, sizes = []) => {
    const colors = typeof images === 'number' ? [['', images]] : Object.entries(images)
    const options = []
    for (const [color, image] of colors) {
      for (const size of sizes.length ? sizes : [0]) {
        const sku = [id, image, size].join('-')
        const option = {
          sku,
          color,
          image,
          size: size ? capacity(size) : '',
          price: price + (size ? memory[size] - memory[sizes[0]] : 0),
        }
        options.push(option)
        variants.set(sku, { ...option, id, name })
      }
    }
    products.push({ id, name, price, category, details, options, image: options[0].image })
  }
}
const phone = group('iPhone'),
  mac = group('Mac'),
  pad = group('iPad'),
  watch = group('Apple Watch'),
  pods = group('AirPods'),
  vision = group('Vision'),
  home = group('ТВ и дом'),
  accessory = group('Аксессуары')
const basic = [128, 256, 512],
  pro = [256, 512, 1024],
  max = [...pro, 2048]
const dark = { 'Тёмно-синий': 38, Серебристый: 41, Оранжевый: 37 }
phone(
  '16',
  'iPhone 16',
  399990,
  '6,1″ Super Retina XDR · A18 · Двойная камера 48 Мп',
  { Ультрамарин: 32, Бирюзовый: 31, Розовый: 26, Чёрный: 25, Белый: 100 },
  basic,
)
mac(
  'air13',
  'MacBook Air 13″',
  549990,
  'Liquid Retina 13,6″ · M4 · 16 ГБ объединённой памяти',
  { Голубой: 55, 'Тёмная ночь': 53, Серебристый: 54, 'Сияющая звезда': 101 },
  pro,
)
pods(
  'podspro2',
  'AirPods Pro 2',
  119990,
  'Активное шумоподавление · Адаптивный звук · Футляр MagSafe USB-C',
  5,
)
watch('s10', 'Apple Watch Series 10', 219990, '42 мм · OLED-дисплей с широким углом обзора · GPS', {
  'Чёрный глянец': 92,
  Серебристый: 228,
  'Розовое золото': 229,
})
phone('17pro', 'iPhone 17 Pro', 699990, '6,3″ ProMotion · A19 Pro · Три камеры 48 Мп', dark, pro)
phone(
  '17promax',
  'iPhone 17 Pro Max',
  799990,
  '6,9″ ProMotion · A19 Pro · Три камеры 48 Мп',
  dark,
  max,
)
phone(
  '17',
  'iPhone 17',
  499990,
  '6,3″ ProMotion · A19 · Камера Center Stage',
  { Голубой: 35, Лаванда: 34, Шалфей: 36, Чёрный: 102, Белый: 103 },
  [256, 512],
)
phone(
  'air',
  'iPhone Air',
  589990,
  '6,5″ · Титановый корпус · A19 Pro',
  {
    'Небесно-голубой': 47,
    'Облачный белый': 104,
    'Светлое золото': 105,
    'Космический чёрный': 106,
  },
  pro,
)
phone(
  '17e',
  'iPhone 17e',
  379990,
  'Super Retina XDR · MagSafe · USB-C',
  { 'Нежно-розовый': 45, Белый: 107, Чёрный: 108 },
  [256, 512],
)
phone(
  '18pro',
  'iPhone 18 Pro',
  849990,
  'ProMotion · Система камер Pro · USB-C',
  { Ледниковый: 46, Бордовый: 109, Серебристый: 110, Чёрный: 111 },
  pro,
)
phone(
  '18promax',
  'iPhone 18 Pro Max',
  929990,
  'Большой дисплей · Система камер Pro · USB-C',
  { Ледниковый: 46, Бордовый: 109, Серебристый: 110, Чёрный: 111 },
  max,
)
phone(
  'duo',
  'iPhone Duo',
  1199990,
  'Складной смартфон · Два экрана · USB-C',
  { 'Звёздный белый': 48, 'Ночное небо': 112 },
  pro,
)
phone(
  '16plus',
  'iPhone 16 Plus',
  459990,
  '6,7″ OLED · A18 · Камера 48 Мп',
  { Бирюзовый: 27, Ультрамарин: 113, Розовый: 114, Белый: 115, Чёрный: 116 },
  basic,
)
phone(
  '16pro',
  'iPhone 16 Pro',
  569990,
  '6,3″ · A18 Pro · Телеобъектив 5×',
  { 'Натуральный титан': 30, 'Пустынный титан': 28, 'Чёрный титан': 117, 'Белый титан': 118 },
  [...basic, 1024],
)
phone(
  '16promax',
  'iPhone 16 Pro Max',
  639990,
  '6,9″ · A18 Pro · Титановый корпус',
  { 'Чёрный титан': 29, 'Натуральный титан': 119, 'Пустынный титан': 120, 'Белый титан': 121 },
  pro,
)
phone(
  '16e',
  'iPhone 16e',
  319990,
  '6,1″ OLED · A18 · Камера Fusion',
  { Белый: 33, Чёрный: 122 },
  basic,
)
phone(
  '15',
  'iPhone 15',
  339990,
  '6,1″ · A16 Bionic · Dynamic Island',
  { Голубой: 21, Зелёный: 123, Розовый: 124, Жёлтый: 125, Чёрный: 126 },
  basic,
)
phone(
  '15plus',
  'iPhone 15 Plus',
  379990,
  '6,7″ · A16 Bionic · USB-C',
  { Розовый: 22, Голубой: 127, Зелёный: 128, Жёлтый: 129, Чёрный: 130 },
  basic,
)
phone(
  '15pro',
  'iPhone 15 Pro',
  469990,
  '6,1″ ProMotion · A17 Pro · USB-C',
  { 'Синий титан': 81, 'Натуральный титан': 82, 'Чёрный титан': 131, 'Белый титан': 132 },
  [...basic, 1024],
)
phone(
  '15promax',
  'iPhone 15 Pro Max',
  529990,
  '6,7″ ProMotion · A17 Pro · Зум 5×',
  { 'Синий титан': 24, 'Натуральный титан': 133, 'Чёрный титан': 134, 'Белый титан': 135 },
  pro,
)
phone(
  '14',
  'iPhone 14',
  279990,
  '6,1″ · A15 Bionic · Режим «Киноэффект»',
  {
    Голубой: 79,
    Фиолетовый: 136,
    Жёлтый: 137,
    Красный: 138,
    'Тёмная ночь': 139,
    'Сияющая звезда': 140,
  },
  basic,
)
phone(
  '14plus',
  'iPhone 14 Plus',
  319990,
  '6,7″ · A15 Bionic · Двойная камера',
  {
    Фиолетовый: 80,
    Голубой: 141,
    Жёлтый: 142,
    Красный: 143,
    'Тёмная ночь': 144,
    'Сияющая звезда': 145,
  },
  basic,
)
phone(
  '14pro',
  'iPhone 14 Pro',
  359990,
  '6,1″ ProMotion · A16 Bionic · Dynamic Island',
  { 'Тёмно-фиолетовый': 94, Золотой: 146, Серебристый: 147, 'Космический чёрный': 148 },
  [...basic, 1024],
)
phone(
  '14promax',
  'iPhone 14 Pro Max',
  409990,
  '6,7″ ProMotion · A16 Bionic · Камера 48 Мп',
  { Золотой: 95, 'Тёмно-фиолетовый': 149, Серебристый: 150, 'Космический чёрный': 151 },
  [...basic, 1024],
)
phone(
  '13',
  'iPhone 13',
  229990,
  '6,1″ OLED · A15 Bionic · MagSafe',
  {
    Синий: 18,
    Розовый: 152,
    Зелёный: 153,
    Красный: 154,
    'Тёмная ночь': 155,
    'Сияющая звезда': 156,
  },
  basic,
)
phone(
  '13mini',
  'iPhone 13 mini',
  209990,
  '5,4″ OLED · A15 Bionic · MagSafe',
  {
    Розовый: 76,
    Синий: 157,
    Зелёный: 158,
    Красный: 159,
    'Тёмная ночь': 160,
    'Сияющая звезда': 161,
  },
  basic,
)
phone(
  '13pro',
  'iPhone 13 Pro',
  299990,
  '6,1″ ProMotion · A15 Bionic · Телекамера',
  {
    'Небесно-голубой': 77,
    'Альпийский зелёный': 162,
    Графитовый: 163,
    Золотой: 164,
    Серебристый: 165,
  },
  [...basic, 1024],
)
phone(
  '13promax',
  'iPhone 13 Pro Max',
  349990,
  '6,7″ ProMotion · A15 Bionic · Телекамера',
  {
    'Альпийский зелёный': 78,
    'Небесно-голубой': 166,
    Графитовый: 167,
    Золотой: 168,
    Серебристый: 169,
  },
  [...basic, 1024],
)
phone(
  'se',
  'iPhone SE',
  159990,
  '3-е поколение · 4,7″ · Touch ID',
  { 'Тёмная ночь': 49, Красный: 170, 'Сияющая звезда': 171 },
  [64, 128, 256],
)
mac(
  'air15',
  'MacBook Air 15″',
  669990,
  '15,3″ Liquid Retina · M4 · 16 ГБ объединённой памяти',
  { 'Тёмная ночь': 56, Голубой: 172, Серебристый: 173, 'Сияющая звезда': 174 },
  pro,
)
mac(
  'neo',
  'MacBook Neo',
  359990,
  'Компактный ноутбук · Liquid Retina · USB-C',
  { Розовый: 52, Индиго: 175, Цитрусовый: 176, Серебристый: 177 },
  [256, 512],
)
for (const inch of [14, 16])
  mac(
    'pro' + inch,
    'MacBook Pro ' + inch + '″',
    inch === 14 ? 959990 : 1299990,
    'Liquid Retina XDR · M4 Pro · 24 ГБ объединённой памяти',
    { Серебристый: 58, 'Космический чёрный': 178 },
    [512, 1024, 2048],
  )
mac(
  'imac',
  'iMac 24″',
  759990,
  '4,5K Retina · M4 · 16 ГБ объединённой памяти',
  {
    Голубой: 11,
    Зелёный: 179,
    Серебристый: 180,
    Фиолетовый: 181,
    Жёлтый: 182,
    Розовый: 183,
    Оранжевый: 184,
  },
  pro,
)
mac('mini', 'Mac mini', 349990, 'Компактный компьютер · M4 · Thunderbolt 4', 50, pro)
mac(
  'studio',
  'Mac Studio',
  1249990,
  'M4 Max · 36 ГБ объединённой памяти · Thunderbolt 5',
  51,
  [512, 1024, 2048],
)
mac(
  'macpro',
  'Mac Pro',
  4199990,
  'M2 Ultra · 64 ГБ объединённой памяти · PCI Express',
  96,
  [1024, 2048],
)
mac('display', 'Studio Display', 899990, 'Монитор 27″ · Retina 5K · Шесть динамиков', 85)
pad(
  'ipad',
  'iPad',
  209990,
  '11″ Liquid Retina · A16 · Wi-Fi',
  { Голубой: 12, Розовый: 185, Жёлтый: 186, Серебристый: 187 },
  basic,
)
pad(
  'ipadmini',
  'iPad mini',
  299990,
  'Компактный планшет · USB-C · Wi-Fi',
  { 'Тёмная ночь': 15, 'Сияющая звезда': 188 },
  basic,
)
pad(
  'ipadair11',
  'iPad Air 11″',
  359990,
  'Liquid Retina · M3 · Поддержка Apple Pencil Pro',
  { Голубой: 13, Фиолетовый: 189, 'Сияющая звезда': 190, 'Серый космос': 191 },
  [...basic, 1024],
)
pad(
  'ipadair13',
  'iPad Air 13″',
  469990,
  'Liquid Retina · M3 · Поддержка Apple Pencil Pro',
  { Фиолетовый: 14, Голубой: 192, 'Сияющая звезда': 193, 'Серый космос': 194 },
  [...basic, 1024],
)
pad(
  'ipadpro11',
  'iPad Pro 11″',
  579990,
  'Ultra Retina XDR · M4 · Face ID',
  { 'Космический чёрный': 16, Серебристый: 195 },
  max,
)
pad(
  'ipadpro13',
  'iPad Pro 13″',
  759990,
  'Ultra Retina XDR · M4 · Face ID',
  { Серебристый: 17, 'Космический чёрный': 196 },
  max,
)
pods('pods4', 'AirPods 4', 74990, 'Открытая посадка · Чип H2 · USB-C', 1)
pods(
  'pods4anc',
  'AirPods 4 с ANC',
  99990,
  'Открытая посадка · Шумоподавление · Беспроводная зарядка',
  0,
)
pods('pods5', 'AirPods 5', 94990, 'Беспроводные наушники · Зарядный футляр · Bluetooth', 2)
pods('podspro3', 'AirPods Pro 3', 149990, 'Шумоподавление · Датчик пульса · Футляр MagSafe', 6)
pods('podsmax', 'AirPods Max', 319990, 'Полноразмерные наушники · Пространственное аудио · USB-C', {
  Голубой: 4,
  'Сияющая звезда': 197,
  Оранжевый: 198,
  Фиолетовый: 199,
  'Тёмная ночь': 200,
  Красный: 201,
})
watch('se3', 'Apple Watch SE 3', 149990, '40 мм · GPS · Отслеживание активности и сна', {
  'Тёмная ночь': 74,
  'Сияющая звезда': 236,
})
watch('s11', 'Apple Watch Series 11', 259990, '46 мм · Дисплей Always-On · GPS', {
  'Серый космос': 91,
  Серебристый: 230,
  'Чёрный глянец': 231,
  'Розовое золото': 232,
})
watch('s12', 'Apple Watch Series 12', 289990, 'Алюминиевый корпус · GPS · Мониторинг тренировок', {
  Чёрный: 72,
  'Тёмная бронза': 233,
  'Светлое золото': 234,
  'Серый космос': 235,
})
watch('ultra2', 'Apple Watch Ultra 2', 389990, '49 мм · Титан · Двухчастотный GPS', {
  'Натуральный титан': 75,
  'Чёрный титан': 237,
})
watch('ultra3', 'Apple Watch Ultra 3', 459990, '49 мм · Титан · GPS + Cellular', {
  'Чёрный титан': 93,
  'Натуральный титан': 238,
})
watch('ultra4', 'Apple Watch Ultra 4', 499990, 'Титан · GPS + Cellular · Спортивный ремешок', {
  'Чёрный титан': 73,
  'Натуральный титан': 239,
})
vision(
  'vision',
  'Apple Vision Pro',
  1999990,
  'Пространственный компьютер · Дисплеи micro-OLED · Управление взглядом',
  88,
  pro,
)
home('tv', 'Apple TV 4K', 89990, 'Медиаплеер · Dolby Vision · Пульт Siri Remote', 8, [64, 128])
home('homepod', 'HomePod', 169990, '2-е поколение · Пространственное аудио · AirPlay', {
  'Тёмная ночь': 10,
  Белый: 202,
})
home('homepodmini', 'HomePod mini', 57990, 'Компактная колонка · Звук на 360° · AirPlay', {
  Синий: 9,
  Белый: 203,
  Жёлтый: 204,
  Оранжевый: 205,
  'Тёмная ночь': 206,
  'Серый космос': 207,
})
accessory('tag', 'AirTag', 17990, 'Метка для вещей · Поиск в приложении «Локатор»', 7)
accessory(
  'pencilpro',
  'Apple Pencil Pro',
  74990,
  'Для совместимых iPad · Сжатие и вращение · Тактильная отдача',
  66,
)
accessory(
  'pencil',
  'Apple Pencil USB-C',
  45990,
  'Для совместимых iPad · Зарядка USB-C · Распознавание наклона',
  64,
)
accessory('mouse', 'Magic Mouse', 45990, 'Для Mac · Multi-Touch · USB-C', {
  Белый: 67,
  Чёрный: 208,
})
accessory('keys', 'Magic Keyboard', 109990, 'Для Mac · Touch ID · Цифровой блок', {
  Чёрный: 68,
  Белый: 209,
})
accessory('trackpad', 'Magic Trackpad', 79990, 'Для Mac · Force Touch · Multi-Touch', {
  Белый: 69,
  Чёрный: 210,
})
accessory('ipadkeys', 'Magic Keyboard для iPad', 179990, 'Для iPad Pro 11″ · Трекпад · Подсветка', {
  Чёрный: 65,
  Белый: 211,
})
accessory(
  'power',
  'Адаптер USB-C 20 Вт',
  12990,
  'Сетевой адаптер · Быстрая зарядка iPhone и iPad',
  59,
)
accessory(
  'magsafe',
  'Зарядка MagSafe',
  24990,
  'Магнитная зарядка · USB-C · Для совместимых iPhone',
  60,
)
accessory(
  'cable',
  'Кабель USB-C — MagSafe 3',
  27990,
  'Для MacBook · Длина 2 м · Плетёная оплётка',
  {
    Серебристый: 62,
    'Тёмная ночь': 212,
    'Космический чёрный': 213,
    'Сияющая звезда': 214,
    Голубой: 215,
    'Серый космос': 216,
  },
)
accessory('thunder', 'Кабель Thunderbolt 4 Pro', 84990, 'Для Mac · До 40 Гбит/с · USB-C', 63)
accessory('case', 'Чехол для iPhone 18 Pro', 32990, 'Защита корпуса · Вырез под камеры · MagSafe', {
  Бордовый: 87,
  Оливковый: 217,
  'Серо-коричневый': 218,
  'Серо-голубой': 219,
  Шелковичный: 220,
  Чёрный: 221,
})
accessory('band', 'Ремешок Apple Watch', 29990, 'Тканевый ремешок · Регулируемая длина', {
  'Бордовая клетка': 86,
  Бордовый: 222,
  Оливковый: 223,
  Малиновый: 224,
  'Песочная клетка': 225,
  'Серо-голубой': 226,
  Молочный: 227,
})
