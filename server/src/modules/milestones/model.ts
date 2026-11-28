import mongoose, { Document, Schema, Types } from 'mongoose';
import type { MilestoneStatus } from '../../types/shared.js';

export interface IMilestone extends Document {
  projectId: Types.ObjectId;
  title: string;
  description: string;
  dueDate?: Date;
  status: MilestoneStatus;
  order: number;
  isDefault: boolean;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const milestoneSchema = new Schema<IMilestone>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, default: '', maxlength: 1000 },
    dueDate: { type: Date },
    status: {
      type: String,
      enum: ['not_started', 'in_progress', 'completed', 'delayed'],
      default: 'not_started',
    },
    order: { type: Number, default: 0 },
    isDefault: { type: Boolean, default: false },
    completedAt: { type: Date },
  },
  { timestamps: true },
);

milestoneSchema.index({ projectId: 1, order: 1 });

export const MilestoneModel = mongoose.model<IMilestone>('Milestone', milestoneSchema);
