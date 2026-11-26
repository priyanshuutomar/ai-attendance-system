/**
 * API Route: POST /api/attendance/recognition
 * Modular AI Recognition Route
 * Receives classroom photograph, detects student faces, computes match confidence against enrolled roster.
 */

import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Student from '@/models/Student';
import RecognitionResult from '@/models/RecognitionResult';
import { requireAuth } from '@/lib/auth';
import { getRecognitionEngine } from '@/lib/recognition-service';
import { generateUUID } from '@/lib/utils';

export async function POST(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.response) return auth.response;
    const user = auth.user!;

    await connectDB();
    const body = await req.json();

    const {
      image, // base64 string
      class: className,
      section = 'A',
      date = new Date().toISOString().split('T')[0],
      sessionId = generateUUID(),
    } = body;

    if (!image) {
      return NextResponse.json(
        { success: false, message: 'Classroom photograph is required for AI identification.' },
        { status: 400 }
      );
    }

    if (!className) {
      return NextResponse.json(
        { success: false, message: 'Class name is required to load student reference data.' },
        { status: 400 }
      );
    }

    // 1. Fetch authorized enrolled student reference profiles for this class
    const enrolledStudents = await Student.find({
      school: user.school,
      class: className,
      section: section.trim().toUpperCase(),
      isActive: true,
    })
      .select('_id studentId name class section photoUrl referenceFaceFeatures')
      .lean();

    if (enrolledStudents.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: `No active students found in ${className} - ${section}. Please enroll students first.`,
        },
        { status: 404 }
      );
    }

    // 2. Call Modular AI recognition engine
    const engine = getRecognitionEngine();
    const recognitionOutput = await engine.identifyStudents(
      image,
      enrolledStudents.map((s) => ({
        _id: s._id.toString(),
        studentId: s.studentId,
        name: s.name,
        class: s.class,
        section: s.section,
        photoUrl: s.photoUrl,
        referenceFaceFeatures: s.referenceFaceFeatures,
      }))
    );

    // 3. Persist RecognitionResult into MongoDB for privacy audit and review tracking
    const resultDoc = await RecognitionResult.create({
      sessionId,
      school: user.school,
      class: className,
      section: section.trim().toUpperCase(),
      date,
      modelEngine: recognitionOutput.engine,
      detectedCount: recognitionOutput.totalFacesDetected,
      matchedCount: recognitionOutput.matchedCount,
      uncertainCount: recognitionOutput.uncertainCount,
      detectedFaces: recognitionOutput.faces.map((f) => ({
        faceId: f.faceId,
        boundingBox: f.boundingBox,
        matchedStudentId: f.matchedStudent?.id,
        matchedRollNo: f.matchedStudent?.studentId,
        matchedName: f.matchedStudent?.name,
        confidence: f.confidence,
        status: f.status,
      })),
      rawImageMeta: {
        format: image.startsWith('data:image/jpeg') ? 'jpeg' : 'png',
        sizeBytes: Math.round((image.length * 3) / 4),
      },
      teacherConfirmed: false,
      privacySafeguardAcknowledged: true,
    });

    return NextResponse.json({
      success: true,
      sessionId,
      recognitionId: resultDoc._id,
      engine: recognitionOutput.engine,
      processingTimeMs: recognitionOutput.processingTimeMs,
      totalFacesDetected: recognitionOutput.totalFacesDetected,
      matchedCount: recognitionOutput.matchedCount,
      uncertainCount: recognitionOutput.uncertainCount,
      faces: recognitionOutput.faces,
      privacySafeguardNotice: recognitionOutput.privacySafeguardNotice,
      enrolledStudents: enrolledStudents.map((s) => ({
        _id: s._id,
        studentId: s.studentId,
        name: s.name,
        photoUrl: s.photoUrl,
      })),
    });
  } catch (error) {
    console.error('AI Recognition Error:', error);
    return NextResponse.json({ success: false, message: 'AI recognition service failed' }, { status: 500 });
  }
}
