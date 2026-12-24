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
  { Ультрамарин: 32, Бирюзовый: 31, Розовый: 26, Чёрный: 25 },
  basic,
)
mac(
  'air13',
  'MacBook Air 13″',
  549990,
  'Liquid Retina 13,6″ · M4 · 16 ГБ объединённой памяти',
  { Голубой: 55, 'Тёмная ночь': 53, Серебристый: 54 },
  pro,
)
pods(
  'podspro2',
  'AirPods Pro 2',
  119990,
  'Активное шумоподавление · Адаптивный звук · Футляр MagSafe USB-C',
  5,
)
watch(
  's10',
  'Apple Watch Series 10',
  219990,
  '42 мм · OLED-дисплей с широким углом обзора · GPS',
  92,
)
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
  { Голубой: 35, Лаванда: 34, Шалфей: 36 },
  [256, 512],
)
phone('air', 'iPhone Air', 589990, '6,5″ · Титановый корпус · A19 Pro', 47, pro)
phone('17e', 'iPhone 17e', 379990, 'Super Retina XDR · MagSafe · USB-C', 45, [256, 512])
phone('18pro', 'iPhone 18 Pro', 849990, 'ProMotion · Система камер Pro · USB-C', 46, pro)
phone(
  '18promax',
  'iPhone 18 Pro Max',
  929990,
  'Большой дисплей · Система камер Pro · USB-C',
  46,
  max,
)
phone('duo', 'iPhone Duo', 1199990, 'Складной смартфон · Два экрана · USB-C', 48, pro)
phone('16plus', 'iPhone 16 Plus', 459990, '6,7″ OLED · A18 · Камера 48 Мп', 27, basic)
phone(
  '16pro',
  'iPhone 16 Pro',
  569990,
  '6,3″ · A18 Pro · Телеобъектив 5×',
  { 'Натуральный титан': 30, 'Пустынный титан': 28 },
  [...basic, 1024],
)
phone('16promax', 'iPhone 16 Pro Max', 639990, '6,9″ · A18 Pro · Титановый корпус', 29, pro)
phone('16e', 'iPhone 16e', 319990, '6,1″ OLED · A18 · Камера Fusion', 33, basic)
phone('15', 'iPhone 15', 339990, '6,1″ · A16 Bionic · Dynamic Island', 21, basic)
phone('15plus', 'iPhone 15 Plus', 379990, '6,7″ · A16 Bionic · USB-C', 22, basic)
phone(
  '15pro',
  'iPhone 15 Pro',
  469990,
  '6,1″ ProMotion · A17 Pro · USB-C',
  { 'Синий титан': 81, 'Натуральный титан': 82 },
  [...basic, 1024],
)
phone('15promax', 'iPhone 15 Pro Max', 529990, '6,7″ ProMotion · A17 Pro · Зум 5×', 24, pro)
phone('14', 'iPhone 14', 279990, '6,1″ · A15 Bionic · Режим «Киноэффект»', 79, basic)
phone('14plus', 'iPhone 14 Plus', 319990, '6,7″ · A15 Bionic · Двойная камера', 80, basic)
phone('14pro', 'iPhone 14 Pro', 359990, '6,1″ ProMotion · A16 Bionic · Dynamic Island', 94, [
  ...basic,
  1024,
])
phone('14promax', 'iPhone 14 Pro Max', 409990, '6,7″ ProMotion · A16 Bionic · Камера 48 Мп', 95, [
  ...basic,
  1024,
])
phone('13', 'iPhone 13', 229990, '6,1″ OLED · A15 Bionic · MagSafe', 18, basic)
phone('13mini', 'iPhone 13 mini', 209990, '5,4″ OLED · A15 Bionic · MagSafe', 76, basic)
phone('13pro', 'iPhone 13 Pro', 299990, '6,1″ ProMotion · A15 Bionic · Телекамера', 77, [
  ...basic,
  1024,
])
phone('13promax', 'iPhone 13 Pro Max', 349990, '6,7″ ProMotion · A15 Bionic · Телекамера', 78, [
  ...basic,
  1024,
])
phone('se', 'iPhone SE', 159990, '3-е поколение · 4,7″ · Touch ID', 49, [64, 128, 256])
mac(
  'air15',
  'MacBook Air 15″',
  669990,
  '15,3″ Liquid Retina · M4 · 16 ГБ объединённой памяти',
  56,
  pro,
)
mac('neo', 'MacBook Neo', 359990, 'Компактный ноутбук · Liquid Retina · USB-C', 52, [256, 512])
for (const inch of [14, 16])
  mac(
    'pro' + inch,
    'MacBook Pro ' + inch + '″',
    inch === 14 ? 959990 : 1299990,
    'Liquid Retina XDR · M4 Pro · 24 ГБ объединённой памяти',
    58,
    [512, 1024, 2048],
  )
