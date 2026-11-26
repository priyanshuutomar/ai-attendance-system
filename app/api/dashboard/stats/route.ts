/**
 * API Route: GET /api/dashboard/stats
 * Computes live statistics from MongoDB Atlas for the dashboard
 */

import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Student from '@/models/Student';
import Teacher from '@/models/Teacher';
import Class from '@/models/Class';
import AttendanceSession from '@/models/AttendanceSession';
import AttendanceRecord from '@/models/AttendanceRecord';
import { requireAuth } from '@/lib/auth';
import { getTodayString } from '@/lib/utils';

export async function GET(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.response) return auth.response;
    const user = auth.user!;

    await connectDB();

    const today = getTodayString();
    const school = user.school;

    // 1. Basic Counts
    const [totalStudents, totalTeachers, totalClasses] = await Promise.all([
      Student.countDocuments({ school, isActive: true }),
      Teacher.countDocuments({ school, isActive: true }),
      Class.countDocuments({ school, isActive: true }),
    ]);

    // 2. Today's attendance counts
    const todaySessions = await AttendanceSession.find({ school, date: today });
    let studentsPresentToday = 0;
    let studentsAbsentToday = 0;
    let studentsLateToday = 0;

    todaySessions.forEach((s) => {
      studentsPresentToday += s.totalPresent || 0;
      studentsAbsentToday += s.totalAbsent || 0;
      studentsLateToday += s.totalLate || 0;
    });

    const totalMarkedToday = studentsPresentToday + studentsAbsentToday + studentsLateToday;
    const todayPercentage =
      totalMarkedToday > 0 ? Math.round((studentsPresentToday / totalMarkedToday) * 100) : 0;

    // 3. Overall attendance percentage (all recorded sessions)
    const allSessions = await AttendanceSession.find({ school }).limit(200);
    let totalPresentOverall = 0;
    let totalOverall = 0;
    allSessions.forEach((s) => {
      totalPresentOverall += s.totalPresent || 0;
      totalOverall += (s.totalPresent || 0) + (s.totalAbsent || 0) + (s.totalLate || 0);
    });
    const overallPercentage =
      totalOverall > 0 ? Math.round((totalPresentOverall / totalOverall) * 100) : 85;

    // 4. Past 7 days trend data for weekly chart
    const trendDates: string[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      trendDates.push(d.toISOString().split('T')[0]);
    }

    const weeklySessions = await AttendanceSession.find({
      school,
      date: { $in: trendDates },
    });

    const trendData = trendDates.map((dateStr) => {
      const dateSessions = weeklySessions.filter((s) => s.date === dateStr);
      let p = 0;
      let t = 0;
      dateSessions.forEach((s) => {
        p += s.totalPresent || 0;
        t += (s.totalPresent || 0) + (s.totalAbsent || 0) + (s.totalLate || 0);
      });
      return {
        date: dateStr,
        day: new Date(dateStr).toLocaleDateString('en-IN', { weekday: 'short' }),
        present: p,
        total: t,
        percentage: t > 0 ? Math.round((p / t) * 100) : 0,
      };
    });

    // 5. Class-wise attendance comparison
    const classList = await Class.find({ school, isActive: true }).select('name section').lean();
    const classComparison = await Promise.all(
      classList.map(async (c) => {
        const cSessions = await AttendanceSession.find({
          school,
          class: c.name,
          section: c.section,
        })
          .sort({ date: -1 })
          .limit(10);

        let p = 0;
        let t = 0;
        cSessions.forEach((s) => {
          p += s.totalPresent || 0;
          t += (s.totalPresent || 0) + (s.totalAbsent || 0) + (s.totalLate || 0);
        });

        const enrolledCount = await Student.countDocuments({
          school,
          class: c.name,
          section: c.section,
          isActive: true,
        });

        return {
          className: `${c.name}-${c.section}`,
          enrolledCount,
          averagePercentage: t > 0 ? Math.round((p / t) * 100) : 80,
          presentCount: p,
        };
      })
    );

    // 6. Recent activity (last 5 sessions)
    const recentActivity = await AttendanceSession.find({ school })
      .populate('markedBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean();

    // 7. Students with low attendance (< 75%)
    // Aggregate over recent records
    const recentRecords = await AttendanceRecord.find({ school })
      .populate('studentId', 'studentId name class section contactNumber photoUrl')
      .sort({ date: -1 })
      .limit(500)
      .lean();

    const studentMap = new Map<
      string,
      {
        id: string;
        rollNo: string;
        name: string;
        class: string;
        section: string;
        contact: string;
        photoUrl?: string;
        present: number;
        total: number;
      }
    >();

    recentRecords.forEach((r) => {
      if (!r.studentId) return;
      const sid = (r.studentId as unknown as { _id: string })._id?.toString();
      if (!sid) return;

      const sData = r.studentId as unknown as {
        _id: string;
        studentId: string;
        name: string;
        class: string;
        section: string;
        contactNumber: string;
        photoUrl?: string;
      };

      if (!studentMap.has(sid)) {
        studentMap.set(sid, {
          id: sid,
          rollNo: sData.studentId || '',
          name: sData.name || '',
          class: sData.class || '',
          section: sData.section || 'A',
          contact: sData.contactNumber || '',
          photoUrl: sData.photoUrl,
          present: 0,
          total: 0,
        });
      }

      const st = studentMap.get(sid)!;
      st.total++;
      if (r.status === 'present') st.present++;
    });

    const lowAttendanceStudents = Array.from(studentMap.values())
      .filter((s) => s.total >= 3)
      .map((s) => ({
        ...s,
        percentage: Math.round((s.present / s.total) * 100),
      }))
      .filter((s) => s.percentage < 75)
      .sort((a, b) => a.percentage - b.percentage)
      .slice(0, 5);

    return NextResponse.json({
      success: true,
      data: {
        totalStudents,
        totalTeachers,
        totalClasses,
        studentsPresentToday,
        studentsAbsentToday,
        studentsLateToday,
        todayPercentage,
        overallPercentage,
        todaySessionsCount: todaySessions.length,
        trendData,
        classComparison,
        recentActivity,
        lowAttendanceStudents,
      },
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
