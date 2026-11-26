/**
 * Authentication Utilities
 * JWT creation, verification, cookie extraction, and role authorization
 */

import jwt from 'jsonwebtoken';
import { NextRequest, NextResponse } from 'next/server';

const JWT_SECRET = process.env.JWT_SECRET || 'ai-attendance-system-secret-key-rural-schools-2026';

export interface JwtPayload {
  id: string;
  email: string;
  role: 'admin' | 'teacher';
  name: string;
  school: string;
  assignedClasses?: string[];
}

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): JwtPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
  } catch {
    return null;
  }
}

export function getTokenFromRequest(req: NextRequest): JwtPayload | null {
  const authHeader = req.headers.get('authorization');
  const cookieToken = req.cookies.get('auth_token')?.value;

  const token = authHeader?.startsWith('Bearer ')
    ? authHeader.substring(7)
    : cookieToken;

  if (!token) return null;
  return verifyToken(token);
}

/**
 * Require valid logged-in user
 */
export function requireAuth(req: NextRequest): { user: JwtPayload | null; response?: NextResponse } {
  const user = getTokenFromRequest(req);
  if (!user) {
    return {
      user: null,
      response: NextResponse.json(
        { success: false, message: 'Authentication required. Please log in.' },
        { status: 401 }
      ),
    };
  }
  return { user };
}

/**
 * Require Admin role
 */
export function requireAdmin(req: NextRequest): { user: JwtPayload | null; response?: NextResponse } {
  const auth = requireAuth(req);
  if (auth.response) return auth;

  if (auth.user?.role !== 'admin') {
    return {
      user: null,
      response: NextResponse.json(
        { success: false, message: 'Forbidden. Administrator privileges required.' },
        { status: 403 }
      ),
    };
  }
  return auth;
}

/**
 * Check if teacher has access to specific class
 * Admins have access to all classes.
 * Teachers with empty assignedClasses can access all classes in their school.
 */
export function canAccessClass(user: JwtPayload, className: string): boolean {
  if (user.role === 'admin') return true;
  if (!user.assignedClasses || user.assignedClasses.length === 0) return true;
  return user.assignedClasses.includes(className);
}
