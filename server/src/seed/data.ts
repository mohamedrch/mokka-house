/**
 * DEMONSTRATION CONTENT
 * Mokka House is a fictional café. All products, descriptions, prices (MAD), address
 * and contact details below are sample data for portfolio/demo purposes only.
 * Everything is editable from the admin dashboard after seeding.
 */
import type { Localized } from '../models/localized.js';

const L = (fr: string, en: string, ar: string): Localized => ({ fr, en, ar });

type Choice = { label: Localized; priceDelta: number };
type Group = { name: Localized; kind: 'single' | 'multiple'; required: boolean; choices: Choice[] };
type Size = { label: Localized; price: number };

export interface SeedProduct {
  slug: string;
  category: string;
  name: Localized;
  description: Localized;
  ingredients?: Localized;
  allergens?: string[];
  price: number;
  sizes?: Size[];
  optionGroups?: Group[];
  badge?: Localized;
  featured?: boolean;
  seasonal?: boolean;
  available?: boolean;
}

/* ── Reusable option presets ─────────────────────────────────── */
const hotSizes = (base: number): Size[] => [
  { label: L('Petit', 'Small', 'صغير'), price: base },
  { label: L('Moyen', 'Medium', 'متوسط'), price: base + 4 },
  { label: L('Grand', 'Large', 'كبير'), price: base + 8 },
];
const coldSizes = (base: number): Size[] => [
  { label: L('Normal', 'Regular', 'عادي'), price: base },
  { label: L('Grand', 'Large', 'كبير'), price: base + 6 },
];
const juiceSizes = (base: number): Size[] => [
  { label: L('Normal · 33 cl', 'Regular · 33 cl', 'عادي · 33 سل'), price: base },
  { label: L('Grand · 50 cl', 'Large · 50 cl', 'كبير · 50 سل'), price: base + 8 },
];

const milk: Group = {
  name: L('Lait', 'Milk', 'الحليب'),
  kind: 'single',
  required: false,
  choices: [
    { label: L("Lait d'avoine", 'Oat milk', 'حليب الشوفان'), priceDelta: 5 },
    { label: L("Lait d'amande", 'Almond milk', 'حليب اللوز'), priceDelta: 5 },
    { label: L('Sans lactose', 'Lactose-free', 'خالٍ من اللاكتوز'), priceDelta: 3 },
  ],
};
const coffeeExtras: Group = {
  name: L('Suppléments', 'Extras', 'إضافات'),
  kind: 'multiple',
  required: false,
  choices: [
    { label: L('Shot d’espresso supplémentaire', 'Extra espresso shot', 'جرعة إسبريسو إضافية'), priceDelta: 6 },
    { label: L('Sirop vanille', 'Vanilla syrup', 'شراب الفانيليا'), priceDelta: 5 },
    { label: L('Sirop caramel', 'Caramel syrup', 'شراب الكراميل'), priceDelta: 5 },
    { label: L('Sirop noisette', 'Hazelnut syrup', 'شراب البندق'), priceDelta: 5 },
  ],
};
const ice: Group = {
  name: L('Glace', 'Ice', 'الثلج'),
  kind: 'single',
  required: true,
  choices: [
    { label: L('Glace normale', 'Regular ice', 'ثلج عادي'), priceDelta: 0 },
    { label: L('Peu de glace', 'Less ice', 'ثلج قليل'), priceDelta: 0 },
    { label: L('Sans glace', 'No ice', 'بدون ثلج'), priceDelta: 0 },
  ],
};
const coldToppings: Group = {
  name: L('Toppings', 'Toppings', 'إضافات'),
  kind: 'multiple',
  required: false,
  choices: [
    { label: L('Mousse de lait froide', 'Cold foam', 'رغوة حليب باردة'), priceDelta: 5 },
    { label: L('Crème fouettée', 'Whipped cream', 'كريمة مخفوقة'), priceDelta: 4 },
    { label: L('Sirop vanille', 'Vanilla syrup', 'شراب الفانيليا'), priceDelta: 5 },
  ],
};
const teaSugar: Group = {
  name: L('Sucre', 'Sugar', 'السكر'),
  kind: 'single',
  required: true,
  choices: [
    { label: L('Sucré traditionnel', 'Traditionally sweet', 'محلّى تقليديًا'), priceDelta: 0 },
    { label: L('Peu sucré', 'Lightly sweet', 'قليل السكر'), priceDelta: 0 },
    { label: L('Sans sucre', 'No sugar', 'بدون سكر'), priceDelta: 0 },
  ],
};
const teaPot = (base: number): Size[] => [
  { label: L('Théière individuelle', 'Pot for one', 'براد لشخص واحد'), price: base },
  { label: L('Théière à partager (2–3)', 'Sharing pot (2–3)', 'براد للمشاركة (2–3)'), price: base + 16 },
];
const smoothieExtras: Group = {
  name: L('Suppléments', 'Extras', 'إضافات'),
  kind: 'multiple',
  required: false,
  choices: [
    { label: L('Amandes grillées', 'Toasted almonds', 'لوز محمص'), priceDelta: 5 },
    { label: L('Dattes Medjool', 'Medjool dates', 'تمر المجهول'), priceDelta: 4 },
    { label: L('Miel de thym', 'Thyme honey', 'عسل الزعتر'), priceDelta: 4 },
    { label: L("Lait d'avoine", 'Oat milk', 'حليب الشوفان'), priceDelta: 5 },
  ],
};
const breakfastDrink: Group = {
  name: L('Boisson incluse', 'Included drink', 'المشروب المرافق'),
  kind: 'single',
  required: true,
  choices: [
    { label: L('Thé à la menthe', 'Mint tea', 'أتاي بالنعناع'), priceDelta: 0 },
    { label: L('Café crème', 'Café crème', 'قهوة بالحليب'), priceDelta: 0 },
    { label: L('Espresso', 'Espresso', 'إسبريسو'), priceDelta: 0 },
    { label: L("Jus d'orange pressé", 'Fresh orange juice', 'عصير برتقال طازج'), priceDelta: 6 },
  ],
};

