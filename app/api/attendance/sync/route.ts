/**
 * API Route: POST /api/attendance/sync
 * Sync endpoint for offline IndexedDB queue
 * Idempotently merges attendance sessions and records to prevent duplicates.
 */

import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import AttendanceSession from '@/models/AttendanceSession';
import AttendanceRecord from '@/models/AttendanceRecord';
import Student from '@/models/Student';
import SyncLog from '@/models/SyncLog';
import { requireAuth } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.response) return auth.response;
    const user = auth.user!;

    await connectDB();
    const body = await req.json();
    const { session } = body;

    if (!session || !session.sessionId || !session.date || !session.class || !session.records) {
      return NextResponse.json(
        { success: false, message: 'Invalid session payload for sync.' },
        { status: 400 }
      );
    }

    const {
      sessionId,
      date,
      class: className,
      section = 'A',
      sessionType = 'morning',
      records,
      classroomPhotoUrl,
      aiAssisted = false,
    } = session;

    // Check if session was already synced with same sessionId
    const existingSession = await AttendanceSession.findOne({
      sessionId,
      school: user.school,
    });

    let isDuplicate = false;
    if (existingSession && existingSession.status === 'confirmed') {
      isDuplicate = true;
    }

    // Calculate totals
    let presentCount = 0;
    let absentCount = 0;
    let lateCount = 0;

    for (const r of records) {
      if (r.status === 'present') presentCount++;
      else if (r.status === 'absent') absentCount++;
      else if (r.status === 'late') lateCount++;
    }

    // Upsert session
    const syncedSession = await AttendanceSession.findOneAndUpdate(
      {
        date,
        class: className,
        section: section.toUpperCase(),
        sessionType,
        school: user.school,
      },
      {
        sessionId,
        date,
        class: className,
        section: section.toUpperCase(),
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
        markedAt: new Date(session.createdAt || Date.now()),
        confirmedAt: new Date(),
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // Upsert individual records
    for (const r of records) {
      let studentMongoId = r.studentId;
      if (typeof r.studentId === 'string' && r.studentId.length !== 24) {
        const student = await Student.findOne({ studentId: r.studentId.toUpperCase() });
        if (student) studentMongoId = student._id;
      }

      await AttendanceRecord.findOneAndUpdate(
        {
          date,
          studentId: studentMongoId,
          sessionId: syncedSession.sessionId,
        },
        {
          sessionId: syncedSession.sessionId,
          studentId: studentMongoId,
          date,
          class: className,
          section: section.toUpperCase(),
          status: r.status || 'present',
          aiMatched: Boolean(r.aiMatched),
          confidence: r.confidence,
          manualOverride: Boolean(r.manualOverride),
          verifiedByTeacher: true,
          note: r.note || '',
          school: user.school,
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }

    // Log sync operation
    await SyncLog.create({
      deviceId: 'client-browser',
      userId: user.id,
      school: user.school,
      recordsSubmitted: records.length,
      recordsCreated: isDuplicate ? 0 : records.length,
      recordsUpdated: isDuplicate ? records.length : 0,
      conflictsDetected: isDuplicate ? 1 : 0,
      status: 'success',
    });

    return NextResponse.json({
      success: true,
      message: isDuplicate ? 'Session already synced, record updated.' : 'Session synchronized successfully!',
      isDuplicate,
      sessionId: syncedSession.sessionId,
    });
  } catch (error) {
    console.error('Sync attendance error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error during sync' }, { status: 500 });
  }
}
