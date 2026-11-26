/**
 * Daily Attendance Register Page (/attendance)
 * Allows teachers and admins to view and edit daily class attendance sheets.
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Calendar,
  Camera,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  Save,
  Download,
  Filter,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import AppLayout from '@/components/layout/AppLayout';
import { TableSkeleton } from '@/components/ui/LoadingSkeleton';
import EmptyState from '@/components/ui/EmptyState';
import { getAvatarColor, getInitials, getTodayString, exportToCSV } from '@/lib/utils';
import { queuePendingAttendance } from '@/lib/offline-db';

interface StudentRosterRow {
  _id: string;
  studentId: string;
  name: string;
  fatherName?: string;
  status: 'present' | 'absent' | 'late';
  note?: string;
  aiMatched?: boolean;
  confidence?: number;
}

export default function AttendancePage() {
  const [selectedDate, setSelectedDate] = useState(getTodayString());
  const [selectedClass, setSelectedClass] = useState('Class 5');
  const [selectedSection, setSelectedSection] = useState('A');
  const [classes, setClasses] = useState<string[]>(['Class 5', 'Class 6', 'Class 7', 'Class 8']);

  const [students, setStudents] = useState<StudentRosterRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  // Fetch classes
  useEffect(() => {
    const token = localStorage.getItem('token');
    fetch('/api/classes', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.data.length > 0) {
          const uniqueClasses = Array.from(new Set(d.data.map((c: { name: string }) => c.name))) as string[];
          setClasses(uniqueClasses);
          if (!uniqueClasses.includes(selectedClass)) {
            setSelectedClass(uniqueClasses[0]);
          }
        }
      })
      .catch(console.error);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Load attendance records for the selected class and date
  const loadAttendance = useCallback(async () => {
    setLoading(true);
    setHasChanges(false);
    const token = localStorage.getItem('token');

    try {
      // 1. Fetch enrolled students for this class and section
      const studRes = await fetch(
        `/api/students?class=${selectedClass}&section=${selectedSection}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const studData = await studRes.json();

      if (!studData.success || !studData.data) {
        setStudents([]);
        setLoading(false);
        return;
      }

      // 2. Fetch existing attendance records for this date and class
      const attRes = await fetch(
        `/api/attendance?date=${selectedDate}&class=${selectedClass}&section=${selectedSection}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const attData = await attRes.json();

      // Create a map of existing attendance
      const recordMap = new Map<string, { status: 'present' | 'absent' | 'late'; note?: string; aiMatched?: boolean; confidence?: number }>();
      if (attData.success && attData.records && attData.records.length > 0) {
        attData.records.forEach((r: { studentId: { _id?: string; studentId?: string } | string; status: 'present' | 'absent' | 'late'; note?: string; aiMatched?: boolean; confidence?: number }) => {
          const sid = typeof r.studentId === 'object' ? r.studentId?._id || r.studentId?.studentId : r.studentId;
          if (sid) {
            recordMap.set(sid, {
              status: r.status,
              note: r.note,
              aiMatched: r.aiMatched,
              confidence: r.confidence,
            });
          }
        });
      }

      // Build combined roster
      const roster: StudentRosterRow[] = studData.data.map((s: { _id: string; studentId: string; name: string; fatherName?: string }) => {
        const existing = recordMap.get(s._id) || recordMap.get(s.studentId);
        return {
          _id: s._id,
          studentId: s.studentId,
          name: s.name,
          fatherName: s.fatherName,
          status: existing ? existing.status : 'present',
          note: existing?.note || '',
          aiMatched: existing?.aiMatched || false,
          confidence: existing?.confidence,
        };
      });

      setStudents(roster);
    } catch {
      toast.error('Failed to load class attendance records');
    } finally {
      setLoading(false);
    }
  }, [selectedDate, selectedClass, selectedSection]);

  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

  const setStudentStatus = (id: string, status: 'present' | 'absent' | 'late') => {
    setStudents((prev) =>
      prev.map((s) => (s._id === id ? { ...s, status } : s))
    );
    setHasChanges(true);
  };

  const handleSave = async () => {
    setSaving(true);
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    const user = userStr ? JSON.parse(userStr) : null;

    const payload = {
      date: selectedDate,
      class: selectedClass,
      section: selectedSection,
      sessionType: 'morning',
      records: students.map((s) => ({
        studentId: s._id,
        status: s.status,
        note: s.note,
        aiMatched: s.aiMatched,
        confidence: s.confidence,
      })),
    };

    if (navigator.onLine) {
      try {
        const res = await fetch('/api/attendance', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (data.success) {
          toast.success('Attendance updated in MongoDB Atlas!');
          setHasChanges(false);
          setSaving(false);
          return;
        }
      } catch {
        console.warn('Network sync failed, saving locally');
      }
    }

    // Save locally
    try {
      await queuePendingAttendance({
        sessionId: `manual_${selectedClass}_${selectedSection}_${selectedDate}`,
        date: selectedDate,
        class: selectedClass,
        section: selectedSection,
        sessionType: 'morning',
        markedBy: user?.id || 'teacher',
        markedByName: user?.name || 'Teacher',
        records: students.map((s) => ({
          studentId: s._id,
          rollNo: s.studentId,
          name: s.name,
          status: s.status,
          note: s.note,
        })),
        aiAssisted: false,
        syncStatus: 'pending',
        createdAt: new Date().toISOString(),
      });
      toast.success('Attendance saved locally! Will sync when connection returns.');
      setHasChanges(false);
    } catch {
      toast.error('Failed to save attendance locally');
    } finally {
      setSaving(false);
    }
  };

  const exportDailyCSV = () => {
    if (students.length === 0) return;
    const exportData = students.map((s) => ({
      Date: selectedDate,
      Class: `${selectedClass}-${selectedSection}`,
      'Roll Number': s.studentId,
      'Student Name': s.name,
      Status: s.status.toUpperCase(),
      'AI Identified': s.aiMatched ? 'YES' : 'NO',
      Confidence: s.confidence ? `${Math.round(s.confidence * 100)}%` : '—',
      Note: s.note || '',
    }));
    exportToCSV(exportData, `attendance_${selectedClass}_${selectedSection}_${selectedDate}.csv`);
    toast.success('Daily register exported to CSV!');
  };

  const presentCount = students.filter((s) => s.status === 'present').length;
  const absentCount = students.filter((s) => s.status === 'absent').length;
  const lateCount = students.filter((s) => s.status === 'late').length;
  const percentage =
    students.length > 0 ? Math.round((presentCount / students.length) * 100) : 0;

  return (
    <AppLayout title="Daily Attendance Register">
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Top Header & Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-slate-800">
              Class Register: {selectedClass} - {selectedSection}
            </h2>
            <p className="text-xs text-slate-500">
              View, record, and manually edit classroom attendance
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <Link
              href="/attendance/take"
              className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-600/20 flex items-center gap-1.5 active:scale-95"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Take AI Attendance</span>
            </Link>

            <button
              onClick={exportDailyCSV}
              className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>

            {hasChanges && (
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-600/20 flex items-center gap-1.5 active:scale-95"
              >
                {saving ? (
                  <span className="w-3.5 h-3.5 border-2 border-white/50 border-t-white rounded-full animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>Save Changes</span>
              </button>
            )}
          </div>
        </div>

        {/* Filters & Date Bar */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 w-full md:w-auto flex-wrap">
            {/* Date Input */}
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-slate-400" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 font-semibold text-slate-700 bg-white"
              />
            </div>

            {/* Class */}
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 font-semibold text-slate-700 bg-white"
            >
              {classes.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            {/* Section */}
            <select
              value={selectedSection}
              onChange={(e) => setSelectedSection(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 font-semibold text-slate-700 bg-white uppercase"
            >
              <option value="A">Section A</option>
              <option value="B">Section B</option>
              <option value="C">Section C</option>
            </select>
          </div>

          {/* Quick Attendance Counters */}
          <div className="flex items-center gap-2 text-xs font-bold">
            <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              Present: {presentCount}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
              Absent: {absentCount}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
              Late: {lateCount}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-black">
              Rate: {percentage}%
            </span>
          </div>
        </div>

        {/* Table of Roster */}
        {loading ? (
          <TableSkeleton rows={6} cols={5} />
        ) : students.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No students enrolled in this section"
            description={`Please enroll students in ${selectedClass} - ${selectedSection} first.`}
            actionLabel="Enroll Students"
            onAction={() => {}}
          />
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/75 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Student</th>
                    <th className="py-3.5 px-4">Roll Number</th>
                    <th className="py-3.5 px-4">Mode / Confidence</th>
                    <th className="py-3.5 px-4 text-center">Status</th>
                    <th className="py-3.5 px-4">Note / Remark</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {students.map((st) => (
                    <tr key={st._id} className="hover:bg-slate-50/80 transition-colors">
                      {/* Name */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-8 h-8 rounded-xl ${getAvatarColor(
                              st.name
                            )} text-white font-bold text-xs flex items-center justify-center`}
                          >
                            {getInitials(st.name)}
                          </div>
                          <div>
                            <p className="font-bold text-slate-800">{st.name}</p>
                            <p className="text-[11px] text-slate-400">{st.fatherName || 'Parent'}</p>
                          </div>
                        </div>
                      </td>

                      {/* Roll Number */}
                      <td className="py-3 px-4 font-mono font-semibold text-slate-700">
                        {st.studentId}
                      </td>

                      {/* AI Verification */}
                      <td className="py-3 px-4">
                        {st.aiMatched ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                            <Sparkles className="w-3 h-3 text-blue-600" />
                            AI Match ({st.confidence ? `${Math.round(st.confidence * 100)}%` : '90%'})
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[11px]">Teacher Verified</span>
                        )}
                      </td>

                      {/* 3-Way Status Toggle */}
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-center bg-slate-100 p-0.5 rounded-xl w-fit mx-auto">
                          <button
                            type="button"
                            onClick={() => setStudentStatus(st._id, 'present')}
                            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                              st.status === 'present'
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            P
                          </button>
                          <button
                            type="button"
                            onClick={() => setStudentStatus(st._id, 'absent')}
                            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                              st.status === 'absent'
                                ? 'bg-rose-600 text-white shadow-sm'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            A
                          </button>
                          <button
                            type="button"
                            onClick={() => setStudentStatus(st._id, 'late')}
                            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                              st.status === 'late'
                                ? 'bg-amber-600 text-white shadow-sm'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            L
                          </button>
                        </div>
                      </td>

                      {/* Note */}
                      <td className="py-3 px-4">
                        <input
                          type="text"
                          placeholder="Add remark..."
                          value={st.note || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setStudents((prev) =>
                              prev.map((s) => (s._id === st._id ? { ...s, note: val } : s))
                            );
                            setHasChanges(true);
                          }}
                          className="px-2.5 py-1 text-xs rounded-lg border border-transparent hover:border-slate-200 focus:border-blue-400 bg-transparent focus:bg-white focus:outline-none w-full max-w-xs"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
