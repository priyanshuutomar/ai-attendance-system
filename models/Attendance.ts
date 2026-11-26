/**
 * Attendance Model
 * Records daily attendance for each student
 */

import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IAttendanceRecord {
  studentId: mongoose.Types.ObjectId;
  status: 'present' | 'absent' | 'late';
  note?: string;
}

export interface IAttendance extends Document {
  date: string;              // "YYYY-MM-DD" format
  class: string;
  school: string;
  teacherId: mongoose.Types.ObjectId;
  records: IAttendanceRecord[];
  isSynced: boolean;         // offline sync status
  markedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const AttendanceRecordSchema = new Schema<IAttendanceRecord>(
  {
    studentId: {
      type: Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    status: {
      type: String,
      enum: ['present', 'absent', 'late'],
      required: true,
    },
    note: {
      type: String,
      trim: true,
    },
  },
  { _id: false }
);

const AttendanceSchema = new Schema<IAttendance>(
  {
    date: {
      type: String,
      required: [true, 'Date is required'],
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    class: {
      type: String,
      required: [true, 'Class is required'],
      trim: true,
    },
    school: {
      type: String,
      required: [true, 'School name is required'],
      trim: true,
    },
    teacherId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    records: [AttendanceRecordSchema],
    isSynced: {
      type: Boolean,
      default: true,
    },
    markedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Unique attendance per class per date
AttendanceSchema.index({ date: 1, class: 1, school: 1 }, { unique: true });
AttendanceSchema.index({ school: 1, class: 1, date: 1 });

const Attendance: Model<IAttendance> =
  mongoose.models.Attendance ||
  mongoose.model<IAttendance>('Attendance', AttendanceSchema);

export default Attendance;