/* ── Categories ─────────────────────────────────────────────── */
export const seedCategories = [
  {
    slug: 'coffee',
    name: L('Cafés', 'Coffee', 'القهوة'),
    description: L(
      'Espresso torréfié en petits lots, extrait avec précision.',
      'Small-batch roasted espresso, pulled with precision.',
      'إسبريسو محمّص على دفعات صغيرة ومستخلص بدقة.',
    ),
  },
  {
    slug: 'cold-drinks',
    name: L('Boissons fraîches', 'Cold drinks', 'مشروبات باردة'),
    description: L(
      'Infusions à froid et classiques glacés pour les après-midis chauds.',
      'Slow cold brews and iced classics for warm afternoons.',
      'تخمير بارد بطيء وكلاسيكيات مثلّجة لأمسيات الصيف.',
    ),
  },
  {
    slug: 'moroccan-tea',
    name: L('Thé marocain', 'Moroccan tea', 'الأتاي المغربي'),
    description: L(
      'Servi à la théière, versé de haut, comme à la maison.',
      'Served by the pot and poured from high, just like at home.',
      'يُقدَّم في البراد ويُصبّ من الأعلى، كما في البيت.',
    ),
  },
  {
    slug: 'fresh-juices',
    name: L('Jus & smoothies', 'Juices & smoothies', 'عصائر وسموذي'),
    description: L(
      'Pressés à la commande avec les fruits du marché.',
      'Pressed to order with fruit from the market.',
      'تُعصر عند الطلب بفواكه السوق الطازجة.',
    ),
  },
  {
    slug: 'breakfast-brunch',
    name: L('Petit-déjeuner & brunch', 'Breakfast & brunch', 'الفطور والبرانش'),
    description: L(
      'Servi toute la journée, préparé minute.',
      'Served all day, cooked to order.',
      'يُقدَّم طوال اليوم ويُحضَّر عند الطلب.',
    ),
  },
  {
    slug: 'desserts',
    name: L('Desserts', 'Desserts', 'الحلويات'),
    description: L(
      'Pâtisseries maison, à partager — ou pas.',
      'House-made sweets, for sharing — or not.',
      'حلويات منزلية الصنع للمشاركة… أو لا.',
    ),
  },
];