mac('imac', 'iMac 24″', 759990, '4,5K Retina · M4 · 16 ГБ объединённой памяти', 11, pro)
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
pad('ipad', 'iPad', 209990, '11″ Liquid Retina · A16 · Wi-Fi', 12, basic)
pad('ipadmini', 'iPad mini', 299990, 'Компактный планшет · USB-C · Wi-Fi', 15, basic)
pad('ipadair11', 'iPad Air 11″', 359990, 'Liquid Retina · M3 · Поддержка Apple Pencil Pro', 13, [
  ...basic,
  1024,
])
pad('ipadair13', 'iPad Air 13″', 469990, 'Liquid Retina · M3 · Поддержка Apple Pencil Pro', 14, [
  ...basic,
  1024,
])
pad('ipadpro11', 'iPad Pro 11″', 579990, 'Ultra Retina XDR · M4 · Face ID', 16, max)
pad('ipadpro13', 'iPad Pro 13″', 759990, 'Ultra Retina XDR · M4 · Face ID', 17, max)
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
pods(
  'podsmax',
  'AirPods Max',
  319990,
  'Полноразмерные наушники · Пространственное аудио · USB-C',
  4,
)
watch('se3', 'Apple Watch SE 3', 149990, '40 мм · GPS · Отслеживание активности и сна', 74)
watch('s11', 'Apple Watch Series 11', 259990, '46 мм · Дисплей Always-On · GPS', 91)
watch(
  's12',
  'Apple Watch Series 12',
  289990,
  'Алюминиевый корпус · GPS · Мониторинг тренировок',
  72,
)
watch('ultra2', 'Apple Watch Ultra 2', 389990, '49 мм · Титан · Двухчастотный GPS', 75)
watch('ultra3', 'Apple Watch Ultra 3', 459990, '49 мм · Титан · GPS + Cellular', 93)
watch('ultra4', 'Apple Watch Ultra 4', 499990, 'Титан · GPS + Cellular · Спортивный ремешок', 73)
vision(
  'vision',
  'Apple Vision Pro',
  1999990,
  'Пространственный компьютер · Дисплеи micro-OLED · Управление взглядом',
  88,
  pro,
)
home('tv', 'Apple TV 4K', 89990, 'Медиаплеер · Dolby Vision · Пульт Siri Remote', 8, [64, 128])
home('homepod', 'HomePod', 169990, '2-е поколение · Пространственное аудио · AirPlay', 10)
home('homepodmini', 'HomePod mini', 57990, 'Компактная колонка · Звук на 360° · AirPlay', 9)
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
accessory('mouse', 'Magic Mouse', 45990, 'Для Mac · Multi-Touch · USB-C', 67)
accessory('keys', 'Magic Keyboard', 109990, 'Для Mac · Touch ID · Цифровой блок', 68)
accessory('trackpad', 'Magic Trackpad', 79990, 'Для Mac · Force Touch · Multi-Touch', 69)
accessory(
  'ipadkeys',
  'Magic Keyboard для iPad',
  179990,
  'Для iPad Pro 11″ · Трекпад · Подсветка',
  65,
)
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
  62,
)
accessory('thunder', 'Кабель Thunderbolt 4 Pro', 84990, 'Для Mac · До 40 Гбит/с · USB-C', 63)
accessory(
  'case',
  'Чехол для iPhone 18 Pro',
  32990,
  'Защита корпуса · Вырез под камеры · MagSafe',
  87,
)
accessory('band', 'Ремешок Apple Watch', 29990, 'Тканевый ремешок · Регулируемая длина', 86)
