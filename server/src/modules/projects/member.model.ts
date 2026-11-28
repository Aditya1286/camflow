import mongoose, { Document, Schema, Types } from 'mongoose';
import type { ProjectMemberRole } from '../../types/shared.js';

export interface IProjectMember extends Document {
  projectId: Types.ObjectId;
  userId: Types.ObjectId;
  role: ProjectMemberRole;
  permissions: string[];
  joinedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const projectMemberSchema = new Schema<IProjectMember>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    role: {
      type: String,
      enum: ['owner', 'leader', 'member', 'mentor', 'viewer'],
      default: 'member',
    },
    permissions: { type: [String], default: [] },
    joinedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

projectMemberSchema.index({ projectId: 1, userId: 1 }, { unique: true });
projectMemberSchema.index({ userId: 1 });

export const ProjectMemberModel = mongoose.model<IProjectMember>(
  'ProjectMember',
  projectMemberSchema,
);
