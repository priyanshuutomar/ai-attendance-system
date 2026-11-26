/**
 * Dashboard Page
 * Real-time statistics from MongoDB Atlas with Recharts, low attendance alerts,
 * and quick attendance action buttons.
 */

'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Users,
  GraduationCap,
  BookOpen,
  CheckCircle2,
  XCircle,
  TrendingUp,
  Camera,
  Calendar,
  Sparkles,
  RefreshCw,
  Plus,
} from 'lucide-react';
import AppLayout from '@/components/layout/AppLayout';
import StatCard from '@/components/dashboard/StatCard';
import AttendanceCharts from '@/components/dashboard/AttendanceCharts';
import { RecentActivity, LowAttendanceList } from '@/components/dashboard/RecentActivity';
import { CardSkeleton } from '@/components/ui/LoadingSkeleton';
import { formatDate } from '@/lib/utils';
import toast from 'react-hot-toast';

interface DashboardData {
  totalStudents: number;
  totalTeachers: number;
  totalClasses: number;
  studentsPresentToday: number;
  studentsAbsentToday: number;
  studentsLateToday: number;
  todayPercentage: number;
  overallPercentage: number;
  todaySessionsCount: number;
  trendData: { date: string; day: string; present: number; total: number; percentage: number }[];
  classComparison: { className: string; enrolledCount: number; averagePercentage: number; presentCount: number }[];
  recentActivity: unknown[];
  lowAttendanceStudents: unknown[];
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('/api/dashboard/stats', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      }
    } catch {
      console.warn('Could not fetch live stats — check connection');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  return (
    <AppLayout title="School Overview Dashboard">
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Welcome & Quick Action Banner */}
        <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 rounded-3xl p-6 sm:p-8 text-white relative overflow-hidden shadow-xl border border-white/10">
          <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/10 text-blue-200 border border-white/20 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatDate(new Date())}
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  Academic Year 2026-2027
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Classroom Attendance Hub
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
                AI-assisted student identification with offline sync for rural schools.
              </p>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <Link
                href="/attendance/take"
                className="px-5 py-3 bg-blue-500 hover:bg-blue-400 active:scale-95 text-white text-xs font-bold rounded-2xl shadow-lg shadow-blue-500/30 transition-all flex items-center gap-2"
              >
                <Camera className="w-4 h-4" />
                <span>Take Attendance</span>
                <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-900 text-[10px] font-black">
                  AI
                </span>
              </Link>

              <button
                onClick={() => {
                  setLoading(true);
                  fetchStats();
                  toast.success('Stats refreshed');
                }}
                className="p-3 bg-white/10 hover:bg-white/20 active:scale-95 text-white rounded-2xl transition-all border border-white/10"
                title="Refresh Statistics"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* 6 Key Statistics Cards */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <StatCard
              title="Total Students"
              value={data?.totalStudents ?? 0}
              subtitle="Enrolled pupils"
              icon={Users}
              colorScheme="blue"
            />
            <StatCard
              title="Total Teachers"
              value={data?.totalTeachers ?? 0}
              subtitle="Teaching faculty"
              icon={GraduationCap}
              colorScheme="indigo"
            />
            <StatCard
              title="Total Classes"
              value={data?.totalClasses ?? 0}
              subtitle="Active sections"
              icon={BookOpen}
              colorScheme="purple"
            />
            <StatCard
              title="Present Today"
              value={data?.studentsPresentToday ?? 0}
              subtitle={`${data?.todaySessionsCount ?? 0} classes recorded`}
              icon={CheckCircle2}
              colorScheme="emerald"
            />
            <StatCard
              title="Absent Today"
              value={data?.studentsAbsentToday ?? 0}
              subtitle="Unaccounted for"
              icon={XCircle}
              colorScheme="rose"
            />
            <StatCard
              title="Overall Attendance"
              value={`${data?.overallPercentage ?? 85}%`}
              subtitle="School avg rate"
              icon={TrendingUp}
              colorScheme="amber"
              change={2}
            />
          </div>
        )}

        {/* Recharts Analytics Charts */}
        <AttendanceCharts
          trendData={data?.trendData || []}
          classComparison={data?.classComparison || []}
        />

        {/* Bottom Feeds: Recent Sessions & Low Attendance Alerts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <RecentActivity sessions={(data?.recentActivity as never) || []} />
          <LowAttendanceList students={(data?.lowAttendanceStudents as never) || []} />
        </div>
      </div>
    </AppLayout>
  );
}
