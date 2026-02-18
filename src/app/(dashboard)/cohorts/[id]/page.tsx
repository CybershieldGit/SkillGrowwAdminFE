'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { cohortsApi } from '@/lib/api-services';
import type { Cohort, CreateCohortDto } from '@/types';
import { ArrowLeft } from 'lucide-react';

export default function CohortDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [cohort, setCohort] = useState<Cohort | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await cohortsApi.getAdmin(id);
        setCohort(res.data?.data ?? null);
      } catch {
        if (!cancelled) setCohort(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cohort) return;
    setError(null);
    setSaving(true);
    try {
      const dto: Partial<CreateCohortDto> = {
        name: cohort.name,
        description: cohort.description,
        countryCode: cohort.countryCode,
        displayOrder: cohort.displayOrder,
        isVisibleOnHomePage: cohort.isVisibleOnHomePage,
      };
      await cohortsApi.update(id, dto);
      const res = await cohortsApi.getAdmin(id);
      setCohort(res.data?.data ?? null);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(Array.isArray(msg) ? msg.join(', ') : msg ?? 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Soft-delete this cohort? It will become inactive.')) return;
    setError(null);
    setDeleting(true);
    try {
      await cohortsApi.delete(id);
      router.push('/cohorts');
      router.refresh();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(Array.isArray(msg) ? msg.join(', ') : msg ?? 'Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-emerald-600 border-t-transparent" />
      </div>
    );
  }
  if (!cohort) {
    return (
      <div className="text-center py-12 text-slate-500">
        <p>Cohort not found.</p>
        <Link href="/cohorts" className="mt-2 inline-block text-emerald-600 hover:underline">
          Back to list
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-6">
      <Link href="/cohorts" className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-800">
        <ArrowLeft className="w-4 h-4" />
        Back to cohorts
      </Link>
      <h2 className="text-xl font-semibold text-slate-800">{cohort.name}</h2>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
      )}

      <form onSubmit={handleUpdate} className="space-y-4 bg-white rounded-xl border border-slate-200 p-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Name *</label>
          <input
            required
            value={cohort.name}
            onChange={(e) => setCohort((c) => (c ? { ...c, name: e.target.value } : c))}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
          <textarea
            value={cohort.description ?? ''}
            onChange={(e) => setCohort((c) => (c ? { ...c, description: e.target.value } : c))}
            rows={3}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Country code</label>
            <input
              value={cohort.countryCode ?? 'IN'}
              onChange={(e) => setCohort((c) => (c ? { ...c, countryCode: e.target.value } : c))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Display order</label>
            <input
              type="number"
              value={cohort.displayOrder ?? 0}
              onChange={(e) => setCohort((c) => (c ? { ...c, displayOrder: parseInt(e.target.value, 10) || 0 } : c))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
        </div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={cohort.isVisibleOnHomePage ?? false}
            onChange={(e) => setCohort((c) => (c ? { ...c, isVisibleOnHomePage: e.target.checked } : c))}
            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />
          <span className="text-sm font-medium text-slate-700">Visible on home page</span>
        </label>
        <p className="text-sm text-slate-500">Status: {cohort.isActive !== false ? 'Active' : 'Inactive'}</p>
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 font-medium"
          >
            {saving ? 'Saving…' : 'Save changes'}
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting || cohort.isActive === false}
            className="px-4 py-2 border border-red-300 text-red-600 rounded-lg hover:bg-red-50 disabled:opacity-50 font-medium"
          >
            {deleting ? 'Deleting…' : 'Soft delete'}
          </button>
          <Link href="/cohorts" className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
