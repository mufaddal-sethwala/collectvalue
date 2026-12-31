'use client';

import { useState, useEffect } from 'react';
import { Eye, Trash2, Bell, BellOff } from 'lucide-react';
import Link from 'next/link';
import { Layout } from '@/components/Layout';
import { ItemCard } from '@/components/ItemCard';
import { api } from '@/lib/api';
import type { Watchlist } from '@/types';

export default function WatchlistPage() {
  const [watchlist, setWatchlist] = useState<Watchlist[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadWatchlist();
  }, []);

  async function loadWatchlist() {
    try {
      const data = await api.getWatchlist();
      setWatchlist(data);
    } catch (error) {
      console.error('Failed to load watchlist:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleRemove(id: string) {
    try {
      await api.removeFromWatchlist(id);
      setWatchlist((prev) => prev.filter((w) => w.id !== id));
    } catch (error) {
      console.error('Failed to remove from watchlist:', error);
    }
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Watchlist</h1>
          <p className="text-gray-500 mt-1">
            Monitor items and get notified of price changes
          </p>
        </div>

        <div className="card">
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="animate-pulse p-4 border rounded-lg">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-gray-200 rounded-lg" />
                    <div className="flex-1">
                      <div className="h-4 bg-gray-200 rounded w-48 mb-2" />
                      <div className="h-3 bg-gray-200 rounded w-32" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : watchlist.length === 0 ? (
            <div className="text-center py-12">
              <Eye className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">Your watchlist is empty</p>
              <Link href="/collection" className="btn-primary mt-4 inline-block">
                Browse Collection
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {watchlist.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="flex-1">
                    <ItemCard item={entry.item} />
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <button
                      className="p-2 text-gray-400 hover:text-gray-600"
                      title={
                        entry.notificationsEnabled
                          ? 'Notifications enabled'
                          : 'Notifications disabled'
                      }
                    >
                      {entry.notificationsEnabled ? (
                        <Bell className="h-4 w-4" />
                      ) : (
                        <BellOff className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      onClick={() => handleRemove(entry.id)}
                      className="p-2 text-gray-400 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
