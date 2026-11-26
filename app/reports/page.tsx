/**
 * Reports and Analytics Module (/reports)
 * Comprehensive analytics suite with Recharts, student-wise breakdown,
 * low attendance alerts, CSV export, and print formatting.
 */

'use client';

import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  Download,
  Printer,
  Calendar,
  AlertTriangle,
  TrendingUp,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  Phone,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import toast from 'react-hot-toast';
import AppLayout from '@/components/layout/AppLayout';
import { TableSkeleton } from '@/components/ui/LoadingSkeleton';
import { formatDate, exportToCSV } from '@/lib/utils';

interface ReportData {
  summary: {
    totalSessions: number;
    totalStudents: number;
    totalPresent: number;
    totalAbsent: number;
    totalLate: number;
    overallPercentage: number;
  };
  dailyTrend: { date: string; present: number; absent: number; late: number; total: number; percentage: number }[];
  classBreakdown: { class: string; present: number; absent: number; late: number; total: number; percentage: number }[];
  studentReports: {
    studentId: string;
    name: string;
    class: string;
    section: string;
    contact: string;
    present: number;
    absent: number;
    late: number;
    total: number;
    percentage: number;
  }[];
  lowAttendanceList: {
    studentId: string;
    name: string;
    class: string;
    section: string;
    contact: string;
    present: number;
    absent: number;
    total: number;
    percentage: number;
  }[];
  frequentAbsentees: {
    studentId: string;
    name: string;
    class: string;
    section: string;
    contact: string;
    absent: number;
    total: number;
    percentage: number;
  }[];
}

