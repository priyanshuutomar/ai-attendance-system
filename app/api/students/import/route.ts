/**
 * API Route: POST /api/students/import
 * Handles CSV file import of students
 */

import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Student from '@/models/Student';
import { requireAuth } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.response) return auth.response;
    const user = auth.user!;

    await connectDB();
    const body = await req.json();
    const { rows } = body;

    if (!rows || !Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json(
        { success: false, message: 'No student records provided for import.' },
        { status: 400 }
      );
    }

    let importedCount = 0;
    let updatedCount = 0;
    const errors: string[] = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rollNo = (row.studentId || row['Student ID'] || row['Roll Number'] || row['Roll No'])?.trim();
      const name = (row.name || row['Full Name'] || row['Name'])?.trim();
      const className = (row.class || row['Class'])?.trim();
      const section = (row.section || row['Section'] || 'A')?.trim().toUpperCase();
      const fatherName = (row.fatherName || row["Father's Name"] || row['Father Name'])?.trim();
      const gender = (row.gender || row['Gender'] || 'male')?.toLowerCase().trim();
      const age = parseInt(row.age || row['Age'] || '10', 10);
      const contactNumber = (row.contactNumber || row['Contact Number'] || row['Phone'])?.trim();
      const address = (row.address || row['Address'])?.trim();

      if (!rollNo || !name || !className) {
        errors.push(`Row ${i + 1}: Missing required fields (Roll No, Name, or Class).`);
        continue;
      }

      try {
        const result = await Student.findOneAndUpdate(
          { studentId: rollNo.toUpperCase() },
          {
            studentId: rollNo.toUpperCase(),
            name,
            fatherName: fatherName || "Father's Name",
            class: className,
            section: section || 'A',
            age: isNaN(age) ? 10 : age,
            gender: ['male', 'female', 'other'].includes(gender) ? gender : 'male',
            contactNumber: contactNumber || '9876543210',
            address: address || 'Gram Rampur',
            school: user.school,
            isActive: true,
          },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        );

        if (result.createdAt.getTime() === result.updatedAt.getTime()) {
          importedCount++;
        } else {
          updatedCount++;
        }
      } catch (err: unknown) {
        errors.push(`Row ${i + 1} (${rollNo}): ${(err as Error).message}`);
      }
    }

    return NextResponse.json({
      success: true,
      message: `Processed ${rows.length} records: ${importedCount} created, ${updatedCount} updated.`,
      stats: {
        totalSubmitted: rows.length,
        importedCount,
        updatedCount,
        errorCount: errors.length,
      },
      errors: errors.slice(0, 10),
    });
  } catch (error) {
    console.error('Import students error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
