'use client';

import { Wine, Martini, TrendingUp, Package } from 'lucide-react';
import type { CollectionStats } from '@/types';

interface StatsCardsProps {
  stats: CollectionStats | null;
  loading: boolean;
}

export function StatsCards({ stats, loading }: StatsCardsProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="card animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-24 mb-2" />
            <div className="h-8 bg-gray-200 rounded w-32" />
          </div>
        ))}
      </div>
    );
  }

  const wineStats = stats?.byCategory.find((c) => c.category === 'wine');
  const whiskyStats = stats?.byCategory.find((c) => c.category === 'whisky');

  const cards = [
    {
      title: 'Total Collection Value',
      value: `$${(stats?.totalValue || 0).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`,
      icon: TrendingUp,
      iconBg: 'bg-green-100',
      iconColor: 'text-green-600',
    },
    {
      title: 'Total Items',
      value: stats?.totalItems || 0,
      icon: Package,
      iconBg: 'bg-blue-100',
      iconColor: 'text-blue-600',
    },
    {
      title: 'Wine Collection',
      value: `${wineStats?.count || 0} bottles`,
      subValue: wineStats?.value
        ? `$${wineStats.value.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
        : undefined,
      icon: Wine,
      iconBg: 'bg-wine-100',
      iconColor: 'text-wine-600',
    },
    {
      title: 'Whisky Collection',
      value: `${whiskyStats?.count || 0} bottles`,
      subValue: whiskyStats?.value
        ? `$${whiskyStats.value.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
        : undefined,
      icon: Martini,
      iconBg: 'bg-whisky-100',
      iconColor: 'text-whisky-600',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      {cards.map((card) => (
        <div key={card.title} className="card">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500">{card.title}</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{card.value}</p>
              {card.subValue && (
                <p className="text-sm text-gray-500 mt-1">{card.subValue}</p>
              )}
            </div>
            <div className={`p-3 rounded-lg ${card.iconBg}`}>
              <card.icon className={`h-5 w-5 ${card.iconColor}`} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
