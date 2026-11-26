/**
 * AttendanceSession Model
 * Represents an attendance taking session (by photo or manual)
 */

import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IAttendanceSession extends Document {
  sessionId: string; // UUID from client or server
  date: string; // "YYYY-MM-DD"
  class: string; // e.g. "Class 5"
  section: string; // e.g. "A"
  sessionType: 'morning' | 'afternoon';
  classroomPhotoUrl?: string; // Stored photo or GridFS reference
  markedBy: mongoose.Types.ObjectId; // Teacher user ID
  status: 'draft' | 'confirmed' | 'synced';
  aiAssisted: boolean;
  totalPresent: number;
  totalAbsent: number;
  totalLate: number;
  totalStudents: number;
  school: string;
  isSynced: boolean;
  markedAt: Date;
  confirmedAt?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const AttendanceSessionSchema = new Schema<IAttendanceSession>(
  {
    sessionId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    date: {
      type: String,
      required: [true, 'Date is required (YYYY-MM-DD)'],
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    class: {
      type: String,
      required: [true, 'Class is required'],
      trim: true,
    },
    section: {
      type: String,
      required: [true, 'Section is required'],
      trim: true,
      uppercase: true,
      default: 'A',
    },
    sessionType: {
      type: String,
      enum: ['morning', 'afternoon'],
      default: 'morning',
    },
    classroomPhotoUrl: {
      type: String,
    },
    markedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['draft', 'confirmed', 'synced'],
      default: 'confirmed',
    },
    aiAssisted: {
      type: Boolean,
      default: false,
    },
    totalPresent: {
      type: Number,
      default: 0,
    },
    totalAbsent: {
      type: Number,
      default: 0,
    },
    totalLate: {
      type: Number,
      default: 0,
    },
    totalStudents: {
      type: Number,
      default: 0,
    },
    school: {
      type: String,
      required: [true, 'School name is required'],
      trim: true,
    },
    isSynced: {
      type: Boolean,
      default: true,
    },
    markedAt: {
      type: Date,
      default: Date.now,
    },
    confirmedAt: {
      type: Date,
    },
    notes: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

AttendanceSessionSchema.index({ date: 1, class: 1, section: 1, sessionType: 1, school: 1 }, { unique: true });
AttendanceSessionSchema.index({ sessionId: 1 });
AttendanceSessionSchema.index({ school: 1, date: -1 });

const AttendanceSession: Model<IAttendanceSession> =
  mongoose.models.AttendanceSession ||
  mongoose.model<IAttendanceSession>('AttendanceSession', AttendanceSessionSchema);

export default AttendanceSession;
