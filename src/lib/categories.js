import {
  Utensils,
  Cigarette,
  Home,
  BookOpen,
  Shirt,
  Ellipsis,
  Bus,
  HeartPulse,
  Smartphone,
  GraduationCap,
  Gift,
  Coffee,
  Dumbbell,
  Wifi,
  Tag,
} from 'lucide-react';

export const CATEGORY_ICONS = {
  utensils: { icon: Utensils, label: 'Food' },
  cigarette: { icon: Cigarette, label: 'Cigarette' },
  home: { icon: Home, label: 'Housing' },
  book: { icon: BookOpen, label: 'Books' },
  shirt: { icon: Shirt, label: 'Clothing' },
  ellipsis: { icon: Ellipsis, label: 'Other' },
  bus: { icon: Bus, label: 'Transport' },
  health: { icon: HeartPulse, label: 'Health' },
  phone: { icon: Smartphone, label: 'Phone' },
  education: { icon: GraduationCap, label: 'Education' },
  gift: { icon: Gift, label: 'Gift' },
  coffee: { icon: Coffee, label: 'Coffee' },
  fitness: { icon: Dumbbell, label: 'Fitness' },
  internet: { icon: Wifi, label: 'Internet' },
  tag: { icon: Tag, label: 'Tag' },
};

export const DEFAULT_CATEGORY_IDS = {
  food: 'cat-food',
  cigarette: 'cat-cigarette',
  rent: 'cat-rent',
  books: 'cat-books',
  clothes: 'cat-clothes',
  others: 'cat-others',
};

export const OTHERS_CATEGORY_ID = DEFAULT_CATEGORY_IDS.others;

export const DEFAULT_CATEGORIES = [
  { name: 'Food', icon: 'utensils', color: '#E8A33D' },
  { name: 'Cigarette', icon: 'cigarette', color: '#7C8296' },
  { name: 'Rent / Vara', icon: 'home', color: '#8B6FD1' },
  { name: 'Buying Books', icon: 'book', color: '#4C7DE0' },
  { name: 'Clothes', icon: 'shirt', color: '#E0658C' },
  { name: 'Others', icon: 'ellipsis', color: '#3FA8A0' },
].map((category, index) => ({
  ...category,
  id: [
    DEFAULT_CATEGORY_IDS.food,
    DEFAULT_CATEGORY_IDS.cigarette,
    DEFAULT_CATEGORY_IDS.rent,
    DEFAULT_CATEGORY_IDS.books,
    DEFAULT_CATEGORY_IDS.clothes,
    DEFAULT_CATEGORY_IDS.others,
  ][index],
  isDefault: true,
}));

export const CATEGORY_COLORS = [
  '#E8A33D',
  '#4C7DE0',
  '#3FA8A0',
  '#E0658C',
  '#8B6FD1',
  '#7C8296',
  '#5FA84E',
  '#D4693B',
  '#3E96C4',
  '#B0893C',
];

export const CATEGORY_ICON_KEYS = Object.keys(CATEGORY_ICONS);

export const FALLBACK_CATEGORY = {
  id: OTHERS_CATEGORY_ID,
  name: 'Uncategorized',
  icon: 'ellipsis',
  color: '#7C8296',
  isDefault: false,
};

export function getCategoryMap(categories) {
  const map = new Map();
  (categories || []).forEach((category) => map.set(category.id, category));
  return map;
}

export function resolveCategory(categories, id) {
  const map = getCategoryMap(categories);
  return map.get(id) || (categories || []).find((c) => c.id === OTHERS_CATEGORY_ID) || FALLBACK_CATEGORY;
}

export function ensureDefaultCategories(categories) {
  const list = Array.isArray(categories) ? categories : [];
  const byId = new Map(list.map((category) => [category.id, category]));
  const byName = new Map(
    list.map((category) => [String(category.name || '').trim().toLowerCase(), category])
  );

  const merged = list.slice();

  DEFAULT_CATEGORIES.forEach((defaultCategory) => {
    const existingById = byId.get(defaultCategory.id);
    if (existingById) {
      const index = merged.indexOf(existingById);
      merged[index] = { ...existingById, isDefault: true };
      return;
    }
    const existingByName = byName.get(defaultCategory.name.toLowerCase());
    if (existingByName) {
      const index = merged.indexOf(existingByName);
      merged[index] = {
        ...existingByName,
        id: defaultCategory.id,
        icon: defaultCategory.icon,
        isDefault: true,
      };
      return;
    }
    merged.push({ ...defaultCategory });
  });

  return merged;
}

export function isDuplicateCategoryName(categories, name, excludeId) {
  const normalized = String(name || '').trim().toLowerCase();
  if (!normalized) return false;
  return (categories || []).some(
    (category) => category.id !== excludeId && String(category.name).trim().toLowerCase() === normalized
  );
}

export function pickNextColor(categories) {
  const used = new Set((categories || []).map((category) => category.color));
  return CATEGORY_COLORS.find((color) => !used.has(color)) || CATEGORY_COLORS[0];
}

export function getCategoryIcon(iconKey) {
  return CATEGORY_ICONS[iconKey]?.icon || Tag;
}