/**
 * Recent Activity & Low Attendance Feeds for Dashboard
 */

'use client';

import React from 'react';
import Link from 'next/link';
import {
  Clock,
  Sparkles,
  AlertCircle,
  Phone,
  CheckCircle2,
  XCircle,
  Calendar,
  ChevronRight,
} from 'lucide-react';
import { formatDate } from '@/lib/utils';

interface RecentSession {
  _id: string;
  sessionId: string;
  date: string;
  class: string;
  section: string;
  markedBy?: { name: string; email: string };
  aiAssisted: boolean;
  totalPresent: number;
  totalAbsent: number;
  totalLate: number;
  totalStudents: number;
}

interface LowAttendanceStudent {
  id: string;
  rollNo: string;
  name: string;
  class: string;
  section: string;
  contact: string;
  percentage: number;
}

export function RecentActivity({ sessions }: { sessions: RecentSession[] }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="text-base font-bold text-slate-800">Recent Attendance Sessions</h3>
          <p className="text-xs text-slate-400">Classroom sessions marked across grades</p>
        </div>
        <Link
          href="/attendance/history"
          className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
        >
          View All <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {sessions.length === 0 ? (
        <p className="text-xs text-slate-400 py-6 text-center">No attendance sessions recorded yet.</p>
      ) : (
        <div className="space-y-3">
          {sessions.map((s) => (
            <div
              key={s._id}
              className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 hover:bg-slate-100/80 transition-colors border border-slate-100/60"
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs ${
                    s.aiAssisted
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {s.aiAssisted ? <Sparkles className="w-4 h-4 text-blue-600" /> : <Clock className="w-4 h-4 text-emerald-600" />}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-800">
                      {s.class} - {s.section}
                    </span>
                    {s.aiAssisted && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-700">
                        AI Verified
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400">
                    By {s.markedBy?.name || 'Teacher'} • {formatDate(s.date)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 text-xs font-semibold">
                <span className="flex items-center gap-1 text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">
                  <CheckCircle2 className="w-3 h-3" /> {s.totalPresent}
                </span>
                <span className="flex items-center gap-1 text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md">
                  <XCircle className="w-3 h-3" /> {s.totalAbsent}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function LowAttendanceList({ students }: { students: LowAttendanceStudent[] }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-slate-800">Low Attendance Alert</h3>
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
          </div>
          <p className="text-xs text-slate-400">Students with attendance rate below 75%</p>
        </div>
        <Link
          href="/reports"
          className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
        >
          Full Report <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {students.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-xs font-medium text-emerald-600">Great! All students have &gt;= 75% attendance.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {students.map((st) => (
            <div
              key={st.id}
              className="flex items-center justify-between p-3.5 rounded-xl bg-rose-50/50 border border-rose-100/80"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-slate-800">{st.name}</span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200 text-slate-700">
                    {st.rollNo}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  {st.class} - {st.section}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-rose-100 text-rose-700 border border-rose-200">
                  {st.percentage}%
                </span>
                {st.contact && (
                  <a
                    href={`tel:${st.contact}`}
                    className="p-1.5 bg-white text-slate-600 hover:text-blue-600 rounded-lg border border-slate-200 hover:border-blue-300 transition-colors"
                    title={`Call Parent: ${st.contact}`}
                  >
                    <Phone className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
