/**
 * API Route: /api/students/[id]
 * GET    - Retrieve student by ID with attendance stats
 * PUT    - Update student record
 * DELETE - Remove student
 */

import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Student from '@/models/Student';
import AttendanceRecord from '@/models/AttendanceRecord';
import { requireAuth } from '@/lib/auth';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = requireAuth(req);
    if (auth.response) return auth.response;

    await connectDB();
    const { id } = await context.params;

    const student = await Student.findById(id).lean();
    if (!student) {
      return NextResponse.json({ success: false, message: 'Student not found' }, { status: 404 });
    }

    // Fetch recent attendance records and stats for this student
    const records = await AttendanceRecord.find({ studentId: id })
      .sort({ date: -1 })
      .limit(30)
      .lean();

    const presentCount = records.filter((r) => r.status === 'present').length;
    const absentCount = records.filter((r) => r.status === 'absent').length;
    const lateCount = records.filter((r) => r.status === 'late').length;
    const totalSessions = records.length;
    const attendancePercentage = totalSessions > 0 ? Math.round((presentCount / totalSessions) * 100) : 100;

    return NextResponse.json({
      success: true,
      data: {
        ...student,
        stats: {
          totalSessions,
          presentCount,
          absentCount,
          lateCount,
          attendancePercentage,
        },
        recentAttendance: records,
      },
    });
  } catch (error) {
    console.error('Get student details error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = requireAuth(req);
    if (auth.response) return auth.response;

    await connectDB();
    const { id } = await context.params;
    const body = await req.json();

    // Prevent overwriting immutable keys
    delete body._id;
    delete body.school;
    delete body.createdAt;
    delete body.updatedAt;

    if (body.studentId) {
      body.studentId = body.studentId.trim().toUpperCase();
    }

    const student = await Student.findByIdAndUpdate(id, body, {
      new: true,
      runValidators: true,
    });

    if (!student) {
      return NextResponse.json({ success: false, message: 'Student not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: 'Student updated successfully',
      data: student,
    });
  } catch (error: unknown) {
    console.error('Update student error:', error);
    if ((error as { code?: number }).code === 11000) {
      return NextResponse.json(
        { success: false, message: 'Student ID already exists' },
        { status: 409 }
      );
    }
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = requireAuth(req);
    if (auth.response) return auth.response;

    await connectDB();
    const { id } = await context.params;

    const student = await Student.findByIdAndUpdate(id, { isActive: false }, { new: true });
    if (!student) {
      return NextResponse.json({ success: false, message: 'Student not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: 'Student marked inactive and removed from class roster.',
    });
  } catch (error) {
    console.error('Delete student error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
