/**
 * API Route: /api/students
 * GET  - List students with search and filter
 * POST - Create a new student record
 */

import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Student from '@/models/Student';
import { requireAuth, canAccessClass } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.response) return auth.response;
    const user = auth.user!;

    await connectDB();

    const { searchParams } = new URL(req.url);
    const classFilter = searchParams.get('class');
    const sectionFilter = searchParams.get('section');
    const search = searchParams.get('search');
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '100', 10);
    const skip = (page - 1) * limit;

    const query: Record<string, unknown> = { school: user.school, isActive: true };

    if (classFilter) {
      query.class = classFilter;
    }
    if (sectionFilter) {
      query.section = sectionFilter.toUpperCase();
    }
    if (search) {
      const searchRegex = { $regex: search, $options: 'i' };
      query.$or = [
        { name: searchRegex },
        { studentId: searchRegex },
        { fatherName: searchRegex },
        { contactNumber: searchRegex },
      ];
    }

    const [students, total] = await Promise.all([
      Student.find(query)
        .sort({ class: 1, section: 1, studentId: 1, name: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Student.countDocuments(query),
    ]);

    return NextResponse.json({
      success: true,
      data: students,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Get students error:', error);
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
      studentId,
      name,
      fatherName,
      class: className,
      section = 'A',
      age,
      gender,
      contactNumber,
      address,
      photoUrl,
    } = body;

    if (!studentId || !name || !className) {
      return NextResponse.json(
        { success: false, message: 'Student Roll No, Full Name, and Class are required.' },
        { status: 400 }
      );
    }

    // Role check: if teacher, verify permission to add for this class
    if (!canAccessClass(user, className)) {
      return NextResponse.json(
        { success: false, message: `Unauthorized: You are not assigned to ${className}.` },
        { status: 403 }
      );
    }

    // Check duplicate studentId
    const existing = await Student.findOne({ studentId: studentId.trim().toUpperCase() });
    if (existing) {
      return NextResponse.json(
        { success: false, message: `Student ID / Roll Number "${studentId}" already exists.` },
        { status: 409 }
      );
    }

    const student = await Student.create({
      studentId: studentId.trim().toUpperCase(),
      name: name.trim(),
      fatherName: fatherName?.trim() || "Father's Name",
      class: className.trim(),
      section: (section || 'A').trim().toUpperCase(),
      age: Number(age) || 10,
      gender: gender || 'male',
      contactNumber: contactNumber?.trim() || '9876543210',
      address: address?.trim() || 'Rampur Village',
      photoUrl: photoUrl || '',
      school: user.school,
      isActive: true,
      enrollmentDate: new Date(),
    });

    return NextResponse.json(
      { success: true, message: 'Student enrolled successfully', data: student },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error('Create student error:', error);
    if ((error as { code?: number }).code === 11000) {
      return NextResponse.json(
        { success: false, message: 'Duplicate Student ID / Roll Number' },
        { status: 409 }
      );
    }
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
