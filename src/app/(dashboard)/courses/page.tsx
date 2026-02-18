'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { coursesApi } from '@/lib/api-services';
import type { Course } from '@/types';
import { BookOpen, ChevronRight } from 'lucide-react';

export default function CoursesPage() {
  const [list, setList] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [cohortId, setCohortId] = useState('');

  useEffect(() => {
    setLoading(true);
    let cancelled = false;
    (async () => {
      try {
        const res = await coursesApi.list({ name: name.trim() || undefined, cohortId: cohortId.trim() || undefined });
        const data = res.data?.data;
        if (!cancelled) setList(Array.isArray(data) ? data : []);
      } catch {
        if (!cancelled) setList([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [name, cohortId]);

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold text-slate-800">Courses</h2>
      <p className="text-slate-500 text-sm">Published courses in your organization. Filter by name or cohort.</p>

      <div className="flex flex-wrap gap-3">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Search by name"
          className="px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 w-48"
        />
        <input
          type="text"
          value={cohortId}
          onChange={(e) => setCohortId(e.target.value)}
          placeholder="Cohort ID (optional)"
          className="px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 w-56"
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-10 w-10 border-2 border-emerald-600 border-t-transparent" />
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          {list.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              <BookOpen className="w-12 h-12 mx-auto text-slate-300 mb-3" />
              <p>No courses found.</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {list.map((c) => (
                <li key={c._id}>
                  <Link
                    href={`/courses/${c._id}`}
                    className="flex items-center justify-between px-4 py-4 hover:bg-slate-50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
                        <BookOpen className="w-5 h-5 text-emerald-600" />
                      </div>
                      <div>
                        <p className="font-medium text-slate-800">{c.title}</p>
                        <p className="text-sm text-slate-500">
                          {c.fee ? `₹${c.fee.total ?? c.fee.amount} · ` : ''}
                          {c.enrollmentCount ?? 0} enrollments
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-slate-400" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
