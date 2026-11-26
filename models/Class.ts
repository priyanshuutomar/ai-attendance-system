/**
 * Class Model
 * Represents classes and sections in the school
 */

import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IClass extends Document {
  name: string; // e.g. "Class 5"
  section: string; // e.g. "A"
  academicYear: string; // e.g. "2026-2027"
  roomNumber: string; // e.g. "Room 101"
  capacity: number;
  classTeacher?: mongoose.Types.ObjectId; // Ref to User / Teacher
  school: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ClassSchema = new Schema<IClass>(
  {
    name: {
      type: String,
      required: [true, 'Class name is required'],
      trim: true,
    },
    section: {
      type: String,
      required: [true, 'Section is required'],
      trim: true,
      uppercase: true,
      default: 'A',
    },
    academicYear: {
      type: String,
      required: [true, 'Academic year is required'],
      trim: true,
      default: '2026-2027',
    },
    roomNumber: {
      type: String,
      trim: true,
      default: 'Room 1',
    },
    capacity: {
      type: Number,
      default: 40,
    },
    classTeacher: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    school: {
      type: String,
      required: [true, 'School name is required'],
      trim: true,
      default: 'Rajkiya Madhyamik Vidyalaya, Rampur',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Unique class per section per academic year and school
ClassSchema.index({ name: 1, section: 1, academicYear: 1, school: 1 }, { unique: true });

const Class: Model<IClass> =
  mongoose.models.Class || mongoose.model<IClass>('Class', ClassSchema);

export default Class;
