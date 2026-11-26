/**
 * API Route: /api/teachers
 * GET  - List all teachers (Admin only)
 * POST - Register a new teacher profile and User credentials
 */

import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Teacher from '@/models/Teacher';
import User from '@/models/User';
import { requireAdmin } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const auth = requireAdmin(req);
    if (auth.response) return auth.response;
    const adminUser = auth.user!;

    await connectDB();

    const teachers = await Teacher.find({ school: adminUser.school, isActive: true })
      .sort({ name: 1 })
      .lean();

    return NextResponse.json({
      success: true,
      data: teachers,
    });
  } catch (error) {
    console.error('Get teachers error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = requireAdmin(req);
    if (auth.response) return auth.response;
    const adminUser = auth.user!;

    await connectDB();
    const body = await req.json();

    const {
      teacherId,
      name,
      email,
      phone,
      assignedClasses = [],
      password = 'teacher123',
      qualification,
    } = body;

    if (!teacherId || !name || !email || !phone) {
      return NextResponse.json(
        { success: false, message: 'Teacher ID, Name, Email, and Phone Number are required.' },
        { status: 400 }
      );
    }

    const cleanEmail = email.toLowerCase().trim();
    const cleanTeacherId = teacherId.trim().toUpperCase();

    // Check duplicate email or teacherId in User or Teacher
    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return NextResponse.json(
        { success: false, message: `An account with email ${cleanEmail} already exists.` },
        { status: 409 }
      );
    }

    const existingTeacher = await Teacher.findOne({ teacherId: cleanTeacherId });
    if (existingTeacher) {
      return NextResponse.json(
        { success: false, message: `Teacher ID ${cleanTeacherId} is already assigned.` },
        { status: 409 }
      );
    }

    // 1. Create User account for login
    const newUser = await User.create({
      name: name.trim(),
      email: cleanEmail,
      password: password,
      role: 'teacher',
      school: adminUser.school,
      phone: phone.trim(),
      assignedClasses: assignedClasses,
      isActive: true,
    });

    // 2. Create Teacher profile
    const newTeacher = await Teacher.create({
      teacherId: cleanTeacherId,
      name: name.trim(),
      email: cleanEmail,
      phone: phone.trim(),
      assignedClasses: assignedClasses,
      school: adminUser.school,
      qualification: qualification || 'B.Ed, Primary Education',
      userId: newUser._id,
      isActive: true,
      joinDate: new Date(),
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Teacher added successfully and account created.',
        data: newTeacher,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Create teacher error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
