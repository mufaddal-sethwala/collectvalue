'use client';

import { useState, useEffect } from 'react';
import { Plus, Upload, Filter } from 'lucide-react';
import { Layout } from '@/components/Layout';
import { StatsCards } from '@/components/StatsCards';
import { ItemCard } from '@/components/ItemCard';
import { PriceChart } from '@/components/PriceChart';
import { api } from '@/lib/api';
import type { Item, CollectionStats, PriceHistoryPoint } from '@/types';

export default function CollectionPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [stats, setStats] = useState<CollectionStats | null>(null);
  const [history, setHistory] = useState<PriceHistoryPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [showAddModal, setShowAddModal] = useState(false);

  useEffect(() => {
    loadData();
  }, [categoryFilter]);

  async function loadData() {
    setLoading(true);
    try {
      const [itemsRes, statsRes, historyRes] = await Promise.all([
        api.getItems({ category: categoryFilter || undefined }),
        api.getStats(),
        api.getCollectionHistory(30),
      ]);
      setItems(itemsRes.items);
      setStats(statsRes);
      setHistory(historyRes);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Collection</h1>
            <p className="text-gray-500 mt-1">
              Track and manage your fine wine and whisky collection
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowAddModal(true)}
              className="btn-secondary flex items-center gap-2"
            >
              <Upload className="h-4 w-4" />
              Import
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="btn-primary flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Add Item
            </button>
          </div>
        </div>

        <StatsCards stats={stats} loading={loading} />

        {history.length > 0 && (
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Collection Value (30 Days)
            </h2>
            <PriceChart data={history} height={250} />
          </div>
        )}

        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Items</h2>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-gray-400" />
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="input w-40"
              >
                <option value="">All Categories</option>
                <option value="wine">Wine</option>
                <option value="whisky">Whisky</option>
              </select>
            </div>
          </div>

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
                    <div className="text-right">
                      <div className="h-5 bg-gray-200 rounded w-20 mb-2" />
                      <div className="h-3 bg-gray-200 rounded w-16" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500">No items in your collection yet.</p>
              <button
                onClick={() => setShowAddModal(true)}
                className="btn-primary mt-4"
              >
                Add Your First Item
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item) => (
                <ItemCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </div>
      </div>

      {showAddModal && (
        <AddItemModal
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            setShowAddModal(false);
            loadData();
          }}
        />
      )}
    </Layout>
  );
}

function AddItemModal({
  onClose,
  onSuccess,
}: {
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [formData, setFormData] = useState({
    name: '',
    category: 'wine',
    producer: '',
    region: '',
    vintage: '',
    size: '750ml',
    condition: 'very_good',
    quantity: '1',
    purchasePrice: '',
    notes: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await api.createItem({
        ...formData,
        vintage: formData.vintage ? parseInt(formData.vintage) : undefined,
        quantity: parseInt(formData.quantity),
        purchasePrice: formData.purchasePrice
          ? parseFloat(formData.purchasePrice)
          : undefined,
      });
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add item');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b">
          <h2 className="text-xl font-bold">Add New Item</h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="label">Name *</label>
            <input
              type="text"
              className="input"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Category *</label>
              <select
                className="input"
                value={formData.category}
                onChange={(e) =>
                  setFormData({ ...formData, category: e.target.value })
                }
              >
                <option value="wine">Wine</option>
                <option value="whisky">Whisky</option>
              </select>
            </div>
            <div>
              <label className="label">Condition</label>
              <select
                className="input"
                value={formData.condition}
                onChange={(e) =>
                  setFormData({ ...formData, condition: e.target.value })
                }
              >
                <option value="mint">Mint</option>
                <option value="excellent">Excellent</option>
                <option value="very_good">Very Good</option>
                <option value="good">Good</option>
                <option value="fair">Fair</option>
                <option value="poor">Poor</option>
              </select>
            </div>
          </div>

          <div>
            <label className="label">Producer</label>
            <input
              type="text"
              className="input"
              value={formData.producer}
              onChange={(e) =>
                setFormData({ ...formData, producer: e.target.value })
              }
            />
          </div>

          <div>
            <label className="label">Region</label>
            <input
              type="text"
              className="input"
              value={formData.region}
              onChange={(e) =>
                setFormData({ ...formData, region: e.target.value })
              }
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="label">Vintage</label>
              <input
                type="number"
                className="input"
                value={formData.vintage}
                onChange={(e) =>
                  setFormData({ ...formData, vintage: e.target.value })
                }
                min="1800"
                max="2100"
              />
            </div>
            <div>
              <label className="label">Size</label>
              <input
                type="text"
                className="input"
                value={formData.size}
                onChange={(e) =>
                  setFormData({ ...formData, size: e.target.value })
                }
              />
            </div>
            <div>
              <label className="label">Quantity</label>
              <input
                type="number"
                className="input"
                value={formData.quantity}
                onChange={(e) =>
                  setFormData({ ...formData, quantity: e.target.value })
                }
                min="1"
              />
            </div>
          </div>

          <div>
            <label className="label">Purchase Price</label>
            <input
              type="number"
              className="input"
              value={formData.purchasePrice}
              onChange={(e) =>
                setFormData({ ...formData, purchasePrice: e.target.value })
              }
              step="0.01"
              min="0"
            />
          </div>

          <div>
            <label className="label">Notes</label>
            <textarea
              className="input"
              rows={3}
              value={formData.notes}
              onChange={(e) =>
                setFormData({ ...formData, notes: e.target.value })
              }
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Adding...' : 'Add Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
