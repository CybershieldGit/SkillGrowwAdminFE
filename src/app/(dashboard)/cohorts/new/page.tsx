'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { cohortsApi } from '@/lib/api-services';
import type { CreateCohortDto } from '@/types';
import { ArrowLeft } from 'lucide-react';

export default function NewCohortPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dto, setDto] = useState<CreateCohortDto>({
    name: '',
    description: '',
    countryCode: 'IN',
    displayOrder: 0,
    isVisibleOnHomePage: false,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await cohortsApi.create(dto);
      router.push('/cohorts');
      router.refresh();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(Array.isArray(msg) ? msg.join(', ') : msg ?? 'Failed to create cohort');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <Link href="/cohorts" className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-800">
        <ArrowLeft className="w-4 h-4" />
        Back to cohorts
      </Link>
      <h2 className="text-xl font-semibold text-slate-800">Create cohort</h2>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 bg-white rounded-xl border border-slate-200 p-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Name *</label>
          <input
            required
            value={dto.name}
            onChange={(e) => setDto((d) => ({ ...d, name: e.target.value }))}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
            placeholder="Web Development Cohort"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
          <textarea
            value={dto.description ?? ''}
            onChange={(e) => setDto((d) => ({ ...d, description: e.target.value }))}
            rows={3}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
            placeholder="Brief description"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Country code</label>
            <input
              value={dto.countryCode ?? 'IN'}
              onChange={(e) => setDto((d) => ({ ...d, countryCode: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              placeholder="IN"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Display order</label>
            <input
              type="number"
              value={dto.displayOrder ?? 0}
              onChange={(e) => setDto((d) => ({ ...d, displayOrder: parseInt(e.target.value, 10) || 0 }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
        </div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={dto.isVisibleOnHomePage ?? false}
            onChange={(e) => setDto((d) => ({ ...d, isVisibleOnHomePage: e.target.checked }))}
            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />
          <span className="text-sm font-medium text-slate-700">Visible on home page</span>
        </label>
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 font-medium"
          >
            {loading ? 'Creating…' : 'Create cohort'}
          </button>
          <Link href="/cohorts" className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
