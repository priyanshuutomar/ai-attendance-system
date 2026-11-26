/**
 * Teacher Model
 * Represents teacher profiles and assigned classes
 */

import mongoose, { Schema, Document, Model } from 'mongoose';
import bcrypt from 'bcryptjs';

export interface ITeacher extends Document {
  teacherId: string; // e.g. "TCH-2026-001"
  name: string;
  email: string;
  phone: string;
  assignedClasses: string[]; // e.g. ["Class 5-A", "Class 6-B"]
  school: string;
  password?: string;
  qualification?: string;
  joinDate?: Date;
  isActive: boolean;
  userId?: mongoose.Types.ObjectId; // Reference to User model for auth
  createdAt: Date;
  updatedAt: Date;
}

const TeacherSchema = new Schema<ITeacher>(
  {
    teacherId: {
      type: String,
      required: [true, 'Teacher ID is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    assignedClasses: {
      type: [String],
      default: [],
    },
    school: {
      type: String,
      required: [true, 'School name is required'],
      trim: true,
      default: 'Rajkiya Madhyamik Vidyalaya, Rampur',
    },
    password: {
      type: String,
      minlength: 6,
    },
    qualification: {
      type: String,
      default: 'B.Ed, Primary Education',
    },
    joinDate: {
      type: Date,
      default: Date.now,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

// Hash password before saving if modified
TeacherSchema.pre('validate', async function () {
  const doc = this as ITeacher;
  if (!doc.isModified('password') || !doc.password) return;
  const salt = await bcrypt.genSalt(12);
  doc.password = await bcrypt.hash(doc.password, salt);
});

TeacherSchema.index({ school: 1, email: 1 });
TeacherSchema.index({ teacherId: 1 });

const Teacher: Model<ITeacher> =
  mongoose.models.Teacher || mongoose.model<ITeacher>('Teacher', TeacherSchema);

export default Teacher;
