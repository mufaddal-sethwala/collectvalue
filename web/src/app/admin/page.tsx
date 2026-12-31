'use client';

import { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Clock, Users, BarChart3 } from 'lucide-react';
import { Layout } from '@/components/Layout';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/navigation';
import clsx from 'clsx';
import type { MarketMatch } from '@/types';

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [matches, setMatches] = useState<MarketMatch[]>([]);
  const [stats, setStats] = useState<{
    pending: number;
    approved: number;
    rejected: number;
    totalReviewed: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'matches' | 'users'>('matches');

  useEffect(() => {
    if (!authLoading && user?.role !== 'admin') {
      router.push('/collection');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user?.role === 'admin') {
      loadData();
    }
  }, [user]);

  async function loadData() {
    try {
      const [matchesRes, statsRes] = await Promise.all([
        api.getPendingMatches(20, 0),
        api.getMatchStats(),
      ]);
      setMatches(matchesRes.matches);
      setStats(statsRes);
    } catch (error) {
      console.error('Failed to load admin data:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleApprove(id: string) {
    try {
      await api.approveMatch(id);
      setMatches((prev) => prev.filter((m) => m.id !== id));
      if (stats) {
        setStats({
          ...stats,
          pending: stats.pending - 1,
          approved: stats.approved + 1,
          totalReviewed: stats.totalReviewed + 1,
        });
      }
    } catch (error) {
      console.error('Failed to approve match:', error);
    }
  }

  async function handleReject(id: string) {
    try {
      await api.rejectMatch(id);
      setMatches((prev) => prev.filter((m) => m.id !== id));
      if (stats) {
        setStats({
          ...stats,
          pending: stats.pending - 1,
          rejected: stats.rejected + 1,
          totalReviewed: stats.totalReviewed + 1,
        });
      }
    } catch (error) {
      console.error('Failed to reject match:', error);
    }
  }

  if (authLoading || loading) {
    return (
      <Layout>
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-48" />
          <div className="grid grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="card">
                <div className="h-20 bg-gray-200 rounded" />
              </div>
            ))}
          </div>
        </div>
      </Layout>
    );
  }

  if (user?.role !== 'admin') {
    return null;
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-500 mt-1">
            Review matches and manage system settings
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="card">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-yellow-100 rounded-lg">
                <Clock className="h-5 w-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Pending Review</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats?.pending || 0}
                </p>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-green-100 rounded-lg">
                <CheckCircle className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Approved</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats?.approved || 0}
                </p>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-red-100 rounded-lg">
                <XCircle className="h-5 w-5 text-red-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Rejected</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats?.rejected || 0}
                </p>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-blue-100 rounded-lg">
                <BarChart3 className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Reviewed</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats?.totalReviewed || 0}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-4 mb-6 border-b pb-4">
            <button
              onClick={() => setActiveTab('matches')}
              className={clsx(
                'px-4 py-2 rounded-lg font-medium transition-colors',
                activeTab === 'matches'
                  ? 'bg-primary-100 text-primary-700'
                  : 'text-gray-600 hover:bg-gray-100'
              )}
            >
              Match Review Queue
            </button>
            <button
              onClick={() => setActiveTab('users')}
              className={clsx(
                'px-4 py-2 rounded-lg font-medium transition-colors',
                activeTab === 'users'
                  ? 'bg-primary-100 text-primary-700'
                  : 'text-gray-600 hover:bg-gray-100'
              )}
            >
              <Users className="h-4 w-4 inline mr-2" />
              Users
            </button>
          </div>

          {activeTab === 'matches' && (
            <>
              {matches.length === 0 ? (
                <div className="text-center py-12">
                  <CheckCircle className="h-12 w-12 text-green-300 mx-auto mb-4" />
                  <p className="text-gray-500">All matches have been reviewed!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {matches.map((match) => (
                    <MatchReviewCard
                      key={match.id}
                      match={match}
                      onApprove={() => handleApprove(match.id)}
                      onReject={() => handleReject(match.id)}
                    />
                  ))}
                </div>
              )}
            </>
          )}

          {activeTab === 'users' && <UsersTab />}
        </div>
      </div>
    </Layout>
  );
}

function MatchReviewCard({
  match,
  onApprove,
  onReject,
}: {
  match: MarketMatch;
  onApprove: () => void;
  onReject: () => void;
}) {
  return (
    <div className="p-4 border rounded-lg">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-medium text-gray-900">{match.marketProductName}</p>
          <p className="text-sm text-gray-500">
            Source: {match.marketSource} • Similarity:{' '}
            {match.similarityScore.toFixed(1)}%
          </p>
          {match.marketPrice && (
            <p className="text-sm text-gray-600 mt-1">
              Market Price: ${Number(match.marketPrice).toFixed(2)}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onReject}
            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <XCircle className="h-5 w-5" />
          </button>
          <button
            onClick={onApprove}
            className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
          >
            <CheckCircle className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

function UsersTab() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUsers();
  }, []);

  async function loadUsers() {
    try {
      const data = await api.getUsers();
      setUsers(data);
    } catch (error) {
      console.error('Failed to load users:', error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="animate-pulse p-4 border rounded-lg">
            <div className="h-4 bg-gray-200 rounded w-48 mb-2" />
            <div className="h-3 bg-gray-200 rounded w-32" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b">
            <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
              Name
            </th>
            <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
              Email
            </th>
            <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
              Role
            </th>
            <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
              Status
            </th>
            <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
              Joined
            </th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id} className="border-b last:border-0">
              <td className="py-3 px-4">
                {user.firstName} {user.lastName}
              </td>
              <td className="py-3 px-4 text-gray-600">{user.email}</td>
              <td className="py-3 px-4">
                <span
                  className={clsx(
                    'text-xs px-2 py-1 rounded-full',
                    user.role === 'admin'
                      ? 'bg-purple-100 text-purple-700'
                      : 'bg-gray-100 text-gray-700'
                  )}
                >
                  {user.role}
                </span>
              </td>
              <td className="py-3 px-4">
                <span
                  className={clsx(
                    'text-xs px-2 py-1 rounded-full',
                    user.isActive
                      ? 'bg-green-100 text-green-700'
                      : 'bg-red-100 text-red-700'
                  )}
                >
                  {user.isActive ? 'Active' : 'Inactive'}
                </span>
              </td>
              <td className="py-3 px-4 text-gray-600">
                {new Date(user.createdAt).toLocaleDateString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