/* ── Products ───────────────────────────────────────────────── */
export const seedProducts: SeedProduct[] = [
  // COFFEE
  {
    slug: 'espresso',
    category: 'coffee',
    name: L('Espresso', 'Espresso', 'إسبريسو'),
    description: L(
      'Notre assemblage maison : chocolat noir, noisette grillée et une finale de fruits rouges.',
      'Our house blend: dark chocolate, toasted hazelnut and a red-berry finish.',
      'خلطتنا الخاصة: شوكولاتة داكنة، بندق محمص ولمسة أخيرة من التوت الأحمر.',
    ),
    ingredients: L('Assemblage Brésil & Éthiopie, 18 g', 'Brazil & Ethiopia blend, 18 g', 'خلطة البرازيل وإثيوبيا، 18 غ'),
    allergens: ['caffeine'],
    price: 18,
  },
  {
    slug: 'double-espresso',
    category: 'coffee',
    name: L('Double espresso', 'Double espresso', 'إسبريسو مزدوج'),
    description: L(
      'Deux shots, plus de corps et de profondeur pour les matins exigeants.',
      'Two shots — more body and depth for demanding mornings.',
      'جرعتان لقوام أغنى وعمق أكبر في الصباحات الطويلة.',
    ),
    ingredients: L('Assemblage maison, 36 g', 'House blend, 36 g', 'الخلطة الخاصة، 36 غ'),
    allergens: ['caffeine'],
    price: 23,
  },
  {
    slug: 'americano',
    category: 'coffee',
    name: L('Americano', 'Americano', 'أمريكانو'),
    description: L(
      'Espresso allongé d’eau chaude, net et aromatique.',
      'Espresso lengthened with hot water — clean and aromatic.',
      'إسبريسو ممدود بالماء الساخن، صافٍ وعطري.',
    ),
    allergens: ['caffeine'],
    price: 22,
    sizes: hotSizes(22),
    optionGroups: [coffeeExtras],
  },
  {
    slug: 'cappuccino',
    category: 'coffee',
    name: L('Cappuccino', 'Cappuccino', 'كابتشينو'),
    description: L(
      'Espresso, lait texturé et une mousse soyeuse, saupoudrée de cacao.',
      'Espresso, textured milk and silky foam with a dusting of cocoa.',
      'إسبريسو مع حليب مُخفوق ورغوة حريرية ورشة كاكاو.',
    ),
    ingredients: L('Espresso, lait entier, cacao', 'Espresso, whole milk, cocoa', 'إسبريسو، حليب كامل الدسم، كاكاو'),
    allergens: ['dairy', 'caffeine'],
    price: 26,
    sizes: hotSizes(26),
    optionGroups: [milk, coffeeExtras],
  },
  {
    slug: 'flat-white',
    category: 'coffee',
    name: L('Flat white', 'Flat white', 'فلات وايت'),
    description: L(
      'Double ristretto et micro-mousse veloutée. Intense et doux à la fois.',
      'Double ristretto with velvety micro-foam. Intense yet smooth.',
      'ريستريتو مزدوج مع رغوة ناعمة كالمخمل. قوي وناعم في آن واحد.',
    ),
    ingredients: L('Double ristretto, lait entier', 'Double ristretto, whole milk', 'ريستريتو مزدوج، حليب كامل الدسم'),
    allergens: ['dairy', 'caffeine'],
    price: 28,
    optionGroups: [milk, coffeeExtras],
  },
  {
    slug: 'cafe-latte',
    category: 'coffee',
    name: L('Café latte', 'Café latte', 'كافيه لاتيه'),
    description: L(
      'Espresso et beaucoup de lait chaud, pour une tasse ronde et réconfortante.',
      'Espresso with plenty of steamed milk — round and comforting.',
      'إسبريسو مع الكثير من الحليب الساخن، كوب دافئ ومريح.',
    ),
    ingredients: L('Espresso, lait entier', 'Espresso, whole milk', 'إسبريسو، حليب كامل الدسم'),
    allergens: ['dairy', 'caffeine'],
    price: 28,
    sizes: hotSizes(28),
    optionGroups: [milk, coffeeExtras],
  },
  {
    slug: 'mocha',
    category: 'coffee',
    name: L('Mocha', 'Mocha', 'موكا'),
    description: L(
      'Espresso, chocolat noir fondu et lait chaud. Le dessert dans la tasse.',
      'Espresso, melted dark chocolate and steamed milk. Dessert in a cup.',
      'إسبريسو مع شوكولاتة داكنة ذائبة وحليب ساخن. حلوى في فنجان.',
    ),
    ingredients: L('Espresso, chocolat noir 70 %, lait', 'Espresso, 70% dark chocolate, milk', 'إسبريسو، شوكولاتة داكنة 70٪، حليب'),
    allergens: ['dairy', 'caffeine', 'soy'],
    price: 32,
    sizes: hotSizes(32),
    optionGroups: [milk, coffeeExtras],
  },
  {
    slug: 'spanish-latte',
    category: 'coffee',
    name: L('Spanish latte', 'Spanish latte', 'سبانيش لاتيه'),
    description: L(
      'Notre signature : espresso, lait et une touche de lait concentré sucré.',
      'Our signature: espresso, milk and a touch of sweetened condensed milk.',
      'توقيعنا الخاص: إسبريسو وحليب مع لمسة من الحليب المكثف المحلّى.',
    ),
    ingredients: L('Espresso, lait, lait concentré sucré', 'Espresso, milk, condensed milk', 'إسبريسو، حليب، حليب مكثف'),
    allergens: ['dairy', 'caffeine'],
    price: 32,
    sizes: hotSizes(32),
    optionGroups: [milk, coffeeExtras],
    badge: L('Signature', 'Signature', 'توقيعنا'),
    featured: true,
  },
  {
    slug: 'amlou-latte',
    category: 'coffee',
    name: L('Latte à l’amlou', 'Amlou latte', 'لاتيه بالأملو'),
    description: L(
      'Édition de saison : espresso, lait et amlou maison — amande, huile d’argan et miel.',
      'Seasonal edition: espresso, milk and house amlou — almond, argan oil and honey.',
      'إصدار موسمي: إسبريسو وحليب مع أملو منزلي — لوز وزيت أركان وعسل.',
    ),
    ingredients: L('Espresso, lait, amandes, huile d’argan, miel', 'Espresso, milk, almonds, argan oil, honey', 'إسبريسو، حليب، لوز، زيت أركان، عسل'),
    allergens: ['dairy', 'nuts', 'caffeine'],
    price: 34,
    sizes: hotSizes(34),
    optionGroups: [milk],
    badge: L('Nouveau', 'New', 'جديد'),
    featured: true,
    seasonal: true,
  },

  // COLD DRINKS
  {
    slug: 'iced-latte',
    category: 'cold-drinks',
    name: L('Iced latte', 'Iced latte', 'آيس لاتيه'),
    description: L(
      'Espresso versé sur lait froid et glaçons. Simple, frais, parfait.',
      'Espresso poured over cold milk and ice. Simple, fresh, perfect.',
      'إسبريسو يُسكب فوق حليب بارد وثلج. بسيط ومنعش ومثالي.',
    ),
    allergens: ['dairy', 'caffeine'],
    price: 30,
    sizes: coldSizes(30),
    optionGroups: [ice, milk, coldToppings],
  },
  {
    slug: 'iced-americano',
    category: 'cold-drinks',
    name: L('Iced americano', 'Iced americano', 'آيس أمريكانو'),
    description: L(
      'Double espresso, eau fraîche et glace. Désaltérant et vif.',
      'Double espresso, cold water and ice. Bright and refreshing.',
      'إسبريسو مزدوج مع ماء بارد وثلج. منعش وحيوي.',
    ),
    allergens: ['caffeine'],
    price: 25,
    sizes: coldSizes(25),
    optionGroups: [ice],
  },
  {
    slug: 'iced-matcha',
    category: 'cold-drinks',
    name: L('Iced matcha', 'Iced matcha', 'آيس ماتشا'),
    description: L(
      'Matcha de cérémonie fouetté à la main, lait froid et glace.',
      'Hand-whisked ceremonial matcha over cold milk and ice.',
      'ماتشا احتفالية مخفوقة يدويًا فوق حليب بارد وثلج.',
    ),
    ingredients: L('Matcha d’Uji, lait, sirop de canne', 'Uji matcha, milk, cane syrup', 'ماتشا أوجي، حليب، شراب القصب'),
    allergens: ['dairy', 'caffeine'],
    price: 35,
    sizes: coldSizes(35),
    optionGroups: [ice, milk, coldToppings],
    featured: true,
  },
  {
    slug: 'cold-brew',
    category: 'cold-drinks',
    name: L('Cold brew', 'Cold brew', 'كولد برو'),
    description: L(
      'Infusé 18 heures à froid. Doux, peu acide, notes de cacao et de datte.',
      'Steeped cold for 18 hours. Smooth, low acidity, notes of cocoa and date.',
      'منقوع على البارد لمدة 18 ساعة. ناعم وقليل الحموضة بنكهة الكاكاو والتمر.',
    ),
    allergens: ['caffeine'],
    price: 32,
    sizes: coldSizes(32),
    optionGroups: [ice, coldToppings],
    badge: L('Fait maison', 'House-made', 'صنع منزلي'),
  },
  {
    slug: 'orange-blossom-cold-brew',
    category: 'cold-drinks',
    name: L('Cold brew fleur d’oranger', 'Orange blossom cold brew', 'كولد برو بماء الزهر'),
    description: L(
      'Notre cold brew, une note d’eau de fleur d’oranger et un zeste d’orange.',
      'Our cold brew with a hint of orange blossom water and orange zest.',
      'الكولد برو الخاص بنا مع لمسة من ماء الزهر وقشر البرتقال.',
    ),
    allergens: ['caffeine'],
    price: 36,
    optionGroups: [ice],
    badge: L('Saison', 'Seasonal', 'موسمي'),
    seasonal: true,
  },

  // MOROCCAN TEA
  {
    slug: 'moroccan-mint-tea',
    category: 'moroccan-tea',
    name: L('Thé à la menthe', 'Moroccan mint tea', 'أتاي بالنعناع'),
    description: L(
      'Gunpowder, menthe fraîche nanah et le rituel du service de haut.',
      'Gunpowder green tea, fresh nanah mint and the ritual high pour.',
      'شاي أخضر «كونبويدر» ونعناع طازج وطقس الصبّ من الأعلى.',
    ),
    ingredients: L('Thé vert gunpowder, menthe nanah, sucre', 'Gunpowder green tea, nanah mint, sugar', 'شاي أخضر، نعناع، سكر'),
    allergens: ['caffeine'],
    price: 22,
    sizes: teaPot(22),
    optionGroups: [
      teaSugar,
      {
        name: L('Herbes', 'Herbs', 'أعشاب'),
        kind: 'multiple',
        required: false,
        choices: [
          { label: L('Chiba (absinthe)', 'Chiba (wormwood)', 'الشيبة'), priceDelta: 3 },
          { label: L('Louiza (verveine)', 'Louiza (verbena)', 'اللويزة'), priceDelta: 3 },
          { label: L('Fleur d’oranger', 'Orange blossom', 'ماء الزهر'), priceDelta: 3 },
        ],
      },
    ],
    badge: L('Tradition', 'Tradition', 'تقليدي'),
    featured: true,
  },
  {
    slug: 'green-tea',
    category: 'moroccan-tea',
    name: L('Thé vert', 'Green tea', 'شاي أخضر'),
    description: L(
      'Thé vert nature, infusé doucement. Léger et végétal.',
      'Plain green tea, gently brewed. Light and grassy.',
      'شاي أخضر صافٍ يُنقع بلطف. خفيف بنكهة عشبية.',
    ),
    allergens: ['caffeine'],
    price: 20,
    sizes: teaPot(20),
    optionGroups: [teaSugar],
  },
  {
    slug: 'herbal-tea',
    category: 'moroccan-tea',
    name: L('Thé traditionnel aux herbes', 'Traditional tea with herbs', 'أتاي بالأعشاب'),
    description: L(
      'Menthe, verveine, sauge et marjolaine selon le marché. Le thé des grands-mères.',
      'Mint, verbena, sage and marjoram from the market. Grandmother’s recipe.',
      'نعناع ولويزة وسالمية ومرددوش حسب السوق. وصفة الجدّات.',
    ),
    ingredients: L('Thé vert, menthe, verveine, sauge, marjolaine', 'Green tea, mint, verbena, sage, marjoram', 'شاي أخضر، نعناع، لويزة، سالمية، مرددوش'),
    allergens: ['caffeine'],
    price: 24,
    sizes: teaPot(24),
    optionGroups: [teaSugar],
  },

  // FRESH JUICES
  {
    slug: 'orange-juice',
    category: 'fresh-juices',
    name: L("Jus d'orange pressé", 'Fresh orange juice', 'عصير برتقال طازج'),
    description: L(
      'Oranges de Berkane pressées à la minute. Rien d’autre.',
      'Berkane oranges, squeezed to order. Nothing else.',
      'برتقال بركان يُعصر عند الطلب. لا شيء غيره.',
    ),
    price: 25,
    sizes: juiceSizes(25),
  },
  {
    slug: 'avocado-smoothie',
    category: 'fresh-juices',
    name: L('Smoothie avocat', 'Avocado smoothie', 'سموذي الأفوكادو'),
    description: L(
      'Le classique marocain : avocat, lait, dattes et amandes, onctueux à souhait.',
      'The Moroccan classic: avocado, milk, dates and almonds — wonderfully creamy.',
      'الكلاسيكي المغربي: أفوكادو وحليب وتمر ولوز، كريمي بامتياز.',
    ),
    ingredients: L('Avocat, lait, dattes, amandes', 'Avocado, milk, dates, almonds', 'أفوكادو، حليب، تمر، لوز'),
    allergens: ['dairy', 'nuts'],
    price: 32,
    sizes: juiceSizes(32),
    optionGroups: [smoothieExtras],
    featured: true,
  },
  {
    slug: 'banana-smoothie',
    category: 'fresh-juices',
    name: L('Smoothie banane', 'Banana smoothie', 'سموذي الموز'),
    description: L(
      'Banane, lait et une pointe de cannelle. Doux et rassasiant.',
      'Banana, milk and a pinch of cinnamon. Mellow and filling.',
      'موز وحليب ورشة قرفة. ناعم ومُشبع.',
    ),
    ingredients: L('Banane, lait, cannelle', 'Banana, milk, cinnamon', 'موز، حليب، قرفة'),
    allergens: ['dairy'],
    price: 28,
    sizes: juiceSizes(28),
    optionGroups: [smoothieExtras],
  },
  {
    slug: 'seasonal-fruit-juice',
    category: 'fresh-juices',
    name: L('Jus de fruits de saison', 'Seasonal fruit juice', 'عصير فواكه الموسم'),
    description: L(
      'Composé chaque jour selon l’arrivage : demandez la recette du jour.',
      'Blended daily from what’s in season — ask for today’s recipe.',
      'يُحضَّر يوميًا حسب فواكه الموسم، اسألونا عن وصفة اليوم.',
    ),
    price: 30,
    sizes: juiceSizes(30),
  },

  // BREAKFAST & BRUNCH
  {
    slug: 'moroccan-breakfast',
    category: 'breakfast-brunch',
    name: L('Petit-déjeuner marocain', 'Moroccan breakfast', 'فطور مغربي'),
    description: L(
      'Msemen et baghrir maison, amlou, miel, huile d’olive, jben frais, olives et œuf.',
      'House msemen and baghrir, amlou, honey, olive oil, fresh jben cheese, olives and an egg.',
      'مسمن وبغرير منزلي، أملو، عسل، زيت زيتون، جبن طري، زيتون وبيضة.',
    ),
    ingredients: L('Farine, semoule, amandes, argan, miel, fromage frais, œuf', 'Flour, semolina, almonds, argan, honey, fresh cheese, egg', 'دقيق، سميد، لوز، أركان، عسل، جبن طري، بيض'),
    allergens: ['gluten', 'dairy', 'eggs', 'nuts'],
    price: 55,
    optionGroups: [breakfastDrink],
    badge: L('Populaire', 'Popular', 'الأكثر طلبًا'),
    featured: true,
  },
  {
    slug: 'pancakes',
    category: 'breakfast-brunch',
    name: L('Pancakes', 'Pancakes', 'بان كيك'),
    description: L(
      'Trois pancakes épais, beurre noisette et sirop d’érable.',
      'Three fluffy pancakes with brown butter and maple syrup.',
      'ثلاث فطائر سميكة مع زبدة بنية وشراب القيقب.',
    ),
    ingredients: L('Farine, œufs, lait, beurre, sirop d’érable', 'Flour, eggs, milk, butter, maple syrup', 'دقيق، بيض، حليب، زبدة، شراب القيقب'),
    allergens: ['gluten', 'dairy', 'eggs'],
    price: 45,
    optionGroups: [
      {
        name: L('Garnitures', 'Toppings', 'إضافات'),
        kind: 'multiple',
        required: false,
        choices: [
          { label: L('Fruits rouges', 'Mixed berries', 'توت مشكّل'), priceDelta: 8 },
          { label: L('Sauce chocolat', 'Chocolate sauce', 'صلصة الشوكولاتة'), priceDelta: 5 },
          { label: L('Boule de glace vanille', 'Scoop of vanilla ice cream', 'كرة آيس كريم فانيليا'), priceDelta: 10 },
        ],
      },
    ],
  },
  {
    slug: 'avocado-toast',
    category: 'breakfast-brunch',
    name: L('Avocado toast', 'Avocado toast', 'توست الأفوكادو'),
    description: L(
      'Pain au levain grillé, avocat écrasé, citron, piment d’Espelette et graines.',
      'Toasted sourdough, smashed avocado, lemon, chilli flakes and seeds.',
      'خبز العجين المخمّر المحمّص مع أفوكادو مهروس وليمون وفلفل حار وبذور.',
    ),
    ingredients: L('Pain au levain, avocat, citron, graines de sésame', 'Sourdough, avocado, lemon, sesame seeds', 'خبز مخمّر، أفوكادو، ليمون، سمسم'),
    allergens: ['gluten', 'sesame'],
    price: 48,
    optionGroups: [
      {
        name: L('Suppléments', 'Extras', 'إضافات'),
        kind: 'multiple',
        required: false,
        choices: [
          { label: L('Œuf poché', 'Poached egg', 'بيضة مسلوقة'), priceDelta: 6 },
          { label: L('Feta', 'Feta', 'جبن الفيتا'), priceDelta: 8 },
          { label: L('Saumon fumé', 'Smoked salmon', 'سلمون مدخّن'), priceDelta: 18 },
        ],
      },
    ],
  },
  {
    slug: 'eggs-and-toast',
    category: 'breakfast-brunch',
    name: L('Œufs & pain grillé', 'Eggs & toast', 'بيض وخبز محمّص'),
    description: L(
      'Deux œufs fermiers à votre façon, pain grillé, beurre et tomates rôties.',
      'Two free-range eggs your way, toast, butter and roasted tomatoes.',
      'بيضتان بلديتان حسب اختيارك مع خبز محمّص وزبدة وطماطم مشوية.',
    ),
    allergens: ['gluten', 'eggs', 'dairy'],
    price: 42,
    optionGroups: [
      {
        name: L('Cuisson', 'Style', 'طريقة الطهي'),
        kind: 'single',
        required: true,
        choices: [
          { label: L('Brouillés', 'Scrambled', 'مخفوق'), priceDelta: 0 },
          { label: L('Au plat', 'Fried', 'مقلي'), priceDelta: 0 },
          { label: L('Omelette', 'Omelette', 'أومليت'), priceDelta: 0 },
        ],
      },
      {
        name: L('Suppléments', 'Extras', 'إضافات'),
        kind: 'multiple',
        required: false,
        choices: [
          { label: L('Fromage', 'Cheese', 'جبن'), priceDelta: 5 },
          { label: L('Dinde fumée', 'Smoked turkey', 'ديك رومي مدخّن'), priceDelta: 8 },
          { label: L('Khlii', 'Khlii (cured beef)', 'الخليع'), priceDelta: 12 },
        ],
      },
    ],
  },
  {
    slug: 'croissant-breakfast',
    category: 'breakfast-brunch',
    name: L('Formule croissant', 'Croissant breakfast', 'فطور الكرواسون'),
    description: L(
      'Croissant pur beurre, confiture maison, beurre et une boisson chaude.',
      'All-butter croissant, house jam, butter and a hot drink.',
      'كرواسون بالزبدة مع مربى منزلي وزبدة ومشروب ساخن.',
    ),
    allergens: ['gluten', 'dairy', 'eggs'],
    price: 38,
    optionGroups: [breakfastDrink],
  },
  {
    slug: 'msemen-honey-amlou',
    category: 'breakfast-brunch',
    name: L('Msemen miel & amlou', 'Msemen with honey & amlou', 'مسمن بالعسل والأملو'),
    description: L(
      'Crêpe feuilletée marocaine sortie du feu, miel de thym et amlou maison.',
      'Flaky Moroccan flatbread straight off the griddle, thyme honey and house amlou.',
      'مسمن ساخن من المقلاة مع عسل الزعتر وأملو منزلي.',
    ),
    allergens: ['gluten', 'nuts', 'dairy'],
    price: 30,
    badge: L('Saison', 'Seasonal', 'موسمي'),
    seasonal: true,
  },

  // DESSERTS
  {
    slug: 'cheesecake',
    category: 'desserts',
    name: L('Cheesecake', 'Cheesecake', 'تشيز كيك'),
    description: L(
      'Façon New York, base sablée au beurre et crème vanillée.',
      'New York style, buttery biscuit base and vanilla cream.',
      'على طريقة نيويورك، بقاعدة بسكويت بالزبدة وكريمة الفانيليا.',
    ),
    allergens: ['gluten', 'dairy', 'eggs'],
    price: 35,
    optionGroups: [
      {
        name: L('Nappage', 'Topping', 'الصلصة'),
        kind: 'single',
        required: true,
        choices: [
          { label: L('Fruits rouges', 'Red berries', 'فواكه حمراء'), priceDelta: 0 },
          { label: L('Caramel beurre salé', 'Salted caramel', 'كراميل مملح'), priceDelta: 0 },
          { label: L('Nature', 'Plain', 'سادة'), priceDelta: 0 },
        ],
      },
    ],
    featured: true,
  },
  {
    slug: 'chocolate-brownie',
    category: 'desserts',
    name: L('Brownie chocolat', 'Chocolate brownie', 'براوني الشوكولاتة'),
    description: L(
      'Fondant au cœur, croustillant dessus, aux noix de pécan.',
      'Fudgy centre, crackly top, with pecans.',
      'طري من الداخل ومقرمش من الأعلى مع جوز البقان.',
    ),
    allergens: ['gluten', 'dairy', 'eggs', 'nuts'],
    price: 28,
    optionGroups: [
      {
        name: L('Suppléments', 'Extras', 'إضافات'),
        kind: 'multiple',
        required: false,
        choices: [{ label: L('Boule de glace vanille', 'Scoop of vanilla ice cream', 'كرة آيس كريم فانيليا'), priceDelta: 10 }],
      },
    ],
  },
  {
    slug: 'tiramisu',
    category: 'desserts',
    name: L('Tiramisu', 'Tiramisu', 'تيراميسو'),
    description: L(
      'Mascarpone, biscuits imbibés de notre espresso et cacao amer.',
      'Mascarpone, ladyfingers soaked in our espresso, bitter cocoa.',
      'ماسكاربوني وبسكويت مبلل بالإسبريسو الخاص بنا وكاكاو مُر.',
    ),
    allergens: ['gluten', 'dairy', 'eggs', 'caffeine'],
    price: 38,
  },
  {
    slug: 'chocolate-cake',
    category: 'desserts',
    name: L('Gâteau au chocolat', 'Chocolate cake', 'كعكة الشوكولاتة'),
    description: L(
      'Trois couches de génoise au cacao et ganache au chocolat noir.',
      'Three layers of cocoa sponge with dark chocolate ganache.',
      'ثلاث طبقات من الكيك بالكاكاو مع غاناش الشوكولاتة الداكنة.',
    ),
    allergens: ['gluten', 'dairy', 'eggs', 'soy'],
    price: 32,
    available: false,
  },
];

