/**
 * Student Model
 * Represents enrolled students in the school
 */

import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IStudent extends Document {
  studentId: string; // Roll Number / Unique ID (e.g. "STU-2026-001")
  name: string;
  fatherName: string;
  class: string; // e.g. "Class 5"
  section: string; // e.g. "A"
  age: number;
  gender: 'male' | 'female' | 'other';
  contactNumber: string; // Parent contact
  address: string;
  photoUrl?: string; // Profile photo (URL or base64 data)
  referenceFaceFeatures?: number[]; // Vector embedding/feature descriptor for AI matching
  enrollmentDate: Date;
  school: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const StudentSchema = new Schema<IStudent>(
  {
    studentId: {
      type: String,
      required: [true, 'Student Roll Number / ID is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: [true, 'Student full name is required'],
      trim: true,
    },
    fatherName: {
      type: String,
      required: [true, "Father's name is required"],
      trim: true,
      default: 'Parent/Guardian',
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
      default: 'A',
      uppercase: true,
    },
    age: {
      type: Number,
      required: [true, 'Age is required'],
      min: 4,
      max: 20,
      default: 10,
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other'],
      required: [true, 'Gender is required'],
      default: 'male',
    },
    contactNumber: {
      type: String,
      required: [true, 'Contact number is required'],
      trim: true,
      default: '9876543210',
    },
    address: {
      type: String,
      trim: true,
      default: 'Gram Rampur, Post Rampur',
    },
    photoUrl: {
      type: String,
      default: '',
    },
    referenceFaceFeatures: {
      type: [Number],
      default: [],
    },
    enrollmentDate: {
      type: Date,
      default: Date.now,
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

StudentSchema.index({ school: 1, class: 1, section: 1 });
StudentSchema.index({ studentId: 1 });
StudentSchema.index({ name: 'text', studentId: 'text' });

const Student: Model<IStudent> =
  mongoose.models.Student || mongoose.model<IStudent>('Student', StudentSchema);

export default Student;
