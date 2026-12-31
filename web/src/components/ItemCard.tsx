'use client';

import Link from 'next/link';
import { Wine, Martini, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import clsx from 'clsx';
import type { Item, Valuation } from '@/types';

interface ItemCardProps {
  item: Item;
}

function getLatestValuation(item: Item): Valuation | undefined {
  if (!item.valuations || item.valuations.length === 0) return undefined;
  return [...item.valuations].sort(
    (a, b) => new Date(b.valuationDate).getTime() - new Date(a.valuationDate).getTime()
  )[0];
}

function getValueChange(item: Item): { change: number; percent: number } | null {
  if (!item.valuations || item.valuations.length < 2) return null;
  
  const sorted = [...item.valuations].sort(
    (a, b) => new Date(b.valuationDate).getTime() - new Date(a.valuationDate).getTime()
  );
  
  const current = sorted[0].estimatedValue;
  const previous = sorted[1].estimatedValue;
  const change = current - previous;
  const percent = ((change / previous) * 100);
  
  return { change, percent };
}

export function ItemCard({ item }: ItemCardProps) {
  const latestValuation = getLatestValuation(item);
  const valueChange = getValueChange(item);

  const conditionColors: Record<string, string> = {
    mint: 'bg-green-100 text-green-700',
    excellent: 'bg-blue-100 text-blue-700',
    very_good: 'bg-indigo-100 text-indigo-700',
    good: 'bg-yellow-100 text-yellow-700',
    fair: 'bg-orange-100 text-orange-700',
    poor: 'bg-red-100 text-red-700',
  };

  return (
    <Link href={`/collection/${item.id}`}>
      <div className="card hover:shadow-md transition-shadow cursor-pointer">
        <div className="flex items-start gap-4">
          <div
            className={clsx(
              'p-3 rounded-lg',
              item.category === 'wine' ? 'bg-wine-100' : 'bg-whisky-100'
            )}
          >
            {item.category === 'wine' ? (
              <Wine
                className={clsx(
                  'h-6 w-6',
                  item.category === 'wine' ? 'text-wine-600' : 'text-whisky-600'
                )}
              />
            ) : (
              <Martini className="h-6 w-6 text-whisky-600" />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-gray-900 truncate">{item.name}</h3>
            <p className="text-sm text-gray-500 truncate">
              {item.producer}
              {item.vintage && ` • ${item.vintage}`}
              {item.region && ` • ${item.region}`}
            </p>
            <div className="flex items-center gap-2 mt-2">
              <span
                className={clsx(
                  'text-xs px-2 py-0.5 rounded-full',
                  conditionColors[item.condition] || 'bg-gray-100 text-gray-700'
                )}
              >
                {item.condition.replace('_', ' ')}
              </span>
              {item.quantity > 1 && (
                <span className="text-xs text-gray-500">×{item.quantity}</span>
              )}
            </div>
          </div>

          <div className="text-right">
            {latestValuation ? (
              <>
                <p className="text-lg font-bold text-gray-900">
                  ${Number(latestValuation.estimatedValue).toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </p>
                {valueChange && (
                  <div
                    className={clsx(
                      'flex items-center justify-end gap-1 text-sm',
                      valueChange.change > 0
                        ? 'text-green-600'
                        : valueChange.change < 0
                        ? 'text-red-600'
                        : 'text-gray-500'
                    )}
                  >
                    {valueChange.change > 0 ? (
                      <TrendingUp className="h-3 w-3" />
                    ) : valueChange.change < 0 ? (
                      <TrendingDown className="h-3 w-3" />
                    ) : (
                      <Minus className="h-3 w-3" />
                    )}
                    <span>
                      {valueChange.change > 0 ? '+' : ''}
                      {valueChange.percent.toFixed(1)}%
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-1 mt-1 justify-end">
                  <div
                    className={clsx(
                      'w-2 h-2 rounded-full',
                      latestValuation.confidenceScore >= 70
                        ? 'bg-green-500'
                        : latestValuation.confidenceScore >= 40
                        ? 'bg-yellow-500'
                        : 'bg-red-500'
                    )}
                  />
                  <span className="text-xs text-gray-500">
                    {latestValuation.confidenceScore.toFixed(0)}% confidence
                  </span>
                </div>
              </>
            ) : (
              <p className="text-sm text-gray-400">No valuation</p>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