export const seedSettings = {
  key: 'main',
  name: 'Mokka House',
  tagline: L(
    'Café de spécialité & cuisine du matin',
    'Specialty coffee & all-day breakfast',
    'قهوة مختصة وفطور طوال اليوم',
  ),
  description: L(
    'Une maison de café au cœur de l’Agdal. Grains torréfiés en petits lots, thé à la menthe servi dans les règles de l’art et cuisine du matin préparée minute.',
    'A neighbourhood coffee house in the heart of Agdal. Small-batch roasted beans, mint tea served the proper way and breakfast cooked to order.',
    'بيت قهوة في قلب أكدال. حبوب محمّصة على دفعات صغيرة، وأتاي بالنعناع يُقدَّم كما يجب، وفطور يُحضَّر عند الطلب.',
  ),
  logoUrl: '',
  address: L('45 avenue Fal Ould Oumeir, Agdal', '45 Fal Ould Oumeir Avenue, Agdal', '45 شارع فال ولد عمير، أكدال'),
  city: 'Rabat',
  phone: '+212 5 37 00 00 00',
  email: 'bonjour@mokkahouse.example',
  whatsapp: '+212 6 00 00 00 00',
  mapUrl: 'https://maps.google.com/?q=Agdal+Rabat',
  wifi: 'MokkaHouse_Guest',
  social: { instagram: '', facebook: '', tiktok: '' },
  hours: [
    { day: 1, open: '07:30', close: '23:00', closed: false },
    { day: 2, open: '07:30', close: '23:00', closed: false },
    { day: 3, open: '07:30', close: '23:00', closed: false },
    { day: 4, open: '07:30', close: '23:00', closed: false },
    { day: 5, open: '07:30', close: '23:30', closed: false },
    { day: 6, open: '08:00', close: '00:00', closed: false },
    { day: 0, open: '09:00', close: '22:00', closed: false },
  ],
  languages: ['fr', 'en', 'ar'],
  defaultLanguage: 'fr',
  currency: 'MAD',
  timezone: 'Africa/Casablanca',
};
