'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { coursesApi, cohortsApi } from '@/lib/api-services';
import type { CreateCourseDto, Cohort } from '@/types';
import FileUpload from '@/components/FileUpload';
import { ArrowLeft } from 'lucide-react';

export default function NewCoursePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [dto, setDto] = useState<CreateCourseDto>({
    title: '',
    description: '',
    fee: { amount: 0, discount: 0 },
    cohortId: '',
    isPublished: true,
    thumbnail: '',
    category: '',
  });

  useEffect(() => {
    (async () => {
      try {
        const res = await cohortsApi.listAdmin();
        setCohorts(Array.isArray(res.data?.data) ? res.data.data : []);
      } catch { /* ignore */ }
    })();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const payload: CreateCourseDto = {
        title: dto.title,
        description: dto.description || undefined,
        fee: dto.fee?.amount ? dto.fee : undefined,
        cohortId: dto.cohortId || undefined,
        isPublished: dto.isPublished,
        thumbnail: dto.thumbnail || undefined,
        category: dto.category || undefined,
      };
      await coursesApi.create(payload);
      router.push('/courses');
      router.refresh();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(Array.isArray(msg) ? msg.join(', ') : msg ?? 'Failed to create course');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <Link href="/courses" className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-800">
        <ArrowLeft className="w-4 h-4" />
        Back to courses
      </Link>
      <h2 className="text-xl font-semibold text-slate-800">Create course</h2>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 bg-white rounded-xl border border-slate-200 p-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Title *</label>
          <input
            required
            value={dto.title}
            onChange={(e) => setDto((d) => ({ ...d, title: e.target.value }))}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
            placeholder="Node.js Masterclass"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
          <textarea
            value={dto.description ?? ''}
            onChange={(e) => setDto((d) => ({ ...d, description: e.target.value }))}
            rows={3}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
            placeholder="Course description"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Fee amount</label>
            <input
              type="number"
              value={dto.fee?.amount ?? 0}
              onChange={(e) => setDto((d) => ({
                ...d,
                fee: { ...d.fee!, amount: parseInt(e.target.value, 10) || 0 },
              }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              placeholder="5000"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Discount</label>
            <input
              type="number"
              value={dto.fee?.discount ?? 0}
              onChange={(e) => setDto((d) => ({
                ...d,
                fee: { ...d.fee!, discount: parseInt(e.target.value, 10) || 0 },
              }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              placeholder="0"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
            <input
              value={dto.category ?? ''}
              onChange={(e) => setDto((d) => ({ ...d, category: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              placeholder="Development"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Cohort</label>
            <select
              value={dto.cohortId ?? ''}
              onChange={(e) => setDto((d) => ({ ...d, cohortId: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="">None</option>
              {cohorts.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>
        <FileUpload
          label="Thumbnail"
          value={dto.thumbnail}
          onChange={(url) => setDto((d) => ({ ...d, thumbnail: url }))}
          folder="courses/thumbnails"
          accept="image/*"
          hint="Upload a course thumbnail image or paste a URL."
        />
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={dto.isPublished ?? true}
            onChange={(e) => setDto((d) => ({ ...d, isPublished: e.target.checked }))}
            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />
          <span className="text-sm font-medium text-slate-700">Published</span>
        </label>
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 font-medium"
          >
            {loading ? 'Creating…' : 'Create course'}
          </button>
          <Link href="/courses" className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
