'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { chaptersApi } from '@/lib/api-services';
import type { Chapter } from '@/types';
import FileUpload from '@/components/FileUpload';
import { ArrowLeft, Loader2, Save, BookMarked } from 'lucide-react';

export default function ChapterDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await chaptersApi.getAdmin(id);
        if (!cancelled) setChapter(res.data?.data ?? null);
      } catch {
        if (!cancelled) setChapter(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chapter) return;
    setError(null);
    setSaving(true);
    try {
      const res = await chaptersApi.update(id, {
        title: chapter.title,
        description: chapter.description || undefined,
        order: chapter.order ?? 0,
        isActive: chapter.isActive,
        content: chapter.content || undefined,
        videoUrl: chapter.videoUrl || undefined,
        pdfUrl: chapter.pdfUrl || undefined,
        thumbnail: chapter.thumbnail || undefined,
        duration: chapter.duration ?? 0,
        contentType: chapter.contentType,
      });
      setChapter(res.data?.data ?? chapter);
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
  if (!chapter) {
    return (
      <div className="text-center py-12 text-slate-500">
        <p>Chapter not found.</p>
        <Link href="/modules" className="mt-2 inline-block text-emerald-600 hover:underline">
          Back to modules
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-6">
      <Link
        href={`/modules/${chapter.moduleId}`}
        className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-800"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to module
      </Link>
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
          <BookMarked className="w-6 h-6 text-slate-500" />
        </div>
        <div>
          <h2 className="text-xl font-semibold text-slate-800">Edit chapter</h2>
          <p className="text-sm text-slate-500 mt-1">
            Order: {chapter.order ?? 0} · {chapter.contentType ?? 'text'}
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
            value={chapter.title}
            onChange={(e) => setChapter((c) => (c ? { ...c, title: e.target.value } : c))}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
          <textarea
            value={chapter.description ?? ''}
            onChange={(e) => setChapter((c) => (c ? { ...c, description: e.target.value } : c))}
            rows={3}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Order</label>
            <input
              type="number"
              value={chapter.order ?? 0}
              onChange={(e) =>
                setChapter((c) => (c ? { ...c, order: parseInt(e.target.value, 10) || 0 } : c))
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Duration (min)</label>
            <input
              type="number"
              value={chapter.duration ?? 0}
              onChange={(e) =>
                setChapter((c) => (c ? { ...c, duration: parseInt(e.target.value, 10) || 0 } : c))
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Content type</label>
          <select
            value={chapter.contentType ?? 'text'}
            onChange={(e) =>
              setChapter((c) =>
                c
                  ? {
                      ...c,
                      contentType: e.target.value as Chapter['contentType'],
                    }
                  : c,
              )
            }
            className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
          >
            <option value="video">video</option>
            <option value="pdf">pdf</option>
            <option value="text">text</option>
            <option value="mixed">mixed</option>
          </select>
        </div>
        <FileUpload
          label="Video (chapter)"
          value={chapter.videoUrl}
          onChange={(url) => setChapter((c) => (c ? { ...c, videoUrl: url } : c))}
          folder="chapters/videos"
          accept="video/*"
          chapterId={id}
          hint="HLS is generated on the server; this chapter’s videoUrl is updated when transcoding finishes."
        />
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Content</label>
          <textarea
            value={chapter.content ?? ''}
            onChange={(e) => setChapter((c) => (c ? { ...c, content: e.target.value } : c))}
            rows={6}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 font-mono text-sm"
          />
        </div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={chapter.isActive !== false}
            onChange={(e) => setChapter((c) => (c ? { ...c, isActive: e.target.checked } : c))}
            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />
          <span className="text-sm font-medium text-slate-700">Active</span>
        </label>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 font-medium"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </form>
    </div>
  );
}
