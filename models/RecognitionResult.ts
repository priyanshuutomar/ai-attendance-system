/**
 * RecognitionResult Model
 * Stores AI identification results, face bounding boxes, confidence scores,
 * and teacher overrides separately for privacy, verification, and auditability.
 */

import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IDetectedFace {
  faceId: string;
  boundingBox: {
    x: number; // percentage or px [0..1]
    y: number;
    width: number;
    height: number;
  };
  matchedStudentId?: mongoose.Types.ObjectId;
  matchedRollNo?: string;
  matchedName?: string;
  confidence: number; // e.g. 0.94
  status: 'matched' | 'uncertain' | 'unmatched';
  manualCorrection?: {
    correctedStudentId?: mongoose.Types.ObjectId;
    correctedRollNo?: string;
    correctedName?: string;
    markedStatus: 'present' | 'absent' | 'late';
    correctedBy: mongoose.Types.ObjectId;
  };
}

export interface IRecognitionResult extends Document {
  sessionId: string;
  school: string;
  class: string;
  section: string;
  date: string;
  modelEngine: string;
  detectedCount: number;
  matchedCount: number;
  uncertainCount: number;
  detectedFaces: IDetectedFace[];
  rawImageMeta?: {
    width?: number;
    height?: number;
    format?: string;
    sizeBytes?: number;
  };
  teacherConfirmed: boolean;
  confirmedBy?: mongoose.Types.ObjectId;
  confirmedAt?: Date;
  privacySafeguardAcknowledged: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const DetectedFaceSchema = new Schema<IDetectedFace>(
  {
    faceId: { type: String, required: true },
    boundingBox: {
      x: { type: Number, required: true },
      y: { type: Number, required: true },
      width: { type: Number, required: true },
      height: { type: Number, required: true },
    },
    matchedStudentId: { type: Schema.Types.ObjectId, ref: 'Student' },
    matchedRollNo: { type: String },
    matchedName: { type: String },
    confidence: { type: Number, required: true, min: 0, max: 1 },
    status: {
      type: String,
      enum: ['matched', 'uncertain', 'unmatched'],
      default: 'unmatched',
    },
    manualCorrection: {
      correctedStudentId: { type: Schema.Types.ObjectId, ref: 'Student' },
      correctedRollNo: { type: String },
      correctedName: { type: String },
      markedStatus: { type: String, enum: ['present', 'absent', 'late'] },
      correctedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    },
  },
  { _id: false }
);

const RecognitionResultSchema = new Schema<IRecognitionResult>(
  {
    sessionId: { type: String, required: true, unique: true },
    school: { type: String, required: true },
    class: { type: String, required: true },
    section: { type: String, required: true, default: 'A' },
    date: { type: String, required: true },
    modelEngine: { type: String, default: 'LocalVisionHybrid' },
    detectedCount: { type: Number, default: 0 },
    matchedCount: { type: Number, default: 0 },
    uncertainCount: { type: Number, default: 0 },
    detectedFaces: [DetectedFaceSchema],
    rawImageMeta: {
      width: Number,
      height: Number,
      format: String,
      sizeBytes: Number,
    },
    teacherConfirmed: { type: Boolean, default: false },
    confirmedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    confirmedAt: { type: Date },
    privacySafeguardAcknowledged: { type: Boolean, default: true },
  },
  { timestamps: true }
);

RecognitionResultSchema.index({ sessionId: 1 });
RecognitionResultSchema.index({ school: 1, date: -1 });

const RecognitionResult: Model<IRecognitionResult> =
  mongoose.models.RecognitionResult ||
  mongoose.model<IRecognitionResult>('RecognitionResult', RecognitionResultSchema);

export default RecognitionResult;