export default function ReportsPage() {
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'students' | 'absentees'>('overview');

  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [classFilter, setClassFilter] = useState('');

  const fetchReports = async () => {
    setLoading(true);
    const token = localStorage.getItem('token');
    const params = new URLSearchParams({ startDate, endDate });
    if (classFilter) params.set('class', classFilter);

    try {
      const res = await fetch(`/api/reports?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      }
    } catch {
      toast.error('Network error loading reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [startDate, endDate, classFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  const exportStudentReportsCSV = () => {
    if (!data || data.studentReports.length === 0) return;
    const exportData = data.studentReports.map((s) => ({
      'Roll Number': s.studentId,
      'Student Name': s.name,
      Class: `${s.class}-${s.section}`,
      Present: s.present,
      Absent: s.absent,
      Late: s.late,
      'Total Recorded': s.total,
      'Attendance %': `${s.percentage}%`,
      'Parent Contact': s.contact,
    }));
    exportToCSV(exportData, `student_attendance_report_${startDate}_to_${endDate}.csv`);
    toast.success('Report exported to CSV!');
  };

  return (
    <AppLayout title="Reports & Analytics">
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Header and Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-slate-800">
              School Attendance Analytics
            </h2>
            <p className="text-xs text-slate-500">
              Comprehensive performance audits, student-wise rates, and absentee alerts
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={() => window.print()}
              className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Report
            </button>
            <button
              onClick={exportStudentReportsCSV}
              className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Date Filter Bar */}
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

        {/* 4 Summary Metric Cards */}
        {data && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
              <p className="text-xs font-bold text-slate-400 uppercase">Overall Attendance</p>
              <p className="text-2xl font-black text-blue-600 mt-1">
                {data.summary.overallPercentage}%
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {data.summary.totalSessions} sessions logged
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
              <p className="text-xs font-bold text-slate-400 uppercase">Total Marks</p>
              <p className="text-2xl font-black text-emerald-600 mt-1">
                {data.summary.totalPresent}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">Student attendance checks</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
              <p className="text-xs font-bold text-slate-400 uppercase">Absences Logged</p>
              <p className="text-2xl font-black text-rose-600 mt-1">
                {data.summary.totalAbsent}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">Missed class days</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
              <p className="text-xs font-bold text-slate-400 uppercase">Low Attendance Flag</p>
              <p className="text-2xl font-black text-amber-600 mt-1">
                {data.lowAttendanceList.length}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">Pupils below 75% threshold</p>
            </div>
          </div>
        )}

        {/* Tab Switcher */}
        <div className="flex border-b border-slate-200">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-5 py-3 text-xs font-bold transition-colors border-b-2 -mb-px ${
              activeTab === 'overview'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Analytics Overview & Charts
          </button>
          <button
            onClick={() => setActiveTab('students')}
            className={`px-5 py-3 text-xs font-bold transition-colors border-b-2 -mb-px ${
              activeTab === 'students'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Student-Wise Report ({data?.studentReports.length || 0})
          </button>
          <button
            onClick={() => setActiveTab('absentees')}
            className={`px-5 py-3 text-xs font-bold transition-colors border-b-2 -mb-px ${
              activeTab === 'absentees'
                ? 'border-rose-600 text-rose-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Low Attendance & Absentee List ({data?.lowAttendanceList.length || 0})
          </button>
        </div>

        {/* TAB 1: OVERVIEW CHARTS */}
        {activeTab === 'overview' && data && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Daily Trend Chart */}
              <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
                <h3 className="text-base font-bold text-slate-800 mb-1">
                  Daily Attendance Trend
                </h3>
                <p className="text-xs text-slate-400 mb-4">Daily percentage across date range</p>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.dailyTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis
                        dataKey="date"
                        stroke="#94a3b8"
                        fontSize={11}
                        tickFormatter={(d) => d.split('-').slice(1).join('/')}
                      />
                      <YAxis stroke="#94a3b8" fontSize={11} domain={[0, 100]} unit="%" />
                      <Tooltip formatter={(val: unknown) => [`${val}%`, 'Attendance']} />
                      <Area type="monotone" dataKey="percentage" stroke="#2563eb" fill="#3b82f6" fillOpacity={0.15} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Class-wise Comparison Chart */}
              <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
                <h3 className="text-base font-bold text-slate-800 mb-1">
                  Class Performance Comparison
                </h3>
                <p className="text-xs text-slate-400 mb-4">Average rate across school grades</p>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.classBreakdown} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="class" stroke="#94a3b8" fontSize={11} />
                      <YAxis stroke="#94a3b8" fontSize={11} domain={[0, 100]} unit="%" />
                      <Tooltip formatter={(val: unknown) => [`${val}%`, 'Attendance Rate']} />
                      <Bar dataKey="percentage" fill="#4f46e5" radius={[6, 6, 0, 0]} barSize={28} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: STUDENT-WISE DETAILED ROSTER */}
        {activeTab === 'students' && data && (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/75 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">Roll Number</th>
                    <th className="py-3 px-4">Class</th>
                    <th className="py-3 px-4 text-center">Present</th>
                    <th className="py-3 px-4 text-center">Absent</th>
                    <th className="py-3 px-4 text-center">Late</th>
                    <th className="py-3 px-4 text-right">Attendance Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.studentReports.map((s) => (
                    <tr key={s.studentId} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-800">{s.name}</td>
                      <td className="py-3 px-4 font-mono font-medium text-slate-600">
                        {s.studentId}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-700">
                        {s.class}-{s.section}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-emerald-600">
                        {s.present}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-rose-600">
                        {s.absent}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-amber-600">{s.late}</td>
                      <td className="py-3 px-4 text-right">
                        <span
                          className={`font-black px-2 py-0.5 rounded-full text-xs ${
                            s.percentage >= 75
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {s.percentage}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: LOW ATTENDANCE & ABSENTEES */}
        {activeTab === 'absentees' && data && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
              <div className="flex items-center gap-2 mb-4">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
                <h3 className="text-base font-bold text-slate-800">
                  Students Requiring Intervention (&lt; 75% Attendance)
                </h3>
              </div>

              {data.lowAttendanceList.length === 0 ? (
                <p className="text-xs text-emerald-600 py-4 font-medium">
                  All students meet the 75% minimum attendance requirement.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {data.lowAttendanceList.map((st) => (
                    <div
                      key={st.studentId}
                      className="py-3.5 flex items-center justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-800">{st.name}</span>
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                            {st.studentId}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {st.class} - {st.section} • {st.absent} absences logged
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="font-extrabold text-xs px-2.5 py-1 rounded-full bg-rose-100 text-rose-700">
                          {st.percentage}% Attendance
                        </span>
                        {st.contact && (
                          <a
                            href={`tel:${st.contact}`}
                            className="p-2 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-xl transition-colors flex items-center gap-1.5 text-xs font-bold"
                          >
                            <Phone className="w-3.5 h-3.5" /> Call Parent
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
