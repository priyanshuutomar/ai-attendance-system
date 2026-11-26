/**
 * AttendanceRecord Model
 * Individual student attendance record linked to an AttendanceSession
 */

import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IAttendanceRecord extends Document {
  sessionId: string; // Session UUID
  studentId: mongoose.Types.ObjectId; // Ref to Student
  date: string; // YYYY-MM-DD
  class: string;
  section: string;
  status: 'present' | 'absent' | 'late';
  aiMatched: boolean;
  confidence?: number; // 0.0 to 1.0 (e.g. 0.94)
  manualOverride: boolean; // true if teacher altered AI suggestion
  verifiedByTeacher: boolean; // teacher confirmed identity
  note?: string;
  school: string;
  createdAt: Date;
  updatedAt: Date;
}

const AttendanceRecordSchema = new Schema<IAttendanceRecord>(
  {
    sessionId: {
      type: String,
      required: true,
      index: true,
    },
    studentId: {
      type: Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    class: {
      type: String,
      required: true,
    },
    section: {
      type: String,
      required: true,
      default: 'A',
    },
    status: {
      type: String,
      enum: ['present', 'absent', 'late'],
      required: true,
      default: 'present',
    },
    aiMatched: {
      type: Boolean,
      default: false,
    },
    confidence: {
      type: Number,
      min: 0,
      max: 1,
    },
    manualOverride: {
      type: Boolean,
      default: false,
    },
    verifiedByTeacher: {
      type: Boolean,
      default: true,
    },
    note: {
      type: String,
      trim: true,
    },
    school: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate attendance records for same student on same date & session
AttendanceRecordSchema.index({ date: 1, studentId: 1, sessionId: 1 }, { unique: true });
AttendanceRecordSchema.index({ school: 1, date: 1, class: 1, section: 1 });
AttendanceRecordSchema.index({ studentId: 1, date: -1 });

const AttendanceRecord: Model<IAttendanceRecord> =
  mongoose.models.AttendanceRecord ||
  mongoose.model<IAttendanceRecord>('AttendanceRecord', AttendanceRecordSchema);

export default AttendanceRecord;
