/**
 * API Route: /api/classes/[id]
 * GET    - Class details and enrolled students list
 * PUT    - Update class details
 * DELETE - Remove class
 */

import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Class from '@/models/Class';
import Student from '@/models/Student';
import { requireAuth } from '@/lib/auth';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = requireAuth(req);
    if (auth.response) return auth.response;
    const user = auth.user!;

    await connectDB();
    const { id } = await context.params;

    const classDoc = await Class.findById(id).populate('classTeacher', 'name email phone').lean();
    if (!classDoc) {
      return NextResponse.json({ success: false, message: 'Class not found' }, { status: 404 });
    }

    const students = await Student.find({
      school: user.school,
      class: classDoc.name,
      section: classDoc.section,
      isActive: true,
    })
      .sort({ studentId: 1, name: 1 })
      .lean();

    return NextResponse.json({
      success: true,
      data: {
        ...classDoc,
        students,
        studentCount: students.length,
      },
    });
  } catch (error) {
    console.error('Get class details error:', error);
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
    if (auth.user?.role !== 'admin') {
      return NextResponse.json({ success: false, message: 'Admin access required' }, { status: 403 });
    }

    await connectDB();
    const { id } = await context.params;
    const body = await req.json();

    const updated = await Class.findByIdAndUpdate(id, body, { new: true, runValidators: true });
    if (!updated) {
      return NextResponse.json({ success: false, message: 'Class not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Class updated successfully', data: updated });
  } catch (error) {
    console.error('Update class error:', error);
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
    if (auth.user?.role !== 'admin') {
      return NextResponse.json({ success: false, message: 'Admin access required' }, { status: 403 });
    }

    await connectDB();
    const { id } = await context.params;

    const updated = await Class.findByIdAndUpdate(id, { isActive: false }, { new: true });
    if (!updated) {
      return NextResponse.json({ success: false, message: 'Class not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Class deleted successfully' });
  } catch (error) {
    console.error('Delete class error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
