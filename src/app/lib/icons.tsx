import React from 'react';
import {
  Utensils,
  Coffee,
  Bus,
  Car,
  ShoppingBag,
  Zap,
  Home,
  Shield,
  HeartPulse,
  Tag,
  Droplets,
  Smartphone,
  Wifi,
  CreditCard,
  PiggyBank,
  TrendingUp,
  Repeat,
  Landmark,
  Receipt,
  Briefcase,
  Film,
  Plane,
  Dumbbell,
  Gift,
  BookOpen,
  PawPrint,
  Fuel,
  ShoppingCart,
  Music,
  Sparkles,
  Wallet,
} from 'lucide-react';

export interface CategoryVisual {
  icon: React.ElementType;
  color: string;
  bg: string;
}

export const CATEGORY_VISUALS: Record<string, CategoryVisual> = {
  Food:                { icon: Utensils,     color: '#ea580c', bg: '#fff7ed' },
  Coffee:              { icon: Coffee,       color: '#92400e', bg: '#fef3c7' },
  Transport:           { icon: Bus,          color: '#2563eb', bg: '#eff6ff' },
  Ride:                { icon: Car,          color: '#0891b2', bg: '#ecfeff' },
  Shopping:            { icon: ShoppingBag,  color: '#db2777', bg: '#fdf2f8' },
  Utility:             { icon: Zap,          color: '#7c3aed', bg: '#f5f3ff' },
  Rent:                { icon: Home,         color: '#0d9488', bg: '#f0fdfa' },
  Mortgage:            { icon: Landmark,     color: '#0d9488', bg: '#f0fdfa' },
  Insurance:           { icon: Shield,       color: '#4f46e5', bg: '#eef2ff' },
  Subscription:        { icon: Repeat,       color: '#7c3aed', bg: '#f5f3ff' },
  Health:              { icon: HeartPulse,   color: '#e11d48', bg: '#fff1f2' },
  Other:               { icon: Tag,          color: '#64748b', bg: '#f1f5f9' },
  'Income:Spending':   { icon: CreditCard,   color: '#059669', bg: '#ecfdf5' },
  'Income:Savings':    { icon: PiggyBank,    color: '#059669', bg: '#ecfdf5' },
  'Income:Investment': { icon: TrendingUp,   color: '#059669', bg: '#ecfdf5' },
};

export const BILL_ICON_OPTIONS: { id: string; label: string; icon: React.ElementType; color: string; bg: string }[] = [
  { id: 'home',       label: 'Rent',        icon: Home,       color: '#0d9488', bg: '#f0fdfa' },
  { id: 'zap',        label: 'Electricity', icon: Zap,        color: '#7c3aed', bg: '#f5f3ff' },
  { id: 'droplets',   label: 'Water',       icon: Droplets,   color: '#0284c7', bg: '#f0f9ff' },
  { id: 'smartphone', label: 'Phone',       icon: Smartphone, color: '#2563eb', bg: '#eff6ff' },
  { id: 'wifi',       label: 'Internet',    icon: Wifi,       color: '#4f46e5', bg: '#eef2ff' },
  { id: 'shield',     label: 'Insurance',   icon: Shield,     color: '#4338ca', bg: '#eef2ff' },
  { id: 'repeat',     label: 'Sub',         icon: Repeat,     color: '#9333ea', bg: '#faf5ff' },
  { id: 'receipt',    label: 'Bill',        icon: Receipt,    color: '#ea580c', bg: '#fff7ed' },
];

const KEYWORD_MATCHERS: Array<{ match: RegExp; visual: CategoryVisual }> = [
  { match: /grocery|groceries|supermarket|mart/i, visual: { icon: ShoppingCart, color: '#16a34a', bg: '#f0fdf4' } },
  { match: /food|dinner|lunch|breakfast|eat|meal|snack|restaurant/i, visual: { icon: Utensils, color: '#ea580c', bg: '#fff7ed' } },
  { match: /coffee|cafe|tea|drink|boba/i,         visual: { icon: Coffee,       color: '#92400e', bg: '#fef3c7' } },
  { match: /gas|fuel|petrol/i,                    visual: { icon: Fuel,         color: '#0284c7', bg: '#f0f9ff' } },
  { match: /uber|grab|taxi|ride|car|parking/i,    visual: { icon: Car,          color: '#0891b2', bg: '#ecfeff' } },
  { match: /bus|train|subway|mrt|transit|commute/i, visual: { icon: Bus,        color: '#2563eb', bg: '#eff6ff' } },
  { match: /flight|travel|trip|hotel|vacation/i,  visual: { icon: Plane,        color: '#0284c7', bg: '#f0f9ff' } },
  { match: /gym|fitness|sport|workout/i,          visual: { icon: Dumbbell,     color: '#dc2626', bg: '#fef2f2' } },
  { match: /movie|film|cinema|netflix|entertain/i, visual: { icon: Film,        color: '#9333ea', bg: '#faf5ff' } },
  { match: /music|spotify|concert/i,              visual: { icon: Music,        color: '#db2777', bg: '#fdf2f8' } },
  { match: /gift|present|birthday/i,              visual: { icon: Gift,         color: '#e11d48', bg: '#fff1f2' } },
  { match: /book|course|study|edu|school/i,       visual: { icon: BookOpen,     color: '#4f46e5', bg: '#eef2ff' } },
  { match: /pet|dog|cat|vet/i,                    visual: { icon: PawPrint,     color: '#d97706', bg: '#fffbeb' } },
  { match: /work|office|business/i,               visual: { icon: Briefcase,    color: '#475569', bg: '#f8fafc' } },
  { match: /water/i,                              visual: { icon: Droplets,     color: '#0284c7', bg: '#f0f9ff' } },
  { match: /phone|mobile|telco/i,                 visual: { icon: Smartphone,   color: '#2563eb', bg: '#eff6ff' } },
  { match: /wifi|internet|broadband/i,            visual: { icon: Wifi,         color: '#4f46e5', bg: '#eef2ff' } },
  { match: /electric|power|utility|bill/i,        visual: { icon: Zap,          color: '#7c3aed', bg: '#f5f3ff' } },
  { match: /rent|house|home|apartment/i,          visual: { icon: Home,         color: '#0d9488', bg: '#f0fdfa' } },
  { match: /insur/i,                              visual: { icon: Shield,       color: '#4f46e5', bg: '#eef2ff' } },
  { match: /health|med|doctor|pharmacy|clinic/i,  visual: { icon: HeartPulse,   color: '#e11d48', bg: '#fff1f2' } },
  { match: /sub|member/i,                         visual: { icon: Repeat,       color: '#7c3aed', bg: '#f5f3ff' } },
  { match: /income|salary|bonus|pay/i,            visual: { icon: Wallet,       color: '#059669', bg: '#ecfdf5' } },
];

