import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IActivityLog extends Document {
  projectId?: Types.ObjectId;
  actorId: Types.ObjectId;
  action: string;
  entityType: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

const activityLogSchema = new Schema<IActivityLog>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', index: true },
    actorId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    action: { type: String, required: true },
    entityType: { type: String, required: true },
    entityId: { type: String },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

activityLogSchema.index({ projectId: 1, createdAt: -1 });

export const ActivityLogModel = mongoose.model<IActivityLog>(
  'ActivityLog',
  activityLogSchema,
);

export async function logActivity(params: {
  projectId?: string | Types.ObjectId;
  actorId: string | Types.ObjectId;
  action: string;
  entityType: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  await ActivityLogModel.create(params);
}
