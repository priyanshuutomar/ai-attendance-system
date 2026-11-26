/**
 * API Route: /api/classes
 * GET  - List classes with student counts
 * POST - Create a new class
 */

import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Class from '@/models/Class';
import Student from '@/models/Student';
import { requireAuth } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.response) return auth.response;
    const user = auth.user!;

    await connectDB();

    const classes = await Class.find({ school: user.school, isActive: true })
      .populate('classTeacher', 'name email phone')
      .sort({ name: 1, section: 1 })
      .lean();

    // Attach real-time student count for each class
    const classesWithCounts = await Promise.all(
      classes.map(async (c) => {
        const studentCount = await Student.countDocuments({
          school: user.school,
          class: c.name,
          section: c.section,
          isActive: true,
        });
        return {
          ...c,
          studentCount,
        };
      })
    );

    return NextResponse.json({
      success: true,
      data: classesWithCounts,
    });
  } catch (error) {
    console.error('Get classes error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.response) return auth.response;
    const user = auth.user!;

    if (user.role !== 'admin') {
      return NextResponse.json(
        { success: false, message: 'Admin privileges required to create classes.' },
        { status: 403 }
      );
    }

    await connectDB();
    const body = await req.json();

    const { name, section = 'A', academicYear = '2026-2027', roomNumber, capacity = 40, classTeacher } = body;

    if (!name) {
      return NextResponse.json({ success: false, message: 'Class name is required.' }, { status: 400 });
    }

    const cleanName = name.trim();
    const cleanSection = section.trim().toUpperCase();

    // Check duplicate
    const existing = await Class.findOne({
      name: cleanName,
      section: cleanSection,
      academicYear,
      school: user.school,
    });

    if (existing) {
      return NextResponse.json(
        { success: false, message: `${cleanName} - Section ${cleanSection} already exists for ${academicYear}.` },
        { status: 409 }
      );
    }

    const newClass = await Class.create({
      name: cleanName,
      section: cleanSection,
      academicYear,
      roomNumber: roomNumber?.trim() || 'Room 1',
      capacity: Number(capacity) || 40,
      classTeacher: classTeacher || undefined,
      school: user.school,
      isActive: true,
    });

    return NextResponse.json(
      { success: true, message: 'Class created successfully', data: newClass },
      { status: 201 }
    );
  } catch (error) {
    console.error('Create class error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
