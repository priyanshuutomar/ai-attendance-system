/**
 * SyncLog Model
 * Records offline sync events, conflicts, and performance metrics
 */

import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ISyncLog extends Document {
  deviceId: string;
  userId: mongoose.Types.ObjectId;
  school: string;
  syncTimestamp: Date;
  recordsSubmitted: number;
  recordsCreated: number;
  recordsUpdated: number;
  conflictsDetected: number;
  status: 'success' | 'partial' | 'failed';
  errorDetails?: string;
  createdAt: Date;
}

const SyncLogSchema = new Schema<ISyncLog>(
  {
    deviceId: { type: String, default: 'client-browser' },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    school: { type: String, required: true },
    syncTimestamp: { type: Date, default: Date.now },
    recordsSubmitted: { type: Number, default: 0 },
    recordsCreated: { type: Number, default: 0 },
    recordsUpdated: { type: Number, default: 0 },
    conflictsDetected: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['success', 'partial', 'failed'],
      default: 'success',
    },
    errorDetails: { type: String },
  },
  { timestamps: true }
);

SyncLogSchema.index({ school: 1, syncTimestamp: -1 });

const SyncLog: Model<ISyncLog> =
  mongoose.models.SyncLog || mongoose.model<ISyncLog>('SyncLog', SyncLogSchema);

export default SyncLog;
