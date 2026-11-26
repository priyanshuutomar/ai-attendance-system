/**
 * API Route: /api/teachers/[id]
 * GET    - View teacher details
 * PUT    - Update teacher details & assigned classes
 * DELETE - Remove teacher
 */

import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Teacher from '@/models/Teacher';
import User from '@/models/User';
import { requireAdmin } from '@/lib/auth';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = requireAdmin(req);
    if (auth.response) return auth.response;

    await connectDB();
    const { id } = await context.params;

    const teacher = await Teacher.findById(id).lean();
    if (!teacher) {
      return NextResponse.json({ success: false, message: 'Teacher not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: teacher });
  } catch (error) {
    console.error('Get teacher details error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = requireAdmin(req);
    if (auth.response) return auth.response;

    await connectDB();
    const { id } = await context.params;
    const body = await req.json();

    const teacher = await Teacher.findById(id);
    if (!teacher) {
      return NextResponse.json({ success: false, message: 'Teacher not found' }, { status: 404 });
    }

    if (body.name) teacher.name = body.name.trim();
    if (body.phone) teacher.phone = body.phone.trim();
    if (body.assignedClasses) teacher.assignedClasses = body.assignedClasses;
    if (body.qualification) teacher.qualification = body.qualification;

    await teacher.save();

    // Also update linked User profile if present
    if (teacher.userId) {
      await User.findByIdAndUpdate(teacher.userId, {
        name: teacher.name,
        phone: teacher.phone,
        assignedClasses: teacher.assignedClasses,
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Teacher details updated successfully',
      data: teacher,
    });
  } catch (error) {
    console.error('Update teacher error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = requireAdmin(req);
    if (auth.response) return auth.response;

    await connectDB();
    const { id } = await context.params;

    const teacher = await Teacher.findByIdAndUpdate(id, { isActive: false }, { new: true });
    if (!teacher) {
      return NextResponse.json({ success: false, message: 'Teacher not found' }, { status: 404 });
    }

    if (teacher.userId) {
      await User.findByIdAndUpdate(teacher.userId, { isActive: false });
    }

    return NextResponse.json({
      success: true,
      message: 'Teacher removed successfully',
    });
  } catch (error) {
    console.error('Delete teacher error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
