'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { modulesApi, coursesApi } from '@/lib/api-services';
import type { CreateModuleDto, Course } from '@/types';
import FileUpload from '@/components/FileUpload';
import { ArrowLeft } from 'lucide-react';

export default function NewModulePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedCourseId = searchParams.get('courseId') ?? '';

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [dto, setDto] = useState<CreateModuleDto>({
    title: '',
    description: '',
    courseId: preselectedCourseId,
    order: 0,
    isActive: true,
    content: '',
    videoUrl: '',
    duration: 0,
  });

  useEffect(() => {
    (async () => {
      try {
        const res = await coursesApi.listAdmin();
        setCourses(Array.isArray(res.data?.data) ? res.data.data : []);
      } catch { /* ignore */ }
    })();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const payload: CreateModuleDto = {
        title: dto.title,
        description: dto.description || undefined,
        courseId: dto.courseId || undefined,
        order: dto.order ?? 0,
        isActive: dto.isActive ?? true,
        content: dto.content || undefined,
        videoUrl: dto.videoUrl || undefined,
        duration: dto.duration ?? 0,
      };
      await modulesApi.create(payload);
      if (preselectedCourseId) {
        router.push(`/courses/${preselectedCourseId}`);
      } else {
        router.push('/modules');
      }
      router.refresh();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(Array.isArray(msg) ? msg.join(', ') : msg ?? 'Failed to create module');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <Link href={preselectedCourseId ? `/courses/${preselectedCourseId}` : '/modules'} className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-800">
        <ArrowLeft className="w-4 h-4" />
        Back
      </Link>
      <h2 className="text-xl font-semibold text-slate-800">Create module</h2>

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
            placeholder="Introduction to JavaScript"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
          <textarea
            value={dto.description ?? ''}
            onChange={(e) => setDto((d) => ({ ...d, description: e.target.value }))}
            rows={3}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
            placeholder="Module description"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Course</label>
          <select
            value={dto.courseId ?? ''}
            onChange={(e) => setDto((d) => ({ ...d, courseId: e.target.value }))}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
          >
            <option value="">None (standalone module)</option>
            {courses.map((c) => (
              <option key={c._id} value={c._id}>{c.title}</option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Order</label>
            <input
              type="number"
              value={dto.order ?? 0}
              onChange={(e) => setDto((d) => ({ ...d, order: parseInt(e.target.value, 10) || 0 }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Duration (min)</label>
            <input
              type="number"
              value={dto.duration ?? 0}
              onChange={(e) => setDto((d) => ({ ...d, duration: parseInt(e.target.value, 10) || 0 }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
        </div>
        <FileUpload
          label="Video"
          value={dto.videoUrl}
          onChange={(url) => setDto((d) => ({ ...d, videoUrl: url }))}
          folder="modules/videos"
          accept="video/*"
          hint="Upload returns an HLS master URL when the API supports it. After creating the module, edit it to link uploads to the module for automatic videoUrl updates."
        />
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Content</label>
          <textarea
            value={dto.content ?? ''}
            onChange={(e) => setDto((d) => ({ ...d, content: e.target.value }))}
            rows={5}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 font-mono text-sm"
            placeholder="# Lesson content (markdown / HTML)"
          />
        </div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={dto.isActive ?? true}
            onChange={(e) => setDto((d) => ({ ...d, isActive: e.target.checked }))}
            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />
          <span className="text-sm font-medium text-slate-700">Active</span>
        </label>
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 font-medium"
          >
            {loading ? 'Creating…' : 'Create module'}
          </button>
          <Link href={preselectedCourseId ? `/courses/${preselectedCourseId}` : '/modules'} className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
