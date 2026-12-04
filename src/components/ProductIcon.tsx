import React from 'react';
import {
  Coffee,
  Lightbulb,
  Package,
  Pencil,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { ProductCategory } from '../types/pos';

interface ProductIconProps {
  category: ProductCategory;
  size?: 'sm' | 'md';
}

const CATEGORY_STYLE: Record<
  ProductCategory,
  { bg: string; fg: string; Icon: React.FC<{ className?: string }> }
> = {
  'Sembako & Makanan': {
    bg: 'bg-amber-50 border-amber-200/70',
    fg: 'text-amber-700',
    Icon: Utensils,
  },
  Minuman: {
    bg: 'bg-sky-50 border-sky-200/70',
    fg: 'text-sky-700',
    Icon: Coffee,
  },
  Kebersihan: {
    bg: 'bg-emerald-50 border-emerald-200/70',
    fg: 'text-emerald-700',
    Icon: Sparkles,
  },
  'Alat Tulis': {
    bg: 'bg-indigo-50 border-indigo-200/70',
    fg: 'text-indigo-700',
    Icon: Pencil,
  },
  'Elektronik & Rumah': {
    bg: 'bg-rose-50 border-rose-200/70',
    fg: 'text-rose-700',
    Icon: Lightbulb,
  },
};

export const ProductIcon: React.FC<ProductIconProps> = ({
  category,
  size = 'md',
}) => {
  const style = CATEGORY_STYLE[category] ?? {
    bg: 'bg-slate-100 border-slate-200',
    fg: 'text-slate-600',
    Icon: Package,
  };
  const { Icon } = style;

  const boxSize = size === 'sm' ? 'w-9 h-9 rounded-lg' : 'w-10 h-10 rounded-xl';
  const iconSize = size === 'sm' ? 'w-4 h-4' : 'w-[18px] h-[18px]';

  return (
    <div
      className={`${boxSize} ${style.bg} border flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      <Icon className={`${iconSize} ${style.fg}`} />
    </div>
  );
};
