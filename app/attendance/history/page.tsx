/**
 * Attendance History Page (/attendance/history)
 * Lists all historical attendance sessions with filter, search, and CSV export.
 */

'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Calendar,
  Sparkles,
  Download,
  Filter,
  CheckCircle2,
  XCircle,
  Clock,
  Printer,
  ChevronRight,
} from 'lucide-react';
import toast from 'react-hot-toast';
import AppLayout from '@/components/layout/AppLayout';
import { TableSkeleton } from '@/components/ui/LoadingSkeleton';
import EmptyState from '@/components/ui/EmptyState';
import { formatDate, exportToCSV } from '@/lib/utils';

interface SessionHistoryItem {
  _id: string;
  sessionId: string;
  date: string;
  class: string;
  section: string;
  sessionType: string;
  markedBy?: { name: string; email: string };
  aiAssisted: boolean;
  totalPresent: number;
  totalAbsent: number;
  totalLate: number;
  totalStudents: number;
  createdAt: string;
}

export default function AttendanceHistoryPage() {
  const [sessions, setSessions] = useState<SessionHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [classFilter, setClassFilter] = useState('');
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);

  const fetchHistory = async () => {
    setLoading(true);
    const token = localStorage.getItem('token');
    const params = new URLSearchParams({ startDate, endDate });
    if (classFilter) params.set('class', classFilter);

    try {
      const res = await fetch(`/api/attendance?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setSessions(data.data);
      }
    } catch {
      toast.error('Network error fetching attendance history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [startDate, endDate, classFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleExportCSV = () => {
    if (sessions.length === 0) return;
    const exportData = sessions.map((s) => ({
      Date: s.date,
      Class: `${s.class}-${s.section}`,
      Session: s.sessionType,
      'Teacher In Charge': s.markedBy?.name || 'Teacher',
      'AI Verified': s.aiAssisted ? 'YES' : 'NO',
      Present: s.totalPresent,
      Absent: s.totalAbsent,
      Late: s.totalLate,
      Total: s.totalStudents,
      'Attendance %':
        s.totalStudents > 0
          ? `${Math.round((s.totalPresent / s.totalStudents) * 100)}%`
          : '0%',
    }));
    exportToCSV(exportData, `attendance_history_${startDate}_to_${endDate}.csv`);
    toast.success('Attendance history exported to CSV!');
  };

  return (
    <AppLayout title="Attendance Session History">
      <div className="space-y-6 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-slate-800">Attendance Logbook</h2>
            <p className="text-xs text-slate-500">
              Audit and review historical classroom attendance sessions
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={() => window.print()}
              className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Log
            </button>
            <button
              onClick={handleExportCSV}
              className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-col md:flex-row items-center gap-4">
          <div className="flex items-center gap-3 w-full md:w-auto flex-wrap">
            <div className="flex items-center gap-1.5 text-xs text-slate-600 font-semibold">
              <Calendar className="w-4 h-4 text-slate-400" />
              <span>From:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-2.5 py-1 text-xs rounded-xl border border-slate-200 font-medium"
              />
            </div>

            <div className="flex items-center gap-1.5 text-xs text-slate-600 font-semibold">
              <span>To:</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-2.5 py-1 text-xs rounded-xl border border-slate-200 font-medium"
              />
            </div>

            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 font-medium bg-white"
            >
              <option value="">All Classes</option>
              <option value="Class 5">Class 5</option>
              <option value="Class 6">Class 6</option>
              <option value="Class 7">Class 7</option>
              <option value="Class 8">Class 8</option>
            </select>
          </div>
        </div>

        {/* Sessions Table */}
        {loading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : sessions.length === 0 ? (
          <EmptyState
            icon={Calendar}
            title="No Attendance Sessions Recorded"
            description="No sessions match the selected date range. Take attendance to see records here."
            actionLabel="Take Attendance"
            onAction={() => {}}
          />
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/75 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-4">Class & Section</th>
                    <th className="py-3.5 px-4">Marked By</th>
                    <th className="py-3.5 px-4">Mode</th>
                    <th className="py-3.5 px-4 text-center">Attendance Breakdown</th>
                    <th className="py-3.5 px-4 text-right">Attendance Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sessions.map((s) => {
                    const percentage =
                      s.totalStudents > 0
                        ? Math.round((s.totalPresent / s.totalStudents) * 100)
                        : 0;

                    return (
                      <tr key={s._id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-slate-800">
                          {formatDate(s.date)}
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="font-bold text-slate-700">
                            {s.class} - {s.section}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-slate-600">
                          {s.markedBy?.name || 'Class Teacher'}
                        </td>

                        <td className="py-3.5 px-4">
                          {s.aiAssisted ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                              <Sparkles className="w-3 h-3 text-blue-600" /> AI Assisted
                            </span>
                          ) : (
                            <span className="text-slate-400 text-[11px]">Manual Entry</span>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-center gap-2 font-bold text-[11px]">
                            <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                              {s.totalPresent} Present
                            </span>
                            <span className="text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                              {s.totalAbsent} Absent
                            </span>
                            {s.totalLate > 0 && (
                              <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                                {s.totalLate} Late
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <span
                            className={`font-black text-xs px-2.5 py-1 rounded-full border ${
                              percentage >= 75
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : percentage >= 50
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                          >
                            {percentage}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