export function getCategoryVisual(category: string): CategoryVisual {
  if (CATEGORY_VISUALS[category]) return CATEGORY_VISUALS[category];
  for (const matcher of KEYWORD_MATCHERS) {
    if (matcher.match.test(category)) return matcher.visual;
  }
  return { icon: Tag, color: '#64748b', bg: '#f1f5f9' };
}

export function getBillVisual(iconOrEmoji: string, billName = ''): CategoryVisual {
  const byId = BILL_ICON_OPTIONS.find(o => o.id === iconOrEmoji);
  if (byId) return { icon: byId.icon, color: byId.color, bg: byId.bg };
  // Legacy emoji fallback mapped to crisp Lucide icons
  if (iconOrEmoji === '🏠') return { icon: Home, color: '#0d9488', bg: '#f0fdfa' };
  if (iconOrEmoji === '⚡') return { icon: Zap, color: '#7c3aed', bg: '#f5f3ff' };
  if (iconOrEmoji === '💧') return { icon: Droplets, color: '#0284c7', bg: '#f0f9ff' };
  if (iconOrEmoji === '📱') return { icon: Smartphone, color: '#2563eb', bg: '#eff6ff' };
  if (iconOrEmoji === '🌐') return { icon: Wifi, color: '#4f46e5', bg: '#eef2ff' };
  if (iconOrEmoji === '🛡️') return { icon: Shield, color: '#4338ca', bg: '#eef2ff' };
  if (billName) return getCategoryVisual(billName);
  return { icon: Receipt, color: '#7c3aed', bg: '#f5f3ff' };
}

export function formatCategoryLabel(category: string): string {
  if (category === 'Income:Spending') return 'Income · Spending';
  if (category === 'Income:Savings') return 'Income · Savings';
  if (category === 'Income:Investment') return 'Income · Investment';
  return category;
}

export const CategoryIconBadge: React.FC<{
  category: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  inverted?: boolean;
}> = ({ category, size = 'md', inverted = false }) => {
  const { icon: Icon, color, bg } = getCategoryVisual(category);
  const boxClass =
    size === 'xs' ? 'w-5 h-5 rounded-md' :
    size === 'sm' ? 'w-7 h-7 rounded-lg' :
    size === 'lg' ? 'w-11 h-11 rounded-2xl' :
    'w-9 h-9 rounded-xl';
  const iconClass =
    size === 'xs' ? 'w-3 h-3' :
    size === 'sm' ? 'w-3.5 h-3.5' :
    size === 'lg' ? 'w-5 h-5' :
    'w-4 h-4';

  return (
    <div
      className={`${boxClass} flex items-center justify-center flex-shrink-0`}
      style={{ backgroundColor: inverted ? 'rgba(255,255,255,0.2)' : bg }}
    >
      <Icon className={iconClass} style={{ color: inverted ? '#ffffff' : color }} />
    </div>
  );
};

export const BillIconBadge: React.FC<{
  iconOrEmoji: string;
  name?: string;
  size?: 'sm' | 'md';
  inverted?: boolean;
}> = ({ iconOrEmoji, name = '', size = 'md', inverted = false }) => {
  const { icon: Icon, color, bg } = getBillVisual(iconOrEmoji, name);
  const boxClass = size === 'sm' ? 'w-6 h-6 rounded-lg' : 'w-10 h-10 rounded-xl';
  const iconClass = size === 'sm' ? 'w-3.5 h-3.5' : 'w-5 h-5';

  return (
    <div
      className={`${boxClass} flex items-center justify-center flex-shrink-0`}
      style={{ backgroundColor: inverted ? 'rgba(255,255,255,0.2)' : bg }}
    >
      <Icon className={iconClass} style={{ color: inverted ? '#ffffff' : color }} />
    </div>
  );
};

export { Sparkles };
