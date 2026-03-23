'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { modulesApi, coursesApi, chaptersApi } from '@/lib/api-services';
import type { ContentModule, Course, Chapter } from '@/types';
import FileUpload from '@/components/FileUpload';
import { ArrowLeft, Layers, Loader2, Save } from 'lucide-react';

export default function ModuleDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [mod, setMod] = useState<ContentModule | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [chaptersLoading, setChaptersLoading] = useState(true);
  const [newChapterTitle, setNewChapterTitle] = useState('');
  const [creatingChapter, setCreatingChapter] = useState(false);

  const loadChapters = useCallback(async () => {
    setChaptersLoading(true);
    try {
      const res = await chaptersApi.byModuleAdmin(id);
      setChapters(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch {
      setChapters([]);
    } finally {
      setChaptersLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [modRes, coursesRes] = await Promise.all([
          modulesApi.getAdmin(id),
          coursesApi.listAdmin().catch(() => ({ data: { data: [] } })),
        ]);
        if (!cancelled) {
          setMod(modRes.data?.data ?? null);
          setCourses(Array.isArray(coursesRes.data?.data) ? coursesRes.data.data : []);
        }
      } catch {
        if (!cancelled) setMod(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  useEffect(() => {
    void loadChapters();
  }, [loadChapters]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mod) return;
    setError(null);
    setSaving(true);
    try {
      const payload = {
        title: mod.title,
        description: mod.description || undefined,
        courseId: mod.courseId || undefined,
        order: mod.order ?? 0,
        isActive: mod.isActive,
        content: mod.content || undefined,
        videoUrl: mod.videoUrl || undefined,
        duration: mod.duration ?? 0,
      };
      const res = await modulesApi.update(id, payload);
      setMod(res.data?.data ?? mod);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(Array.isArray(msg) ? msg.join(', ') : msg ?? 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newChapterTitle.trim();
    if (!title) return;
    setCreatingChapter(true);
    setError(null);
    try {
      const nextOrder = chapters.length ? Math.max(...chapters.map((c) => c.order ?? 0)) + 1 : 0;
      await chaptersApi.create({
        moduleId: id,
        title,
        order: nextOrder,
        isActive: true,
        contentType: 'video',
      });
      setNewChapterTitle('');
      await loadChapters();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(Array.isArray(msg) ? msg.join(', ') : msg ?? 'Failed to create chapter');
    } finally {
      setCreatingChapter(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-10 h-10 text-emerald-600 animate-spin" />
      </div>
    );
  }
  if (!mod) {
    return (
      <div className="text-center py-12 text-slate-500">
        <p>Module not found.</p>
        <Link href="/modules" className="mt-2 inline-block text-emerald-600 hover:underline">Back to list</Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-6">
      <Link href={mod.courseId ? `/courses/${mod.courseId}` : '/modules'} className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-800">
        <ArrowLeft className="w-4 h-4" />
        Back
      </Link>
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
          <Layers className="w-6 h-6 text-slate-500" />
        </div>
        <div>
          <h2 className="text-xl font-semibold text-slate-800">Edit module</h2>
          <p className="text-sm text-slate-500 mt-1">
            Order: {mod.order ?? 0} · {mod.duration ?? 0} min · {mod.isActive !== false ? 'Active' : 'Inactive'}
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
            value={mod.title}
            onChange={(e) => setMod((m) => m ? { ...m, title: e.target.value } : m)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
          <textarea
            value={mod.description ?? ''}
            onChange={(e) => setMod((m) => m ? { ...m, description: e.target.value } : m)}
            rows={3}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Course</label>
          <select
            value={mod.courseId ?? ''}
            onChange={(e) => setMod((m) => m ? { ...m, courseId: e.target.value } : m)}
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
              value={mod.order ?? 0}
              onChange={(e) => setMod((m) => m ? { ...m, order: parseInt(e.target.value, 10) || 0 } : m)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Duration (min)</label>
            <input
              type="number"
              value={mod.duration ?? 0}
              onChange={(e) => setMod((m) => m ? { ...m, duration: parseInt(e.target.value, 10) || 0 } : m)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
        </div>
        <FileUpload
          label="Video (module)"
          value={mod.videoUrl}
          onChange={(url) => setMod((m) => (m ? { ...m, videoUrl: url } : m))}
          folder="modules/videos"
          accept="video/*"
          moduleId={id}
          hint="Upload generates HLS; this module’s videoUrl is updated on the server when transcoding finishes. You can still Save to persist other fields."
        />
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Content</label>
          <textarea
            value={mod.content ?? ''}
            onChange={(e) => setMod((m) => m ? { ...m, content: e.target.value } : m)}
            rows={6}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 font-mono text-sm"
            placeholder="# Lesson content (markdown / HTML)"
          />
        </div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={mod.isActive !== false}
            onChange={(e) => setMod((m) => m ? { ...m, isActive: e.target.checked } : m)}
            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />
          <span className="text-sm font-medium text-slate-700">Active</span>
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

      <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
        <h3 className="text-lg font-semibold text-slate-800">Chapters</h3>
        <p className="text-sm text-slate-500">
          Add lessons inside this module. Open a chapter to upload video (HLS) for that lesson.
        </p>
        {chaptersLoading ? (
          <Loader2 className="w-6 h-6 text-emerald-600 animate-spin" />
        ) : chapters.length === 0 ? (
          <p className="text-sm text-slate-500">No chapters yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100 border border-slate-100 rounded-lg">
            {chapters.map((ch) => (
              <li key={ch._id} className="px-3 py-2 flex items-center justify-between gap-2 text-sm">
                <Link href={`/chapters/${ch._id}`} className="text-emerald-700 hover:underline font-medium">
                  {ch.title}
                </Link>
                <span className="text-slate-400 text-xs">order {ch.order ?? 0}</span>
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={handleCreateChapter} className="flex flex-col sm:flex-row gap-2 sm:items-end">
          <div className="flex-1">
            <label className="block text-xs font-medium text-slate-600 mb-1">New chapter title</label>
            <input
              value={newChapterTitle}
              onChange={(e) => setNewChapterTitle(e.target.value)}
              placeholder="e.g. Introduction"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={creatingChapter || !newChapterTitle.trim()}
            className="px-4 py-2 bg-slate-800 text-white rounded-lg text-sm font-medium hover:bg-slate-900 disabled:opacity-50"
          >
            {creatingChapter ? 'Adding…' : 'Add chapter'}
          </button>
        </form>
      </div>
    </div>
  );
}
