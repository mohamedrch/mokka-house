import type { Localized, OptionGroup, SizeOption } from '../../lib/types';

const L = (fr: string, en: string, ar: string): Localized => ({ fr, en, ar });

/** One-click building blocks so the owner doesn't retype common customizations. */
export const SIZE_PRESETS: { id: string; label: string; build: (base: number) => SizeOption[] }[] = [
  {
    id: 'hot',
    label: 'Small / Medium / Large',
    build: (b) => [
      { label: L('Petit', 'Small', 'صغير'), price: b },
      { label: L('Moyen', 'Medium', 'متوسط'), price: b + 4 },
      { label: L('Grand', 'Large', 'كبير'), price: b + 8 },
    ],
  },
  {
    id: 'cold',
    label: 'Regular / Large',
    build: (b) => [
      { label: L('Normal', 'Regular', 'عادي'), price: b },
      { label: L('Grand', 'Large', 'كبير'), price: b + 6 },
    ],
  },
  {
    id: 'tea',
    label: 'Teapot for one / sharing',
    build: (b) => [
      { label: L('Théière individuelle', 'Pot for one', 'براد لشخص واحد'), price: b },
      { label: L('Théière à partager (2–3)', 'Sharing pot (2–3)', 'براد للمشاركة (2–3)'), price: b + 16 },
    ],
  },
];

export const GROUP_PRESETS: { id: string; label: string; group: OptionGroup }[] = [
  {
    id: 'milk',
    label: 'Plant milks',
    group: {
      name: L('Lait', 'Milk', 'الحليب'),
      kind: 'single',
      required: false,
      choices: [
        { label: L("Lait d'avoine", 'Oat milk', 'حليب الشوفان'), priceDelta: 5 },
        { label: L("Lait d'amande", 'Almond milk', 'حليب اللوز'), priceDelta: 5 },
        { label: L('Sans lactose', 'Lactose-free', 'خالٍ من اللاكتوز'), priceDelta: 3 },
      ],
    },
  },
  {
    id: 'coffee-extras',
    label: 'Extra shot & syrups',
    group: {
      name: L('Suppléments', 'Extras', 'إضافات'),
      kind: 'multiple',
      required: false,
      choices: [
        { label: L('Shot d’espresso supplémentaire', 'Extra espresso shot', 'جرعة إسبريسو إضافية'), priceDelta: 6 },
        { label: L('Sirop vanille', 'Vanilla syrup', 'شراب الفانيليا'), priceDelta: 5 },
        { label: L('Sirop caramel', 'Caramel syrup', 'شراب الكراميل'), priceDelta: 5 },
      ],
    },
  },
  {
    id: 'ice',
    label: 'Ice level',
    group: {
      name: L('Glace', 'Ice', 'الثلج'),
      kind: 'single',
      required: true,
      choices: [
        { label: L('Glace normale', 'Regular ice', 'ثلج عادي'), priceDelta: 0 },
        { label: L('Peu de glace', 'Less ice', 'ثلج قليل'), priceDelta: 0 },
        { label: L('Sans glace', 'No ice', 'بدون ثلج'), priceDelta: 0 },
      ],
    },
  },
  {
    id: 'sugar',
    label: 'Sugar level (tea)',
    group: {
      name: L('Sucre', 'Sugar', 'السكر'),
      kind: 'single',
      required: true,
      choices: [
        { label: L('Sucré traditionnel', 'Traditionally sweet', 'محلّى تقليديًا'), priceDelta: 0 },
        { label: L('Peu sucré', 'Lightly sweet', 'قليل السكر'), priceDelta: 0 },
        { label: L('Sans sucre', 'No sugar', 'بدون سكر'), priceDelta: 0 },
      ],
    },
  },
];

export const emptyLocalized = (): Localized => ({ fr: '', en: '', ar: '' });
