/**
 * StudentReviewList Component
 * Review & Confirmation interface for teachers:
 * Shows AI match confidence, 3-way status toggles (Present/Absent/Late),
 * manual override controls, and mandatory confirmation checkbox.
 */

'use client';

import React from 'react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  AlertTriangle,
  UserCheck,
  ShieldCheck,
} from 'lucide-react';
import { getAvatarColor, getInitials } from '@/lib/utils';

export interface StudentRosterItem {
  _id: string;
  studentId: string;
  name: string;
  status: 'present' | 'absent' | 'late';
  aiMatched: boolean;
  confidence?: number;
  manualOverride?: boolean;
  note?: string;
}

interface StudentReviewListProps {
  students: StudentRosterItem[];
  onStatusChange: (studentId: string, status: 'present' | 'absent' | 'late') => void;
  onNoteChange?: (studentId: string, note: string) => void;
  confirmed: boolean;
  onConfirmChange: (checked: boolean) => void;
  onSubmit: () => void;
  isSubmitting: boolean;
  isOffline: boolean;
}

export default function StudentReviewList({
  students,
  onStatusChange,
  confirmed,
  onConfirmChange,
  onSubmit,
  isSubmitting,
  isOffline,
}: StudentReviewListProps) {
  const presentCount = students.filter((s) => s.status === 'present').length;
  const absentCount = students.filter((s) => s.status === 'absent').length;
  const lateCount = students.filter((s) => s.status === 'late').length;

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-full">
      {/* Header with Counters */}
      <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50">
        <div>
          <h3 className="text-base font-bold text-slate-800">
            Student Roster & Verification
          </h3>
          <p className="text-xs text-slate-500">
            Verify AI detections and manually adjust attendance statuses
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold">
          <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 flex items-center gap-1 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" /> Present: {presentCount}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-700 flex items-center gap-1 border border-rose-200">
            <XCircle className="w-3.5 h-3.5" /> Absent: {absentCount}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-700 flex items-center gap-1 border border-amber-200">
            <Clock className="w-3.5 h-3.5" /> Late: {lateCount}
          </span>
        </div>
      </div>

      {/* Student List */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-100 max-h-[500px]">
        {students.map((st) => {
          const hasConfidence = typeof st.confidence === 'number';
          const isHighConfidence = hasConfidence && st.confidence! >= 0.7;
          const isUncertain = hasConfidence && st.confidence! < 0.7;

          return (
            <div
              key={st._id}
              className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors ${
                st.status === 'present' ? 'bg-white' : 'bg-slate-50/40'
              }`}
            >
              {/* Student Identity */}
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-2xl ${getAvatarColor(
                    st.name
                  )} text-white font-bold text-xs flex items-center justify-center shadow-sm flex-shrink-0`}
                >
                  {getInitials(st.name)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-800">{st.name}</span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                      {st.studentId}
                    </span>
                  </div>

                  {/* AI Match Badge */}
                  <div className="flex items-center gap-2 mt-1">
                    {st.aiMatched ? (
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isHighConfidence
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {isHighConfidence ? (
                          <Sparkles className="w-2.5 h-2.5 text-emerald-600" />
                        ) : (
                          <AlertTriangle className="w-2.5 h-2.5 text-amber-600" />
                        )}
                        {isHighConfidence
                          ? `AI Match (${Math.round(st.confidence! * 100)}%)`
                          : `Uncertain (${Math.round(st.confidence! * 100)}%)`}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-500">
                        Manual Roster
                      </span>
                    )}

                    {st.manualOverride && (
                      <span className="text-[10px] text-blue-600 font-bold bg-blue-50 px-1.5 py-0.2 rounded">
                        Teacher Edited
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* 3-Way Status Toggle */}
              <div className="flex items-center bg-slate-100 p-1 rounded-xl self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => onStatusChange(st._id, 'present')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                    st.status === 'present'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Present
                </button>
                <button
                  type="button"
                  onClick={() => onStatusChange(st._id, 'absent')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                    st.status === 'absent'
                      ? 'bg-rose-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <XCircle className="w-3.5 h-3.5" /> Absent
                </button>
                <button
                  type="button"
                  onClick={() => onStatusChange(st._id, 'late')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                    st.status === 'late'
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" /> Late
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer: Mandatory Confirmation & Save */}
      <div className="p-5 border-t border-slate-100 bg-slate-50 space-y-4">
        {/* Consent & Ethics Checkbox */}
        <label className="flex items-start gap-3 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => onConfirmChange(e.target.checked)}
            className="w-4 h-4 mt-0.5 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
          />
          <span className="text-xs text-slate-600 font-medium leading-relaxed">
            I confirm that I have reviewed the student attendance list and verified
            identifications according to school attendance policies.
          </span>
        </label>

        {/* Submit Button */}
        <div className="flex items-center justify-between gap-3 pt-2">
          <div className="text-xs text-slate-400">
            {isOffline ? (
              <span className="text-amber-600 font-semibold">
                Will save to local IndexedDB (auto-syncs when online)
              </span>
            ) : (
              <span className="text-emerald-600 font-semibold">
                Direct sync to MongoDB Atlas enabled
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onSubmit}
            disabled={!confirmed || isSubmitting}
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/20 transition-all flex items-center gap-2 active:scale-95 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <span className="w-4 h-4 border-2 border-white/50 border-t-white rounded-full animate-spin" />
            ) : (
              <UserCheck className="w-4 h-4" />
            )}
            <span>{isOffline ? 'Save Attendance Locally' : 'Confirm & Submit Attendance'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
