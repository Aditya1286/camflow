import mongoose, { Document, Schema, Types } from 'mongoose';
import type { BlockerSeverity, BlockerStatus } from '../../types/shared.js';

export interface IBlockerComment {
  authorId: Types.ObjectId;
  text: string;
  createdAt: Date;
}

export interface IBlocker extends Document {
  projectId: Types.ObjectId;
  hackathonId?: Types.ObjectId;
  title: string;
  description: string;
  severity: BlockerSeverity;
  status: BlockerStatus;
  reportedBy: Types.ObjectId;
  assignedTo?: Types.ObjectId;
  comments: IBlockerComment[];
  resolvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const blockerSchema = new Schema<IBlocker>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    hackathonId: { type: Schema.Types.ObjectId, ref: 'Hackathon', index: true },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    description: { type: String, required: true, maxlength: 2000 },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'high',
    },
    status: {
      type: String,
      enum: ['open', 'investigating', 'resolved'],
      default: 'open',
    },
    reportedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User' },
    comments: [
      {
        authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        text: { type: String, required: true, maxlength: 1000 },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    resolvedAt: { type: Date },
  },
  { timestamps: true },
);

export const BlockerModel = mongoose.model<IBlocker>('Blocker', blockerSchema);
