/**
 * API Route: GET /api/auth/me
 * Retrieves currently logged in user profile from token/cookie
 */

import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import Teacher from '@/models/Teacher';
import { getTokenFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const payload = getTokenFromRequest(req);
    if (!payload) {
      return NextResponse.json({ success: false, message: 'Not authenticated' }, { status: 401 });
    }

    await connectDB();
    const user = await User.findById(payload.id).select('-password');
    if (!user || !user.isActive) {
      return NextResponse.json({ success: false, message: 'User not found or inactive' }, { status: 401 });
    }

    let assignedClasses = user.assignedClasses || [];
    if (user.role === 'teacher') {
      const teacherProfile = await Teacher.findOne({ email: user.email, isActive: true });
      if (teacherProfile && teacherProfile.assignedClasses?.length) {
        assignedClasses = teacherProfile.assignedClasses;
      }
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        school: user.school,
        phone: user.phone,
        assignedClasses,
      },
    });
  } catch (error) {
    console.error('Auth me error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
