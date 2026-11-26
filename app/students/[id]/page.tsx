/**
 * Student Details Page (/students/[id])
 * Shows student profile card, attendance percentage, and historical log.
 */

'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Calendar,
  Phone,
  MapPin,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  School,
  Pencil,
} from 'lucide-react';
import AppLayout from '@/components/layout/AppLayout';
import { getAvatarColor, getInitials, formatDate } from '@/lib/utils';
import { CardSkeleton, TableSkeleton } from '@/components/ui/LoadingSkeleton';

interface StudentDetails {
  _id: string;
  studentId: string;
  name: string;
  fatherName: string;
  class: string;
  section: string;
  age: number;
  gender: string;
  contactNumber: string;
  address: string;
  enrollmentDate: string;
  stats: {
    totalSessions: number;
    presentCount: number;
    absentCount: number;
    lateCount: number;
    attendancePercentage: number;
  };
  recentAttendance: {
    _id: string;
    date: string;
    status: 'present' | 'absent' | 'late';
    aiMatched: boolean;
    confidence?: number;
    note?: string;
  }[];
}

export default function StudentDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const studentId = params?.id as string;

  const [student, setStudent] = useState<StudentDetails | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!studentId) return;
    const token = localStorage.getItem('token');
    fetch(`/api/students/${studentId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((json) => {
        if (json.success) {
          setStudent(json.data);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [studentId]);

  if (loading) {
    return (
      <AppLayout title="Student Profile">
        <div className="space-y-6 max-w-5xl mx-auto">
          <CardSkeleton />
          <TableSkeleton rows={4} cols={4} />
        </div>
      </AppLayout>
    );
  }

  if (!student) {
    return (
      <AppLayout title="Student Not Found">
        <div className="max-w-md mx-auto text-center py-12">
          <p className="text-slate-600 mb-4">Student profile could not be loaded.</p>
          <Link href="/students" className="btn-primary text-xs">
            Return to Students
          </Link>
        </div>
      </AppLayout>
    );
  }

  const percentage = student.stats.attendancePercentage;
  const statusColor =
    percentage >= 75 ? 'emerald' : percentage >= 50 ? 'amber' : 'rose';

  return (
    <AppLayout title={`Student: ${student.name}`}>
      <div className="space-y-6 max-w-5xl mx-auto">
        <Link
          href="/students"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Students List</span>
        </Link>

        {/* Profile Header Card */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-100">
            <div className="flex items-center gap-4">
              <div
                className={`w-16 h-16 rounded-3xl ${getAvatarColor(
                  student.name
                )} text-white font-extrabold text-xl flex items-center justify-center shadow-md`}
              >
                {getInitials(student.name)}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-extrabold text-slate-800">{student.name}</h2>
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {student.studentId}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Class {student.class} - Section {student.section} • {student.age} yrs •{' '}
                  <span className="capitalize">{student.gender}</span>
                </p>
              </div>
            </div>

            {/* Attendance Percentage Badge */}
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-xs font-bold text-slate-500">Attendance Rate</p>
                <p
                  className={`text-3xl font-black ${
                    statusColor === 'emerald'
                      ? 'text-emerald-600'
                      : statusColor === 'amber'
                      ? 'text-amber-600'
                      : 'text-rose-600'
                  }`}
                >
                  {percentage}%
                </p>
              </div>
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-sm ${
                  statusColor === 'emerald'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : statusColor === 'amber'
                    ? 'bg-amber-50 text-amber-700 border border-amber-200'
                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                }`}
              >
                {percentage >= 75 ? 'Good' : 'Low'}
              </div>
            </div>
          </div>

          {/* Demographic Information Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-6">
            <div className="p-3.5 bg-slate-50 rounded-2xl">
              <p className="text-[11px] font-bold text-slate-400 uppercase">Father / Guardian</p>
              <p className="text-xs font-bold text-slate-800 mt-1">{student.fatherName}</p>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-2xl">
              <p className="text-[11px] font-bold text-slate-400 uppercase">Parent Contact</p>
              <a
                href={`tel:${student.contactNumber}`}
                className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1 mt-1"
              >
                <Phone className="w-3 h-3" />
                <span>{student.contactNumber}</span>
              </a>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-2xl">
              <p className="text-[11px] font-bold text-slate-400 uppercase">Residential Address</p>
              <p className="text-xs font-bold text-slate-800 mt-1 flex items-center gap-1 truncate">
                <MapPin className="w-3 h-3 text-slate-400 flex-shrink-0" />
                <span className="truncate">{student.address || 'Gram Rampur'}</span>
              </p>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-2xl">
              <p className="text-[11px] font-bold text-slate-400 uppercase">Enrollment Date</p>
              <p className="text-xs font-bold text-slate-800 mt-1 flex items-center gap-1">
                <Calendar className="w-3 h-3 text-slate-400" />
                <span>{formatDate(student.enrollmentDate || new Date())}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Attendance Summary 3 Cards */}
        <div className="grid grid-cols-3 gap-4">
          <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl text-center">
            <div className="inline-flex p-2 bg-emerald-100 rounded-xl mb-1 text-emerald-700">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <p className="text-2xl font-black text-emerald-700">{student.stats.presentCount}</p>
            <p className="text-xs font-bold text-emerald-800">Days Present</p>
          </div>

          <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl text-center">
            <div className="inline-flex p-2 bg-rose-100 rounded-xl mb-1 text-rose-700">
              <XCircle className="w-5 h-5" />
            </div>
            <p className="text-2xl font-black text-rose-700">{student.stats.absentCount}</p>
            <p className="text-xs font-bold text-rose-800">Days Absent</p>
          </div>

          <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl text-center">
            <div className="inline-flex p-2 bg-amber-100 rounded-xl mb-1 text-amber-700">
              <Clock className="w-5 h-5" />
            </div>
            <p className="text-2xl font-black text-amber-700">{student.stats.lateCount}</p>
            <p className="text-xs font-bold text-amber-800">Days Late</p>
          </div>
        </div>

        {/* Historical Attendance Records Table */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h3 className="text-base font-bold text-slate-800">Attendance Log</h3>
            <p className="text-xs text-slate-500">Past session records for this student</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Identification Mode</th>
                  <th className="py-3 px-4">Confidence</th>
                  <th className="py-3 px-4">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {student.recentAttendance && student.recentAttendance.length > 0 ? (
                  student.recentAttendance.map((rec) => (
                    <tr key={rec._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-semibold text-slate-700">
                        {formatDate(rec.date)}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold capitalize ${
                            rec.status === 'present'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : rec.status === 'absent'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {rec.status}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {rec.aiMatched ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                            <Sparkles className="w-3 h-3 text-blue-600" /> AI Identified
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-500">Manual Entry</span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600">
                        {rec.confidence ? `${Math.round(rec.confidence * 100)}%` : '—'}
                      </td>
                      <td className="py-3 px-4 text-slate-400">{rec.note || '—'}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      No attendance records found for this student.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
