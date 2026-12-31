'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Wine,
  Martini,
  Edit,
  Trash2,
  Eye,
  Clock,
  TrendingUp,
  TrendingDown,
} from 'lucide-react';
import Link from 'next/link';
import { Layout } from '@/components/Layout';
import { PriceChart } from '@/components/PriceChart';
import { api } from '@/lib/api';
import clsx from 'clsx';
import type { Item, PriceHistoryPoint, Valuation } from '@/types';

export default function ItemDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [item, setItem] = useState<Item | null>(null);
  const [priceHistory, setPriceHistory] = useState<PriceHistoryPoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadItem();
  }, [params.id]);

  async function loadItem() {
    try {
      const [itemData, historyData] = await Promise.all([
        api.getItem(params.id as string),
        api.getPriceHistory(params.id as string),
      ]);
      setItem(itemData);
      setPriceHistory(historyData);
    } catch (error) {
      console.error('Failed to load item:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (!confirm('Are you sure you want to delete this item?')) return;
    try {
      await api.deleteItem(params.id as string);
      router.push('/collection');
    } catch (error) {
      console.error('Failed to delete item:', error);
    }
  }

  async function handleAddToWatchlist() {
    try {
      await api.addToWatchlist(params.id as string);
      alert('Added to watchlist!');
    } catch (error) {
      console.error('Failed to add to watchlist:', error);
    }
  }

  if (loading) {
    return (
      <Layout>
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-48" />
          <div className="card">
            <div className="h-64 bg-gray-200 rounded" />
          </div>
        </div>
      </Layout>
    );
  }

  if (!item) {
    return (
      <Layout>
        <div className="text-center py-12">
          <p className="text-gray-500">Item not found</p>
          <Link href="/collection" className="btn-primary mt-4 inline-block">
            Back to Collection
          </Link>
        </div>
      </Layout>
    );
  }

  const latestValuation = item.valuations?.sort(
    (a, b) =>
      new Date(b.valuationDate).getTime() - new Date(a.valuationDate).getTime()
  )[0];

  const conditionColors: Record<string, string> = {
    mint: 'bg-green-100 text-green-700',
    excellent: 'bg-blue-100 text-blue-700',
    very_good: 'bg-indigo-100 text-indigo-700',
    good: 'bg-yellow-100 text-yellow-700',
    fair: 'bg-orange-100 text-orange-700',
    poor: 'bg-red-100 text-red-700',
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/collection"
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{item.name}</h1>
              <p className="text-gray-500">
                {item.producer}
                {item.vintage && ` • ${item.vintage}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleAddToWatchlist}
              className="btn-secondary flex items-center gap-2"
            >
              <Eye className="h-4 w-4" />
              Watch
            </button>
            <button onClick={handleDelete} className="btn-secondary text-red-600">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="card">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Price History
              </h2>
              {priceHistory.length > 0 ? (
                <PriceChart data={priceHistory} height={300} />
              ) : (
                <div className="h-64 flex items-center justify-center text-gray-400">
                  No price history available
                </div>
              )}
            </div>

            {item.valuations && item.valuations.length > 0 && (
              <div className="card">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">
                  Valuation History
                </h2>
                <div className="space-y-3">
                  {item.valuations
                    .sort(
                      (a, b) =>
                        new Date(b.valuationDate).getTime() -
                        new Date(a.valuationDate).getTime()
                    )
                    .slice(0, 10)
                    .map((val) => (
                      <ValuationRow key={val.id} valuation={val} />
                    ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-6">
            <div className="card">
              <div className="flex items-center gap-3 mb-4">
                <div
                  className={clsx(
                    'p-3 rounded-lg',
                    item.category === 'wine' ? 'bg-wine-100' : 'bg-whisky-100'
                  )}
                >
                  {item.category === 'wine' ? (
                    <Wine className="h-6 w-6 text-wine-600" />
                  ) : (
                    <Martini className="h-6 w-6 text-whisky-600" />
                  )}
                </div>
                <div>
                  <span className="text-sm text-gray-500 capitalize">
                    {item.category}
                  </span>
                  <span
                    className={clsx(
                      'ml-2 text-xs px-2 py-0.5 rounded-full',
                      conditionColors[item.condition]
                    )}
                  >
                    {item.condition.replace('_', ' ')}
                  </span>
                </div>
              </div>

              {latestValuation && (
                <div className="mb-6">
                  <p className="text-sm text-gray-500">Current Valuation</p>
                  <p className="text-3xl font-bold text-gray-900">
                    ${Number(latestValuation.estimatedValue).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                    })}
                  </p>
                  <p className="text-sm text-gray-500 mt-1">
                    Range: ${Number(latestValuation.lowEstimate || 0).toFixed(0)} - $
                    {Number(latestValuation.highEstimate || 0).toFixed(0)}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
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
                    <span className="text-sm text-gray-600">
                      {latestValuation.confidenceScore.toFixed(0)}% confidence
                    </span>
                  </div>
                </div>
              )}

              <dl className="space-y-3 text-sm">
                {item.region && (
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Region</dt>
                    <dd className="text-gray-900">{item.region}</dd>
                  </div>
                )}
                {item.size && (
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Size</dt>
                    <dd className="text-gray-900">{item.size}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-gray-500">Quantity</dt>
                  <dd className="text-gray-900">{item.quantity}</dd>
                </div>
                {item.purchasePrice && (
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Purchase Price</dt>
                    <dd className="text-gray-900">
                      ${Number(item.purchasePrice).toFixed(2)}
                    </dd>
                  </div>
                )}
                {item.purchaseDate && (
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Purchase Date</dt>
                    <dd className="text-gray-900">
                      {new Date(item.purchaseDate).toLocaleDateString()}
                    </dd>
                  </div>
                )}
              </dl>

              {item.notes && (
                <div className="mt-4 pt-4 border-t">
                  <p className="text-sm text-gray-500 mb-1">Notes</p>
                  <p className="text-sm text-gray-700">{item.notes}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

function ValuationRow({ valuation }: { valuation: Valuation }) {
  return (
    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
      <div className="flex items-center gap-3">
        <Clock className="h-4 w-4 text-gray-400" />
        <div>
          <p className="text-sm font-medium text-gray-900">
            ${Number(valuation.estimatedValue).toFixed(2)}
          </p>
          <p className="text-xs text-gray-500">
            {new Date(valuation.valuationDate).toLocaleDateString()}
          </p>
        </div>
      </div>
      <div className="text-right">
        <span
          className={clsx(
            'text-xs px-2 py-1 rounded-full',
            valuation.confidenceScore >= 70
              ? 'bg-green-100 text-green-700'
              : valuation.confidenceScore >= 40
              ? 'bg-yellow-100 text-yellow-700'
              : 'bg-red-100 text-red-700'
          )}
        >
          {valuation.confidenceScore.toFixed(0)}%
        </span>
      </div>
    </div>
  );
}
