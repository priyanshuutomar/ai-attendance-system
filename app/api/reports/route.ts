/**
 * API Route: /api/reports
 * Comprehensive attendance reports and analytics
 */

import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import AttendanceSession from '@/models/AttendanceSession';
import AttendanceRecord from '@/models/AttendanceRecord';
import Student from '@/models/Student';
import { requireAuth } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.response) return auth.response;
    const user = auth.user!;

    await connectDB();

    const { searchParams } = new URL(req.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const className = searchParams.get('class');
    const section = searchParams.get('section');

    const sessionQuery: Record<string, unknown> = { school: user.school };
    const recordQuery: Record<string, unknown> = { school: user.school };

    if (className) {
      sessionQuery.class = className;
      recordQuery.class = className;
    }
    if (section) {
      sessionQuery.section = section.toUpperCase();
      recordQuery.section = section.toUpperCase();
    }
    if (startDate || endDate) {
      const dateRange: Record<string, string> = {};
      if (startDate) dateRange.$gte = startDate;
      if (endDate) dateRange.$lte = endDate;
      sessionQuery.date = dateRange;
      recordQuery.date = dateRange;
    }

    const [sessions, records, enrolledStudents] = await Promise.all([
      AttendanceSession.find(sessionQuery).sort({ date: 1 }).lean(),
      AttendanceRecord.find(recordQuery)
        .populate('studentId', 'studentId name class section contactNumber')
        .sort({ date: 1 })
        .lean(),
      Student.find({ school: user.school, isActive: true })
        .select('studentId name class section contactNumber')
        .lean(),
    ]);

    // 1. Overall stats
    let totalPresent = 0;
    let totalAbsent = 0;
    let totalLate = 0;

    sessions.forEach((s) => {
      totalPresent += s.totalPresent || 0;
      totalAbsent += s.totalAbsent || 0;
      totalLate += s.totalLate || 0;
    });

    const totalMarks = totalPresent + totalAbsent + totalLate;
    const overallPercentage = totalMarks > 0 ? Math.round((totalPresent / totalMarks) * 100) : 0;

    // 2. Day-by-day trend
    const dateMap = new Map<string, { date: string; present: number; absent: number; late: number; total: number }>();
    sessions.forEach((s) => {
      if (!dateMap.has(s.date)) {
        dateMap.set(s.date, { date: s.date, present: 0, absent: 0, late: 0, total: 0 });
      }
      const entry = dateMap.get(s.date)!;
      entry.present += s.totalPresent || 0;
      entry.absent += s.totalAbsent || 0;
      entry.late += s.totalLate || 0;
      entry.total += (s.totalPresent || 0) + (s.totalAbsent || 0) + (s.totalLate || 0);
    });

    const dailyTrend = Array.from(dateMap.values()).map((d) => ({
      ...d,
      percentage: d.total > 0 ? Math.round((d.present / d.total) * 100) : 0,
    }));

    // 3. Class-wise breakdown
    const classMap = new Map<string, { class: string; present: number; absent: number; late: number; total: number }>();
    sessions.forEach((s) => {
      const key = `${s.class}-${s.section}`;
      if (!classMap.has(key)) {
        classMap.set(key, { class: key, present: 0, absent: 0, late: 0, total: 0 });
      }
      const c = classMap.get(key)!;
      c.present += s.totalPresent || 0;
      c.absent += s.totalAbsent || 0;
      c.late += s.totalLate || 0;
      c.total += (s.totalPresent || 0) + (s.totalAbsent || 0) + (s.totalLate || 0);
    });

    const classBreakdown = Array.from(classMap.values()).map((c) => ({
      ...c,
      percentage: c.total > 0 ? Math.round((c.present / c.total) * 100) : 0,
    }));

    // 4. Student-wise detailed summary
    const studentSummaryMap = new Map<
      string,
      {
        studentId: string;
        name: string;
        class: string;
        section: string;
        contact: string;
        present: number;
        absent: number;
        late: number;
        total: number;
      }
    >();

    // Initialize all enrolled students (filtered by class if specified)
    enrolledStudents.forEach((st) => {
      if (className && st.class !== className) return;
      if (section && st.section !== section.toUpperCase()) return;
      studentSummaryMap.set(st._id.toString(), {
        studentId: st.studentId,
        name: st.name,
        class: st.class,
        section: st.section,
        contact: st.contactNumber,
        present: 0,
        absent: 0,
        late: 0,
        total: 0,
      });
    });

    records.forEach((r) => {
      if (!r.studentId) return;
      const sid = (r.studentId as unknown as { _id: string })._id?.toString();
      if (!sid || !studentSummaryMap.has(sid)) return;

      const item = studentSummaryMap.get(sid)!;
      item.total++;
      if (r.status === 'present') item.present++;
      else if (r.status === 'absent') item.absent++;
      else if (r.status === 'late') item.late++;
    });

    const studentReports = Array.from(studentSummaryMap.values()).map((s) => ({
      ...s,
      percentage: s.total > 0 ? Math.round((s.present / s.total) * 100) : 100,
    }));

    // 5. Low attendance students list (< 75%)
    const lowAttendanceList = studentReports.filter((s) => s.percentage < 75 && s.total > 0);

    // 6. Frequent absentees list (absent >= 3 times)
    const frequentAbsentees = studentReports.filter((s) => s.absent >= 2);

    return NextResponse.json({
      success: true,
      data: {
        summary: {
          totalSessions: sessions.length,
          totalStudents: studentReports.length,
          totalPresent,
          totalAbsent,
          totalLate,
          overallPercentage,
        },
        dailyTrend,
        classBreakdown,
        studentReports,
        lowAttendanceList,
        frequentAbsentees,
      },
    });
  } catch (error) {
    console.error('Reports error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
