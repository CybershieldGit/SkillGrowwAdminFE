'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { coursesApi } from '@/lib/api-services';
import type { Course } from '@/types';
import { ArrowLeft, BookOpen } from 'lucide-react';

export default function CourseDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await coursesApi.get(id);
        setCourse(res.data?.data ?? null);
      } catch {
        if (!cancelled) setCourse(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-emerald-600 border-t-transparent" />
      </div>
    );
  }
  if (!course) {
    return (
      <div className="text-center py-12 text-slate-500">
        <p>Course not found.</p>
        <Link href="/courses" className="mt-2 inline-block text-emerald-600 hover:underline">
          Back to list
        </Link>
      </div>
    );
  }

  const fee = course.fee;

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
          <h2 className="text-xl font-semibold text-slate-800">{course.title}</h2>
          <p className="text-sm text-slate-500 mt-1">
            {course.isPublished ? 'Published' : 'Draft'} · {course.enrollmentCount ?? 0} enrollments
          </p>
        </div>
      </div>
      {course.description && (
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <h3 className="text-sm font-medium text-slate-700 mb-2">Description</h3>
          <p className="text-slate-600 text-sm whitespace-pre-wrap">{course.description}</p>
        </div>
      )}
      {fee && (
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <h3 className="text-sm font-medium text-slate-700 mb-2">Fee</h3>
          <p className="text-slate-600">
            Amount: ₹{fee.amount} · Discount: ₹{fee.discount ?? 0} · Total: ₹{fee.total ?? fee.amount}
          </p>
        </div>
      )}
      {course.cohortId && (
        <p className="text-sm text-slate-500">Cohort ID: {course.cohortId}</p>
      )}
    </div>
  );
}
