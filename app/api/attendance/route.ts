/**
 * API Route: /api/attendance
 * GET  - Query attendance sessions and records
 * POST - Save or update an attendance session with student records
 */

import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import AttendanceSession from '@/models/AttendanceSession';
import AttendanceRecord from '@/models/AttendanceRecord';
import Student from '@/models/Student';
import { requireAuth, canAccessClass } from '@/lib/auth';
import { generateUUID } from '@/lib/utils';

export async function GET(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.response) return auth.response;
    const user = auth.user!;

    await connectDB();

    const { searchParams } = new URL(req.url);
    const date = searchParams.get('date');
    const className = searchParams.get('class');
    const section = searchParams.get('section');
    const sessionId = searchParams.get('sessionId');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    const query: Record<string, unknown> = { school: user.school };

    if (date) query.date = date;
    if (className) query.class = className;
    if (section) query.section = section.toUpperCase();
    if (sessionId) query.sessionId = sessionId;

    if (startDate || endDate) {
      const dateRange: Record<string, string> = {};
      if (startDate) dateRange.$gte = startDate;
      if (endDate) dateRange.$lte = endDate;
      query.date = dateRange;
    }

    // Role check: if teacher has restricted classes
    if (user.role === 'teacher' && user.assignedClasses && user.assignedClasses.length > 0) {
      if (!className) {
        query.class = { $in: user.assignedClasses };
      } else if (!canAccessClass(user, className)) {
        return NextResponse.json(
          { success: false, message: 'Unauthorized to view this class attendance' },
          { status: 403 }
        );
      }
    }

    const sessions = await AttendanceSession.find(query)
      .populate('markedBy', 'name email')
      .sort({ date: -1, createdAt: -1 })
      .lean();

    // If querying a single session or date+class, also fetch the detailed student records
    let recordsData: unknown[] = [];
    if (sessionId || (date && className)) {
      const recordQuery: Record<string, unknown> = { school: user.school };
      if (sessionId) recordQuery.sessionId = sessionId;
      if (date) recordQuery.date = date;
      if (className) recordQuery.class = className;
      if (section) recordQuery.section = section.toUpperCase();

      recordsData = await AttendanceRecord.find(recordQuery)
        .populate('studentId', 'studentId name fatherName photoUrl gender contactNumber')
        .sort({ 'studentId.studentId': 1 })
        .lean();
    }

    return NextResponse.json({
      success: true,
      data: sessions,
      records: recordsData,
    });
  } catch (error) {
    console.error('Get attendance error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.response) return auth.response;
    const user = auth.user!;

    await connectDB();
    const body = await req.json();

    const {
      sessionId = generateUUID(),
      date,
      class: className,
      section = 'A',
      sessionType = 'morning',
      records = [],
      classroomPhotoUrl,
      aiAssisted = false,
      notes,
    } = body;

    if (!date || !className || !records || !Array.isArray(records)) {
      return NextResponse.json(
        { success: false, message: 'Date, Class, and Student Records are required.' },
        { status: 400 }
      );
    }

    if (!canAccessClass(user, className)) {
      return NextResponse.json(
        { success: false, message: `Unauthorized: You do not teach ${className}.` },
        { status: 403 }
      );
    }

    const cleanSection = section.trim().toUpperCase();

    // Calculate totals
    let presentCount = 0;
    let absentCount = 0;
    let lateCount = 0;

    for (const r of records) {
      if (r.status === 'present') presentCount++;
      else if (r.status === 'absent') absentCount++;
      else if (r.status === 'late') lateCount++;
    }

    // 1. Upsert AttendanceSession
    const sessionDoc = await AttendanceSession.findOneAndUpdate(
      {
        date,
        class: className,
        section: cleanSection,
        sessionType,
        school: user.school,
      },
      {
        sessionId,
        date,
        class: className,
        section: cleanSection,
        sessionType,
        markedBy: user.id,
        classroomPhotoUrl: classroomPhotoUrl || undefined,
        status: 'confirmed',
        aiAssisted,
        totalPresent: presentCount,
        totalAbsent: absentCount,
        totalLate: lateCount,
        totalStudents: records.length,
        school: user.school,
        isSynced: true,
        markedAt: new Date(),
        confirmedAt: new Date(),
        notes,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // 2. Upsert each student record
    for (const r of records) {
      // Find student if studentId is roll number or Mongo ObjectId
      let studentMongoId = r.studentId;
      if (typeof r.studentId === 'string' && r.studentId.length !== 24) {
        const student = await Student.findOne({ studentId: r.studentId.toUpperCase() });
        if (student) studentMongoId = student._id;
      }

      await AttendanceRecord.findOneAndUpdate(
        {
          date,
          studentId: studentMongoId,
          sessionId: sessionDoc.sessionId,
        },
        {
          sessionId: sessionDoc.sessionId,
          studentId: studentMongoId,
          date,
          class: className,
          section: cleanSection,
          status: r.status || 'present',
          aiMatched: Boolean(r.aiMatched),
          confidence: typeof r.confidence === 'number' ? r.confidence : undefined,
          manualOverride: Boolean(r.manualOverride),
          verifiedByTeacher: true,
          note: r.note || '',
          school: user.school,
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Attendance saved and synchronized successfully!',
      session: sessionDoc,
    });
  } catch (error) {
    console.error('Save attendance error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
