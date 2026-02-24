'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { coursesApi, cohortsApi, modulesApi } from '@/lib/api-services';
import type { Course, Cohort, ContentModule } from '@/types';
import FileUpload from '@/components/FileUpload';
import { ArrowLeft, BookOpen, Loader2, Save, Layers } from 'lucide-react';

export default function CourseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [modules, setModules] = useState<ContentModule[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [courseRes, cohortsRes, modulesRes] = await Promise.all([
          coursesApi.getAdmin(id),
          cohortsApi.listAdmin().catch(() => ({ data: { data: [] } })),
          modulesApi.byCourse(id).catch(() => ({ data: { data: [] } })),
        ]);
        if (!cancelled) {
          setCourse(courseRes.data?.data ?? null);
          setCohorts(Array.isArray(cohortsRes.data?.data) ? cohortsRes.data.data : []);
          setModules(Array.isArray(modulesRes.data?.data) ? modulesRes.data.data : []);
        }
      } catch {
        if (!cancelled) setCourse(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!course) return;
    setError(null);
    setSaving(true);
    try {
      const payload = {
        title: course.title,
        description: course.description || undefined,
        fee: course.fee ? { amount: course.fee.amount, discount: course.fee.discount } : undefined,
        cohortId: course.cohortId || undefined,
        isPublished: course.isPublished,
        thumbnail: course.thumbnail || undefined,
        category: course.category || undefined,
      };
      const res = await coursesApi.update(id, payload);
      setCourse(res.data?.data ?? course);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(Array.isArray(msg) ? msg.join(', ') : msg ?? 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-10 h-10 text-emerald-600 animate-spin" />
      </div>
    );
  }
  if (!course) {
    return (
      <div className="text-center py-12 text-slate-500">
        <p>Course not found.</p>
        <Link href="/courses" className="mt-2 inline-block text-emerald-600 hover:underline">Back to list</Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-6">
      <Link href="/courses" className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-800">
        <ArrowLeft className="w-4 h-4" />
        Back to courses
      </Link>
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center shrink-0">
          <BookOpen className="w-6 h-6 text-emerald-600" />
        </div>
        <div>
          <h2 className="text-xl font-semibold text-slate-800">Edit course</h2>
          <p className="text-sm text-slate-500 mt-1">
            {course.isPublished ? 'Published' : 'Draft'} · {course.enrollmentCount ?? 0} enrollments
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
      )}

      <form onSubmit={handleSave} className="space-y-4 bg-white rounded-xl border border-slate-200 p-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Title *</label>
          <input
            required
            value={course.title}
            onChange={(e) => setCourse((c) => c ? { ...c, title: e.target.value } : c)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
          <textarea
            value={course.description ?? ''}
            onChange={(e) => setCourse((c) => c ? { ...c, description: e.target.value } : c)}
            rows={3}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Fee amount</label>
            <input
              type="number"
              value={course.fee?.amount ?? 0}
              onChange={(e) => setCourse((c) => c ? {
                ...c,
                fee: { ...(c.fee ?? { amount: 0, discount: 0, total: 0 }), amount: parseInt(e.target.value, 10) || 0 },
              } : c)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Discount</label>
            <input
              type="number"
              value={course.fee?.discount ?? 0}
              onChange={(e) => setCourse((c) => c ? {
                ...c,
                fee: { ...(c.fee ?? { amount: 0, discount: 0, total: 0 }), discount: parseInt(e.target.value, 10) || 0 },
              } : c)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
            <input
              value={course.category ?? ''}
              onChange={(e) => setCourse((c) => c ? { ...c, category: e.target.value } : c)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Cohort</label>
            <select
              value={course.cohortId ?? ''}
              onChange={(e) => setCourse((c) => c ? { ...c, cohortId: e.target.value } : c)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="">None</option>
              {cohorts.map((co) => (
                <option key={co._id} value={co._id}>{co.name}</option>
              ))}
            </select>
          </div>
        </div>
        <FileUpload
          label="Thumbnail"
          value={course.thumbnail}
          onChange={(url) => setCourse((c) => c ? { ...c, thumbnail: url } : c)}
          folder="courses/thumbnails"
          accept="image/*"
          hint="Upload a course thumbnail image or paste a URL."
        />
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={course.isPublished ?? true}
            onChange={(e) => setCourse((c) => c ? { ...c, isPublished: e.target.checked } : c)}
            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />
          <span className="text-sm font-medium text-slate-700">Published</span>
        </label>
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 font-medium"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-medium text-slate-800 flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-600" />
            Modules in this course
          </h3>
          <Link
            href={`/modules/new?courseId=${id}`}
            className="text-sm text-emerald-600 hover:underline font-medium"
          >
            + Add module
          </Link>
        </div>
        {modules.length === 0 ? (
          <p className="text-slate-500 text-sm">No modules yet. Add one to get started.</p>
        ) : (
          <ul className="divide-y divide-slate-200">
            {modules.map((m) => (
              <li key={m._id} className="py-3 flex items-center justify-between">
                <div>
                  <Link href={`/modules/${m._id}`} className="font-medium text-slate-800 hover:text-emerald-600">
                    {m.title}
                  </Link>
                  <p className="text-xs text-slate-500">
                    Order: {m.order ?? 0} · {m.duration ?? 0} min · {m.isActive ? 'Active' : 'Inactive'}
                  </p>
                </div>
                <Link href={`/modules/${m._id}`} className="text-sm text-emerald-600 hover:underline">
                  Edit
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
